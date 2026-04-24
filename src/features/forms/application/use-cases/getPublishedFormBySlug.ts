import type { FormEntity } from "@/features/forms/domain/types";
import type { FormRepository } from "@/features/forms/infrastructure/formRepository";

export async function executeGetPublishedFormBySlug(repository: FormRepository, slug: string): Promise<FormEntity | null> {
  const form = await repository.getBySlug(slug);
  if (!form || !form.published) {
    return null;
  }
  return form;
}
