<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { Customer } from '../../types/data.ts';
import { useFormatters } from '../../composables/useFormatters.ts';

defineProps<{ rows: Customer[] }>();

const { t } = useI18n();
const { date } = useFormatters();
</script>

<template>
  <table class="w-full border-collapse text-sm">
    <thead class="sticky top-0 bg-surface">
      <tr class="border-b border-border text-left text-xs font-medium uppercase tracking-wide text-ink-muted">
        <th class="px-3 py-2.5">{{ t('data.colName') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colEmail') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colPhone') }}</th>
        <th class="px-3 py-2.5 text-right">{{ t('data.colOrders') }}</th>
        <th class="px-3 py-2.5 text-right">{{ t('data.colCustomerSince') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="customer in rows" :key="customer.id" class="border-b border-border/60 hover:bg-surface-sunken/50">
        <td class="px-3 py-2.5 font-medium text-ink">{{ customer.name }}</td>
        <td class="px-3 py-2.5 text-ink-secondary">{{ customer.email }}</td>
        <td class="px-3 py-2.5 font-mono text-xs text-ink-muted">{{ customer.phone ?? '—' }}</td>
        <td class="px-3 py-2.5 text-right tabular-nums text-ink">{{ customer.orderCount }}</td>
        <td class="px-3 py-2.5 text-right tabular-nums text-ink-muted">{{ date(customer.createdAt) }}</td>
      </tr>
    </tbody>
  </table>
</template>
