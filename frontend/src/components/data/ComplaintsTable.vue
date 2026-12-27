<script setup lang="ts">
import { useI18n } from 'vue-i18n';
import type { Complaint } from '../../types/data.ts';
import { useFormatters } from '../../composables/useFormatters.ts';
import Badge from './Badge.vue';

defineProps<{ rows: Complaint[] }>();

const { t } = useI18n();
const { date } = useFormatters();

const TONES = { pending: 'pending', accepted: 'delivered', dismissed: 'refunded' } as const;
</script>

<template>
  <table class="w-full border-collapse text-sm">
    <thead class="sticky top-0 bg-surface">
      <tr class="border-b border-border text-left text-xs font-medium uppercase tracking-wide text-ink-muted">
        <th class="px-3 py-2.5">{{ t('data.colCategory') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colMessage') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colOrder') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colStatus') }}</th>
        <th class="px-3 py-2.5 text-right">{{ t('data.colRequestedAt') }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="complaint in rows" :key="complaint.id" class="border-b border-border/60 hover:bg-surface-sunken/50">
        <td class="px-3 py-2.5 font-medium text-ink">{{ t(`complaintCategory.${complaint.category}`) }}</td>
        <td class="max-w-sm px-3 py-2.5 text-ink-secondary">{{ complaint.message }}</td>
        <td class="px-3 py-2.5">
          <code v-if="complaint.orderNumber" class="whitespace-nowrap rounded-md bg-surface-sunken px-1.5 py-0.5 font-mono text-xs font-medium text-ink-secondary">{{ complaint.orderNumber }}</code>
          <span v-else class="text-ink-muted">—</span>
        </td>
        <td class="px-3 py-2.5"><Badge :tone="TONES[complaint.status]">{{ t(`complaintStatus.${complaint.status}`) }}</Badge></td>
        <td class="px-3 py-2.5 text-right tabular-nums text-ink-muted">{{ date(complaint.createdAt) }}</td>
      </tr>
    </tbody>
  </table>
</template>
