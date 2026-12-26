// Generates payments and deliveries that agree with each order's status. Only
// adds what is missing, so it is safe to run again and on existing data.
import { createHash } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import type { Delivery, Payment, PaymentMethod } from '../src/domain/entities/Fulfilment.ts';

const DAY = 24 * 60 * 60 * 1000;
const METHODS: PaymentMethod[] = ['pix', 'credit_card', 'boleto'];
const CARRIERS = ['Correios', 'Jadlog', 'Loggi', 'Total Express'];
const BATCH_SIZE = 1000;

type OrderSeed = { number: string; status: string; totalCents: number; createdAt: Date };

// The order number drives every "random" choice, so results are repeatable.
export function fulfilmentFor(order: OrderSeed, now = new Date()): { payment: Payment; delivery: Delivery | null } {
  const bytes = createHash('sha256').update(order.number).digest();
  const after = (date: Date, days: number) => new Date(date.getTime() + days * DAY);
  // For things that already happened: a very recent order can't have been
  // shipped or delivered in the future.
  const past = (date: Date, days: number) => new Date(Math.min(after(date, days).getTime(), now.getTime()));
  const method = METHODS[bytes[0]! % METHODS.length]!;
  const status =
    order.status === 'pending' ? 'pending'
    : order.status === 'cancelled' ? 'failed'
    : order.status === 'refunded' ? 'refunded'
    : 'paid';

  const payment: Payment = {
    method,
    status,
    amountCents: order.totalCents,
    installments: method === 'credit_card' ? 1 + (bytes[1]! % 6) : 1,
    paidAt: status === 'paid' || status === 'refunded' ? order.createdAt : null,
  };

  if (order.status === 'pending' || order.status === 'cancelled') return { payment, delivery: null };

  const arrived = order.status === 'delivered' || order.status === 'refunded';
  const shippedAt = order.status === 'paid' ? null : past(order.createdAt, 1 + (bytes[2]! % 3));
  const deliveredAt = arrived ? past(shippedAt!, 1 + (bytes[3]! % 6)) : null;

  return {
    payment,
    delivery: {
      carrier: CARRIERS[bytes[4]! % CARRIERS.length]!,
      trackingCode: `BR${bytes.toString('hex', 5, 11).toUpperCase()}`,
      status: arrived ? 'delivered'
        : order.status === 'paid' ? 'preparing'
        : bytes[11]! % 4 === 0 ? 'out_for_delivery' : 'in_transit',
      shippedAt,
      // Open deliveries are expected soon; finished ones, around when they were.
      estimatedAt: arrived ? after(order.createdAt, 8) : after(now, 1 + (bytes[12]! % 7)),
      deliveredAt,
    },
  };
}

export async function backfillFulfilment(prisma: PrismaClient): Promise<{ payments: number; deliveries: number }> {
  const orders = await prisma.order.findMany({
    where: { OR: [{ payment: null }, { delivery: null }] },
    select: { id: true, number: true, status: true, totalCents: true, createdAt: true },
  });
  const rows = orders.map((order) => ({ orderId: order.id, ...fulfilmentFor(order) }));
  const payments = rows.map((row) => ({ orderId: row.orderId, ...row.payment }));
  const deliveries = rows.flatMap((row) => (row.delivery ? [{ orderId: row.orderId, ...row.delivery }] : []));

  const total = { payments: 0, deliveries: 0 };
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const slice = <T>(list: T[]) => list.slice(i, i + BATCH_SIZE);
    total.payments += (await prisma.payment.createMany({ data: slice(payments), skipDuplicates: true })).count;
    total.deliveries += (await prisma.delivery.createMany({ data: slice(deliveries), skipDuplicates: true })).count;
  }
  return total;
}
