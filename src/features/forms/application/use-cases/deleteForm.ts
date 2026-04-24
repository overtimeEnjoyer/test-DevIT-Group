import type { FormRepository } from "@/features/forms/infrastructure/formRepository";

export async function executeDeleteForm(repository: FormRepository, id: string): Promise<void> {
  await repository.delete(id);
}
