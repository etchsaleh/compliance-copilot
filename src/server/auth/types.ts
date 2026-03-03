import type { UserRole } from "@prisma/client";

export type AuthenticatedUser = {
  id: string;
  companyId: string;
  role: UserRole;
  email: string;
  name?: string | null;
};

export type Session = {
  user: AuthenticatedUser;
};

