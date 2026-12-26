import { storeToRefs } from 'pinia';
import { useChatStore } from '../stores/chatStore.ts';

// Composable: a "ponte" entre componentes Vue e a store. Os componentes nunca
// importam a store diretamente — só este composable. Se amanhã trocarmos Pinia
// por outra solução de estado, só este arquivo muda.
export function useChat() {
  const store = useChatStore();
  const { messages, isLoading, errorMessage } = storeToRefs(store);

  return {
    messages,
    isLoading,
    errorMessage,
    send: store.send,
  };
}
