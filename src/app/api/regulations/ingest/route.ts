import { NextResponse } from "next/server";
import { z } from "zod";
import { verifySessionToken, SESSION_COOKIE } from "@/server/auth/session";
import { RegulationService } from "@/server/regulations/service";
import { RagService } from "@/server/rag/service";

const ingestSchema = z.object({
  title: z.string().min(3),
  citation: z.string().optional(),
  jurisdiction: z.string().min(2),
  regulator: z.string().optional(),
  version: z.string().optional(),
  status: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  rawText: z.string().min(50)
});

export async function POST(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const sessionToken = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.split("=")[1];

  const session = verifySessionToken(sessionToken);
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "COMPLIANCE_OFFICER")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ingestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const regulation = await RegulationService.create({
    title: parsed.data.title,
    citation: parsed.data.citation,
    jurisdiction: parsed.data.jurisdiction,
    regulator: parsed.data.regulator,
    version: parsed.data.version,
    status: parsed.data.status,
    sourceUrl: parsed.data.sourceUrl
  });

  await RagService.ingestText({
    sourceType: "REGULATION",
    sourceId: regulation.id,
    rawText: parsed.data.rawText,
    baseMetadata: {
      sourceTitle: regulation.title,
      jurisdiction: regulation.jurisdiction
    }
  });

  return NextResponse.json(
    {
      regulationId: regulation.id
    },
    { status: 201 }
  );
}

