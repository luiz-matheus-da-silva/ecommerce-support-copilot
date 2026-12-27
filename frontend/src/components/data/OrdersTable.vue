<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import type { Order } from '../../types/data.ts';
import { useFormatters } from '../../composables/useFormatters.ts';
import Badge from './Badge.vue';

defineProps<{ rows: Order[] }>();

const { t } = useI18n();
const { money, date } = useFormatters();

// Which order has its details open.
const open = ref<string | null>(null);
const toggle = (id: string) => (open.value = open.value === id ? null : id);

const PAYMENT_TONES = { pending: 'pending', paid: 'paid', failed: 'cancelled', refunded: 'refunded' } as const;
const DELIVERY_TONES = { preparing: 'pending', in_transit: 'shipped', out_for_delivery: 'shipped', delivered: 'delivered' } as const;
const RETURN_TONES = { pending: 'pending', approved: 'delivered', rejected: 'cancelled' } as const;
</script>

<template>
  <table class="w-full border-collapse text-sm">
    <thead class="sticky top-0 bg-surface">
      <tr class="border-b border-border text-left text-xs font-medium uppercase tracking-wide text-ink-muted">
        <th class="px-3 py-2.5">{{ t('data.colOrder') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colCustomer') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colStatus') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colPayment') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colDelivery') }}</th>
        <th class="px-3 py-2.5">{{ t('data.colReturn') }}</th>
        <th class="px-3 py-2.5 text-right">{{ t('data.colTotal') }}</th>
        <th class="px-3 py-2.5 text-right">{{ t('data.colCreatedAt') }}</th>
      </tr>
    </thead>
    <tbody>
      <template v-for="order in rows" :key="order.id">
        <tr class="border-b border-border/60 hover:bg-surface-sunken/50">
          <td class="px-3 py-2.5">
            <button
              type="button"
              class="flex cursor-pointer items-center gap-1.5"
              :aria-expanded="open === order.id"
              :aria-label="t('data.details', { order: order.number })"
              @click="toggle(order.id)"
            >
              <span aria-hidden="true" class="w-3 text-ink-muted">{{ open === order.id ? '▾' : '▸' }}</span>
              <code class="whitespace-nowrap rounded-md bg-surface-sunken px-1.5 py-0.5 font-mono text-xs font-medium text-ink-secondary">{{ order.number }}</code>
            </button>
          </td>
          <td class="px-3 py-2.5 text-ink-secondary">{{ order.customerName }}</td>
          <td class="px-3 py-2.5"><Badge :tone="order.status">{{ t(`status.${order.status}`) }}</Badge></td>
          <td class="px-3 py-2.5">
            <Badge v-if="order.payment" :tone="PAYMENT_TONES[order.payment.status]">{{ t(`paymentStatus.${order.payment.status}`) }}</Badge>
            <span v-else class="text-ink-muted">—</span>
          </td>
          <td class="px-3 py-2.5">
            <Badge v-if="order.delivery" :tone="DELIVERY_TONES[order.delivery.status]">{{ t(`deliveryStatus.${order.delivery.status}`) }}</Badge>
            <span v-else class="text-ink-muted">—</span>
          </td>
          <td class="px-3 py-2.5">
            <Badge v-if="order.returnStatus" :tone="RETURN_TONES[order.returnStatus]">{{ t(`reviewStatus.${order.returnStatus}`) }}</Badge>
            <span v-else class="text-ink-muted">—</span>
          </td>
          <td class="whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums text-ink">{{ money(order.totalCents) }}</td>
          <td class="px-3 py-2.5 text-right tabular-nums text-ink-muted">{{ date(order.createdAt) }}</td>
        </tr>
        <tr v-if="open === order.id" class="border-b border-border/60 bg-surface-sunken/40">
          <td colspan="8" class="px-4 py-3">
            <div class="grid gap-4 text-xs text-ink-secondary sm:grid-cols-3">
              <div>
                <p class="mb-1 font-semibold text-ink">{{ t('data.colItems') }}</p>
                <p v-for="item in order.items" :key="item.productId">
                  {{ item.quantity }} × {{ item.productName }} · {{ money(item.unitPriceCents) }}
                </p>
              </div>
              <div>
                <p class="mb-1 font-semibold text-ink">{{ t('data.colPayment') }}</p>
                <template v-if="order.payment">
                  <p>{{ t(`paymentMethod.${order.payment.method}`) }} · {{ order.payment.installments }}×</p>
                  <p>{{ money(order.payment.amountCents) }}</p>
                  <p>{{ t('data.paidAt') }}: {{ date(order.payment.paidAt) }}</p>
                </template>
                <p v-else>—</p>
              </div>
              <div>
                <p class="mb-1 font-semibold text-ink">{{ t('data.colDelivery') }}</p>
                <template v-if="order.delivery">
                  <p>{{ order.delivery.carrier }} · <span class="font-mono">{{ order.delivery.trackingCode }}</span></p>
                  <p>{{ t('data.shippedAt') }}: {{ date(order.delivery.shippedAt) }}</p>
                  <p>{{ t('data.estimatedAt') }}: {{ date(order.delivery.estimatedAt) }}</p>
                  <p>{{ t('data.deliveredAt') }}: {{ date(order.delivery.deliveredAt) }}</p>
                </template>
                <p v-else>—</p>
              </div>
            </div>
          </td>
        </tr>
      </template>
    </tbody>
  </table>
</template>
