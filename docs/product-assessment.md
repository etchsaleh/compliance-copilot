# Compliance Copilot – Product Assessment & Roadmap

**Purpose**: Honest assessment of current state, gaps, and a concrete path to a VC-ready, revenue-generating SaaS.

---

## 1. What Is the Current Compliance Score Based On?

The compliance score is **deterministic and rule-based**, not AI-driven. It evaluates **four controls**:

| Control | Weight | Pass Condition | Severity if Failed |
|---------|--------|----------------|---------------------|
| **Profile completeness** | 25% | All profile fields filled (business type, services, geography, data handling, licensing) | MEDIUM |
| **Policy documents** | 35% | At least one document with type `POLICY` | HIGH |
| **Privacy documents** | 25% | At least one document with type `PRIVACY` | HIGH |
| **Any documents** | 15% | At least one document of any type | MEDIUM |

**Scoring formula**: Start at 100, subtract `weight × severityFactor` for each failed control (LOW=10, MEDIUM=20, HIGH=30, CRITICAL=40). Clamp to [0, 100].

**What it does NOT do**:
- Does not read document content
- Does not compare policies to regulations
- Does not use FCA/SYSC/COBS/PRIN/GDPR rules
- Does not detect violations or gaps in policy text

**Implication**: The score is a **documentation checklist**, not a regulatory compliance assessment. It answers “Do you have the right kinds of documents?” not “Are you compliant with UK fintech regulations?”

---

## 2. What Functionality Is Implemented So Far?

### ✅ Implemented (Working)

| Area | Status | Notes |
|------|--------|------|
| **Auth** | Done | Email/password, session cookies, signup/signin/signout |
| **Multi-tenancy** | Done | Company-scoped data, `companyId` on all tenant tables |
| **Company profile** | Done | CRUD for business type, services, geography, data handling, licensing |
| **Document upload** | Done | Text files only; stored locally; metadata in DB |
| **Document ingestion** | Partial | Text extraction for text/JSON; chunking; embeddings stored as JSON-in-Bytes (not pgvector) |
| **RAG retrieval** | Stub | No vector similarity; returns recent embeddings by `companyId` only |
| **Chat** | Done | Calls LLM with retrieved context; structured JSON output; risk level + citations |
| **Compliance scan** | Done | Four controls above; persists scan + issues |
| **Reports** | Done | Fetches scan + issues; simple sections (executive summary, key risks) |
| **Regulation ingestion** | Done | API to create Regulation + ingest text into RAG (admin/compliance roles) |
| **Billing** | Partial | Stripe webhook handler; `BillingService` for customer/subscription sync; no checkout UI or plan enforcement |
| **UI** | Done | Stripe-inspired dashboard, sidebar nav, mobile bottom nav, light theme |

### ❌ Not Implemented (Gaps)

| Area | Gap |
|------|-----|
| **Real RAG** | No pgvector similarity search; no question embedding; retrieval is “last N by company” |
| **Regulatory corpus** | No FCA Handbook, SYSC, COBS, PRIN, GDPR, UK DPDIB, PSR content pre-loaded |
| **Document analysis** | No PDF/Word parsing; no content-based violation detection |
| **Compliance scoring** | No regulation-to-control mapping; no content-aware scoring |
| **Audit logging** | No immutable AI audit trail; no prompt/response hashes |
| **Legal review** | No human-in-the-loop for high-risk answers |
| **Security** | No RLS; no S3; local file storage; no VAPT/SOC2 |
| **Observability** | No metrics, dashboards, or SLOs |
| **Billing UI** | No checkout, plan selection, or usage-based gating |

---

## 3. What Is Needed for VC-Ready, Revenue-Generating SaaS?

### Tier 1 – Must-Have (Pre-Revenue / Early Traction)

1. **Real RAG pipeline**
   - pgvector with similarity search
   - Ingest FCA Handbook + key UK regulations (SYSC, COBS, PRIN, GDPR, PSR)
   - Chat answers grounded in actual rules with verifiable citations

2. **Content-aware compliance scoring**
   - Map regulations to controls
   - Compare uploaded policies to regulatory requirements
   - Score reflects coverage and gaps, not just “do you have docs?”

3. **PDF/document parsing**
   - Support PDF and Word for policy uploads
   - Extract text reliably for ingestion and analysis

4. **Billing & monetization**
   - Stripe Checkout for plans (Starter, Growth, Enterprise)
   - Usage limits (e.g. scans/month, documents, chat messages)
   - Clear upgrade path

5. **Production infra**
   - S3 (or equivalent) for documents
   - Managed Postgres with pgvector
   - Environment-based config and secrets

### Tier 2 – Differentiators (Growth / Enterprise)

6. **Regulatory freshness**
   - Automated ingestion of FCA/regulator updates
   - Alerts when rules affecting a company change

7. **Audit-grade logging**
   - Immutable AI audit trail
   - Exportable for supervisory requests

8. **Legal review layer**
   - Human approval for high-risk AI outputs
   - Reviewer dashboard and workflow

