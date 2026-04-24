import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { formSubmitRequestSchema } from "@/features/forms/domain/schemas";
import { FormRepository } from "@/features/forms/infrastructure/formRepository";
import { executeSubmitForm } from "@/features/forms/application/use-cases/submitForm";
import { jsonAppError, jsonFromUnknownError } from "@/shared/http/actionJson.server";

const repository = new FormRepository();

export async function action({ request }: ActionFunctionArgs) {
  try {
    const body = (await request.json()) as unknown;
    const input = formSubmitRequestSchema.parse(body);
    const outcome = await executeSubmitForm(repository, input.slug, input.data);

    if (!outcome.ok) {
      if (outcome.code === "FORM_NOT_FOUND") {
        return jsonAppError("NOT_FOUND", outcome.message, 404);
      }
      return json(
        {
          error: {
            code: outcome.code,
            message: outcome.message,
            fieldErrors: outcome.fieldErrors
          }
        },
        { status: 400 }
      );
    }

    return json({ data: outcome.data });
  } catch (error) {
    return jsonFromUnknownError(error, "Failed to submit form");
  }
}
