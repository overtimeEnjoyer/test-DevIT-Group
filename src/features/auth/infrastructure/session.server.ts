import { createCookieSessionStorage, redirect } from "@remix-run/node";
import jwt from "jsonwebtoken";
import type { AuthUser } from "@/features/auth/domain/authUser";

const sessionSecret = process.env.NEXTAUTH_SECRET || "change-me-super-secret";

const storage = createCookieSessionStorage({
  cookie: {
    name: "__session",
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
    sameSite: "lax",
    secrets: [sessionSecret],
    secure: process.env.NODE_ENV === "production"
  }
});

export async function getSession(request: Request) {
  return storage.getSession(request.headers.get("Cookie"));
}

export async function createUserSession(user: AuthUser) {
  const session = await storage.getSession();
  const token = jwt.sign(user, sessionSecret, { expiresIn: "7d" });
  session.set("token", token);

  return {
    headers: {
      "Set-Cookie": await storage.commitSession(session)
    }
  };
}

export async function destroyUserSession(request: Request) {
  const session = await getSession(request);
  return redirect("/login", {
    headers: {
      "Set-Cookie": await storage.destroySession(session)
    }
  });
}

export async function requireUser(request: Request): Promise<AuthUser> {
  const session = await getSession(request);
  const token = session.get("token");

  if (!token || typeof token !== "string") {
    throw redirect("/login");
  }

  try {
    return jwt.verify(token, sessionSecret) as AuthUser;
  } catch {
    throw redirect("/login");
  }
}
