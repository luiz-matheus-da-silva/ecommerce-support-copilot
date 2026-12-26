<script setup lang="ts">
import LiaAvatar from './LiaAvatar.vue';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import type { ChatMessage } from '../types/chat.ts';
import { formatReply } from '../utils/formatReply.ts';
import ReplyTokens from './ReplyTokens.vue';

const props = defineProps<{ message: ChatMessage }>();
const { locale } = useI18n();

// Only the assistant writes markdown; the customer's text is shown as typed.
const blocks = computed(() => (props.message.role === 'assistant' ? formatReply(props.message.content) : []));

const time = computed(() =>
  new Intl.DateTimeFormat(locale.value, { hour: '2-digit', minute: '2-digit' }).format(
    new Date(props.message.createdAt),
  ),
);
</script>

<template>
  <div class="flex items-end gap-2" :class="message.role === 'user' ? 'flex-row-reverse' : 'flex-row'">
    <LiaAvatar v-if="message.role === 'assistant'" size="h-8 w-8" />

    <div class="flex max-w-[78%] flex-col gap-1" :class="message.role === 'user' ? 'items-end' : 'items-start'">
      <div
        :class="[
          'rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere]',
          message.role === 'user'
            ? 'whitespace-pre-wrap rounded-br-md bg-accent text-accent-ink'
            : 'flex flex-col gap-2 rounded-bl-md border border-border bg-surface text-ink',
        ]"
      >
        <template v-if="message.role === 'user'">{{ message.content }}</template>
        <template v-for="(block, i) in blocks" :key="i">
          <p v-if="block.kind === 'paragraph'">
            <template v-for="(line, j) in block.lines" :key="j">
              <br v-if="j > 0" />
              <ReplyTokens :tokens="line" />
            </template>
          </p>
          <component
            :is="block.ordered ? 'ol' : 'ul'"
            v-else
            class="flex flex-col gap-1 pl-5"
            :class="block.ordered ? 'list-decimal' : 'list-disc'"
          >
            <li v-for="(item, j) in block.items" :key="j"><ReplyTokens :tokens="item" /></li>
          </component>
        </template>
      </div>
      <span class="px-1 font-mono text-[11px] text-ink-muted tabular-nums">{{ time }}</span>
    </div>
  </div>
</template>
