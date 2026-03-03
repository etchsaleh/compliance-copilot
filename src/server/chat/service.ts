import { prisma } from "@/server/db/client";
import type { AuthenticatedUser } from "@/server/auth/types";
import { RagService } from "@/server/rag/service";
import type { ChatLog } from "@prisma/client";

export type ChatAnswer = {
  answer: string;
  riskLevel: "low" | "medium" | "high" | "critical" | "unknown";
  rationale: string;
  citations: {
    id: string;
    type: "regulation" | "document";
    title: string;
    snippet?: string;
  }[];
};

export const ChatService = {
  async askQuestion(args: {
    user: AuthenticatedUser;
    question: string;
  }): Promise<{ answer: ChatAnswer; logs: ChatLog[] }> {
    // Log the user message first
    const userLog = await prisma.chatLog.create({
      data: {
        companyId: args.user.companyId,
        userId: args.user.id,
        role: "USER",
        message: args.question
      }
    });

    const ragAnswer = await RagService.answerComplianceQuestion({
      companyId: args.user.companyId,
      messages: [
        {
          role: "USER",
          content: args.question
        }
      ]
    });

    const assistantLog = await prisma.chatLog.create({
      data: {
        companyId: args.user.companyId,
        userId: args.user.id,
        role: "ASSISTANT",
        message: ragAnswer.answer,
        metadata: {
          riskLevel: ragAnswer.riskLevel,
          rationale: ragAnswer.rationale,
          citations: ragAnswer.citations,
          retrievedContextIds: ragAnswer.retrieved.map((r) => r.id)
        }
      }
    });

    return {
      answer: {
        answer: ragAnswer.answer,
        riskLevel: ragAnswer.riskLevel,
        rationale: ragAnswer.rationale,
        citations: ragAnswer.citations
      },
      logs: [userLog, assistantLog]
    };
  }
};

