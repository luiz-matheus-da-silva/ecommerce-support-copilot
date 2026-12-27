// What makes a complaint serious (Spec 09). Anything else is ordinary support.
export const SERIOUS_CATEGORIES = ['safety', 'legal', 'fraud'] as const;
export type SeriousCategory = (typeof SERIOUS_CATEGORIES)[number];

export type ComplaintDecision = 'accepted' | 'dismissed';

export type Complaint = {
  id: string;
  sessionId: string;
  category: SeriousCategory;
  message: string;
  orderNumber: string | null;
  status: 'pending' | ComplaintDecision;
  createdAt: Date;
};

// Matched against lowercase text without accents (pt-BR, en-US, es). Only
// unmistakable wording: subtler cases are the model's job.
const RULES: Record<SeriousCategory, RegExp> = {
  safety:
    /\b(pegou fogo|explodiu|choque eletrico|(deu|levei) (um )?choque|me (queimou|queimei|machuquei|feriu|cortei)|caught (on )?fire|exploded|electric shock|(burned|burnt|injured) (me|my)|se incendio|exploto|descarga electrica|me quemo)\b/,
  legal:
    /\b(procon|advogad[oa]|processo judicial|vou (te |os |a loja )?processar|lawyer|attorney|lawsuit|(i will|i'll|going to) sue|abogad[oa]|voy a demandar)\b/,
  fraud:
    /\b(fraude|fraud|cobranca (indevida|nao reconhecida|duplicada)|cobrad[oa] (duas vezes|em dobro)|cobraram (duas vezes|em dobro)|unauthori[sz]ed charge|charged (me )?twice|cargo no reconocido|cobrado dos veces|cobraron dos veces)\b/,
};

export function findSeriousCategory(text: string): SeriousCategory | null {
  const plain = text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  return SERIOUS_CATEGORIES.find((category) => RULES[category].test(plain)) ?? null;
}
