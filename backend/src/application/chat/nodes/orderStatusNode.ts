import type { OrderRepositoryPort } from '../../ports/OrderRepositoryPort.ts';
import type { ChatState } from '../graph.ts';

// 100% deterministic node: no LLM call here. Deciding "does the order
// exist?" is a business rule/real data query, not something we should trust
// to the AI (it already did its part — understanding the question and
// extracting the orderNumber).
export function createOrderStatusNode(orderRepository: OrderRepositoryPort) {
  return async (state: ChatState): Promise<Partial<ChatState>> => {
    console.log('📦 Checking order status...');

    if (!state.orderNumber) {
      return {
        actionSuccess: false,
        actionError: 'Order number not provided',
      };
    }

    try {
      const order = await orderRepository.findByNumber(state.orderNumber);

      if (!order) {
        console.log(`⚠️  Order not found: ${state.orderNumber}`);
        return {
          actionSuccess: false,
          actionError: `Order ${state.orderNumber} not found`,
        };
      }

      console.log(`✅ Order found: ${order.number} (${order.status})`);
      return {
        actionSuccess: true,
        orderData: order,
      };
    } catch (error) {
      console.error('❌ Error in the orderStatus node:', error);
      return {
        actionSuccess: false,
        actionError: error instanceof Error ? error.message : 'Failed to check order',
      };
    }
  };
}
