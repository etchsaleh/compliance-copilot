import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthService } from "@/server/auth/service";
import { buildSessionCookie, createSessionToken } from "@/server/auth/session";

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = signInSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const user = await AuthService.authenticateWithEmailPassword(
    parsed.data.email,
    parsed.data.password
  );

  if (!user) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const token = createSessionToken(user);
  const response = NextResponse.json(
    {
      user: {
        id: user.id,
        email: user.email,
        companyId: user.companyId,
        role: user.role,
        name: user.name
      }
    },
    { status: 200 }
  );

  response.headers.append("Set-Cookie", buildSessionCookie(token));
  return response;
}

