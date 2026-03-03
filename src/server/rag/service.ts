import { prisma } from "@/server/db/client";
import { EmbeddingService, type EmbeddingChunkInput } from "@/server/ai/embeddings";
import { OpenAiLlmClient, type LlmComplianceAnswer, type LlmMessage } from "@/server/ai/llm";
import { chunkText } from "./chunking";
import type { EmbeddingSourceType } from "@prisma/client";

export type RetrievalFilter = {
  companyId?: string;
  sourceType?: EmbeddingSourceType;
  sourceIds?: string[];
  limit?: number;
};

export type RetrievedContext = {
  id: string;
  sourceType: EmbeddingSourceType;
  sourceId: string;
  text: string;
  metadata: Record<string, unknown> | null;
};

export type RagAnswer = LlmComplianceAnswer & {
  retrieved: RetrievedContext[];
};

const llmClient = new OpenAiLlmClient();

export const RagService = {
  async ingestText(args: {
    sourceType: EmbeddingSourceType;
    sourceId: string;
    companyId?: string;
    rawText: string;
    baseMetadata?: Record<string, unknown>;
  }): Promise<void> {
    const chunks = chunkText(args.rawText);
    const embeddingChunks: EmbeddingChunkInput[] = chunks.map((chunk) => ({
      sourceType: args.sourceType,
      sourceId: args.sourceId,
      companyId: args.companyId,
      chunkId: chunk.id,
      text: chunk.text,
      metadata: {
        ...(args.baseMetadata ?? {}),
        chunkId: chunk.id
      }
    }));

    await EmbeddingService.upsertChunks({
      client: llmClient,
      chunks: embeddingChunks
    });
  },

  async retrieveContext(filter: RetrievalFilter): Promise<RetrievedContext[]> {
    // NOTE: This uses a naive retrieval without vector similarity to keep Prisma schema portable.
    // In migrations we will wire `vector` to a pgvector column and use raw SQL for similarity search.
    const limit = filter.limit ?? 8;

    const where: Record<string, unknown> = {};
    if (filter.companyId) where.companyId = filter.companyId;
    if (filter.sourceType) where.sourceType = filter.sourceType;
    if (filter.sourceIds && filter.sourceIds.length > 0) {
      where.sourceId = { in: filter.sourceIds };
    }

    const records = await prisma.embedding.findMany({
      where,
      take: limit,
      orderBy: { createdAt: "desc" }
    });

    return records.map((r) => ({
      id: r.id,
      sourceType: r.sourceType,
      sourceId: r.sourceId,
      text: r.text,
      metadata: (r.metadata ?? {}) as Record<string, unknown> | null
    }));
  },

  async answerComplianceQuestion(args: {
    companyId: string;
    messages: LlmMessage[];
  }): Promise<RagAnswer> {
    const contexts = await this.retrieveContext({
      companyId: args.companyId,
      limit: 12
    });

    const contextString = contexts
      .map((c) => {
        const source = c.metadata?.sourceTitle ?? c.sourceId;
        return `[${c.sourceType}:${source}]\n${c.text}`;
      })
      .join("\n\n---\n\n");

    const answer = await llmClient.generateComplianceAnswer({
      messages: args.messages,
      context: contextString
    });

    return {
      ...answer,
      retrieved: contexts
    };
  }
};

