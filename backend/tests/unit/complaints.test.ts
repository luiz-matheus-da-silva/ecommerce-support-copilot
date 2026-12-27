import { describe, it, expect, vi } from 'vitest';
import { HumanMessage } from '@langchain/core/messages';
import { MemorySaver } from '@langchain/langgraph';

import { createTriageNode } from '../../src/application/features/chat/nodes/triageNode.ts';
import { ComplaintReviewService } from '../../src/application/features/complaints/ComplaintReviewService.ts';
import { findSeriousCategory, type Complaint } from '../../src/domain/entities/Complaint.ts';

const triaging = (category: string, language = 'en-US') => ({
  generateStructured: vi.fn().mockResolvedValue({ success: true, data: { category, language } }),
});
const down = { generateStructured: vi.fn().mockResolvedValue({ success: false, error: 'down' }) };

const repository = (pending: unknown = null) => ({
  findPending: vi.fn().mockResolvedValue(pending),
  create: vi.fn().mockResolvedValue({ id: 'c1' }),
  findById: vi.fn(),
  listPending: vi.fn(),
  decide: vi.fn().mockResolvedValue(true),
});

const run = (llm: ReturnType<typeof triaging>, complaints: ReturnType<typeof repository>, text: string) =>
  createTriageNode(llm, complaints)(
    { messages: [new HumanMessage(text)], locale: 'pt-BR' },
    { configurable: { thread_id: 'session-1' } },
  );

describe('serious complaint rules', () => {
  it.each([
    ['O carregador pegou fogo', 'safety'],
    ['I got an electric shock from it', 'safety'],
    ['Vou ao PROCON', 'legal'],
    ['I will talk to my lawyer', 'legal'],
    ['Fui cobrado duas vezes', 'fraud'],
    ['Hay un cargo no reconocido', 'fraud'],
  ])('flags "%s"', (text, category) => {
    expect(findSeriousCategory(text)).toBe(category);
  });

  it.each([
    'Meu produto chegou quebrado',
    'O fone queimou depois de um mês',
    'Podem processar meu pedido?',
    'Do you sell fire extinguishers?',
  ])('ignores "%s"', (text) => {
    expect(findSeriousCategory(text)).toBeNull();
  });
});

describe('triage node', () => {
  it('registers the complaint and answers with fixed text in the language used', async () => {
    const complaints = repository();

    const result = await run(triaging('legal'), complaints, 'ORD-000555: I will take this to court, ana.souza@example.com');

    expect(result.escalated).toBe(true);
    expect(result.messages![0]!.text).toContain('a person from our team will review it');
    expect(complaints.create).toHaveBeenCalledWith({
      sessionId: 'session-1',
      category: 'legal',
      message: 'ORD-000555: I will take this to court, an***@example.com',
      orderNumber: 'ORD-000555',
    });
  });

  it('cannot be talked out of a case the code rules catch', async () => {
    const result = await run(triaging('none'), repository(), 'it caught fire');

    expect(result.escalated).toBe(true);
    expect(result.messages![0]!.text).toContain('stop using the product');
  });

  it('keeps the code rules working with the model down', async () => {
    const result = await run(down, repository(), 'vou ao procon');

    expect([result.escalated, result.messages![0]!.text.startsWith('Sinto muito')]).toEqual([true, true]);
  });

  it.each([
    ['an ordinary message', triaging('none'), repository(), 'where is my order?'],
    ['a complaint already pending', triaging('legal'), repository({ id: 'c1' }), 'I will sue'],
  ])('lets %s reach the specialists', async (_label, llm, complaints, text) => {
    expect(await run(llm, complaints, text)).toEqual({ escalated: false });
    expect(complaints.create).not.toHaveBeenCalled();
  });

  it('claims nothing when the complaint could not be saved', async () => {
    const complaints = repository();
    complaints.create.mockRejectedValue(new Error('db'));

    expect(await run(triaging('fraud'), complaints, 'this is a scam')).toEqual({ escalated: false });
  });
});

describe('complaint review', () => {
  it('pauses until a person decides, then records the decision once', async () => {
    let status: Complaint['status'] = 'pending';
    const complaints = repository();
    complaints.findById.mockImplementation(async () => ({ id: 'c1', status }));
    complaints.decide.mockImplementation(async (_id, decision) => ((status = decision), true));
    complaints.listPending.mockResolvedValue([{ id: 'c1' }]);
    const reviews = new ComplaintReviewService(complaints, new MemorySaver());

    await reviews.openPendingReviews();
    expect(complaints.decide).not.toHaveBeenCalled();

    expect(await reviews.decide('c1', 'accepted')).toBe('decided');
    expect(complaints.decide.mock.calls).toEqual([['c1', 'accepted']]);
    expect(await reviews.decide('c1', 'dismissed')).toBe('already_decided');
  });
});
