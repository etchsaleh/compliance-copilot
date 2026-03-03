import { prisma } from "@/server/db/client";
import type { EmbeddingSourceType } from "@prisma/client";
import type { LlmClient } from "./llm";

export type EmbeddingChunkInput = {
  sourceType: EmbeddingSourceType;
  sourceId: string;
  companyId?: string;
  chunkId?: string;
  text: string;
  metadata?: Record<string, unknown>;
};

export const EmbeddingService = {
  async upsertChunks(args: {
    client: LlmClient;
    chunks: EmbeddingChunkInput[];
  }): Promise<void> {
    if (args.chunks.length === 0) return;

    const embeddings = await args.client.embedText({
      input: args.chunks.map((c) => c.text)
    });

    await prisma.$transaction(
      args.chunks.map((chunk, index) =>
        prisma.embedding.create({
          data: {
            sourceType: chunk.sourceType,
            sourceId: chunk.sourceId,
            companyId: chunk.companyId,
            chunkId: chunk.chunkId,
            text: chunk.text,
            metadata: chunk.metadata ?? {},
            // Stored as binary; pgvector mapping will be configured via migration.
            vector: Buffer.from(JSON.stringify(embeddings[index]))
          }
        })
      )
    );
  }
};

