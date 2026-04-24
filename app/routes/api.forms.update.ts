import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { formUpdateRequestSchema } from "@/features/forms/domain/schemas";
import { FormRepository } from "@/features/forms/infrastructure/formRepository";
import { executeUpdateForm } from "@/features/forms/application/use-cases/updateForm";
import { requireUser } from "@/features/auth/infrastructure/session.server";
import { jsonFromUnknownError } from "@/shared/http/actionJson.server";

const repository = new FormRepository();

export async function action({ request }: ActionFunctionArgs) {
  try {
    await requireUser(request);
    const body = (await request.json()) as unknown;
    const input = formUpdateRequestSchema.parse(body);
    const form = await executeUpdateForm(repository, input.id, input.payload);
    return json({ form });
  } catch (error) {
    return jsonFromUnknownError(error, "Failed to update form");
  }
}
