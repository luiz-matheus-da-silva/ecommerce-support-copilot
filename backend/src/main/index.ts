import { buildApp } from './container.ts';
import { config } from './config.ts';
import { setupCheckpointer } from '../infrastructure/persistence/langgraph/checkpointer.ts';

// Creates the checkpointer's own tables if they don't exist yet (idempotent
// — CREATE TABLE IF NOT EXISTS under the hood). Must run before the graph
// is actually invoked with this checkpointer.
await setupCheckpointer();

const app = buildApp();

await app.listen({ port: config.port, host: config.host });
console.log(`🚀 Server running at http://${config.host}:${config.port}`);

// curl -X POST -H 'Content-type: application/json' \
//   --data '{"question": "Status of ORD-000001? My email is <owner email>", "sessionId": "00000000-0000-4000-8000-000000000001"}' \
//   localhost:3000/chat
