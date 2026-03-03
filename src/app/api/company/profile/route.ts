import { NextResponse } from "next/server";
import { z } from "zod";
import { SESSION_COOKIE, verifySessionToken } from "@/server/auth/session";
import { CompanyService } from "@/server/company/service";

const profileSchema = z.object({
  businessType: z.string().min(2),
  servicesOffered: z.string().min(2),
  customerGeography: z.string().min(2),
  dataHandlingPractices: z.string().min(2),
  licensingStatus: z.string().min(2),
  additionalNotes: z.string().optional()
});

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

  const profile = await CompanyService.getProfile(session.user.companyId);
  return NextResponse.json({ profile }, { status: 200 });
}

export async function POST(request: Request) {
  const session = getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const profile = await CompanyService.upsertProfile(session.user.companyId, parsed.data);

  return NextResponse.json({ profile }, { status: 200 });
}

