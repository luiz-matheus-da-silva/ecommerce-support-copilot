import type { PrismaClient } from '@prisma/client';
import type { OrderLookupPort } from '../../../application/features/chat/ports/OrderLookupPort.ts';
import type { OrderListing, OrderListingPort } from '../../../application/features/orders/ports/OrderListingPort.ts';
import type { Page, PaginationParams } from '../../../application/shared/Page.ts';
import type { Delivery, Payment } from '../../../domain/entities/Fulfilment.ts';
import type { ReturnRequest } from '../../../domain/entities/ReturnRequest.ts';
import type { Order } from '../../../domain/entities/Order.ts';
import { isOrderStatus } from '../../../domain/value-objects/OrderStatus.ts';

// Same Prisma -> domain mapping used by `findByNumber`, extracted here
// because `listPaginated` needs it too (DRY within the adapter itself).
function toDomainOrder(order: {
  id: string;
  number: string;
  status: string;
  customerId: string;
  customer: { name: string };
  totalCents: number;
  createdAt: Date;
  items: { productId: string; productName: string; quantity: number; unitPriceCents: number }[];
}): Order {
  return {
    id: order.id,
    number: order.number,
    status: isOrderStatus(order.status) ? order.status : 'pending',
    customerId: order.customerId,
    customerName: order.customer.name,
    totalCents: order.totalCents,
    createdAt: order.createdAt,
    items: order.items.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      unitPriceCents: item.unitPriceCents,
    })),
  };
}

// Concrete adapter implementing BOTH order-related ports: it is the ONLY
// class in the project that knows Prisma is behind the order query —
// everything that depends on OrderLookupPort (the get_order_status tool) or
// OrderListingPort (ListOrdersUseCase) has no idea it's Postgres underneath.
export class PrismaOrderRepository implements OrderLookupPort, OrderListingPort {
  private readonly prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  async findByNumber(orderNumber: string): Promise<Order | null> {
    const order = await this.prisma.order.findUnique({
      // Models don't always keep the capital letters.
      where: { number: orderNumber.toUpperCase() },
      include: { customer: true, items: true },
    });

    if (!order) return null;

    return toDomainOrder(order);
  }

  async listPaginated({ cursor, limit }: PaginationParams): Promise<Page<OrderListing>> {
    const rows = await this.prisma.order.findMany({
      take: limit + 1,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      include: { customer: true, items: true, payment: true, delivery: true, returnRequest: true },
    });

    const hasMore = rows.length > limit;
    const items = hasMore ? rows.slice(0, limit) : rows;

    return {
      items: items.map(({ payment, delivery, returnRequest, ...order }) => ({
        ...toDomainOrder(order),
        // The route's schema drops the columns that are not part of the listing.
        payment: payment as Payment | null,
        delivery: delivery as Delivery | null,
        returnStatus: (returnRequest?.status ?? null) as ReturnRequest['status'] | null,
      })),
      nextCursor: hasMore ? items[items.length - 1]!.id : null,
    };
  }
}
