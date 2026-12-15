import { createApp } from './app.mjs';

const port = Number.parseInt(process.env.PORT || '3000', 10);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT doit être un entier compris entre 1 et 65535.');
}

const server = createApp();
server.listen(port, '0.0.0.0', () => {
  console.log(JSON.stringify({ level: 'info', message: 'CampusOps démarré', port, environment: process.env.NODE_ENV || 'development', version: process.env.APP_VERSION || '1.0.0' }));
});

function shutdown(signal) {
  console.log(JSON.stringify({ level: 'info', message: 'Arrêt demandé', signal }));
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
