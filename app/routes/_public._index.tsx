import { Link, useLoaderData } from "@remix-run/react";
import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { FormRepository } from "@/features/forms/infrastructure/formRepository";
import { executeListPublishedForms } from "@/features/forms/application/use-cases/listPublishedForms";

export async function loader(_: LoaderFunctionArgs) {
  const forms = await executeListPublishedForms(new FormRepository());
  return json({ forms });
}

export default function HomePage() {
  const { forms } = useLoaderData<typeof loader>();

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-600 to-violet-600 p-5 text-white">
        <div>
          <p className="text-xs uppercase tracking-wide text-indigo-100">Public area</p>
          <h1 className="text-2xl font-bold">Available forms</h1>
          <p className="text-sm text-indigo-100">Choose a published form and submit your response.</p>
        </div>
        <Link to="/admin/forms" className="rounded-md bg-white/20 px-3 py-2 text-sm font-medium hover:bg-white/30">
          Go to admin
        </Link>
      </div>

      {forms.length === 0 ? <p className="text-sm text-slate-500">No published forms yet.</p> : null}

      <ul className="grid gap-3">
        {forms.map((form) => (
          <li key={form.id} className="rounded-md border border-slate-200 bg-white p-4">
            <h2 className="font-semibold">{form.title}</h2>
            <p className="text-sm text-slate-600">{form.description}</p>
            <Link className="mt-2 inline-block text-sm text-blue-700 underline" to={`/forms/${form.slug}`}>
              Open form
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
