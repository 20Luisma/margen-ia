import { ErrorLogger } from '../../infrastructure/ErrorLogger.js';
import { createAppServer } from './app.js';

const DEFAULT_PORT = 4181;
const DEFAULT_HOST = '127.0.0.1';

const logger = new ErrorLogger({ sentryDsn: process.env.SENTRY_DSN });
logger.installGlobalHandlers();

const parsedPort = Number(process.env.PORT ?? DEFAULT_PORT);
const port = Number.isInteger(parsedPort) && parsedPort > 0 && parsedPort <= 65_535 ? parsedPort : DEFAULT_PORT;
const host = process.env.HOST && process.env.HOST.trim().length > 0 ? process.env.HOST.trim() : DEFAULT_HOST;

const server = createAppServer({ logger });

server.listen(port, host, () => {
  logger.info('server.started', `Listening on http://${host}:${port}`, { host, port });
});

function shutdown(signal: string): void {
  logger.info('server.stopping', `Received ${signal}, closing HTTP server`);
  server.closeAllConnections();
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
