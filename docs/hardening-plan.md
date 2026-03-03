## Compliance Copilot – Production Hardening Plan

This document outlines a **phased roadmap** to take the current Compliance Copilot implementation from an internal prototype to a **regulator‑grade, FCA‑ready system**.

Each phase includes **objectives, key changes, and acceptance criteria**.

---

### Phase 0 – Baseline Stabilization (Current State)

**Objectives**

- Ensure the existing app is stable for internal testing with synthetic/low‑risk data.
- Confirm basic flows (auth, onboarding, uploads, scans, chat, reports) work end‑to‑end.

**Key Checks**

- Verify:
  - `npm run dev` works locally.
  - `prisma db push` applies the schema to Postgres with `pgvector` enabled.
  - Sign‑in, onboarding, document upload, scan run, chat, and reports pages load without errors.

**Acceptance Criteria**

- No uncaught errors in core flows under light load.
- Clear README and `.env.example` for local setup.

---

### Phase 1 – Real RAG Pipeline & pgvector

**Objectives**

- Implement a **true retrieval‑augmented generation pipeline** with question embeddings and vector similarity search.
- Prepare for ingesting real regulatory corpora (FCA Handbook, SYSC, COBS, PRIN, GDPR, UK DPDIB, PSR).

**Key Changes**

1. **Token‑Aware Chunking**
   - Introduce a tokenizer (e.g. tiktoken or provider‑specific) and refactor `chunkText` to:
     - Produce chunks targeting ~500 tokens.
     - Attach rich metadata per chunk: `regulation_id`, `citation`, `section`, `rule_number`, `jurisdiction`, `effective_from`, `version`.

2. **pgvector Integration**
   - Add a migration that:
     - Enables `pgvector` extension (`CREATE EXTENSION IF NOT EXISTS vector;`).
     - Changes `Embedding.vector` to a native vector column with a fixed dimension (e.g. `vector(3072)` for `text-embedding-3-large`).
     - Adds an ANN index (e.g. `USING ivfflat` with appropriate lists).
   - Update `EmbeddingService` to:
     - Store raw float arrays directly into the vector column.
     - Avoid JSON‑in‑Bytes hacks.

3. **Question → Embedding → KNN Search**
   - Extend `RagService` with:
     - `embedQuestion(question: string)` using the embedding endpoint.
     - `retrieveBySimilarity(embedding: number[], filters, k)` using `prisma.$queryRaw` to perform:
       - `ORDER BY vector <-> $question_embedding LIMIT k`.
   - Update `answerComplianceQuestion` to:
     - Embed the user question.
     - Use similarity search to retrieve top‑k chunks (not just recent ones).
     - Pass both chunks and their structured metadata into the LLM prompt.

4. **Embedding Model Upgrade**
   - Switch to `text-embedding-3-large` (or equivalent high‑quality model).
   - Update environment/config to allow easy model swaps.

**Acceptance Criteria**

- Given synthetic FCA‑style documents, the system:
  - Retrieves relevant rules by semantic similarity.
  - Cites actual ingested sections instead of hallucinating rule references.

---

### Phase 2 – Regulatory Data Freshness & Monitoring

**Objectives**

- Keep the regulatory knowledge base **current** with FCA Handbook and related sources.
- Alert affected companies when relevant rules change.

**Key Changes**

1. **Ingestion Pipelines**
   - Build a separate ingestion worker (cron job, queue worker, or scheduled serverless function) that:
     - Monitors FCA Handbook RSS/API and other official feeds for SYSC, COBS, PRIN, PSR, etc.
     - Downloads/update source documents and stores raw versions with checksums.

2. **Versioned Chunking & Re‑Embedding**
   - Extend `Regulation` and `Embedding.metadata` with:
     - `source_checksum`, `chunk_version`, `superseded_by_chunk_id?`, `supersedes_chunk_id?`.
   - On document change:
     - Re‑chunk and re‑embed only the affected sections.
     - Mark old chunks as superseded instead of deleting.

3. **Impact Analysis & Alerts**
   - Implement a job that:
     - For each updated chunk, evaluates which `CompanyProfile`s are in scope (e.g. business type, jurisdiction, service type).
     - Creates `regulatory_alerts` (new table) with:
       - `company_id`, `regulation_id`, `chunk_id`, `change_type`, `summary`, `effective_date`.
   - UI and email/notification hooks so compliance officers see a feed of regulatory updates that affect them.

**Acceptance Criteria**

- When a regulatory document is updated:
  - New chunks are ingested and old ones versioned.
  - Impacted companies see alerts within a defined SLA (e.g. 24 hours).

---

### Phase 3 – Audit‑Grade Logging & Legal Review Layer

**Objectives**

- Provide an **immutable audit trail** of AI activity that can satisfy FCA supervisory requests.
- Introduce a **human‑in‑the‑loop** review process for high‑risk outputs.

**Key Changes**

1. **Immutable AI Audit Logs**
   - New table `ai_audit_logs` with fields:
     - `id, company_id, user_id, model_name, model_version, prompt_json, context_chunk_ids, response_json, prompt_hash, response_hash, created_at`.
   - Instrument `OpenAiLlmClient` / `RagService` / `ChatService` to:
     - Log every model call with canonicalized JSON of prompt+context and response.
     - Compute SHA‑256 hashes for both and store them.
   - Prohibit updates/deletes to this table at the application layer; consider DB‑level rules or append‑only partitioning.

