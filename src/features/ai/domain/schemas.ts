import { z } from "zod";
import { formFieldSchema } from "@/features/forms/domain/schemas";

export const aiMutationRequestSchema = z.object({
  prompt: z.string().min(2),
  fields: z.array(formFieldSchema).default([])
});
