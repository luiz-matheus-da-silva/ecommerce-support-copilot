<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import type { DataEntity, Customer, Order, Product } from '../types/data.ts';
import { useDataExplorer } from '../composables/useDataExplorer.ts';
import { STATUS_TONE_CLASSES } from '../utils/statusTone.ts';

const { t, locale } = useI18n();
const { entity, items, isLoading, errorMessage, canGoPrevious, canGoNext, pageNumber, selectEntity, goNext, goPrevious, fetchPage } =
  useDataExplorer();

const TABS = computed<{ id: DataEntity; label: string }[]>(() => [
  { id: 'orders', label: t('data.tabOrders') },
  { id: 'customers', label: t('data.tabCustomers') },
  { id: 'products', label: t('data.tabProducts') },
]);

onMounted(() => {
  if (items.value.length === 0) fetchPage(null);
});

const products = computed(() => items.value as Product[]);
const customers = computed(() => items.value as Customer[]);
const orders = computed(() => items.value as Order[]);

// Store's base currency stays BRL regardless of UI language — the catalog
// is Brazilian data (same way amazon.de shows EUR even read in English) —
// only the locale's formatting rules (symbol position, decimal separator)
// follow the language switcher.
function money(cents: number) {
  return new Intl.NumberFormat(locale.value, { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

function date(iso: string) {
  return new Intl.DateTimeFormat(locale.value, { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(iso));
}
</script>

<template>
  <div
    class="mx-auto flex w-full max-w-3xl flex-1 flex-col overflow-hidden bg-surface sm:my-8 sm:h-[640px] sm:flex-none sm:rounded-[20px] sm:shadow-[0_0_0_1px_var(--color-border),0_8px_24px_-8px_rgba(33,29,24,0.18)]"
  >
    <header class="flex items-center justify-between gap-3 bg-accent px-5 py-4 text-accent-ink">
      <div>
        <h1 class="text-[15px] font-semibold leading-tight">{{ t('data.title') }}</h1>
        <p class="text-xs text-accent-ink/70">{{ t('data.subtitle') }}</p>
      </div>
      <div class="flex gap-1 rounded-full bg-white/15 p-1">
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

      <table v-else class="w-full border-collapse text-sm">
        <thead class="sticky top-0 bg-surface">
          <tr class="border-b border-border text-left text-xs font-medium uppercase tracking-wide text-ink-muted">
            <template v-if="entity === 'orders'">
              <th class="px-4 py-2.5">{{ t('data.colOrder') }}</th>
              <th class="px-4 py-2.5">{{ t('data.colCustomer') }}</th>
              <th class="px-4 py-2.5">{{ t('data.colStatus') }}</th>
              <th class="px-4 py-2.5 text-right">{{ t('data.colItems') }}</th>
              <th class="px-4 py-2.5 text-right">{{ t('data.colTotal') }}</th>
              <th class="px-4 py-2.5 text-right">{{ t('data.colCreatedAt') }}</th>
            </template>
            <template v-else-if="entity === 'customers'">
              <th class="px-4 py-2.5">{{ t('data.colName') }}</th>
              <th class="px-4 py-2.5">{{ t('data.colEmail') }}</th>
              <th class="px-4 py-2.5">{{ t('data.colPhone') }}</th>
              <th class="px-4 py-2.5 text-right">{{ t('data.colCustomerSince') }}</th>
            </template>
            <template v-else>
              <th class="px-4 py-2.5">{{ t('data.colSku') }}</th>
              <th class="px-4 py-2.5">{{ t('data.colName') }}</th>
              <th class="px-4 py-2.5">{{ t('data.colCategory') }}</th>
              <th class="px-4 py-2.5 text-right">{{ t('data.colPrice') }}</th>
              <th class="px-4 py-2.5 text-right">{{ t('data.colStock') }}</th>
            </template>
          </tr>
        </thead>

        <tbody v-if="entity === 'orders'">
          <tr v-for="order in orders" :key="order.id" class="border-b border-border/60 hover:bg-surface-sunken/50">
            <td class="px-4 py-2.5">
              <code class="rounded-md bg-surface-sunken px-1.5 py-0.5 font-mono text-xs font-medium text-ink-secondary">{{
                order.number
              }}</code>
            </td>
            <td class="px-4 py-2.5 text-ink-secondary">{{ order.customerName }}</td>
            <td class="px-4 py-2.5">
              <span class="inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium" :class="STATUS_TONE_CLASSES[order.status]">{{
                t(`status.${order.status}`)
              }}</span>
            </td>
            <td class="px-4 py-2.5 text-right tabular-nums text-ink-muted">{{ order.items.length }}</td>
            <td class="px-4 py-2.5 text-right font-medium tabular-nums text-ink">{{ money(order.totalCents) }}</td>
            <td class="px-4 py-2.5 text-right tabular-nums text-ink-muted">{{ date(order.createdAt) }}</td>
          </tr>
        </tbody>

        <tbody v-else-if="entity === 'customers'">
          <tr v-for="customer in customers" :key="customer.id" class="border-b border-border/60 hover:bg-surface-sunken/50">
            <td class="px-4 py-2.5 font-medium text-ink">{{ customer.name }}</td>
            <td class="px-4 py-2.5 text-ink-secondary">{{ customer.email }}</td>
            <td class="px-4 py-2.5 font-mono text-xs text-ink-muted">{{ customer.phone ?? '—' }}</td>
            <td class="px-4 py-2.5 text-right tabular-nums text-ink-muted">{{ date(customer.createdAt) }}</td>
          </tr>
        </tbody>

        <tbody v-else>
          <tr v-for="product in products" :key="product.id" class="border-b border-border/60 hover:bg-surface-sunken/50">
            <td class="px-4 py-2.5">
              <code class="rounded-md bg-surface-sunken px-1.5 py-0.5 font-mono text-xs font-medium text-ink-secondary">{{
                product.sku
              }}</code>
            </td>
            <td class="px-4 py-2.5 font-medium text-ink">{{ product.name }}</td>
            <td class="px-4 py-2.5">
              <span class="inline-flex items-center rounded-full bg-surface-sunken px-2 py-0.5 text-xs text-ink-secondary">{{
                product.category
              }}</span>
            </td>
            <td class="px-4 py-2.5 text-right tabular-nums text-ink">{{ money(product.priceCents) }}</td>
            <td
              class="px-4 py-2.5 text-right tabular-nums"
              :class="product.stock <= 5 ? 'font-medium text-status-cancelled' : 'text-ink-muted'"
            >
              {{ product.stock }}
            </td>
          </tr>
        </tbody>
      </table>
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