2. **Legal Review Queue**
   - New table `ai_review_items`:
     - `id, company_id, created_by_user_id, audit_log_id, status (pending/approved/rejected), reviewer_user_id, reviewed_at, reviewer_notes`.
   - Logic:
     - High/critical risk answers or certain intents automatically create **pending** review items.
     - Normal users see a disclaimer and limited view until approved.
   - UI:
     - A reviewer dashboard for `COMPLIANCE_OFFICER`/`ADMIN` to approve or reject outputs, with full context.

**Acceptance Criteria**

- For any AI answer, you can prove:
  - What model, prompt, context, and response were used.
  - Who approved (or rejected) it and when.

---

### Phase 4 – Security Hardening & Compliance (RLS, Encryption, VAPT, SOC2 Support)

**Objectives**

- Enforce **defense‑in‑depth tenant isolation** and strong data protection.
- Prepare the platform to support a SOC2 Type II program and pass VAPT.

**Key Changes**

1. **Database Row‑Level Security**
   - Enable RLS on all multi‑tenant tables (`users`, `documents`, `embeddings`, `compliance_scans`, `compliance_issues`, `chat_logs`, `subscriptions`, etc.).
   - Use a session parameter (`app.current_company_id`) per DB connection and policies like:
     - `USING (company_id::text = current_setting('app.current_company_id', true))`.
   - Update Prisma client initialization to set this parameter on each request based on the authenticated session.

2. **Encryption**
   - Ensure:
     - DB at rest encryption is enabled (managed Postgres).
     - TLS in transit for all DB and external calls.
   - Replace local `uploads/` with S3 (or equivalent) with:
     - KMS‑backed encryption.
     - Private buckets and presigned URL access where needed.

3. **Secrets Management & Configuration**
   - Use a secrets manager (AWS Secrets Manager, GCP Secret Manager, Vault) in production.
   - Lock down environment‑specific config and ensure no secrets in source control.

4. **VAPT & SOC2 Alignment**
   - Ensure the codebase supports:
     - Centralized logging (app + infra).
     - Error and access monitoring.
     - Configurable retention policies.
   - Work with security partners to run VAPT and address findings.
   - Document controls and evidence collection for SOC2 (change management, access controls, backups, incident response).

**Acceptance Criteria**

- RLS correctly blocks cross‑tenant access even if application bugs exist.
- Encryption and secrets management satisfy internal security policy and external audit expectations.

---

### Phase 5 – Model Grounding, Validation & Confidence Scoring

**Objectives**

- Ensure AI outputs are **grounded in actual regulations** and communicate uncertainty clearly.

**Key Changes**

1. **Strict Grounding on Retrieved Chunks**
   - Provide the model with a machine‑readable list of allowed citation IDs (e.g. `chunk_id`, `regulation_id`, `citation`).
   - Update the system prompt to:
     - Disallow referencing rules not in the provided list.
     - Require that each citation’s `id` matches one of the allowed IDs.

2. **Post‑Generation Validation**
   - Implement a validator that:
     - Parses model output citations.
     - Checks each against `Regulation`/`Embedding.metadata`.
     - If any citation cannot be resolved, mark the answer as **unverified** and either:
       - Strip invalid citations and downgrade confidence, or
       - Trigger a second pass / ask the model to correct citations.

3. **Confidence Scoring**
   - Combine:
     - Retrieval similarity scores (e.g. mean/max similarity of top‑k chunks).
     - Presence of unverified claims or missing citations.
   - Derive a confidence metric (e.g. 0–1 or low/medium/high) to:
     - Gate whether high‑risk answers can bypass human review.
     - Display to users alongside risk level.

4. **Domain Specialization (Optional, Later)**
   - Evaluate:
     - Lightweight instruction‑tuning or RAG‑only specialization using UK fintech corpora.
   - Consider a smaller on‑prem or dedicated model for sensitive deployments.

**Acceptance Criteria**

- The system never cites a rule that is not present in the knowledge base.
- Each answer has:
  - Explicit risk level.
  - Confidence indicator.
  - Validated citations referencing specific sections of ingested regulations.

---

### Phase 6 – Operationalization & Observability

**Objectives**

- Make Compliance Copilot operationally reliable at scale.

**Key Changes**

1. **Monitoring & Alerting**
   - Instrument metrics (latency, error rates, model call volume, token usage).
   - Dashboards for:
     - RAG performance (hit rate, retrieval relevance).
     - Regulatory ingestion pipeline health.
     - Per‑tenant usage and risk distribution.

2. **Rate Limiting & Abuse Protection**
   - Per‑tenant and per‑user rate limits on chat and scans.
   - Throttling or shaping based on subscription tier.

3. **Backup & Disaster Recovery**
   - Regular DB backups with restore testing.
   - Versioned regulatory corpora with the ability to reconstruct past states.

**Acceptance Criteria**

- SLIs and SLOs defined and monitored (e.g. 95th percentile response < 2s for standard queries).
- On‑call engineers and compliance officers have the necessary observability to investigate issues.

