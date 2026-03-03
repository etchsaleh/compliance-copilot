import { prisma } from "@/server/db/client";
import type { ComplianceIssue, ComplianceScan } from "@prisma/client";

export type ComplianceReportSection = {
  title: string;
  content: string;
};

export type ComplianceReport = {
  companyName: string;
  generatedAt: Date;
  scan: ComplianceScan;
  issues: ComplianceIssue[];
  sections: ComplianceReportSection[];
};

export const ReportService = {
  /**
   * Generate a structured compliance report for a given scan.
   * The HTML/PDF representation will be handled at the API/UI layer.
   */
  async generateComplianceReport(args: {
    companyId: string;
    scanId: string;
  }): Promise<ComplianceReport | null> {
    const scan = await prisma.complianceScan.findFirst({
      where: { id: args.scanId, companyId: args.companyId },
      include: {
        company: true,
        issues: {
          orderBy: { severity: "desc" }
        }
      }
    });

    if (!scan) return null;

    const sections: ComplianceReportSection[] = [
      {
        title: "Executive summary",
        content: `Overall compliance score is ${scan.overallScore}/100 for ${scan.company.name}.`
      },
      {
        title: "Key risks and issues",
        content:
          scan.issues.length === 0
            ? "No issues were identified in this scan."
            : "See the detailed list of issues and recommended actions."
      }
    ];

    return {
      companyName: scan.company.name,
      generatedAt: new Date(),
      scan,
      issues: scan.issues,
      sections
    };
  }
};

