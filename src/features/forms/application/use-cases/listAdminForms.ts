import type { FormEntity } from "@/features/forms/domain/types";
import type { FormRepository } from "@/features/forms/infrastructure/formRepository";

export async function executeListAdminForms(repository: FormRepository): Promise<FormEntity[]> {
  return repository.listAdmin();
}
