import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { formDeleteRequestSchema } from "@/features/forms/domain/schemas";
import { FormRepository } from "@/features/forms/infrastructure/formRepository";
import { executeDeleteForm } from "@/features/forms/application/use-cases/deleteForm";
import { requireUser } from "@/features/auth/infrastructure/session.server";
import { jsonAppError, jsonFromUnknownError } from "@/shared/http/actionJson.server";

const repository = new FormRepository();

export async function action({ request }: ActionFunctionArgs) {
  try {
    await requireUser(request);
    const body = (await request.json()) as unknown;
    const { id } = formDeleteRequestSchema.parse(body);

    const existing = await repository.getById(id);
    if (!existing) {
      return jsonAppError("NOT_FOUND", "Form not found", 404);
    }

    await executeDeleteForm(repository, id);
    return json({ ok: true });
  } catch (error) {
    return jsonFromUnknownError(error, "Failed to delete form");
  }
}
