import type { OrderRepositoryPort } from '../../ports/OrderRepositoryPort.ts';
import type { ChatState } from '../graph.ts';

// Nó 100% determinístico: nenhuma chamada a LLM aqui. Decidir "o pedido existe?"
// é regra de negócio/consulta a dado real, não algo que devemos confiar à IA
// (ela já fez a parte dela, que é entender a pergunta e extrair o orderNumber).
export function createOrderStatusNode(orderRepository: OrderRepositoryPort) {
  return async (state: ChatState): Promise<Partial<ChatState>> => {
    console.log('📦 Consultando status do pedido...');

    if (!state.orderNumber) {
      return {
        actionSuccess: false,
        actionError: 'Número do pedido não informado',
      };
    }

    try {
      const order = await orderRepository.findByNumber(state.orderNumber);

      if (!order) {
        console.log(`⚠️  Pedido não encontrado: ${state.orderNumber}`);
        return {
          actionSuccess: false,
          actionError: `Pedido ${state.orderNumber} não encontrado`,
        };
      }

      console.log(`✅ Pedido encontrado: ${order.number} (${order.status})`);
      return {
        actionSuccess: true,
        orderData: order,
      };
    } catch (error) {
      console.error('❌ Erro no nó orderStatus:', error);
      return {
        actionSuccess: false,
        actionError: error instanceof Error ? error.message : 'Falha ao consultar pedido',
      };
    }
  };
}
