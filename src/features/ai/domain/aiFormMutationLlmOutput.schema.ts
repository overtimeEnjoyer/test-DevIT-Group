import { z } from "zod";

export const aiFormMutationLlmOutputSchema = z.object({
  operation: z.enum(["add", "update", "delete", "delete_all", "delete_many"]),
  targetFieldId: z.string().nullable(),
  targetFieldIds: z.array(z.string()),
  type: z.enum(["text", "number", "textarea"]).nullable(),
  label: z.string().nullable(),
  placeholder: z.string().nullable(),
  required: z.boolean().nullable(),
  minLength: z.number().nullable(),
  maxLength: z.number().nullable(),
  min: z.number().nullable(),
  max: z.number().nullable(),
  step: z.number().nullable(),
  rows: z.number().nullable(),
  assistantMessage: z.string().nullable()
});

export type AiFormMutationLlmOutput = z.infer<typeof aiFormMutationLlmOutputSchema>;
