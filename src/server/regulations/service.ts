import { prisma } from "@/server/db/client";
import type { Regulation } from "@prisma/client";

export type CreateRegulationInput = {
  title: string;
  citation?: string;
  jurisdiction: string;
  regulator?: string;
  version?: string;
  effectiveFrom?: Date;
  effectiveTo?: Date;
  status?: string;
  sourceUrl?: string;
};

export const RegulationService = {
  async create(input: CreateRegulationInput): Promise<Regulation> {
    return prisma.regulation.create({
      data: {
        title: input.title,
        citation: input.citation,
        jurisdiction: input.jurisdiction,
        regulator: input.regulator,
        version: input.version,
        effectiveFrom: input.effectiveFrom,
        effectiveTo: input.effectiveTo,
        status: input.status,
        sourceUrl: input.sourceUrl
      }
    });
  },

  async getById(id: string): Promise<Regulation | null> {
    return prisma.regulation.findUnique({ where: { id } });
  },

  async listByJurisdiction(jurisdiction: string): Promise<Regulation[]> {
    return prisma.regulation.findMany({
      where: { jurisdiction },
      orderBy: { createdAt: "desc" }
    });
  }
};

