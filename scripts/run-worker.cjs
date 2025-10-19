// plain CommonJS runner for the worker (expects compiled JS in dist/)
try {
  require('../dist/src/server/queue.js');
  console.log('Worker (CJS) started');
} catch (e) {
  console.error('Failed to start compiled worker:', e);
  process.exit(1);
}
