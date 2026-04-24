import bcrypt from "bcryptjs";
import { prisma } from "@/shared/infrastructure/prisma";
import type { AuthUser } from "@/features/auth/domain/authUser";

export async function verifyUserCredentials(email: string, password: string): Promise<AuthUser | null> {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return null;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    role: user.role
  };
}
