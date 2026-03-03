import { IssueSeverity, type ComplianceIssue, type ComplianceScan } from "@prisma/client";
import { prisma } from "@/server/db/client";

export type ControlCheck = {
  id: string;
  title: string;
  description: string;
  regulationId?: string;
  weight: number; // 0-1
  passed: boolean;
  severityIfFailed: IssueSeverity;
  rationale: string;
  recommendedAction: string;
};

export type ComplianceScoreResult = {
  overallScore: number;
  issues: Omit<ComplianceIssue, "id" | "createdAt" | "updatedAt">[];
};

export const ComplianceScoringEngine = {
  /**
   * Deterministic scoring:
   * - Each control has a weight in [0,1].
   * - Start from 100, subtract weight * severityFactor for each failed control.
   * - Severity factor is LOW=10, MEDIUM=20, HIGH=30, CRITICAL=40.
   * - Final score is clamped to [0, 100] and rounded.
   */
  computeScore(controls: ControlCheck[]): ComplianceScoreResult {
    let score = 100;
    const issues: ComplianceScoreResult["issues"] = [];

    const severityFactor: Record<IssueSeverity, number> = {
      [IssueSeverity.LOW]: 10,
      [IssueSeverity.MEDIUM]: 20,
      [IssueSeverity.HIGH]: 30,
      [IssueSeverity.CRITICAL]: 40
    };

    for (const control of controls) {
      if (control.passed) continue;

      const penalty = control.weight * severityFactor[control.severityIfFailed];
      score -= penalty;

      issues.push({
        companyId: "", // populated when persisting
        scanId: "",
        title: control.title,
        description: control.description,
        severity: control.severityIfFailed,
        status: "OPEN",
        regulationId: control.regulationId,
        documentId: undefined,
        rationale: control.rationale,
        recommendedAction: control.recommendedAction
      });
    }

    const clamped = Math.max(0, Math.min(100, Math.round(score)));
    return {
      overallScore: clamped,
      issues
    };
  },

  /**
   * High-level API used by the application:
   * - Accepts precomputed control checks.
   * - Computes score and persists a ComplianceScan + ComplianceIssues.
   */
  async runAndPersistScan(args: {
    companyId: string;
    triggeredById?: string;
    summary?: string;
    controls: ControlCheck[];
  }): Promise<{ scan: ComplianceScan; issues: ComplianceIssue[] }> {
    const result = this.computeScore(args.controls);

    const { scan, issues } = await prisma.$transaction(async (tx) => {
      const createdScan = await tx.complianceScan.create({
        data: {
          companyId: args.companyId,
          triggeredById: args.triggeredById,
          overallScore: result.overallScore,
          summary: args.summary,
          status: "COMPLETED"
        }
      });

      const createdIssues = await Promise.all(
        result.issues.map((issue) =>
          tx.complianceIssue.create({
            data: {
              ...issue,
              companyId: args.companyId,
              scanId: createdScan.id
            }
          })
        )
      );

      return { scan: createdScan, issues: createdIssues };
    });

    return { scan, issues };
  }
};

