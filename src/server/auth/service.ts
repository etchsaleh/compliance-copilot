import { prisma } from "@/server/db/client";
import type { AuthenticatedUser } from "./types";
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

type PasswordHashResult = {
  hash: string;
  salt: string;
};

function hashPassword(password: string, salt?: string): PasswordHashResult {
  const resolvedSalt = salt ?? randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, resolvedSalt, 64).toString("hex");
  return { hash: `${resolvedSalt}:${derivedKey}`, salt: resolvedSalt };
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const hashed = hashPassword(password, salt).hash.split(":")[1];
  return timingSafeEqual(Buffer.from(key, "hex"), Buffer.from(hashed, "hex"));
}

// Helper for other modules that need to create password hashes
export function generatePasswordHash(password: string): string {
  return hashPassword(password).hash;
}

export const AuthService = {
  async authenticateWithEmailPassword(
    email: string,
    password: string
  ): Promise<AuthenticatedUser | null> {
    const user = await prisma.user.findUnique({
      where: { email },
      include: { company: true }
    });

    if (!user) return null;
    if (!verifyPassword(password, user.passwordHash)) return null;

    return {
      id: user.id,
      companyId: user.companyId,
      role: user.role,
      email: user.email,
      name: user.name
    };
  },

  async createUser(params: {
    email: string;
    password: string;
    name?: string;
    companyId: string;
    role: Parameters<typeof prisma.user.create>[0]["data"]["role"];
  }): Promise<AuthenticatedUser> {
    const { hash } = hashPassword(params.password);
    const user = await prisma.user.create({
      data: {
        email: params.email,
        passwordHash: hash,
        name: params.name,
        role: params.role,
        companyId: params.companyId
      }
    });

    return {
      id: user.id,
      companyId: user.companyId,
      role: user.role,
      email: user.email,
      name: user.name
    };
  }
};

