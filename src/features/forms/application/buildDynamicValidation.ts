import { z, ZodTypeAny } from "zod";
import { FormField } from "@/features/forms/domain/types";

export function buildDynamicValidation(fields: FormField[]) {
  const shape: Record<string, ZodTypeAny> = {};

  for (const field of fields) {
    if (field.type === "number") {
      let validator: ZodTypeAny = field.required
        ? z.coerce.number({ invalid_type_error: `${field.label} must be a number` })
        : z.union([z.coerce.number(), z.nan()]).optional().transform((v) => (Number.isNaN(v) ? undefined : v));

      if (typeof field.min === "number") {
        validator = validator.refine((value: number | undefined) => value === undefined || value >= field.min!, `${field.label} must be at least ${field.min}`);
      }

      if (typeof field.max === "number") {
        validator = validator.refine((value: number | undefined) => value === undefined || value <= field.max!, `${field.label} must be at most ${field.max}`);
      }

      shape[field.id] = validator;
      continue;
    }

    let validator: ZodTypeAny = field.required ? z.string().min(1, `${field.label} is required`) : z.string().optional();

    if (typeof field.minLength === "number") {
      validator = validator.refine((value: string | undefined) => !value || value.length >= field.minLength!, `${field.label} must be at least ${field.minLength} chars`);
    }

    if (typeof field.maxLength === "number") {
      validator = validator.refine((value: string | undefined) => !value || value.length <= field.maxLength!, `${field.label} must be at most ${field.maxLength} chars`);
    }

    shape[field.id] = validator;
  }

  return z.object(shape);
}
