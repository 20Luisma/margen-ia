export type LogLevel = 'info' | 'warn' | 'error';

export interface LogEntry {
  readonly timestamp: string;
  readonly level: LogLevel;
  readonly event: string;
  readonly message: string;
  readonly context?: Record<string, unknown>;
}

export interface ErrorLoggerOptions {
  readonly service?: string;
  readonly sentryDsn?: string | undefined;
  readonly writeLine?: (line: string) => void;
}

const SENSITIVE_KEY_PATTERN = /(key|token|secret|password|authorization|cookie|dsn)/i;

function sanitizeContext(
  context: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (!context) {
    return undefined;
  }
  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(context)) {
    sanitized[key] = SENSITIVE_KEY_PATTERN.test(key) ? '[REDACTED]' : value;
  }
  return sanitized;
}

/**
 * Fail-safe structured JSON logger. Never throws when optional external
 * observability settings (such as SENTRY_DSN) are absent or invalid.
 */
export class ErrorLogger {
  private readonly service: string;
  private readonly hasSentryDsn: boolean;
  private readonly writeLine: (line: string) => void;

  constructor(options: ErrorLoggerOptions = {}) {
    this.service = options.service ?? 'margen-ia';
    this.hasSentryDsn = Boolean(options.sentryDsn && options.sentryDsn.trim().length > 0);
    this.writeLine = options.writeLine ?? ((line: string) => process.stdout.write(`${line}\n`));
  }

  log(level: LogLevel, event: string, message: string, context?: Record<string, unknown>): LogEntry {
    const sanitizedContext = sanitizeContext(context);
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      event,
      message,
      ...(sanitizedContext ? { context: sanitizedContext } : {})
    };

    try {
      this.writeLine(
        JSON.stringify({
          service: this.service,
          telemetryMode: this.hasSentryDsn ? 'local+sentry-ready' : 'local-only',
          ...entry
        })
      );
    } catch {
      // Fail-safe: logging failure must never crash request handling.
    }

    return entry;
  }

  info(event: string, message: string, context?: Record<string, unknown>): LogEntry {
    return this.log('info', event, message, context);
  }

  warn(event: string, message: string, context?: Record<string, unknown>): LogEntry {
    return this.log('warn', event, message, context);
  }

  error(event: string, err: unknown, context?: Record<string, unknown>): LogEntry {
    const message = err instanceof Error ? err.message : String(err);
    return this.log('error', event, message, context);
  }

  /**
   * Attaches global Node.js uncaught error listeners safely.
   */
  installGlobalHandlers(): void {
    process.on('uncaughtException', (err) => {
      this.error('process.uncaughtException', err);
    });
    process.on('unhandledRejection', (reason) => {
      this.error('process.unhandledRejection', reason);
    });
  }
}
