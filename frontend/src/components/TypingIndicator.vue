<script setup lang="ts">
import LiaAvatar from './LiaAvatar.vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
</script>

<template>
  <div class="flex items-center gap-2">
    <LiaAvatar size="h-8 w-8" />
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
