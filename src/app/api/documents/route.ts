import { NextResponse } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/server/auth/session";
import { DocumentService } from "@/server/documents/service";
import { RagService } from "@/server/rag/service";
import type { DocumentType } from "@prisma/client";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

function getSessionFromRequest(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const sessionToken = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.split("=")[1];
  return verifySessionToken(sessionToken);
}

export async function GET(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const docs = await DocumentService.listForCompany(session.user.companyId);
  return NextResponse.json({ documents: docs }, { status: 200 });
}

export async function POST(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  const title = (formData.get("title") ?? "") as string;
  const type = (formData.get("type") ?? "OTHER") as DocumentType;

  if (!(file instanceof File) || !title) {
    return NextResponse.json({ error: "Missing file or title" }, { status: 400 });
  }

  const maxSizeBytes = 5 * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return NextResponse.json({ error: "File too large (max 5MB)" }, { status: 413 });
  }

  const uploadsDir = path.join(process.cwd(), "uploads");
  await mkdir(uploadsDir, { recursive: true });

  const storageKey = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
  const filePath = path.join(uploadsDir, storageKey);

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(filePath, buffer);

  const doc = await DocumentService.create({
    companyId: session.user.companyId,
    title,
    description: (formData.get("description") as string) || undefined,
    type,
    storageKey,
    mimeType: file.type || "application/octet-stream",
    sizeBytes: file.size
  });

  // Simple text extraction for text-based files.
  let extractedText: string | null = null;
  if (file.type.startsWith("text/") || file.type === "application/json") {
    extractedText = (await file.text()).slice(0, 30000);
  }

  if (extractedText) {
    await DocumentService.markStatus(doc.id, "PROCESSING");
    const updated = await DocumentService.attachExtractedText(doc.id, extractedText);
    await RagService.ingestText({
      sourceType: "DOCUMENT",
      sourceId: updated.id,
      companyId: session.user.companyId,
      rawText: extractedText,
      baseMetadata: {
        sourceTitle: updated.title,
        mimeType: updated.mimeType
      }
    });
  }

  return NextResponse.json({ documentId: doc.id }, { status: 201 });
}

