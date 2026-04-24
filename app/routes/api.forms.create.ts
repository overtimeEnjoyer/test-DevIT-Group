import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { formInputSchema } from "@/features/forms/domain/schemas";
import { FormRepository } from "@/features/forms/infrastructure/formRepository";
import { executeCreateForm } from "@/features/forms/application/use-cases/createForm";
import { requireUser } from "@/features/auth/infrastructure/session.server";
import { jsonFromUnknownError } from "@/shared/http/actionJson.server";

const repository = new FormRepository();

export async function action({ request }: ActionFunctionArgs) {
  try {
    const user = await requireUser(request);
    const body = (await request.json()) as unknown;
    const payload = formInputSchema.parse(body);
    const form = await executeCreateForm(repository, user.id, payload);
    return json({ form });
  } catch (error) {
    return jsonFromUnknownError(error, "Failed to create form");
  }
}
