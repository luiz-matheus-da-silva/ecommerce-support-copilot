import { buildApp } from './container.ts';
import { config } from './config.ts';
import { setupCheckpointer } from '../infrastructure/persistence/langgraph/checkpointer.ts';

// Creates the checkpointer's own tables if they don't exist yet (idempotent
// — CREATE TABLE IF NOT EXISTS under the hood). Must run before the graph
// is actually invoked with this checkpointer.
await setupCheckpointer();

const app = buildApp();

await app.listen({ port: config.port, host: '0.0.0.0' });
console.log(`🚀 Server running at http://0.0.0.0:${config.port}`);

// curl -X POST -H 'Content-type: application/json' \
//   --data '{"question": "Hi, what is the status of order ORD-000001?", "sessionId": "test-session"}' \
//   localhost:3000/chat
