import { useEffect, useMemo, useState } from "react";
import { FormField } from "@/features/forms/domain/types";
import { buildDynamicValidation } from "@/features/forms/application/buildDynamicValidation";
import { Button } from "@/shared/components/Button";
import { Input } from "@/shared/components/Input";
import { Textarea } from "@/shared/components/Textarea";

function escapeForDoubleQuotes(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function toSafeBaseName(raw: string): string {
  const normalized = raw.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const parts = normalized.split(" ").filter(Boolean);
  const base = parts.length > 0 ? parts.join(" ") : "field";
  const camel = base.replace(/ ([a-z0-9])/g, (_, ch: string) => ch.toUpperCase());
  return /^[a-z]/.test(camel) ? camel : `field${camel.charAt(0).toUpperCase()}${camel.slice(1)}`;
}

function capitalize(value: string): string {
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function buildFormComponentCode(fields: FormField[]): string {
  const usedNames = new Set<string>();
  const usedPayloadKeys = new Set<string>();

  const normalizedFields = fields.map((field, index) => {
    const sourceName = field.label || field.id || `field ${index + 1}`;
    let baseName = toSafeBaseName(sourceName);
    let attempt = 1;
    while (usedNames.has(baseName)) {
      attempt += 1;
      baseName = `${toSafeBaseName(sourceName)}${attempt}`;
    }
    usedNames.add(baseName);

    let payloadKey = toSafeBaseName(sourceName);
    let payloadAttempt = 1;
    while (usedPayloadKeys.has(payloadKey)) {
      payloadAttempt += 1;
      payloadKey = `${toSafeBaseName(sourceName)}${payloadAttempt}`;
    }
    usedPayloadKeys.add(payloadKey);

    return { field, varName: baseName, setterName: `set${capitalize(baseName)}`, payloadKey };
  });

  const stateItems = normalizedFields.map(({ field, varName, setterName }) => `  const [${varName}, ${setterName}] = useState(${field.type === "number" ? "0" : '""'});`).join("\n");

  const payloadEntries = normalizedFields.map(({ payloadKey, varName }) => `      ${payloadKey}: ${varName}`).join(",\n");
  const payloadTypeEntries = normalizedFields.map(({ field, payloadKey }) => `  ${payloadKey}: ${field.type === "number" ? "number" : "string"};`).join("\n");

  const inputs = normalizedFields.map(({ field, varName, setterName }) => {
    const required = field.required ? " required" : "";
    const label = escapeForDoubleQuotes(field.label);
    const placeholder = escapeForDoubleQuotes(field.placeholder ?? "");

    if (field.type === "textarea") {
      return `      <div className="space-y-1">\n        <label className="text-sm font-medium">${label}</label>\n        <textarea\n          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"\n          placeholder="${placeholder}"\n          rows={${field.rows ?? 3}}\n          value={${varName}}\n          onChange={(e) => ${setterName}(e.target.value)}${required}\n        />\n      </div>`;
    }

    return `      <div className="space-y-1">\n        <label className="text-sm font-medium">${label}</label>\n        <input\n          className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"\n          type="${field.type === "number" ? "number" : "text"}"\n          placeholder="${placeholder}"\n          value={${varName}}\n          onChange={(e) => ${setterName}(${field.type === "number" ? "Number(e.target.value)" : "e.target.value"})}${required}\n        />\n      </div>`;
  }).join("\n\n");

  return `import { FormEvent, useState } from "react";\n\ninterface GeneratedFormValues {\n${payloadTypeEntries}\n}\n\ninterface GeneratedFormComponentProps {\n  onSubmitValues?: (values: GeneratedFormValues) => void;\n}\n\nexport function GeneratedFormComponent({ onSubmitValues }: GeneratedFormComponentProps) {\n${stateItems}\n\n  const onSubmit = (e: FormEvent<HTMLFormElement>) => {\n    e.preventDefault();\n    const values: GeneratedFormValues = {\n${payloadEntries}\n    };\n    onSubmitValues?.(values);\n  };\n\n  return (\n    <form onSubmit={onSubmit} className="space-y-4">\n${inputs}\n\n      <button\n        type="submit"\n        className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white"\n      >\n        Submit\n      </button>\n    </form>\n  );\n}\n`;
}

export function PublicFormRenderer({ slug, fields }: { slug: string; fields: FormField[] }) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmation, setConfirmation] = useState<Record<string, unknown> | null>(null);
  const [copied, setCopied] = useState(false);
  const [successCopied, setSuccessCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const validator = useMemo(() => buildDynamicValidation(fields), [fields]);

  const confirmationText = useMemo(
    () => (confirmation ? JSON.stringify(confirmation, null, 2) : ""),
    [confirmation]
  );

  useEffect(() => {
    setSuccessCopied(false);
  }, [confirmation]);

  useEffect(() => {
    if (!confirmation) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setConfirmation(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmation]);

  const onCopyCode = async () => {
    const code = buildFormComponentCode(fields);
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const onSubmit = async () => {
    const parsed = validator.safeParse(values);
    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setErrors(Object.fromEntries(Object.entries(flattened).map(([key, val]) => [key, val?.[0] ?? "Invalid value"])));
      return;
    }

    setErrors({});
    setSubmitError(null);
    setConfirmation(null);
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/forms/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, data: parsed.data })
      });
      const payload = (await response.json().catch(() => ({}))) as {
        data?: Record<string, unknown>;
        error?: { message?: string; fieldErrors?: Record<string, string[] | undefined> };
      };

      if (!response.ok) {
        if (payload.error?.fieldErrors) {
          const next: Record<string, string> = {};
          for (const [key, msgs] of Object.entries(payload.error.fieldErrors)) {
            const first = msgs?.[0];
            if (first) next[key] = first;
          }
          setErrors((prev) => ({ ...prev, ...next }));
        }
        setSubmitError(payload.error?.message ?? `Submit failed (${response.status})`);
        return;
      }

      if (payload.data) {
        setConfirmation(payload.data);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button className="bg-indigo-600 hover:bg-indigo-700" onClick={onCopyCode} type="button">
          {copied ? "Copied!" : "Copy form component"}
        </Button>
      </div>

      {fields.map((field) => (
        <div key={field.id}>
          <label className="mb-1 block text-sm font-medium">{field.label}</label>
          {field.type === "textarea" ? (
            <Textarea rows={field.rows ?? 3} placeholder={field.placeholder} onChange={(event) => setValues((state) => ({ ...state, [field.id]: event.target.value }))} />
          ) : (
            <Input
              type={field.type === "number" ? "number" : "text"}
              placeholder={field.placeholder}
              onChange={(event) => setValues((state) => ({ ...state, [field.id]: field.type === "number" ? event.target.valueAsNumber : event.target.value }))}
            />
          )}
          {errors[field.id] ? <p className="mt-1 text-xs text-red-600">{errors[field.id]}</p> : null}
        </div>
      ))}

      <Button onClick={onSubmit} disabled={isSubmitting}>{isSubmitting ? "Submitting..." : "Submit"}</Button>
      {submitError ? <p className="text-sm text-red-600">{submitError}</p> : null}

      {confirmation ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={() => setConfirmation(null)}
          role="presentation"
        >
          <div
            className="flex max-h-[min(90dvh,640px)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-success-title"
          >
            <h2 id="submit-success-title" className="shrink-0 border-b border-slate-100 px-5 py-4 text-lg font-semibold text-slate-900">
              Форму відправлено
            </h2>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3">
              <pre className="whitespace-pre-wrap break-words text-xs text-slate-700">{confirmationText}</pre>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2 border-t border-slate-100 bg-slate-50/80 px-5 py-4">
              <Button
                type="button"
                className="bg-indigo-600 hover:bg-indigo-700"
                onClick={async () => {
                  await navigator.clipboard.writeText(confirmationText);
                  setSuccessCopied(true);
                  setTimeout(() => setSuccessCopied(false), 2000);
                }}
              >
                {successCopied ? "Скопійовано" : "Копіювати"}
              </Button>
              <Button type="button" className="bg-slate-700 hover:bg-slate-800" onClick={() => setConfirmation(null)}>
                Закрити
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
