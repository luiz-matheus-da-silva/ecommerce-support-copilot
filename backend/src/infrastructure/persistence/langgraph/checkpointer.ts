import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres';
import { config } from '../../../main/config.ts';

// Short-term (thread-scoped) memory: LangGraph's own checkpointer, backed by
// Postgres. It manages its own tables (checkpoints, checkpoint_blobs,
// checkpoint_writes, checkpoint_migrations) — separate from the Prisma
// schema, in the same database. `PostgresSaver.fromConnString` and the
// `.setup()` call below are the real API, confirmed against the installed
// package's README (not guessed — see docs/specs/02-persistent-memory.md).
export const checkpointer = PostgresSaver.fromConnString(config.databaseUrl);

// `.setup()` runs `CREATE TABLE IF NOT EXISTS` internally, so it's safe to
// call on every boot — no separate migration step needed, same spirit as
// Prisma's migrations but owned entirely by the LangGraph package.
export async function setupCheckpointer(): Promise<void> {
  await checkpointer.setup();
}
