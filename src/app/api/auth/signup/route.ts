import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/server/db/client";
import { generatePasswordHash } from "@/server/auth/service";
import { createSessionToken, buildSessionCookie } from "@/server/auth/session";

const signupSchema = z.object({
  companyName: z.string().min(2),
  companySlug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  adminEmail: z.string().email(),
  adminPassword: z.string().min(8),
  adminName: z.string().min(1)
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const exists = await prisma.company.findUnique({
    where: { slug: parsed.data.companySlug }
  });
  if (exists) {
    return NextResponse.json({ error: "Company slug already in use" }, { status: 409 });
  }

  const result = await prisma.$transaction(async (tx) => {
    const company = await tx.company.create({
      data: {
        name: parsed.data.companyName,
        slug: parsed.data.companySlug
      }
    });

    const passwordHash = generatePasswordHash(parsed.data.adminPassword);

    const user = await tx.user.create({
      data: {
        email: parsed.data.adminEmail,
        passwordHash,
        name: parsed.data.adminName,
        role: "ADMIN",
        companyId: company.id
      }
    });

    return { company, user };
  });

  const token = createSessionToken({
    id: result.user.id,
    companyId: result.company.id,
    role: "ADMIN",
    email: result.user.email,
    name: result.user.name
  });

  const response = NextResponse.json(
    {
      company: {
        id: result.company.id,
        name: result.company.name,
        slug: result.company.slug
      },
      adminUserId: result.user.id
    },
    { status: 201 }
  );

  response.headers.append("Set-Cookie", buildSessionCookie(token));
  return response;
}

