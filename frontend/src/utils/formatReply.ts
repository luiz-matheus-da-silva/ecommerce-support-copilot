import type { OrderStatus } from '../types/data.ts';
import { detectStatusTone } from './statusTone.ts';

// Turns the small markdown subset the model writes (paragraphs, lists, bold)
// into data the template renders. No HTML is ever built from the reply, so
// nothing the model writes can inject markup.

export type Token = { value: string; bold: boolean } & (
  | { kind: 'text' }
  | { kind: 'code' }
  | { kind: 'status'; tone: OrderStatus }
);

export type Block =
  | { kind: 'paragraph'; lines: Token[][] }
  | { kind: 'list'; ordered: boolean; items: Token[][] };

// Order numbers (ORD-000123) and tracking codes (BR + 12 hex).
const CODE = /^(ORD-\d{3,}|BR[0-9A-F]{12})$/i;
// A word, with the punctuation around it kept apart.
const WORD = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u;
const LIST_ITEM = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)$/;

function words(text: string, bold: boolean): Token[] {
  const tokens: Token[] = [];
  let plain = '';
  const flush = () => {
    if (plain) tokens.push({ kind: 'text', value: plain, bold });
    plain = '';
  };

  for (const part of text.split(/(\s+)/)) {
    const [, before = '', word = '', after = ''] = WORD.exec(part) ?? [];
    const tone = detectStatusTone(word);
    if (!CODE.test(word) && !tone) {
      plain += part;
      continue;
    }
    plain += before;
    flush();
    tokens.push(tone ? { kind: 'status', value: word, tone, bold } : { kind: 'code', value: word.toUpperCase(), bold });
    plain += after;
  }
  flush();
  return tokens;
}

export function tokenize(line: string): Token[] {
  // Splitting on **…** puts the bold pieces at the odd positions.
  return line.split(/\*\*(.+?)\*\*/).flatMap((piece, index) => words(piece.replace(/`/g, ''), index % 2 === 1));
}

export function formatReply(text: string): Block[] {
  const blocks: Block[] = [];
  let open: Block | undefined;

  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/^\s*#{1,6}\s+/, '').trimEnd();
    if (!line.trim()) {
      open = undefined;
      continue;
    }

    const item = LIST_ITEM.exec(line);
    if (item) {
      const ordered = item[1] !== undefined;
      if (open?.kind !== 'list' || open.ordered !== ordered) {
        open = { kind: 'list', ordered, items: [] };
        blocks.push(open);
      }
      open.items.push(tokenize(item[2]!));
    } else {
      if (open?.kind !== 'paragraph') {
        open = { kind: 'paragraph', lines: [] };
        blocks.push(open);
      }
      open.lines.push(tokenize(line.trim()));
    }
  }
  return blocks;
}
