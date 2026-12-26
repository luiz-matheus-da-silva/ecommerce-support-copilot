// `npm run db:backfill`: adds missing payments and deliveries, deletes nothing.
import { prisma } from '../src/infrastructure/persistence/prisma/client.ts';
import { backfillFulfilment } from './fulfilment.ts';

try {
  const { payments, deliveries } = await backfillFulfilment(prisma);
  console.log(`💳 ${payments} payments and 🚚 ${deliveries} deliveries added`);
} finally {
  await prisma.$disconnect();
}
