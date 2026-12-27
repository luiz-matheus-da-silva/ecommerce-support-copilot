<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { ReturnRequest } from '../../types/data.ts';
import { useFormatters } from '../../composables/useFormatters.ts';
import Badge from './Badge.vue';

defineProps<{ rows: ReturnRequest[] }>();

const { t } = useI18n();
const { money, date } = useFormatters();

const TONES = { pending: 'pending', approved: 'delivered', rejected: 'cancelled' } as const;
</script>

<template>
  <table class="w-full border-collapse text-sm">
    <thead class="sticky top-0 bg-surface">
      <tr class="border-b border-border text-left text-xs font-medium uppercase tracking-wide text-ink-muted">
        <th class="px-3 py-2.5">{{ t('data.colOrder') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colReason') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colStatus') }}</th>
        <th class="px-3 py-2.5 text-right">{{ t('data.colTotal') }}</th>
        <th class="px-3 py-2.5 text-right">{{ t('data.colRequestedAt') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="request in rows" :key="request.id" class="border-b border-border/60 hover:bg-surface-sunken/50">
        <td class="px-3 py-2.5"><code class="whitespace-nowrap rounded-md bg-surface-sunken px-1.5 py-0.5 font-mono text-xs font-medium text-ink-secondary">{{ request.orderNumber }}</code></td>
        <td class="max-w-sm px-3 py-2.5 text-ink-secondary">{{ request.reason }}</td>
        <td class="px-3 py-2.5"><Badge :tone="TONES[request.status]">{{ t(`reviewStatus.${request.status}`) }}</Badge></td>
        <td class="whitespace-nowrap px-3 py-2.5 text-right tabular-nums text-ink">{{ money(request.orderTotalCents) }}</td>
        <td class="px-3 py-2.5 text-right tabular-nums text-ink-muted">{{ date(request.createdAt) }}</td>
      </tr>
    </tbody>
  </table>
</template>
