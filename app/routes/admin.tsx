import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, Link, Outlet, useLoaderData } from "@remix-run/react";
import { requireUser } from "@/features/auth/infrastructure/session.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requireUser(request);
  return json({ user });
}

export default function AdminLayout() {
  const { user } = useLoaderData<typeof loader>();

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between rounded-2xl border border-indigo-100 bg-gradient-to-r from-slate-900 to-indigo-900 p-5 text-white">
        <div>
          <p className="text-xs uppercase tracking-wide text-indigo-200">Admin area</p>
          <h1 className="text-xl font-semibold">Form Builder Console</h1>
          <p className="text-sm text-indigo-200">{user.email}</p>
        </div>
        <div className="space-x-2 text-sm">
          <Link to="/admin/forms" className="rounded-md bg-white/15 px-3 py-2 hover:bg-white/25">Forms</Link>
          <Link to="/" className="rounded-md bg-white/15 px-3 py-2 hover:bg-white/25">Public</Link>
          <Form method="post" action="/logout" className="inline">
            <button type="submit" className="rounded-md bg-rose-500/80 px-3 py-2 hover:bg-rose-500">Sign out</button>
          </Form>
        </div>
      </header>
      <Outlet />
    </div>
  );
}
