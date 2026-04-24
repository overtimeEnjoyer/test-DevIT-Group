import { z } from "zod";

const baseFieldSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  placeholder: z.string().optional(),
  required: z.boolean().optional()
});

const textFieldSchema = baseFieldSchema.extend({
  type: z.literal("text"),
  minLength: z.number().int().positive().optional(),
  maxLength: z.number().int().positive().optional()
});

const numberFieldSchema = baseFieldSchema.extend({
  type: z.literal("number"),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().positive().optional()
});

const textareaFieldSchema = baseFieldSchema.extend({
  type: z.literal("textarea"),
  minLength: z.number().int().positive().optional(),
  maxLength: z.number().int().positive().optional(),
  rows: z.number().int().positive().optional()
});

export const formFieldSchema = z.discriminatedUnion("type", [
  textFieldSchema,
  numberFieldSchema,
  textareaFieldSchema
]);

export const formSchema = z.object({
  fields: z.array(formFieldSchema)
});

export const formInputSchema = z.object({
  title: z.string().min(3),
  slug: z.string().min(3),
  description: z.string().optional(),
  published: z.boolean(),
  schema: formSchema
});

export type FormInput = z.infer<typeof formInputSchema>;

export const formUpdateRequestSchema = z.object({
  id: z.string().min(1),
  payload: formInputSchema
});

export const formSubmitRequestSchema = z.object({
  slug: z.string().min(1),
  data: z.record(z.unknown())
});

export const formDeleteRequestSchema = z.object({
  id: z.string().min(1)
});
