import { pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';
import type { EmbeddingPort } from '../../application/shared/EmbeddingPort.ts';

// Runs a small multilingual model inside this process (no key, no quota, no
// data leaving the machine). The files are downloaded on first use and cached.
export class LocalEmbeddingAdapter implements EmbeddingPort {
  readonly model = 'Xenova/multilingual-e5-small';
  private extractor?: Promise<FeatureExtractionPipeline>;

  embedQuery(text: string): Promise<number[]> {
    // The `query: ` / `passage: ` prefixes are part of how E5 was trained.
    return this.embed([`query: ${text}`]).then((vectors) => vectors[0]!);
  }

  embedDocuments(texts: string[]): Promise<number[][]> {
    return this.embed(texts.map((text) => `passage: ${text}`));
  }

  private async embed(texts: string[]): Promise<number[][]> {
    // Loaded lazily, so booting the API doesn't wait for the model. A failed
    // load (e.g. offline) is forgotten, to be retried on the next call.
    this.extractor ??= pipeline('feature-extraction', this.model, { dtype: 'q8' }).catch((error) => {
      this.extractor = undefined;
      throw error;
    });

    const output = await (await this.extractor)(texts, { pooling: 'mean', normalize: true });
    return output.tolist() as number[][];
  }
}
