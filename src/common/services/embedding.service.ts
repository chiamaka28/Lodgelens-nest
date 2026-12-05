import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const VOYAGE_URL = 'https://api.voyageai.com/v1/embeddings';

// Lodges and search queries MUST be embedded with the same model.
// If you ever change this, every stored lodge embedding has to be regenerated.
const MODEL = 'voyage-3.5'; // default output is 1024 dimensions, matching Embedding1024

@Injectable()
export class EmbeddingService {
  private readonly apiKey: string;

  constructor(private readonly configService: ConfigService) {
    // Fails fast on app boot if VOYAGE_API_KEY is missing from .env
    this.apiKey = this.configService.getOrThrow<string>('VOYAGE_API_KEY');
  }

  /**
   * "document" -> a lodge being stored (use this in createLodge / updateLodge)
   * "query"    -> a student's search text (use this in the search service)
   * Voyage tunes the vector slightly for each role, so use the right one.
   */
  async embed(
    text: string,
    inputType: 'document' | 'query',
  ): Promise<number[]> {
    const response = await fetch(VOYAGE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        input: [text],
        model: MODEL,
        input_type: inputType,
      }),
    });

    if (!response.ok) {
      throw new Error(
        `Voyage embedding request failed with status ${response.status}`,
      );
    }

    const json = (await response.json()) as {
      data: { embedding: number[] }[];
    };
    const first = json.data[0];
    if (!first) {
      throw new Error('Voyage returned no embedding');
    }

    return first.embedding;
  }
}
