const { createApp } = require('./app');

const port = Number(process.env.PORT) || 3010;
const app = createApp();

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`Academic service listening on port ${port}`);
});

function shutDown(signal) {
  console.log(`${signal} received; shutting down.`);
  server.close(() => process.exit(0));
}

process.on('SIGTERM', () => shutDown('SIGTERM'));
process.on('SIGINT', () => shutDown('SIGINT'));
