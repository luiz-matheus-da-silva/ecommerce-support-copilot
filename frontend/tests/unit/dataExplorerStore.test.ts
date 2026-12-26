import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

// `vi.hoisted` is required here: vi.mock() itself is hoisted above every
// other statement in the file, so a plain `const mockList = vi.fn()`
// declared below it would not exist yet when the factory runs.
const { mockList } = vi.hoisted(() => ({ mockList: vi.fn() }));

vi.mock('../../src/services/dataApiService.ts', () => ({
  HttpDataApiService: class {
    list = mockList;
  },
}));

const { useDataExplorerStore } = await import('../../src/stores/dataExplorerStore.ts');

function page(items: unknown[], nextCursor: string | null) {
  return { items, nextCursor };
}

describe('dataExplorerStore pagination', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    mockList.mockReset();
  });

  it('starts on page 1 with "Previous" disabled', () => {
    const store = useDataExplorerStore();
    expect(store.pageNumber).toBe(1);
    expect(store.canGoPrevious).toBe(false);
  });

  it('advances the page and flips canGoNext off once nextCursor is null', async () => {
    mockList
      .mockResolvedValueOnce(page([{ id: '1' }], 'cursor-a'))
      .mockResolvedValueOnce(page([{ id: '2' }], null));

    const store = useDataExplorerStore();
    await store.fetchPage(null);
    expect(store.canGoNext).toBe(true);

    await store.goNext();
    expect(store.pageNumber).toBe(2);
    expect(store.canGoPrevious).toBe(true);
    expect(store.canGoNext).toBe(false);
    expect(mockList).toHaveBeenNthCalledWith(2, 'orders', 'cursor-a', 15);
  });

  it('goPrevious re-fetches the earlier page using ITS original cursor, not the current one', async () => {
    mockList
      .mockResolvedValueOnce(page([{ id: '1' }], 'cursor-a')) // page 1
      .mockResolvedValueOnce(page([{ id: '2' }], 'cursor-b')) // page 2
      .mockResolvedValueOnce(page([{ id: '1' }], 'cursor-a')); // back to page 1

    const store = useDataExplorerStore();
    await store.fetchPage(null);
    await store.goNext();
    await store.goPrevious();

    expect(store.pageNumber).toBe(1);
    expect(store.canGoPrevious).toBe(false);
    expect(mockList).toHaveBeenNthCalledWith(3, 'orders', null, 15);
  });

  it('switching entity resets back to page 1', async () => {
    mockList.mockResolvedValue(page([], null));

    const store = useDataExplorerStore();
    await store.selectEntity('products');

    expect(store.entity).toBe('products');
    expect(store.pageNumber).toBe(1);
    expect(mockList).toHaveBeenCalledWith('products', null, 15);
  });

  it('surfaces a failed fetch as errorMessage instead of throwing', async () => {
    mockList.mockRejectedValueOnce(new Error('network down'));

    const store = useDataExplorerStore();
    await store.fetchPage(null);

    expect(store.errorMessage).toBe('network down');
    expect(store.isLoading).toBe(false);
  });
});
