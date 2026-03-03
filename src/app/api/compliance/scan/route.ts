import { NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/server/auth/session";
import { ComplianceScanOrchestrator } from "@/server/compliance/scanOrchestrator";

export async function POST(request: Request) {
  const cookieHeader = request.headers.get("cookie") ?? "";
  const sessionToken = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.split("=")[1];

  const session = verifySessionToken(sessionToken);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { scan, issues } = await ComplianceScanOrchestrator.runScanForCompany({
    companyId: session.user.companyId,
    triggeredById: session.user.id
  });

  return NextResponse.json(
    {
      scan,
      issues
    },
    { status: 201 }
  );
}

