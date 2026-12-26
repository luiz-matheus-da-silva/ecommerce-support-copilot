<script setup lang="ts">
import { computed } from 'vue';
import type { ChatMessage } from '../types/chat.ts';

const props = defineProps<{ message: ChatMessage }>();

type Tone = 'pending' | 'paid' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

const STATUS_WORDS: Record<string, { label: string; tone: Tone }> = {
  pendente: { label: 'Pendente', tone: 'pending' },
  pago: { label: 'Pago', tone: 'paid' },
  paga: { label: 'Pago', tone: 'paid' },
  enviado: { label: 'Enviado', tone: 'shipped' },
  enviada: { label: 'Enviado', tone: 'shipped' },
  entregue: { label: 'Entregue', tone: 'delivered' },
  cancelado: { label: 'Cancelado', tone: 'cancelled' },
  cancelada: { label: 'Cancelado', tone: 'cancelled' },
  reembolsado: { label: 'Reembolsado', tone: 'refunded' },
  reembolsada: { label: 'Reembolsado', tone: 'refunded' },
};

const TONE_CLASSES: Record<Tone, string> = {
  pending: 'bg-status-pending-bg text-status-pending',
  paid: 'bg-status-paid-bg text-status-paid',
  shipped: 'bg-status-shipped-bg text-status-shipped',
  delivered: 'bg-status-delivered-bg text-status-delivered',
  cancelled: 'bg-status-cancelled-bg text-status-cancelled',
  refunded: 'bg-status-refunded-bg text-status-refunded',
};

type Token =
  | { kind: 'text'; value: string }
  | { kind: 'code'; value: string }
  | { kind: 'status'; value: string; tone: Tone };

// Assinatura visual da tela: em vez de texto corrido genérico, reconhecemos
// código de pedido (ORD-000123) e palavras de status dentro da resposta da IA
// e os destacamos — um chip monoespaçado para o código, um selo colorido para
// o status. É o mesmo princípio de uma etiqueta de envio real.
const tokens = computed<Token[]>(() => {
  if (props.message.role !== 'assistant') {
    return [{ kind: 'text', value: props.message.content }];
  }

  const parts = props.message.content.split(/(\s+)/);
  const result: Token[] = [];
  let buffer = '';

  const flush = () => {
    if (buffer) {
      result.push({ kind: 'text', value: buffer });
      buffer = '';
    }
  };

  for (const part of parts) {
    const clean = part.replace(/[.,!?]+$/, '');
    const trailing = part.slice(clean.length);

    if (/^ORD-\d{3,}$/i.test(clean)) {
      flush();
      result.push({ kind: 'code', value: clean.toUpperCase() });
      buffer += trailing;
      continue;
    }

    const status = STATUS_WORDS[clean.toLowerCase()];
    if (status) {
      flush();
      result.push({ kind: 'status', value: status.label, tone: status.tone });
      buffer += trailing;
      continue;
    }

    buffer += part;
  }
  flush();
  return result;
});

const time = computed(() =>
  new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(
    new Date(props.message.createdAt),
  ),
);
</script>

<template>
  <div class="flex items-end gap-2" :class="message.role === 'user' ? 'flex-row-reverse' : 'flex-row'">
    <div
      v-if="message.role === 'assistant'"
      class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"
      aria-hidden="true"
    >
      <svg viewBox="0 0 20 20" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="1.6">
        <path d="M3 6.5 10 3l7 3.5v7L10 17 3 13.5v-7Z" stroke-linejoin="round" />
        <path d="M3 6.5 10 10l7-3.5M10 10v7" stroke-linejoin="round" />
      </svg>
    </div>

    <div class="flex max-w-[78%] flex-col gap-1" :class="message.role === 'user' ? 'items-end' : 'items-start'">
      <p
        :class="[
          'rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed [overflow-wrap:anywhere]',
          message.role === 'user'
            ? 'rounded-br-md bg-accent text-accent-ink'
            : 'rounded-bl-md border border-border bg-surface text-ink',
        ]"
      >
        <template v-for="(token, i) in tokens" :key="i">
          <span v-if="token.kind === 'text'">{{ token.value }}</span>
          <code
            v-else-if="token.kind === 'code'"
            class="rounded-md bg-surface-sunken px-1.5 py-0.5 font-mono text-[0.85em] font-medium tracking-tight text-ink-secondary"
            >{{ token.value }}</code
          >
          <span
            v-else
            class="mx-0.5 inline-flex items-center rounded-full px-2 py-0.5 text-[0.78em] font-medium"
            :class="TONE_CLASSES[token.tone]"
            >{{ token.value }}</span
          >
        </template>
      </p>
      <span class="px-1 font-mono text-[11px] text-ink-muted tabular-nums">{{ time }}</span>
    </div>
  </div>
</template>
