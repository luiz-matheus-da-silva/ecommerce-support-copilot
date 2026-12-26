<script setup lang="ts">
import LiaAvatar from './LiaAvatar.vue';
import { computed, nextTick, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useChat } from '../composables/useChat.ts';
import MessageBubble from './MessageBubble.vue';
import MessageComposer from './MessageComposer.vue';
import TypingIndicator from './TypingIndicator.vue';

const { t } = useI18n();
const { messages, isLoading, errorMessage, send } = useChat();
const scrollArea = ref<HTMLDivElement | null>(null);

const suggestions = computed(() => [t('chat.suggestion1'), t('chat.suggestion2')]);

watch([messages, isLoading], async () => {
  await nextTick();
  scrollArea.value?.scrollTo({ top: scrollArea.value.scrollHeight, behavior: 'smooth' });
});
</script>

<template>
  <div
    class="mx-auto flex w-full max-w-md flex-1 flex-col overflow-hidden bg-surface sm:my-8 sm:h-[640px] sm:flex-none sm:rounded-[20px] sm:shadow-[0_0_0_1px_var(--color-border),0_8px_24px_-8px_rgba(33,29,24,0.18)]"
  >
    <header class="flex items-center gap-3 bg-accent px-5 py-4 text-accent-ink">
      <LiaAvatar size="h-11 w-11" />
      <div>
        <h1 class="text-[15px] font-semibold leading-tight">{{ t('chat.title') }}</h1>
        <p class="flex items-center gap-1.5 text-xs text-accent-ink/70">
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-300" aria-hidden="true" />
          {{ t('chat.subtitle') }}
        </p>
      </div>
    </header>

    <div ref="scrollArea" class="flex-1 space-y-4 overflow-y-auto px-4 py-5">
      <div v-if="messages.length === 0" class="flex h-full flex-col items-center justify-center gap-4 px-4 text-center">
        <LiaAvatar size="h-24 w-24" />
        <div class="space-y-1">
          <p class="text-sm font-medium text-ink">{{ t('chat.emptyTitle') }}</p>
          <p class="text-sm text-ink-muted">{{ t('chat.emptyHint') }}</p>
        </div>
        <div class="flex flex-col gap-2 pt-1">
          <button
            v-for="suggestion in suggestions"
            :key="suggestion"
            type="button"
            class="rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-ink-secondary transition-colors duration-150 hover:border-accent/40 hover:bg-accent-soft hover:text-accent"
            @click="send(suggestion)"
          >
            {{ suggestion }}
          </button>
        </div>
      </div>

      <TransitionGroup
        tag="div"
        class="space-y-4"
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0 translate-y-1.5"
      >
        <MessageBubble v-for="message in messages" :key="message.id" :message="message" />
        <TypingIndicator v-if="isLoading" key="typing" />
      </TransitionGroup>

      <p v-if="errorMessage" class="rounded-lg bg-status-cancelled-bg px-3 py-2 text-center text-xs font-medium text-status-cancelled">
        {{ errorMessage }}
      </p>
    </div>

    <MessageComposer :disabled="isLoading" @send="send" />
  </div>
</template>
