import type { AuthUser } from "@/features/auth/domain/authUser";
import { loginInputSchema } from "@/features/auth/domain/schemas";
import { verifyUserCredentials } from "@/features/auth/infrastructure/credentialAuth.server";

export type AuthenticateLoginResult =
  | { ok: true; user: AuthUser }
  | { ok: false; reason: "invalid_input" | "invalid_credentials" };

export async function authenticateLoginRequest(emailRaw: string, passwordRaw: string): Promise<AuthenticateLoginResult> {
  const parsed = loginInputSchema.safeParse({ email: emailRaw, password: passwordRaw });
  if (!parsed.success) {
    return { ok: false, reason: "invalid_input" };
  }

  const user = await verifyUserCredentials(parsed.data.email, parsed.data.password);
  if (!user) {
    return { ok: false, reason: "invalid_credentials" };
  }

  return { ok: true, user };
}
