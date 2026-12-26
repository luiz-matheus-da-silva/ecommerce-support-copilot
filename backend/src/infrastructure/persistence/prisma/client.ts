import { PrismaClient } from '@prisma/client';

// Instância única do Prisma Client (singleton). Evita o erro clássico de esgotar
// o pool de conexões do Postgres por criar um PrismaClient novo a cada request.
export const prisma = new PrismaClient();
