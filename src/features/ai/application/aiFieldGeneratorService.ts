import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { FormField } from "@/features/forms/domain/types";
import {
  type AiFormMutationLlmOutput,
  aiFormMutationLlmOutputSchema
} from "@/features/ai/domain/aiFormMutationLlmOutput.schema";

const SYSTEM_PROMPT = `You are a form-builder assistant. You receive CURRENT_FIELDS_JSON (array of {id, type, label}) and a USER_REQUEST (may be Ukrainian or English).

Decide one operation:
- add — new field. operation "add", targetFieldId null, targetFieldIds [], set type and label (other props as needed, null if unused).
- update — change one field. operation "update", targetFieldId = that id, targetFieldIds [], full new field props.
- delete — remove exactly one field. operation "delete", targetFieldId set, targetFieldIds [] empty array, type/label null.
- delete_all — user wants to remove EVERY field (e.g. "видали всі поля", "очисти форму", "delete all fields"). operation "delete_all", targetFieldId null, targetFieldIds must be [] empty array, type/label null.
- delete_many — user lists several fields to remove. operation "delete_many", targetFieldId null, targetFieldIds = array of existing ids from CURRENT_FIELDS_JSON (all must still exist). type/label null.

Rules for add/update field content:
- Types: "text", "number", "textarea". Use "text" for phone, email, short text; "number" for counts; "textarea" for long text.
- Match label/placeholder language to the user's request when natural.
- required: true when they ask for mandatory / required / обов'язкове.
- For phones, helpful placeholder like +380 …

Always fill assistantMessage with a short confirmation in the user's language.`;

function mapFlatToFormField(id: string, o: AiFormMutationLlmOutput): FormField | null {
  if (o.type == null || o.label == null) return null;
  switch (o.type) {
    case "text":
      return {
        id,
        type: "text",
        label: o.label,
        ...(o.placeholder != null ? { placeholder: o.placeholder } : {}),
        ...(o.required != null ? { required: o.required } : {}),
        ...(o.minLength != null ? { minLength: o.minLength } : {}),
        ...(o.maxLength != null ? { maxLength: o.maxLength } : {})
      };
    case "number":
      return {
        id,
        type: "number",
        label: o.label,
        ...(o.required != null ? { required: o.required } : {}),
        ...(o.min != null ? { min: o.min } : {}),
        ...(o.max != null ? { max: o.max } : {}),
        ...(o.step != null ? { step: o.step } : {})
      };
    case "textarea":
      return {
        id,
        type: "textarea",
        label: o.label,
        ...(o.placeholder != null ? { placeholder: o.placeholder } : {}),
        ...(o.required != null ? { required: o.required } : {}),
        ...(o.minLength != null ? { minLength: o.minLength } : {}),
        ...(o.maxLength != null ? { maxLength: o.maxLength } : {}),
        ...(o.rows != null ? { rows: o.rows } : {})
      };
  }
}

function fallbackAddFromKeywords(prompt: string): FormField | null {
  const normalized = prompt.toLowerCase();

  if (normalized.includes("phone") || normalized.includes("телефон")) {
    return {
      id: crypto.randomUUID(),
      type: "text",
      label: "Телефон",
      placeholder: "+380 …",
      required: normalized.includes("required") || normalized.includes("mandatory") || normalized.includes("обов")
    };
  }

  if (normalized.includes("age") || normalized.includes("вік")) {
    return { id: crypto.randomUUID(), type: "number", label: "Вік", required: false, min: 0, step: 1 };
  }

  return null;
}

function fallbackDeleteByKeyword(prompt: string, fields: FormField[]): string | null {
  if (fields.length === 0) return null;
  const p = prompt.toLowerCase();
  if (!/видали|видалити|delete|remove|прибери/.test(p)) return null;
  for (const f of fields) {
    const label = f.label.toLowerCase();
    if (label && p.includes(label)) return f.id;
  }
  return null;
}

function wantsDeleteAll(prompt: string): boolean {
  const p = prompt.toLowerCase();
  return (
    /видали\s+всі|видалити\s+всі|видали\s+усі|прибери\s+всі|очисти\s+форму|очисти\s+поля|delete\s+all|remove\s+all|clear\s+(all\s+)?fields|clear\s+form/.test(
      p
    ) || (/(всі|усі)\s+поля/.test(p) && /видали|видалити|прибери|delete|remove/.test(p))
  );
}

export type MutateFormFieldsResult =
  | { operation: "add"; field: FormField; explanation: string }
  | { operation: "update"; field: FormField; explanation: string }
  | { operation: "delete"; targetFieldId: string; explanation: string }
  | { operation: "delete_all"; explanation: string }
  | { operation: "delete_many"; targetFieldIds: string[]; explanation: string }
  | { operation: "noop"; explanation: string };

function explanationFromModel(o: AiFormMutationLlmOutput, fallback: string): string {
  const m = o.assistantMessage?.trim();
  return m && m.length > 0 ? m : fallback;
}

