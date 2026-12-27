import { defineStore } from 'pinia';
import type { DataEntity, DataRow } from '../types/data.ts';
import { HttpDataApiService, type DataApiPort } from '../services/dataApiService.ts';
import { i18n } from '../i18n/index.ts';

const dataApi: DataApiPort = new HttpDataApiService();

const LIMIT = 15;

export const useDataExplorerStore = defineStore('dataExplorer', {
  state: () => ({
    entity: 'orders' as DataEntity,
    items: [] as DataRow[],
    isLoading: false,
    errorMessage: null as string | null,
    nextCursor: null as string | null,
    // pageCursors[i] = the cursor used to fetch page i (pageCursors[0] is
    // always null, the first page). We don't cache previous pages' items:
    // "Previous" simply redoes the call with the right cursor — simple
    // enough for a data-review screen.
    pageCursors: [null] as (string | null)[],
    pageIndex: 0,
  }),

  getters: {
    canGoPrevious: (state) => state.pageIndex > 0,
    canGoNext: (state) => state.nextCursor !== null,
    pageNumber: (state) => state.pageIndex + 1,
  },

  actions: {
    async selectEntity(entity: DataEntity) {
      if (entity === this.entity) return;
      this.entity = entity;
      // Rows of one tab must never reach another tab's table.
      this.items = [];
      this.nextCursor = null;
      this.pageCursors = [null];
      this.pageIndex = 0;
      await this.fetchPage(null);
    },

    async fetchPage(cursor: string | null) {
      const requested = this.entity;
      this.isLoading = true;
      this.errorMessage = null;
      try {
        const page = await dataApi.list<DataRow>(this.entity, cursor, LIMIT);
        // A slow answer for a tab already left is ignored.
        if (requested !== this.entity) return;
        this.items = page.items;
        this.nextCursor = page.nextCursor;
      } catch (error) {
        if (requested !== this.entity) return;
        this.errorMessage = error instanceof Error ? error.message : i18n.global.t('errors.unexpected');
      } finally {
        if (requested === this.entity) this.isLoading = false;
      }
    },

    async goNext() {
      if (!this.nextCursor) return;
      const cursor = this.nextCursor;
      await this.fetchPage(cursor);
      this.pageCursors = [...this.pageCursors.slice(0, this.pageIndex + 1), cursor];
      this.pageIndex += 1;
    },

    async goPrevious() {
      if (this.pageIndex === 0) return;
      this.pageIndex -= 1;
      await this.fetchPage(this.pageCursors[this.pageIndex] ?? null);
    },
  },
});
