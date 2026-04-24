import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Link, useLoaderData, useRevalidator } from "@remix-run/react";
import { useCallback, useState } from "react";
import { FormRepository } from "@/features/forms/infrastructure/formRepository";
import { executeListAdminForms } from "@/features/forms/application/use-cases/listAdminForms";
import { requireUser } from "@/features/auth/infrastructure/session.server";
import { Button } from "@/shared/components/Button";

export async function loader({ request }: LoaderFunctionArgs) {
  await requireUser(request);
  const forms = await executeListAdminForms(new FormRepository());
  return json({ forms });
}

export default function AdminFormsPage() {
  const { forms } = useLoaderData<typeof loader>();
  const revalidator = useRevalidator();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = useCallback(
    async (id: string, title: string) => {
      if (!window.confirm(`Delete form "${title}"? This cannot be undone.`)) {
        return;
      }
      setDeleteError(null);
      setDeletingId(id);
      try {
        const response = await fetch("/api/forms/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id })
        });
        const payload = (await response.json().catch(() => ({}))) as {
          ok?: boolean;
          error?: { message?: string };
        };
        if (!response.ok) {
          setDeleteError(payload.error?.message ?? `Delete failed (${response.status})`);
          return;
        }
        revalidator.revalidate();
      } catch {
        setDeleteError("Network error. Please try again.");
      } finally {
        setDeletingId(null);
      }
    },
    [revalidator]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-2xl border border-indigo-100 bg-indigo-50 p-4">
        <div>
          <p className="text-xs uppercase tracking-wide text-indigo-500">Management</p>
          <h2 className="text-xl font-bold text-indigo-900">Forms</h2>
        </div>
        <Link to="/admin/forms/new" className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700">Create form</Link>
      </div>
      {deleteError ? <p className="text-sm text-red-600">{deleteError}</p> : null}
      {forms.length === 0 ? <p className="text-sm text-slate-500">No forms created.</p> : null}
      <ul className="space-y-2">
        {forms.map((form) => (
          <li key={form.id} className="rounded-md border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{form.title}</p>
                <p className="text-xs text-slate-500">/{form.slug}</p>
              </div>
              <span className={`rounded-full px-2 py-1 text-xs font-semibold ${form.published ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                {form.published ? "🚩 Published" : "🏷️ Draft"}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link
                to={`/admin/forms/${form.id}/edit`}
                className="inline-flex items-center justify-center rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-800 shadow-sm ring-indigo-100 transition hover:border-indigo-300 hover:bg-indigo-100 hover:text-indigo-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
              >
                Edit
              </Link>
              <Button
                type="button"
                className="bg-rose-600 text-sm hover:bg-rose-700"
                disabled={deletingId === form.id}
                onClick={() => handleDelete(form.id, form.title)}
              >
                {deletingId === form.id ? "Deleting…" : "Delete"}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
