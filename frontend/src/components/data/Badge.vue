<script setup lang="ts">
import type { OrderStatus } from '../../types/data.ts';
import { STATUS_TONE_CLASSES } from '../../utils/statusTone.ts';

defineProps<{ tone: OrderStatus }>();
</script>

<template>
  <span class="inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium" :class="STATUS_TONE_CLASSES[tone]">
    <slot />
  </span>
</template>
