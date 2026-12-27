<script setup lang="ts">
import { computed, onMounted, type Component } from 'vue';
import { useI18n } from 'vue-i18n';
import type { DataEntity } from '../types/data.ts';
import { useDataExplorer } from '../composables/useDataExplorer.ts';
import OrdersTable from './data/OrdersTable.vue';
import CustomersTable from './data/CustomersTable.vue';
import ProductsTable from './data/ProductsTable.vue';
import ReturnsTable from './data/ReturnsTable.vue';
import ComplaintsTable from './data/ComplaintsTable.vue';

const { t } = useI18n();
const { entity, items, isLoading, errorMessage, canGoPrevious, canGoNext, pageNumber, selectEntity, goNext, goPrevious, fetchPage } =
  useDataExplorer();

const TABLES: Record<DataEntity, Component> = {
  orders: OrdersTable,
  returns: ReturnsTable,
  complaints: ComplaintsTable,
  customers: CustomersTable,
  products: ProductsTable,
};

const TABS = computed<{ id: DataEntity; label: string }[]>(() => [
  { id: 'orders', label: t('data.tabOrders') },
  { id: 'returns', label: t('data.tabReturns') },
  { id: 'complaints', label: t('data.tabComplaints') },
  { id: 'customers', label: t('data.tabCustomers') },
  { id: 'products', label: t('data.tabProducts') },
]);

onMounted(() => {
  if (items.value.length === 0) fetchPage(null);
});
</script>

<template>
  <div
    class="mx-auto flex w-full max-w-5xl flex-1 flex-col overflow-hidden bg-surface sm:my-8 sm:h-[640px] sm:flex-none sm:rounded-[20px] sm:shadow-[0_0_0_1px_var(--color-border),0_8px_24px_-8px_rgba(33,29,24,0.18)]"
  >
    <header class="flex flex-wrap items-center justify-between gap-3 bg-accent px-5 py-4 text-accent-ink">
      <div>
        <h1 class="text-[15px] font-semibold leading-tight">{{ t('data.title') }}</h1>
        <p class="text-xs text-accent-ink/70">{{ t('data.subtitle') }}</p>
      </div>
      <div class="flex flex-wrap gap-1 rounded-2xl bg-white/15 p-1">
        <button
          v-for="tab in TABS"
          :key="tab.id"
          type="button"
          class="rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150"
          :class="entity === tab.id ? 'bg-white text-accent' : 'text-accent-ink/80 hover:text-accent-ink'"
          @click="selectEntity(tab.id)"
        >
          {{ tab.label }}
        </button>
      </div>
    </header>

    <div class="flex-1 overflow-auto">
      <p v-if="errorMessage" class="m-4 rounded-lg bg-status-cancelled-bg px-3 py-2 text-center text-xs font-medium text-status-cancelled">
        {{ errorMessage }}
      </p>

      <div v-else-if="isLoading" class="space-y-2 p-4" role="status" :aria-label="t('data.loadingAria')">
        <div v-for="i in 6" :key="i" class="h-10 animate-pulse rounded-lg bg-surface-sunken" />
      </div>

      <div v-else-if="items.length === 0" class="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
        <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent" aria-hidden="true">
          <svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="1.6">
            <path d="M4 7h16M4 12h16M4 17h10" stroke-linecap="round" />
          </svg>
        </div>
        <p class="text-sm font-medium text-ink">{{ t('data.empty') }}</p>
      </div>

      <component :is="TABLES[entity]" v-else :key="entity" :rows="items" />
    </div>

    <footer class="flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3">
      <span class="font-mono text-xs text-ink-muted">{{ t('data.page', { n: pageNumber }) }}</span>
      <div class="flex gap-2">
        <button
          type="button"
          class="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors duration-150 hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
          :disabled="!canGoPrevious || isLoading"
          @click="goPrevious"
        >
          {{ t('data.previous') }}
        </button>
        <button
          type="button"
          class="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors duration-150 hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
          :disabled="!canGoNext || isLoading"
          @click="goNext"
        >
          {{ t('data.next') }}
        </button>
      </div>
    </footer>
  </div>
</template>
