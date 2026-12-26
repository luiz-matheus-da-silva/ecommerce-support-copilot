import { describe, it, expect } from 'vitest';
import { formatReply, tokenize, type Block } from '../../src/utils/formatReply.ts';

const text = (block: Block) =>
  (block.kind === 'list' ? block.items : block.lines).map((line) => line.map((token) => token.value).join(''));

describe('formatReply', () => {
  it('separates paragraphs and lists, dropping the markdown marks', () => {
    const blocks = formatReply('Seu pedido está a caminho.\n\n**Detalhes:**\n*   **Transportadora:** Jadlog\n- Previsão: 28/12\n\nMais algo?');

    expect(blocks.map((block) => block.kind)).toEqual(['paragraph', 'paragraph', 'list', 'paragraph']);
    expect(text(blocks[2]!)).toEqual(['Transportadora: Jadlog', 'Previsão: 28/12']);
  });

  it('keeps numbered lists numbered and turns headings into text', () => {
    const blocks = formatReply('### Opções\n1. Mouse\n2) Teclado');

    expect(text(blocks[0]!)).toEqual(['Opções']);
    expect(blocks[1]).toMatchObject({ kind: 'list', ordered: true });
  });

  it('marks bold text, order numbers, tracking codes and status words as written', () => {
    const tokens = tokenize('**ORD-000010** foi (enviado), código BRF01E76618355.');

    expect(tokens.filter((token) => token.kind === 'code')).toEqual([
      { kind: 'code', value: 'ORD-000010', bold: true },
      { kind: 'code', value: 'BRF01E76618355', bold: false },
    ]);
    expect(tokens.find((token) => token.kind === 'status')).toMatchObject({ value: 'enviado', tone: 'shipped' });
    expect(tokens.map((token) => token.value).join('')).toBe('ORD-000010 foi (enviado), código BRF01E76618355.');
  });

  it('treats HTML in a reply as plain text', () => {
    expect(text(formatReply('<img src=x onerror=alert(1)>')[0]!)).toEqual(['<img src=x onerror=alert(1)>']);
  });
});
