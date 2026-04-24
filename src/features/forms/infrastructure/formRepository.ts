import { Prisma } from "@prisma/client";
import { FormInput } from "@/features/forms/domain/schemas";
import { FormEntity } from "@/features/forms/domain/types";
import { prisma } from "@/shared/infrastructure/prisma";

function mapForm(form: {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  published: boolean;
  schema: Prisma.JsonValue;
  createdAt: Date;
  updatedAt: Date;
}): FormEntity {
  return {
    ...form,
    schema: form.schema as unknown as FormEntity["schema"]
  };
}

export class FormRepository {
  async create(userId: string, input: FormInput): Promise<FormEntity> {
    const created = await prisma.form.create({ data: { ...input, createdById: userId, description: input.description ?? null } });
    return mapForm(created);
  }

  async update(id: string, input: FormInput): Promise<FormEntity> {
    const updated = await prisma.form.update({ where: { id }, data: { ...input, description: input.description ?? null } });
    return mapForm(updated);
  }

  async delete(id: string): Promise<void> {
    await prisma.form.delete({ where: { id } });
  }

  async listAdmin(): Promise<FormEntity[]> {
    const forms = await prisma.form.findMany({ orderBy: { createdAt: "desc" } });
    return forms.map(mapForm);
  }

  async listPublished(): Promise<FormEntity[]> {
    const forms = await prisma.form.findMany({ where: { published: true }, orderBy: { createdAt: "desc" } });
    return forms.map(mapForm);
  }

  async getById(id: string): Promise<FormEntity | null> {
    const form = await prisma.form.findUnique({ where: { id } });
    return form ? mapForm(form) : null;
  }

  async getBySlug(slug: string): Promise<FormEntity | null> {
    const form = await prisma.form.findUnique({ where: { slug } });
    return form ? mapForm(form) : null;
  }

  async createSubmission(formId: string, data: Record<string, unknown>): Promise<void> {
    await prisma.submission.create({ data: { formId, data: data as Prisma.InputJsonValue } });
  }
}
