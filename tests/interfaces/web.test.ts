import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { ErrorLogger } from '../../src/infrastructure/ErrorLogger.js';
import { createAppServer } from '../../src/interfaces/web/app.js';

describe('HTTP server API & security hardening', () => {
  const logger = new ErrorLogger({ writeLine: () => {} });
  const server = createAppServer({ logger });
  let baseUrl = '';

  before(async () => {
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('serves HTML with security headers on GET /', async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    assert.ok(res.headers.get('content-type')?.includes('text/html'));
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.ok(res.headers.get('content-security-policy')?.includes("default-src 'self'"));
    const html = await res.text();
    assert.ok(html.includes('<html lang="es">'));
  });

  it('serves GET /api/health and GET /api/models', async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    const healthBody = (await health.json()) as { status: string; service: string };
    assert.equal(healthBody.status, 'ok');
    assert.equal(healthBody.service, 'margen-ia');

    const models = await fetch(`${baseUrl}/api/models`);
    assert.equal(models.status, 200);
    const modelsBody = (await models.json()) as { models: unknown[] };
    assert.equal(modelsBody.models.length, 8);
  });

  it('handles POST /api/simulate valid and negative paths (400, 405, 413, 404)', async () => {
    const valid = await fetch(`${baseUrl}/api/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelId: 'gemini-4-neon', monthlyPrice: 49, messagesPerDay: 80 })
    });
    assert.equal(valid.status, 200);
    const validJson = (await valid.json()) as {
      simulation: { model: { id: string } };
      comparison: unknown[];
    };
    assert.equal(validJson.simulation.model.id, 'gemini-4-neon');
    assert.equal(validJson.comparison.length, 8);

    const badDomain = await fetch(`${baseUrl}/api/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ modelId: 'invalid-model' })
    });
    assert.equal(badDomain.status, 400);

    const badJson = await fetch(`${baseUrl}/api/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not-valid-json'
    });
    assert.equal(badJson.status, 400);

    const tooLarge = await fetch(`${baseUrl}/api/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ padding: 'x'.repeat(20_000) })
    });
    assert.equal(tooLarge.status, 413);

    const wrongMethod = await fetch(`${baseUrl}/api/simulate`, { method: 'GET' });
    assert.equal(wrongMethod.status, 405);

    const missingApi = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(missingApi.status, 404);
  });

  it('blocks path traversal outside publicDir', async () => {
    const res = await fetch(`${baseUrl}/..%2fpackage.json`);
    assert.equal(res.status, 403);
  });
});
