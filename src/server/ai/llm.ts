import type { ChatRole } from "@prisma/client";
import OpenAI from "openai";
import { getEnv } from "@/server/config/env";

export type LlmMessage = {
  role: ChatRole | "system";
  content: string;
};

export type LlmCitation = {
  id: string;
  type: "regulation" | "document";
  title: string;
  snippet?: string;
};

export type LlmComplianceAnswer = {
  answer: string;
  riskLevel: "low" | "medium" | "high" | "critical" | "unknown";
  rationale: string;
  citations: LlmCitation[];
};

export interface LlmClient {
  generateComplianceAnswer(args: {
    messages: LlmMessage[];
    context: string;
  }): Promise<LlmComplianceAnswer>;

  embedText(args: { input: string[] }): Promise<number[][]>;
}

function getOpenAiClient(): OpenAI {
  const env = getEnv();
  if (!env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is not configured");
  }
  return new OpenAI({ apiKey: env.OPENAI_API_KEY });
}

/**
 * OpenAI-based implementation of LlmClient.
 * Centralizes all LLM usage for safety and observability.
 */
export class OpenAiLlmClient implements LlmClient {
  private client: OpenAI;

  constructor() {
    this.client = getOpenAiClient();
  }

  async generateComplianceAnswer(args: {
    messages: LlmMessage[];
    context: string;
  }): Promise<LlmComplianceAnswer> {
    const systemPrompt =
      "You are Compliance Copilot, an AI assistant helping UK fintech startups understand and " +
      "improve regulatory compliance. You must be conservative, never guarantee legal compliance, " +
      "and always answer with explicit risk levels and citations. Use ONLY the provided context; " +
      "if something is not covered, say so clearly.";

    const response = await this.client.chat.completions.create({
      model: "gpt-4.1-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "system",
          content:
            "Context (regulations, company profile, policies):\n" +
            args.context +
            "\n\nYou MUST respond as strict JSON with the shape:\n" +
            "{ \"answer\": string, \"riskLevel\": \"low\"|\"medium\"|\"high\"|\"critical\"|\"unknown\", \"rationale\": string, \"citations\": [{\"id\": string, \"type\": \"regulation\"|\"document\", \"title\": string, \"snippet\"?: string}] }"
        },
        ...args.messages.map((m) => ({
          role: m.role === "system" ? "system" : m.role,
          content: m.content
        }))
      ]
    });

    const raw = response.choices[0]?.message?.content ?? "{}";
    let parsed: LlmComplianceAnswer | null = null;
    try {
      parsed = JSON.parse(raw) as LlmComplianceAnswer;
    } catch {
      parsed = null;
    }

    if (!parsed) {
      return {
        answer:
          "I was unable to parse a structured answer. Please rephrase your question or try again.",
        riskLevel: "unknown",
        rationale:
          "The language model returned a response that did not conform to the required JSON schema.",
        citations: []
      };
    }

    return parsed;
  }

  async embedText(args: { input: string[] }): Promise<number[][]> {
    const response = await this.client.embeddings.create({
      model: "text-embedding-3-small",
      input: args.input
    });

    return response.data.map((item) => item.embedding);
  }
}

