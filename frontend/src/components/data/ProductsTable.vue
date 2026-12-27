<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { Product } from '../../types/data.ts';
import { useFormatters } from '../../composables/useFormatters.ts';

defineProps<{ rows: Product[] }>();

const { t } = useI18n();
const { money } = useFormatters();
</script>

<template>
  <table class="w-full border-collapse text-sm">
    <thead class="sticky top-0 bg-surface">
      <tr class="border-b border-border text-left text-xs font-medium uppercase tracking-wide text-ink-muted">
        <th class="px-3 py-2.5">{{ t('data.colSku') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colName') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colCategory') }}</th>
        <th class="px-3 py-2.5 text-right">{{ t('data.colPrice') }}</th>
        <th class="px-3 py-2.5 text-right">{{ t('data.colStock') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="product in rows" :key="product.id" class="border-b border-border/60 hover:bg-surface-sunken/50">
        <td class="px-3 py-2.5"><code class="whitespace-nowrap rounded-md bg-surface-sunken px-1.5 py-0.5 font-mono text-xs font-medium text-ink-secondary">{{ product.sku }}</code></td>
        <td class="px-3 py-2.5">
          <p class="font-medium text-ink">{{ product.name }}</p>
          <p class="line-clamp-2 max-w-md text-xs text-ink-muted" :title="product.description">{{ product.description }}</p>
        </td>
        <td class="px-3 py-2.5">
          <span class="inline-flex items-center rounded-full bg-surface-sunken px-2 py-0.5 text-xs text-ink-secondary">{{ product.category }}</span>
        </td>
        <td class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-ink">{{ money(product.priceCents) }}</td>
        <td class="px-3 py-2.5 text-right tabular-nums" :class="product.stock <= 5 ? 'font-medium text-status-cancelled' : 'text-ink-muted'">
          {{ product.stock }}
        </td>
      </tr>
    </tbody>
  </table>
</template>
