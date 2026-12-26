<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();
const props = defineProps<{ disabled: boolean }>();
const emit = defineEmits<{ send: [text: string] }>();

const text = ref('');

function submit() {
  const trimmed = text.value.trim();
  if (!trimmed || props.disabled) return;
  emit('send', trimmed);
  text.value = '';
}
</script>

<template>
  <form class="flex items-center gap-2 border-t border-border bg-surface p-3" @submit.prevent="submit">
    <input
      v-model="text"
      type="text"
      maxlength="1000"
      :placeholder="t('chat.placeholder')"
      :aria-label="t('chat.ariaMessage')"
      class="h-11 flex-1 rounded-xl bg-surface-sunken px-4 text-sm text-ink placeholder:text-ink-muted outline-none transition-shadow focus:ring-2 focus:ring-accent/40"
      :disabled="disabled"
    />
    <button
      type="submit"
      :aria-label="t('chat.ariaSend')"
      class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-ink transition-all duration-150 ease-out hover:brightness-110 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:brightness-100"
      :disabled="disabled || !text.trim()"
    >
      <svg viewBox="0 0 20 20" class="h-[18px] w-[18px]" fill="none" stroke="currentColor" stroke-width="1.8">
        <path d="M3 10h13M10 4l6 6-6 6" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
    </button>
  </form>
</template>
