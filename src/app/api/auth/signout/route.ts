import { NextResponse } from "next/server";
import { buildClearSessionCookie } from "@/server/auth/session";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const base = `${url.protocol}//${url.host}`;
  const response = NextResponse.redirect(`${base}/`, 303);
  response.headers.append("Set-Cookie", buildClearSessionCookie());
  return response;
}

