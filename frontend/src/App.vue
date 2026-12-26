<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import ChatWindow from './components/ChatWindow.vue';
import DataExplorer from './components/DataExplorer.vue';
import { useAppLocale } from './composables/useAppLocale.ts';
import type { AppLocale } from './i18n/index.ts';

const { t } = useI18n();
const { locale, locales, setLocale } = useAppLocale();

const LOCALE_LABELS: Record<AppLocale, string> = {
  'pt-BR': 'PT-BR',
  'en-US': 'EN-US',
  es: 'ES',
};

const view = ref<'chat' | 'data'>('chat');
</script>

<template>
  <main class="flex min-h-screen flex-col bg-canvas sm:items-center sm:justify-center">
    <div class="mx-auto mt-4 flex shrink-0 flex-col items-center gap-2 sm:mt-0 sm:mb-4">
      <div class="flex w-fit gap-1 rounded-full border border-border bg-surface p-1" role="tablist">
        <button
          type="button"
          role="tab"
          :aria-selected="view === 'chat'"
          class="rounded-full px-4 py-1.5 text-xs font-medium transition-colors duration-150"
          :class="view === 'chat' ? 'bg-accent text-accent-ink' : 'text-ink-secondary hover:text-ink'"
          @click="view = 'chat'"
        >
          {{ t('app.tabChat') }}
        </button>
        <button
          type="button"
          role="tab"
          :aria-selected="view === 'data'"
          class="rounded-full px-4 py-1.5 text-xs font-medium transition-colors duration-150"
          :class="view === 'data' ? 'bg-accent text-accent-ink' : 'text-ink-secondary hover:text-ink'"
          @click="view = 'data'"
        >
          {{ t('app.tabData') }}
        </button>
      </div>

      <div class="flex w-fit gap-1 rounded-full border border-border bg-surface p-1" role="radiogroup" aria-label="Language">
        <button
          v-for="code in locales"
          :key="code"
          type="button"
          role="radio"
          :aria-checked="locale === code"
          class="rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition-colors duration-150"
          :class="locale === code ? 'bg-accent-soft text-accent' : 'text-ink-muted hover:text-ink-secondary'"
          @click="setLocale(code)"
        >
          {{ LOCALE_LABELS[code] }}
        </button>
      </div>
    </div>

    <ChatWindow v-if="view === 'chat'" />
    <DataExplorer v-else />
  </main>
</template>
