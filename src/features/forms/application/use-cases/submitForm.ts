import { buildDynamicValidation } from "@/features/forms/application/buildDynamicValidation";
import { mapSubmissionIdsToReadableKeys } from "@/features/forms/application/mapSubmissionToReadableKeys";
import type { FormRepository } from "@/features/forms/infrastructure/formRepository";

export type SubmitFormOutcome =
  | { ok: true; data: Record<string, unknown> }
  | { ok: false; code: "FORM_NOT_FOUND" | "VALIDATION_ERROR"; message: string; fieldErrors?: Record<string, string[] | undefined> };

export async function executeSubmitForm(repository: FormRepository, slug: string, payload: Record<string, unknown>): Promise<SubmitFormOutcome> {
  const form = await repository.getBySlug(slug);
  if (!form || !form.published) {
    return { ok: false, code: "FORM_NOT_FOUND", message: "Form not found or not published" };
  }

  const validator = buildDynamicValidation(form.schema.fields);
  const parsed = validator.safeParse(payload);
  if (!parsed.success) {
    const fieldErrors = parsed.error.flatten().fieldErrors as Record<string, string[] | undefined>;
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Submission does not match form rules",
      fieldErrors
    };
  }

  const data = mapSubmissionIdsToReadableKeys(form.schema.fields, parsed.data as Record<string, unknown>);
  await repository.createSubmission(form.id, data);
  return { ok: true, data };
}
