## Compliance Copilot – High-Level Architecture

### 1. Overview

Compliance Copilot is a **multi-tenant, mobile-first SaaS PWA** that helps UK fintech startups manage regulatory compliance using **retrieval-augmented generation (RAG)** over regulatory and company policy data.

The system is built on **Next.js 14 (App Router)** with a **modular, domain-driven backend** using PostgreSQL + Prisma (with `pgvector`) and a layered service architecture.

### 2. Logical Architecture

- **Presentation Layer (Next.js App Router)**
  - Mobile-first PWA UI (React + Tailwind CSS)
  - Pages:
    - Onboarding wizard
    - Dashboard (compliance score, key issues)
    - Compliance chat assistant
    - Audit scans & results
    - Document upload & analysis
    - Reports (audit, risk, summary)
    - Company & billing settings
  - Uses **server components** for data-heavy views and **client components** for interactive UX (chat, file upload).

- **API & Application Layer**
  - Implemented via **Next.js route handlers** and **server actions**.
  - Organized into **domain modules**:
    - `auth` – email/password auth, sessions, roles, tenant resolution.
    - `company` – company CRUD, profiles, onboarding flows.
    - `documents` – secure uploads, parsing, text extraction, policy metadata.
    - `regulations` – regulatory knowledge base, ingestion, versioning.
    - `rag` – embedding generation, vector search, context assembly.
    - `compliance` – scoring engine, issues, scans, risk classification.
    - `chat` – compliance assistant orchestration, chat logs, reasoning traces.
    - `reports` – report templates, generation, export (HTML/PDF).
    - `billing` – Stripe subscriptions, usage limits, plan enforcement.
  - Each module exposes **use cases/services** with clear interfaces, used by route handlers and server actions.

- **Domain & Service Layer**
  - **Auth Service**
    - Manages users, password hashing, sessions, and role-based access.
    - Enforces **tenant isolation** by always scoping to `company_id`.
  - **Company Profile Service**
    - Stores and retrieves firm-specific context: business type, services, geography, data handling, licensing.
    - Provides a **profile snapshot** used by the RAG and scoring engine to personalize responses.
  - **RAG Service**
    - Ingests regulations and company documents.
    - Normalizes, chunks, and embeds text into `pgvector`.
    - Performs **semantic search** and **hybrid filtering** (e.g., by jurisdiction, regulation, company, document type).
  - **Compliance Scoring Engine**
    - Deterministic rules engine that:
      - Maps regulatory obligations to controls.
      - Scores coverage and identifies gaps.
      - Outputs issues with severity, rationale, and recommended actions.
  - **Chat Reasoning Engine**
    - Orchestrates:
      1. Query understanding (intent classification).
      2. Retrieval from regulatory + company vectors.
      3. Prompt construction with explicit instructions & citations.
      4. LLM call through a provider-agnostic adapter.
      5. Post-processing into **structured answers** with risk levels & references.
  - **Document Ingestion Pipeline**
    - Validates and securely stores files (e.g., S3 or local in dev).
    - Extracts text (e.g., via simple text extraction initially, pluggable for OCR/PDF parsing).
    - Cleans, chunks, and sends to embeddings service.
  - **Billing Service**
    - Integrates with Stripe for:
      - Subscription plans.
      - Webhooks for lifecycle events.
      - Feature gating (e.g., max docs, scan frequency).

- **Infrastructure & Data Layer**
  - **PostgreSQL + pgvector**
    - Core relational data and vector embeddings in a single database.
  - **Prisma ORM**
    - Strongly-typed data access, migrations, and `pgvector` integration via native types or custom mappers.
  - **Object Storage (future-ready)**
    - Abstraction for storing documents (S3-compatible).
  - **Background Jobs (future-ready)**
    - For long-running ingestion and heavy scans (can start with synchronous jobs, later move to queue/worker).

### 3. Deployment & Runtime Architecture

- **Next.js App (Frontend + API)**
  - Dockerized application container.
  - Serves:
    - React pages (SSR/SSG).
    - Static assets (JS/CSS, PWA manifest, icons).
    - Route handlers for JSON APIs and server actions.

- **PostgreSQL with pgvector**
  - Single logical database with schemas/tables scoped by `company_id` for multi-tenancy.
  - `pgvector` extension enabled for semantic search over regulations and documents.

- **LLM Provider**
  - External LLM API (e.g., OpenAI), accessed via:
    - **LLM client adapter** interface.
    - Configured via environment variables (API key, model).
  - All LLM access funneled through a **single service** to enforce:
    - Prompt patterns.
    - Safety filters.
    - Error handling and rate limiting.

- **Stripe**
  - Used for subscription billing.
  - Webhooks integrated via secure route handlers.
  - Subscription status cached and enforced on every authenticated request.

