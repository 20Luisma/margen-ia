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

  it('serves explanatory landing page on GET / and simulator on GET /simulador', async () => {
    const landingRes = await fetch(`${baseUrl}/`);
    assert.equal(landingRes.status, 200);
    assert.ok(landingRes.headers.get('content-type')?.includes('text/html'));
    assert.equal(landingRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(landingRes.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.equal(landingRes.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    assert.ok(landingRes.headers.get('content-security-policy')?.includes("default-src 'self'"));
    const landingHtml = await landingRes.text();
    assert.ok(landingHtml.includes('<html lang="es">'));
    assert.ok(landingHtml.includes('href="/simulador"'));

    const simRes = await fetch(`${baseUrl}/simulador`);
    assert.equal(simRes.status, 200);
    const simHtml = await simRes.text();
    assert.ok(simHtml.includes('id="simulator-form"'));
  });

  it('redirects legacy shared root query links (/?model=...) to /simulador', async () => {
    const res = await fetch(`${baseUrl}/?model=gemini-4-neon&plan=49`, { redirect: 'manual' });
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), '/simulador?model=gemini-4-neon&plan=49');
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
    assert.equal(modelsBody.models.length, 11);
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
    assert.equal(validJson.comparison.length, 11);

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

  it('enforces IP rate limiting (HTTP 429 + Retry-After) on POST /api/simulate', async () => {
    const limitedServer = createAppServer({ logger, rateLimitMax: 2, rateLimitWindowMs: 60_000 });
    let limitedUrl = '';
    await new Promise<void>((resolve) => {
      limitedServer.listen(0, '127.0.0.1', () => {
        const addr = limitedServer.address() as AddressInfo;
        limitedUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });

    try {
      const headers = {
        'Content-Type': 'application/json',
        'X-Forwarded-For': '192.0.2.1, 198.51.100.10'
      };
      const first = await fetch(`${limitedUrl}/api/simulate`, { method: 'POST', headers, body: '{}' });
      const second = await fetch(`${limitedUrl}/api/simulate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '192.0.2.2, 198.51.100.10'
        },
        body: '{}'
      });
      const third = await fetch(`${limitedUrl}/api/simulate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Forwarded-For': '192.0.2.3, 198.51.100.10'
        },
        body: '{}'
      });
      const realIpAllowed = await fetch(`${limitedUrl}/api/simulate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Real-IP': '203.0.113.50',
          'X-Forwarded-For': '192.0.2.4, 198.51.100.10'
        },
        body: '{}'
      });

      assert.equal(first.status, 200);
      assert.equal(second.status, 200);
      assert.equal(third.status, 429);
      assert.ok(Number(third.headers.get('retry-after')) >= 1);
      assert.equal(realIpAllowed.status, 200);
    } finally {
      limitedServer.closeAllConnections();
      await new Promise<void>((resolve, reject) => {
        limitedServer.close((err) => (err ? reject(err) : resolve()));
      });
    }
  });
});
