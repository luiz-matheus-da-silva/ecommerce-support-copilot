import { storeToRefs } from 'pinia';
import { useChatStore } from '../stores/chatStore.ts';

// Composable: the "bridge" between Vue components and the store. Components
// never import the store directly — only this composable. If Pinia gets
// swapped for another state solution later, only this file changes.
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
