import { json } from "@remix-run/node";
import { ZodError } from "zod";

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    issues?: ReturnType<ZodError["flatten"]>;
    fieldErrors?: Record<string, string[] | undefined>;
  };
};

export function jsonValidationError(zodError: ZodError): Response {
  return json<ApiErrorBody>(
    {
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid request body",
        issues: zodError.flatten(),
        fieldErrors: zodError.flatten().fieldErrors as Record<string, string[] | undefined>
      }
    },
    { status: 400 }
  );
}

export function jsonAppError(code: string, message: string, status: number): Response {
  return json<ApiErrorBody>({ error: { code, message } }, { status });
}

export function jsonFromUnknownError(error: unknown, fallbackMessage: string): Response {
  if (error instanceof ZodError) {
    return jsonValidationError(error);
  }
  if (error instanceof Response) {
    return error;
  }
  const message = error instanceof Error ? error.message : fallbackMessage;
  return jsonAppError("INTERNAL", message, 400);
}
