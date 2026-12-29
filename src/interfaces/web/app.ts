import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { simulateMargin } from '../../application/SimulateMargin.js';
import {
  DEFAULT_EUR_PER_USD,
  PRICING_VERIFIED_DATE,
  listModels
} from '../../domain/models.js';
import { DEFAULT_SIMULATION_INPUT, ValidationError } from '../../domain/validation.js';
import { ErrorLogger } from '../../infrastructure/ErrorLogger.js';
import { InMemoryRateLimiter } from './rateLimiter.js';
import { applySecurityHeaders } from './securityHeaders.js';

const MAX_JSON_BYTES = 16_384;

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon'
};

export interface AppServerOptions {
  readonly publicDir?: string;
  readonly logger?: ErrorLogger;
  readonly rateLimitMax?: number;
  readonly rateLimitWindowMs?: number;
}

function readHeaderValue(req: IncomingMessage, name: string): string {
  const raw = req.headers[name];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === 'string' ? value.trim() : '';
}

function resolveClientIp(req: IncomingMessage): string {
  const realIp = readHeaderValue(req, 'x-real-ip');
  if (realIp.length > 0) {
    return realIp;
  }
  const forwarded = req.headers['x-forwarded-for'];
  const rawList = Array.isArray(forwarded) ? forwarded.join(',') : forwarded;
  if (typeof rawList === 'string' && rawList.length > 0) {
    const hops = rawList
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    const lastHop = hops[hops.length - 1];
    if (lastHop) {
      return lastHop;
    }
  }
  return req.socket.remoteAddress ?? 'unknown';
}

class PayloadTooLargeError extends Error {}
class InvalidJsonError extends Error {}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

async function readJsonBody(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const bufferChunk = Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk));
    totalBytes += bufferChunk.length;
    if (totalBytes > MAX_JSON_BYTES) {
      throw new PayloadTooLargeError('Request payload exceeds 16 KB limit');
    }
    chunks.push(bufferChunk);
  }

  const rawText = Buffer.concat(chunks).toString('utf-8').trim();
  if (rawText.length === 0) {
    return {};
  }
  try {
    return JSON.parse(rawText) as unknown;
  } catch {
    throw new InvalidJsonError('Malformed JSON body');
  }
}

async function handleApiRequest(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
  logger: ErrorLogger,
  rateLimiter: InMemoryRateLimiter
): Promise<void> {
  const method = req.method ?? 'GET';

  if (pathname === '/api/health') {
    if (method !== 'GET') {
      sendJson(res, 405, { error: 'Method Not Allowed' });
      return;
    }
    const models = listModels();
    const uptimeSeconds = Math.round(process.uptime());
    if (models.length === 0) {
      sendJson(res, 503, {
        status: 'degraded',
        service: 'margen-ia',
        uptimeSeconds
      });
      return;
    }
    sendJson(res, 200, {
      status: 'ok',
      service: 'margen-ia',
      pricingVerifiedAt: PRICING_VERIFIED_DATE,
      modelsLoaded: models.length,
      uptimeSeconds
    });
    return;
  }

  if (pathname === '/api/models') {
    if (method !== 'GET') {
      sendJson(res, 405, { error: 'Method Not Allowed' });
      return;
    }
    sendJson(res, 200, {
      verifiedAt: PRICING_VERIFIED_DATE,
      defaultEurPerUsd: DEFAULT_EUR_PER_USD,
      defaultInput: DEFAULT_SIMULATION_INPUT,
      models: listModels()
    });
    return;
  }

  if (pathname === '/api/simulate') {
    if (method !== 'POST') {
      sendJson(res, 405, { error: 'Method Not Allowed' });
      return;
    }
    const decision = rateLimiter.check(resolveClientIp(req));
    if (!decision.allowed) {
      res.setHeader('Retry-After', String(decision.retryAfterSeconds));
      sendJson(res, 429, { error: 'Too Many Requests' });
      return;
    }
    try {
      const payload = await readJsonBody(req);
      const result = simulateMargin(payload);
      sendJson(res, 200, result);
    } catch (err) {
      if (err instanceof PayloadTooLargeError) {
        sendJson(res, 413, { error: err.message });
        return;
      }
      if (err instanceof InvalidJsonError) {
        sendJson(res, 400, { error: err.message });
        return;
      }
      if (err instanceof ValidationError) {
        sendJson(res, 400, { error: err.message, field: err.field, details: err.details });
        return;
      }
      logger.error('api.simulate.unexpected', err);
      sendJson(res, 500, { error: 'Internal Server Error' });
    }
    return;
  }

  sendJson(res, 404, { error: 'API endpoint not found' });
}

async function handleStaticRequest(
  req: IncomingMessage,
  res: ServerResponse,
  pathname: string,
  publicDir: string
): Promise<void> {
  const method = req.method ?? 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    sendJson(res, 405, { error: 'Method Not Allowed' });
    return;
  }

  const decodedPath = (() => {
    try {
      return decodeURIComponent(pathname);
    } catch {
      return null;
    }
  })();
  if (decodedPath === null) {
    sendJson(res, 400, { error: 'Invalid URL encoding' });
    return;
  }

  const relativePath =
    decodedPath === '/'
      ? 'index.html'
      : decodedPath === '/simulador' || decodedPath === '/simulador/'
        ? 'simulador.html'
        : decodedPath.replace(/^\/+/, '');
  const resolvedBase = path.resolve(publicDir);
  const resolvedTarget = path.resolve(resolvedBase, relativePath);

  if (
    resolvedTarget !== resolvedBase &&
    !resolvedTarget.startsWith(`${resolvedBase}${path.sep}`)
  ) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  try {
    const content = await readFile(resolvedTarget);
    const ext = path.extname(resolvedTarget).toLowerCase();
    const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
    res.statusCode = 200;
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-cache');
    res.end(method === 'HEAD' ? undefined : content);
  } catch {
    sendJson(res, 404, { error: 'Not Found' });
  }
}

function resolveDefaultPublicDir(): string {
  const currentFile = fileURLToPath(import.meta.url);
  return path.resolve(path.dirname(currentFile), '../../../public');
}

/**
 * Builds the hardened native HTTP server for both API endpoints and static assets.
 */
export function createAppServer(options: AppServerOptions = {}): Server {
  const publicDir = options.publicDir ?? resolveDefaultPublicDir();
  const logger = options.logger ?? new ErrorLogger({ sentryDsn: process.env.SENTRY_DSN });
  const rateLimiter = new InMemoryRateLimiter(
    options.rateLimitMax ?? 60,
    options.rateLimitWindowMs ?? 60_000
  );

  return createServer((req, res) => {
    applySecurityHeaders(res);

    const requestUrl = new URL(req.url ?? '/', 'http://localhost');
    const pathname = requestUrl.pathname;

    if (
      pathname === '/' &&
      requestUrl.search.length > 0 &&
      (req.method === 'GET' || req.method === 'HEAD')
    ) {
      res.statusCode = 302;
      res.setHeader('Location', `/simulador${requestUrl.search}`);
      res.setHeader('Cache-Control', 'no-store');
      res.end();
      return;
    }

    const handler = pathname.startsWith('/api/')
      ? handleApiRequest(req, res, pathname, logger, rateLimiter)
      : handleStaticRequest(req, res, pathname, publicDir);

    void handler.catch((err: unknown) => {
      logger.error('server.unhandled', err, { pathname });
      if (!res.headersSent) {
        sendJson(res, 500, { error: 'Internal Server Error' });
      }
    });
  });
}
