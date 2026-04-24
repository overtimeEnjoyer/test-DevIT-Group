import type { FormInput } from "@/features/forms/domain/schemas";
import type { FormEntity } from "@/features/forms/domain/types";
import type { FormRepository } from "@/features/forms/infrastructure/formRepository";

export async function executeCreateForm(repository: FormRepository, userId: string, input: FormInput): Promise<FormEntity> {
  return repository.create(userId, input);
}
