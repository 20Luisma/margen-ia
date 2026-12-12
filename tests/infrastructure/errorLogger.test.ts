import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ErrorLogger } from '../../src/infrastructure/ErrorLogger.js';

describe('ErrorLogger', () => {
  it('logs structured JSON and redacts sensitive keys without SENTRY_DSN', () => {
    const lines: string[] = [];
    const logger = new ErrorLogger({
      service: 'margen-ia-test',
      sentryDsn: '',
      writeLine: (line) => lines.push(line)
    });

    logger.info('test.info', 'Started check', { apiKey: 'secret-123', port: 4181 });
    logger.warn('test.warn', 'High token count');
    logger.error('test.error', new Error('Boom'), { authToken: 'abc', route: '/api/simulate' });

    assert.equal(lines.length, 3);
    const first = JSON.parse(lines[0] ?? '{}') as Record<string, unknown>;
    assert.equal(first.telemetryMode, 'local-only');
    assert.equal(first.level, 'info');
    assert.equal((first.context as Record<string, unknown>).apiKey, '[REDACTED]');
    assert.equal((first.context as Record<string, unknown>).port, 4181);

    const third = JSON.parse(lines[2] ?? '{}') as Record<string, unknown>;
    assert.equal(third.level, 'error');
    assert.equal(third.message, 'Boom');
    assert.equal((third.context as Record<string, unknown>).authToken, '[REDACTED]');
  });

  it('never throws if underlying writer fails', () => {
    const logger = new ErrorLogger({
      sentryDsn: 'https://example.invalid/123',
      writeLine: () => {
        throw new Error('Disk full');
      }
    });

    const entry = logger.error('test.resilient', 'non-error string');
    assert.equal(entry.message, 'non-error string');
  });
});
