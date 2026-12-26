<script setup lang="ts">
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<template>
  <div class="flex items-center gap-2">
    <div class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent" aria-hidden="true">
      <svg viewBox="0 0 20 20" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="M3 6.5 10 3l7 3.5v7L10 17 3 13.5v-7Z" stroke-linejoin="round" />
        <path d="M3 6.5 10 10l7-3.5M10 10v7" stroke-linejoin="round" />
      </svg>
    </div>
    <div class="flex items-center gap-2 rounded-2xl rounded-bl-md border border-border bg-surface px-3.5 py-2.5">
      <span class="text-sm text-ink-secondary">{{ t('chat.typing') }}</span>
      <span class="flex gap-0.5" role="status" :aria-label="t('chat.typing')">
        <span class="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.3s]" />
        <span class="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted [animation-delay:-0.15s]" />
        <span class="h-1.5 w-1.5 animate-bounce rounded-full bg-ink-muted" />
      </span>
    </div>
  </div>
</template>