9. **Security hardening**
   - RLS for tenant isolation
   - SOC2-aligned controls and evidence

### Tier 3 – Scale & Trust

10. **Observability**
    - Metrics, dashboards, alerting
    - SLOs (e.g. p95 &lt; 2s for chat)

11. **Model grounding & validation**
    - Citation verification
    - Confidence scoring
    - No hallucinated rule references

---

## 4. How Are We Implementing the Hardening Plan?

**Current status**: The hardening plan exists in `docs/hardening-plan.md` but **no phases have been executed** beyond Phase 0 (baseline). The app is stable for internal demos but not regulator-ready.

**Recommended execution order**:

| Phase | Focus | Effort | Business Impact |
|-------|-------|--------|-----------------|
| **Phase 1** | Real RAG + pgvector | 2–3 weeks | Chat becomes credible; citations real |
| **Phase 5 (partial)** | Citation validation + confidence | 1 week | Reduces hallucination risk |
| **Phase 1 (extend)** | Ingest FCA/SYSC/COBS/PRIN | 1–2 weeks | Regulatory coverage |
| **Tier 1 items** | PDF parsing, content-aware scoring, billing UI | 2–3 weeks | Monetization + differentiation |
| **Phase 3** | Audit logging + legal review | 2 weeks | Enterprise trust |
| **Phase 2** | Regulatory freshness | 2 weeks | Ongoing value |
| **Phase 4** | RLS, S3, secrets | 1–2 weeks | Security posture |
| **Phase 6** | Observability | 1 week | Operational maturity |

---

## 5. Serious Ideas to Improve Further

### A. Product Strategy

**1. Narrow the wedge**
- Focus first on **one regulation** (e.g. SYSC) or **one use case** (e.g. “Are we ready for FCA authorisation?”).
- Deliver a “SYSC readiness score” that is clearly derived from real rules.
- Easier to explain to investors and customers than a generic “compliance score.”

**2. Compliance-as-a-Service positioning**
- Position as “continuous compliance monitoring” rather than one-off audits.
- Emphasise: regulatory change alerts, document gap analysis, and AI-assisted Q&A.
- Differentiate from static checklists and manual consultants.

**3. Land-and-expand**
- Free tier: limited scans, basic chat, 1–2 users.
- Paid: more scans, documents, team seats, exportable reports.
- Enterprise: SSO, audit logs, dedicated support, custom regulations.

### B. Technical Improvements

**4. Regulation-to-control mapping**
- Define a `RegulationControl` (or similar) model: which regulation sections map to which controls.
- Scoring engine evaluates: “Does the company’s policy document cover this control?”
- Use embeddings to compare policy chunks to regulation chunks and compute coverage.

**5. Pluggable document extractors**
- Abstract `DocumentExtractor` interface.
- Implement: `TextExtractor`, `PdfExtractor` (e.g. pdf-parse or Unpdf), `DocxExtractor`.
- Enables incremental addition of formats without rewriting the pipeline.

**6. Async scan pipeline**
- Move heavy scans to a queue (e.g. Inngest, BullMQ, or serverless).
- Return scan ID immediately; poll or webhook for completion.
- Prevents timeouts and improves UX for large document sets.

**7. Structured output for reports**
- Define report schema (executive summary, issues by severity, recommended actions, regulation references).
- Generate HTML/PDF from template + data.
- Enables white-label and custom branding.

### C. Go-to-Market & Trust

**8. Compliance advisory board**
- Engage 1–2 UK compliance consultants to validate outputs and positioning.
- Use for credibility in sales and fundraising.

**9. Clear disclaimers**
- “Compliance Copilot assists with compliance; it does not constitute legal advice.”
- Surface in UI and in AI responses.
- Reduces liability and sets expectations.

**10. Case studies & benchmarks**
- Publish anonymised “typical fintech” profiles and scores.
- “Companies like yours score X on average; here’s how to improve.”
- Helps with positioning and SEO.

---

## 6. Summary: Honest State of Play

| Dimension | Current | Target (VC-Ready) |
|-----------|---------|------------------|
| **Compliance score** | Checklist (profile + doc types) | Content-aware, regulation-mapped |
| **RAG** | Stub (no similarity search) | Real pgvector + FCA corpus |
| **Chat** | Works but ungrounded | Citations verified, confidence scored |
| **Documents** | Text only, local storage | PDF/Word, S3, encrypted |
| **Billing** | Webhook only | Checkout, plans, usage limits |
| **Security** | App-level tenant isolation | RLS, encryption, SOC2 path |
| **Audit** | None | Immutable logs, legal review |
| **Regulatory data** | Manual upload only | Automated ingestion + alerts |

**Bottom line**: The architecture is solid and the foundation is clean. The main gaps are **real RAG**, **regulation-aware scoring**, **monetization**, and **trust/audit**. Executing Phase 1 + Tier 1 items would move the product from “impressive demo” to “sellable SaaS.” The hardening plan is the right roadmap; it needs to be executed in priority order with clear milestones.
