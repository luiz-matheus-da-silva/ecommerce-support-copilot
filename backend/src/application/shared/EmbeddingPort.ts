// Turns text into vectors whose distance reflects meaning. Queries and
// documents are separate methods because some models encode them differently.
export interface EmbeddingPort {
  readonly model: string;
  embedQuery(text: string): Promise<number[]>;
  embedDocuments(texts: string[]): Promise<number[][]>;
}
