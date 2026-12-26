import { storeToRefs } from 'pinia';
import { useDataExplorerStore } from '../stores/dataExplorerStore.ts';

export function useDataExplorer() {
  const store = useDataExplorerStore();
  const { entity, items, isLoading, errorMessage, canGoPrevious, canGoNext, pageNumber } = storeToRefs(store);

  return {
    entity,
    items,
    isLoading,
    errorMessage,
    canGoPrevious,
    canGoNext,
    pageNumber,
    selectEntity: store.selectEntity,
    goNext: store.goNext,
    goPrevious: store.goPrevious,
    fetchPage: store.fetchPage,
  };
}
