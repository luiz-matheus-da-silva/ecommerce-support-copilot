import { PrismaClient } from '@prisma/client';

// Single Prisma Client instance (singleton). Avoids the classic mistake of
// exhausting the Postgres connection pool by creating a new PrismaClient on
// every request.
export const prisma = new PrismaClient();
