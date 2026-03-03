import { CompanyService } from "@/server/company/service";
import { DocumentService } from "@/server/documents/service";
import { ComplianceScoringEngine, type ControlCheck } from "@/server/compliance/scoring";
import { IssueSeverity, type ComplianceIssue, type ComplianceScan, DocumentType } from "@prisma/client";

export const ComplianceScanOrchestrator = {
  /**
   * Builds a set of simple, deterministic control checks using
   * company profile and documents, then runs the scoring engine.
   */
  async runScanForCompany(args: {
    companyId: string;
    triggeredById?: string;
  }): Promise<{ scan: ComplianceScan; issues: ComplianceIssue[] }> {
    const profile = await CompanyService.getProfile(args.companyId);
    const documents = await DocumentService.listForCompany(args.companyId);

    const hasPolicyDocs = documents.some((d) => d.type === "POLICY");
    const hasPrivacyDocs = documents.some((d) => d.type === "PRIVACY");
    const hasAnyDocs = documents.length > 0;

    const controls: ControlCheck[] = [
      {
        id: "profile-completeness",
        title: "Company profile completeness",
        description: "Basic company profile information is provided.",
        weight: 0.25,
        passed: Boolean(
          profile &&
            profile.businessType &&
            profile.servicesOffered &&
            profile.customerGeography &&
            profile.dataHandlingPractices &&
            profile.licensingStatus
        ),
        severityIfFailed: IssueSeverity.MEDIUM,
        rationale:
          "Without a complete company profile, regulatory obligations cannot be accurately determined.",
        recommendedAction:
          "Complete the company profile with business type, services, geographies, data handling and licensing status."
      },
      {
        id: "policy-documents",
        title: "Core policy documents uploaded",
        description: "At least one policy document has been uploaded.",
        weight: 0.35,
        passed: hasPolicyDocs,
        severityIfFailed: IssueSeverity.HIGH,
        rationale:
          "Regulatory frameworks expect documented policies covering governance, risk management and compliance.",
        recommendedAction:
          "Upload your key compliance and risk policies so Compliance Copilot can assess coverage."
      },
      {
        id: "privacy-documents",
        title: "Privacy and data protection documentation",
        description: "At least one privacy-related document has been uploaded.",
        weight: 0.25,
        passed: hasPrivacyDocs,
        severityIfFailed: IssueSeverity.HIGH,
        rationale:
          "Fintech firms handling personal data must document data protection and privacy obligations.",
        recommendedAction:
          "Upload your privacy policy and data protection procedures for GDPR and UK data protection analysis."
      },
      {
        id: "any-docs",
        title: "Evidence of documented controls",
        description: "At least one document has been uploaded for analysis.",
        weight: 0.15,
        passed: hasAnyDocs,
        severityIfFailed: IssueSeverity.MEDIUM,
        rationale:
          "Without any documentation, it is not possible to evidence compliance with regulatory requirements.",
        recommendedAction:
          "Upload policies, procedures, onboarding flows and other documentation so Compliance Copilot can assess them."
      }
    ];

    const summary = "Automated high-level scan based on company profile and uploaded documentation.";

    return ComplianceScoringEngine.runAndPersistScan({
      companyId: args.companyId,
      triggeredById: args.triggeredById,
      summary,
      controls
    });
  }
};

