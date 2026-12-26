<script setup lang="ts">
import type { Token } from '../utils/formatReply.ts';
import { STATUS_TONE_CLASSES } from '../utils/statusTone.ts';

defineProps<{ tokens: Token[] }>();
</script>

<template>
  <template v-for="(token, i) in tokens" :key="i">
    <code
      v-if="token.kind === 'code'"
      class="rounded-md bg-surface-sunken px-1.5 py-0.5 font-mono text-[0.85em] font-medium tracking-tight text-ink-secondary"
      >{{ token.value }}</code
    >
    <!-- The model's own word is kept: translating it here would mix languages. -->
    <span
      v-else-if="token.kind === 'status'"
      class="inline-flex items-center rounded-full px-2 py-0.5 text-[0.85em] font-medium"
      :class="STATUS_TONE_CLASSES[token.tone]"
      >{{ token.value }}</span
    >
    <strong v-else-if="token.bold" class="font-semibold">{{ token.value }}</strong>
    <template v-else>{{ token.value }}</template>
  </template>
</template>
