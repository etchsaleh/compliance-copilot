import { prisma } from "@/server/db/client";
import type { Company, CompanyProfile, UserRole } from "@prisma/client";

export type UpsertCompanyProfileInput = {
  businessType: string;
  servicesOffered: string;
  customerGeography: string;
  dataHandlingPractices: string;
  licensingStatus: string;
  additionalNotes?: string;
};

export const CompanyService = {
  async getCompanyById(companyId: string): Promise<Company | null> {
    return prisma.company.findUnique({ where: { id: companyId } });
  },

  async createCompanyWithAdmin(input: {
    name: string;
    slug: string;
    adminEmail: string;
    adminPasswordHash: string;
    adminName?: string;
    role?: UserRole;
  }): Promise<{ company: Company; adminUserId: string }> {
    const role: UserRole = input.role ?? "ADMIN";

    const result = await prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          name: input.name,
          slug: input.slug
        }
      });

      const user = await tx.user.create({
        data: {
          email: input.adminEmail,
          passwordHash: input.adminPasswordHash,
          name: input.adminName,
          role,
          companyId: company.id
        }
      });

      return { company, adminUserId: user.id };
    });

    return result;
  },

  async upsertProfile(companyId: string, input: UpsertCompanyProfileInput): Promise<CompanyProfile> {
    return prisma.companyProfile.upsert({
      where: { companyId },
      update: {
        businessType: input.businessType,
        servicesOffered: input.servicesOffered,
        customerGeography: input.customerGeography,
        dataHandlingPractices: input.dataHandlingPractices,
        licensingStatus: input.licensingStatus,
        additionalNotes: input.additionalNotes
      },
      create: {
        companyId,
        businessType: input.businessType,
        servicesOffered: input.servicesOffered,
        customerGeography: input.customerGeography,
        dataHandlingPractices: input.dataHandlingPractices,
        licensingStatus: input.licensingStatus,
        additionalNotes: input.additionalNotes
      }
    });
  },

  async getProfile(companyId: string): Promise<CompanyProfile | null> {
    return prisma.companyProfile.findUnique({ where: { companyId } });
  }
};