export class AIFieldGeneratorService {
  async mutateFromPrompt(prompt: string, fields: FormField[]): Promise<MutateFormFieldsResult> {
    const apiKey = process.env.OPENAI_API_KEY?.trim();

    if (!apiKey) {
      if (wantsDeleteAll(prompt) && fields.length > 0) {
        return { operation: "delete_all", explanation: "OPENAI_API_KEY не задано — усі поля видалено (локальний режим)." };
      }
      const added = fallbackAddFromKeywords(prompt);
      if (added) {
        return {
          operation: "add",
          field: added,
          explanation: "OPENAI_API_KEY не задано — додано поле за простим ключовим збігом."
        };
      }
      const delId = fallbackDeleteByKeyword(prompt, fields);
      if (delId) {
        return {
          operation: "delete",
          targetFieldId: delId,
          explanation: "OPENAI_API_KEY не задано — видалено одне поле за збігом підпису в запиті."
        };
      }
      return {
        operation: "noop",
        explanation:
          "Додайте OPENAI_API_KEY у .env для повної підтримки додавання / редагування / видалення через AI."
      };
    }

    const modelName = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
    const store = process.env.OPENAI_RESPONSES_STORE === "true";
    const fieldsJson = JSON.stringify(fields.map((f) => ({ id: f.id, type: f.type, label: f.label })));
    const input = `CURRENT_FIELDS_JSON:\n${fieldsJson}\n\nUSER_REQUEST:\n${prompt}`;

    const client = new OpenAI({ apiKey });

    const response = await client.responses.parse({
      model: modelName,
      instructions: SYSTEM_PROMPT,
      input,
      temperature: 0.2,
      store,
      text: {
        format: zodTextFormat(aiFormMutationLlmOutputSchema, "form_mutation")
      }
    });

    const parsed = response.output_parsed;
    if (!parsed) {
      return { operation: "noop", explanation: "Модель не повернула валідну відповідь. Спробуйте інший запит." };
    }

    const fieldIds = new Set(fields.map((f) => f.id));

    if (parsed.operation === "delete_all") {
      return {
        operation: "delete_all",
        explanation: explanationFromModel(parsed, fields.length ? "Усі поля видалено." : "Полів уже не було.")
      };
    }

    if (parsed.operation === "delete_many") {
      const ids = parsed.targetFieldIds ?? [];
      if (ids.length === 0) {
        return {
          operation: "noop",
          explanation: explanationFromModel(parsed, "Для видалення кількох полів потрібен непорожній список id.")
        };
      }
      const unknown = ids.filter((id) => !fieldIds.has(id));
      if (unknown.length > 0) {
        return {
          operation: "noop",
          explanation: explanationFromModel(parsed, `Невідомі id: ${unknown.join(", ")}. Використайте id з CURRENT_FIELDS_JSON.`)
        };
      }
      return {
        operation: "delete_many",
        targetFieldIds: ids,
        explanation: explanationFromModel(parsed, `Видалено полів: ${ids.length}.`)
      };
    }

    if (parsed.operation === "delete") {
      if (!parsed.targetFieldId || !fieldIds.has(parsed.targetFieldId)) {
        return {
          operation: "noop",
          explanation: explanationFromModel(parsed, "Не вдалося визначити поле для видалення (перевірте підпис або id у списку).")
        };
      }
      return {
        operation: "delete",
        targetFieldId: parsed.targetFieldId,
        explanation: explanationFromModel(parsed, "Поле видалено.")
      };
    }

    if (parsed.operation === "add") {
      if (parsed.targetFieldId != null) {
        return { operation: "noop", explanation: explanationFromModel(parsed, "Для додавання targetFieldId має бути null.") };
      }
      const field = mapFlatToFormField(crypto.randomUUID(), parsed);
      if (!field) {
        return { operation: "noop", explanation: explanationFromModel(parsed, "Недостатньо даних для нового поля (потрібні type та label).") };
      }
      return {
        operation: "add",
        field,
        explanation: explanationFromModel(parsed, `Додано поле «${field.label}».`)
      };
    }

    if (parsed.operation === "update") {
      if (!parsed.targetFieldId || !fieldIds.has(parsed.targetFieldId)) {
        return {
          operation: "noop",
          explanation: explanationFromModel(parsed, "Не знайдено поле для оновлення. Вкажіть підпис або оберіть поле в прев'ю.")
        };
      }
      const field = mapFlatToFormField(parsed.targetFieldId, parsed);
      if (!field) {
        return { operation: "noop", explanation: explanationFromModel(parsed, "Недостатньо даних для оновлення (потрібні type та label).") };
      }
      return {
        operation: "update",
        field,
        explanation: explanationFromModel(parsed, `Оновлено поле «${field.label}».`)
      };
    }

    return { operation: "noop", explanation: "Невідома операція." };
  }
}
