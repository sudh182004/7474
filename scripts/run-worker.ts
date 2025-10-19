import './setup-env';
import { worker } from '../src/server/queue';

console.log('Worker started');

// Keep the process alive; worker runs on import
process.on('SIGINT', () => process.exit(0));
