import type { FormEntity } from "@/features/forms/domain/types";
import type { FormRepository } from "@/features/forms/infrastructure/formRepository";

export async function executeGetFormById(repository: FormRepository, id: string): Promise<FormEntity | null> {
  return repository.getById(id);
}
