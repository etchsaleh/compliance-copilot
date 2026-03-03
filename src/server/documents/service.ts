import { prisma } from "@/server/db/client";
import type { Document, DocumentStatus, DocumentType } from "@prisma/client";

export type CreateDocumentInput = {
  companyId: string;
  title: string;
  description?: string;
  type: DocumentType;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
};

export const DocumentService = {
  async create(input: CreateDocumentInput): Promise<Document> {
    return prisma.document.create({
      data: {
        companyId: input.companyId,
        title: input.title,
        description: input.description,
        type: input.type,
        storageKey: input.storageKey,
        mimeType: input.mimeType,
        sizeBytes: input.sizeBytes,
        status: "UPLOADED"
      }
    });
  },

  async markStatus(documentId: string, status: DocumentStatus): Promise<Document> {
    return prisma.document.update({
      where: { id: documentId },
      data: { status }
    });
  },

  async attachExtractedText(documentId: string, text: string): Promise<Document> {
    return prisma.document.update({
      where: { id: documentId },
      data: {
        extractedText: text,
        status: "READY"
      }
    });
  },

  async listForCompany(companyId: string): Promise<Document[]> {
    return prisma.document.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" }
    });
  },

  async getByIdForCompany(companyId: string, documentId: string): Promise<Document | null> {
    return prisma.document.findFirst({
      where: { id: documentId, companyId }
    });
  }
};

