import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import { FormRepository } from "@/features/forms/infrastructure/formRepository";
import { executeGetFormById } from "@/features/forms/application/use-cases/getFormById";
import { FormBuilderEditor } from "@/features/forms/ui/FormBuilderEditor";
import { requireUser } from "@/features/auth/infrastructure/session.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
  await requireUser(request);
  const id = params.id;
  if (!id) {
    throw new Response("Not found", { status: 404 });
  }

  const form = await executeGetFormById(new FormRepository(), id);
  if (!form) {
    throw new Response("Not found", { status: 404 });
  }

  return json({ form });
}

export default function EditFormPage() {
  const { form } = useLoaderData<typeof loader>();

  return (
 
      <FormBuilderEditor mode="edit" initialForm={form} />

  );
}
