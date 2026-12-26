import { defineConfig } from 'prisma/config';

// Com prisma.config.ts presente, o Prisma CLI para de carregar o .env
// sozinho — carregamos manualmente (API nativa do Node, sem dotenv) para
// `prisma migrate dev`/`studio` enxergarem DATABASE_URL.
try {
  process.loadEnvFile('.env');
} catch {
  // .env ainda não existe (ex.: primeira configuração do projeto) — ok ignorar.
}

// Prisma 7 vai remover o campo "prisma" do package.json — já migramos para
// o arquivo de config dedicado para não herdar esse aviso de depreciação.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    seed: 'node --env-file .env prisma/seed.ts',
  },
});
