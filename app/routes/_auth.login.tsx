import type { ActionFunctionArgs } from "@remix-run/node";
import { json, redirect } from "@remix-run/node";
import { useActionData } from "@remix-run/react";
import { authenticateLoginRequest } from "@/features/auth/application/authenticateUser.server";
import { createUserSession } from "@/features/auth/infrastructure/session.server";
import { LoginForm } from "@/features/auth/ui/LoginForm";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const result = await authenticateLoginRequest(email, password);
  if (!result.ok) {
    return json({ error: "Invalid credentials" }, { status: 400 });
  }

  const sessionHeaders = await createUserSession(result.user);
  return redirect("/admin/forms", sessionHeaders);
}

export default function LoginPage() {
  const actionData = useActionData<typeof action>();

  return <LoginForm error={actionData?.error} />;
}
