import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { FormRepository } from "@/features/forms/infrastructure/formRepository";
import { executeGetPublishedFormBySlug } from "@/features/forms/application/use-cases/getPublishedFormBySlug";
import { PublicFormRenderer } from "@/features/forms/ui/PublicFormRenderer";

export async function loader({ params }: LoaderFunctionArgs) {
  const slug = params.slug;
  if (!slug) {
    throw new Response("Not found", { status: 404 });
  }

  const form = await executeGetPublishedFormBySlug(new FormRepository(), slug);
  if (!form) {
    throw new Response("Not found", { status: 404 });
  }

  return json({ form });
}

export default function PublicFormPage() {
  const { form } = useLoaderData<typeof loader>();

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-600 to-purple-600 p-5 text-white">
        <p className="text-xs uppercase tracking-wide text-indigo-100">Published form</p>
        <h1 className="text-2xl font-bold">{form.title}</h1>
        <p className="text-indigo-100">{form.description}</p>
      </div>
      <PublicFormRenderer slug={form.slug} fields={form.schema.fields} />
    </div>
  );
}
