import { NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/server/auth/session";
import { ReportService } from "@/server/reports/service";

type RouteParams = {
  params: {
    scanId: string;
  };
};

export async function GET(request: Request, { params }: RouteParams) {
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

  const report = await ReportService.generateComplianceReport({
    companyId: session.user.companyId,
    scanId: params.scanId
  });

  if (!report) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ report }, { status: 200 });
}

