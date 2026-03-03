## Compliance Copilot

AI-powered, multi-tenant compliance copilot for UK fintech startups. Built with **Next.js 14**, **TypeScript**, **PostgreSQL + pgvector**, and **Prisma**.

### Features

- **Multi-tenant SaaS** with company-scoped data and RBAC.
- **Authentication** with secure session cookies and email/password sign-in.
- **Company onboarding** and regulatory profile management.
- **Document upload + ingestion** with text extraction and embeddings.
- **RAG-backed chat assistant** for compliance questions with risk levels and citations.
- **Compliance scans** using a deterministic scoring engine.
- **Report generator** for audit-ready summaries.
- **Stripe-ready billing** hooks and subscription status tracking.
- **Mobile-first PWA UI** built on Next.js App Router.

### Tech Stack

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, PWA manifest.
- **Backend**: Next.js route handlers + server actions, modular domain services in `src/server`.
- **Database**: PostgreSQL 16 with `pgvector` extension, Prisma ORM.
- **AI**: OpenAI (or compatible) for chat + embeddings via an adapter layer.
- **Billing**: Stripe subscriptions with webhook handling.

### Getting Started (Local)

1. **Install dependencies**

```bash
npm install
```

2. **Copy environment file**

```bash
cp .env.example .env
```

Update `.env` with your real connection string and secrets:

- `DATABASE_URL` for your Postgres instance.
- `OPENAI_API_KEY` for chat + embeddings.
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` (or leave unset during local dev if not testing billing).
- `SESSION_SECRET` – a long random string (\>= 32 chars).

3. **Start Postgres with pgvector (docker-compose)**

```bash
docker compose up -d db
```

This runs a Postgres 16 instance with `pgvector` ready to use.

4. **Apply Prisma schema**

Generate the Prisma client and sync the schema:

```bash
npx prisma generate
npx prisma db push
```

Later you can introduce migrate-based workflows (`prisma migrate dev`) once you start evolving the schema.

5. **Run the app**

```bash
npm run dev
```

The app will be available at `http://localhost:3000`.

### Running with Docker

Build and run the full stack (app + database):

```bash
docker compose up --build
```

This uses:

- `Dockerfile` for the Next.js app.
- `docker-compose.yml` for app + Postgres with pgvector.

### pgvector & Embeddings

- The Prisma `Embedding` model stores embeddings alongside metadata.
- The `RagService` in `src/server/rag/service.ts` provides:
  - `ingestText` – chunk + embed + store.
  - `retrieveContext` – fetch relevant chunks (initial implementation uses simple filters).
  - `answerComplianceQuestion` – RAG pipeline that builds a context string and calls the LLM adapter.
- To fully leverage `pgvector`, you can introduce a migration that:
  - Creates a `vector` column and index (e.g. `USING ivfflat`).
  - Adds a `prisma.$queryRaw`-based retrieval using `<->` distance for semantic search.

The current implementation keeps this layer abstracted, so refinement to pgvector similarity can be added without changing the public service APIs.

### Key Directories

- `src/app` – App Router pages and API route handlers.
  - `api/auth/*` – sign-in/sign-out/signup.
  - `api/chat` – RAG-backed chat endpoint.
  - `api/documents` – secure document upload + ingestion.
  - `api/compliance/*` – scans and scan history.
  - `api/reports/[scanId]` – compliance report retrieval.
  - `api/regulations/ingest` – regulatory KB ingestion (admin/compliance roles).
  - `api/billing/webhook` – Stripe webhook endpoint.
- `src/server` – domain and infrastructure services:
  - `auth` – authentication, password hashing, sessions.
  - `company` – company profiles and onboarding.
  - `documents` – document metadata lifecycle.
  - `regulations` – regulatory knowledge base.
  - `ai` – LLM adapter and embeddings client.
  - `rag` – chunking + retrieval + RAG orchestration.
  - `compliance` – scoring engine and scan orchestrator.
  - `chat` – compliance assistant orchestration.
  - `reports` – report generation service.
  - `billing` – Stripe integration and subscription status updates.

### Security Considerations

- **Multi-tenancy**: all tenant data includes a `companyId` and services always scope queries appropriately.
- **Sessions**: HMAC-signed session tokens stored in HttpOnly, Secure, SameSite=Strict cookies.
- **Uploads**: document uploads are validated, size-limited, and stored under a dedicated `uploads/` directory (swap for S3 or other object storage in production).
- **AI safety**: chat responses are constrained via a system prompt and structured JSON output; prompts are constructed only from tenant-scoped context.

### Next Steps

- Integrate pgvector similarity search via raw SQL queries for higher-quality retrieval.
- Expand document extraction to support PDFs/Office files with a dedicated parsing pipeline.
- Build richer admin tooling for regulatory content curation and plan management in Stripe.

