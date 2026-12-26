import type { PrismaClient } from '@prisma/client';
import type { FulfilmentLookupPort } from '../../../application/features/chat/ports/FulfilmentLookupPort.ts';
import type { DeliveryStatus, Fulfilment, PaymentMethod, PaymentStatus } from '../../../domain/entities/Fulfilment.ts';

export class PrismaFulfilmentRepository implements FulfilmentLookupPort {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async findByOrderNumber(orderNumber: string): Promise<Fulfilment> {
    const order = await this.prisma.order.findUnique({
      where: { number: orderNumber },
      select: { payment: true, delivery: true },
    });
    const payment = order?.payment;
    const delivery = order?.delivery;

    return {
      payment: payment
        ? {
            method: payment.method as PaymentMethod,
            status: payment.status as PaymentStatus,
            amountCents: payment.amountCents,
            installments: payment.installments,
            paidAt: payment.paidAt,
          }
        : null,
      delivery: delivery
        ? {
            carrier: delivery.carrier,
            trackingCode: delivery.trackingCode,
            status: delivery.status as DeliveryStatus,
            shippedAt: delivery.shippedAt,
            estimatedAt: delivery.estimatedAt,
            deliveredAt: delivery.deliveredAt,
          }
        : null,
    };
  }
}
