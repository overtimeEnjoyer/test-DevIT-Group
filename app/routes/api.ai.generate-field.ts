import type { ActionFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { aiMutationRequestSchema } from "@/features/ai/domain/schemas";
import { AIFieldGeneratorService } from "@/features/ai/application/aiFieldGeneratorService";
import { requireUser } from "@/features/auth/infrastructure/session.server";
import { jsonFromUnknownError } from "@/shared/http/actionJson.server";

const service = new AIFieldGeneratorService();

export async function action({ request }: ActionFunctionArgs) {
  try {
    await requireUser(request);
    const body = (await request.json()) as unknown;
    const input = aiMutationRequestSchema.parse(body);
    const result = await service.mutateFromPrompt(input.prompt, input.fields);

    return json(result);
  } catch (error) {
    return jsonFromUnknownError(error, "Failed to apply AI form change");
  }
}
