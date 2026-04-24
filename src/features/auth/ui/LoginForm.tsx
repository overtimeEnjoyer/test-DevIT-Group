import { Form, useNavigation } from "@remix-run/react";
import { Button } from "@/shared/components/Button";
import { Input } from "@/shared/components/Input";

interface Props {
  error?: string | null;
}

export function LoginForm({ error }: Props) {
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  return (
    <Form method="post" className="mx-auto max-w-md space-y-4 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
      <div className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 p-4 text-white">
        <p className="text-xs uppercase tracking-wide text-indigo-100">Welcome back</p>
        <h1 className="text-2xl font-bold">Admin sign in</h1>
      </div>
      <Input name="email" type="email" defaultValue="admin@example.com" autoComplete="email" />
      <Input name="password" type="password" defaultValue="admin123" autoComplete="current-password" />
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <Button className="w-full bg-indigo-600 hover:bg-indigo-700" type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Signing in..." : "Sign in"}
      </Button>
    </Form>
  );
}