### 4. Multi-Tenancy & Security Model

- **Tenant Model**
  - Every user belongs to exactly one `company`.
  - All domain data (`company_profiles`, `documents`, `compliance_scans`, `compliance_issues`, `chat_logs`, etc.) is associated with a `company_id`.
  - **All queries are scoped by `company_id`** at the service layer to prevent cross-tenant access.

- **Authentication & Authorization**
  - Email/password authentication with:
    - Strong password hashing.
    - Session cookies (HTTP-only, secure, same-site).
  - Roles:
    - `ADMIN` – manage company account, billing, user roles.
    - `COMPLIANCE_OFFICER` – manage policies, run scans, view all reports.
    - `USER` – use chat assistant, view limited reports.
  - Route handlers and server actions use **role-based guards** and tenant checks.

- **Secure Document Handling**
  - Only authenticated users (with appropriate role) may upload/download documents.
  - File metadata and access controlled via `company_id`.
  - Optional encryption at rest (via storage provider or database-level encryption).
  - Input validation and size/type limits on uploads.

- **Data Protection**
  - PII minimized in logs and prompts.
  - RAG prompts avoid leaking other tenants’ data by only retrieving embeddings filtered by `company_id` and `jurisdiction`.

### 5. RAG & Compliance Flow (End-to-End)

#### 5.1 Knowledge Base Ingestion (Regulations)
1. Admin uploads or imports a regulatory document into the **Regulations module**.
2. Text is:
   - Normalized (encoding, whitespace, headers/footers stripped).
   - Chunked into semantically meaningful sections with stable IDs.
3. Chunks are:
   - Embedded via the **Embeddings Service** using the LLM provider’s embedding API.
   - Stored in `pgvector`-backed `embeddings` table, linked to `regulations`.

#### 5.2 Company Document Ingestion
1. User uploads a policy/procedure or similar document.
2. The **Documents module**:
   - Validates file type and size.
   - Stores file in object storage (or local dev path) with metadata in DB.
3. A text extraction step:
   - Reads the document.
   - Cleans and chunks content.
   - Sends chunks for embeddings storage (linked to `documents` and `company_id`).

#### 5.3 Compliance Chat
1. User question is sent to **Chat Reasoning Engine**.
2. The engine:
   - Resolves `company_id` and role, loads **Company Profile**.
   - Classifies intent (e.g., “readiness”, “specific rule”, “policy gap”).
   - Calls **RAG Service** to retrieve:
     - Relevant regulations (by jurisdiction, business type).
     - Relevant company policies (by doc type, section).
3. Retrieved contexts + company profile are assembled into a **guardrailed prompt**.
4. LLM responds; engine:
   - Parses output into structured JSON (answer, risk level, citations).
   - Stores the conversation and context references in `chat_logs`.

#### 5.4 Compliance Scan
1. User clicks **“Run Compliance Scan”**.
2. **Compliance Scoring Engine**:
   - Pulls applicable regulatory requirements from knowledge base.
   - Evaluates coverage using:
     - Company profile.
     - Ingested policy documents and their embeddings.
   - Produces:
     - Overall score (0–100).
     - Issues with severity and impact.
     - Recommended actions (linked back to regulations and document gaps).
3. Results are stored in `compliance_scans` and `compliance_issues`.
4. Dashboard and reports consume this data for visualization and exports.

### 6. Deployment Topology (Initial)

- **Single Next.js App Container**
  - Runs:
    - Web server (SSR + static).
    - Route handler APIs.
    - Server actions.
  - Scales horizontally via container orchestration (e.g., Vercel, Kubernetes, ECS).

- **PostgreSQL Cluster**
  - Managed Postgres instance (e.g., RDS, Cloud SQL, Neon) with `pgvector`.
  - Regular backups and point-in-time recovery.

- **External Services**
  - LLM provider (API-based).
  - Stripe (billing).
  - Object storage (S3-compatible) for document files.

### 7. Architectural Principles

- **Modular, Domain-Oriented Design**
  - Group code by domain (`auth`, `company`, `documents`, `regulations`, `rag`, `compliance`, `chat`, `reports`, `billing`) rather than by technical layer only.

- **Separation of Concerns**
  - UI components are dumb/presentational where possible.
  - Route handlers/server actions are thin, delegating to domain services.
  - Domain services encapsulate business rules and data access patterns.

- **Provider Abstractions**
  - LLM and embedding providers behind interfaces for easy swapping.
  - Storage and email providers similarly abstracted.

- **Security by Design**
  - Tenant isolation at the service and query level.
  - Strong auth and RBAC middleware.
  - Zero trust between tenants; no cross-company queries in any code path.

- **Explainability**
  - Compliance scoring engine and chat responses produce:
    - Explicit references to regulations and documents.
    - Human-readable rationales and risk categories.

