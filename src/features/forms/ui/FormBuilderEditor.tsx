import { useEffect, useState } from "react";
import { FormField } from "@/features/forms/domain/types";
import { useFormBuilderStore } from "@/features/forms/application/useFormBuilderStore";
import { FieldSidebar } from "@/features/forms/ui/FieldSidebar";
import { FormPreview } from "@/features/forms/ui/FormPreview";
import { slugify } from "@/shared/utils/text";
import { Button } from "@/shared/components/Button";
import { Input } from "@/shared/components/Input";
import { Textarea } from "@/shared/components/Textarea";

interface Props {
  mode: "create" | "edit";
  initialForm?: {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    published: boolean;
    schema: { fields: FormField[] };
  };
}

function createBaseField(type: FormField["type"]): FormField {
  return {
    id: crypto.randomUUID(),
    type,
    label: `New ${type} field`,
    placeholder: "",
    required: false,
    ...(type === "text" ? { minLength: 1, maxLength: 100 } : {}),
    ...(type === "number" ? { min: 0, step: 1 } : {}),
    ...(type === "textarea" ? { rows: 3 } : {})
  } as FormField;
}

export function FormBuilderEditor({ mode, initialForm }: Props) {
  const fields = useFormBuilderStore((state) => state.fields);
  const selectedFieldId = useFormBuilderStore((state) => state.selectedFieldId);
  const setFields = useFormBuilderStore((state) => state.setFields);
  const addField = useFormBuilderStore((state) => state.addField);
  const replaceField = useFormBuilderStore((state) => state.replaceField);
  const removeField = useFormBuilderStore((state) => state.removeField);
  const selectField = useFormBuilderStore((state) => state.selectField);

  const [title, setTitle] = useState(initialForm?.title ?? "");
  const [slug, setSlug] = useState(initialForm?.slug ?? "");
  const [description, setDescription] = useState(initialForm?.description ?? "");
  const [published, setPublished] = useState(Boolean(initialForm?.published));
  const [aiPrompt, setAiPrompt] = useState("");
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);

  useEffect(() => {
    setFields(initialForm?.schema.fields ?? []);
  }, [initialForm?.schema.fields, setFields]);

  const titleTooShort = title.trim().length > 0 && title.trim().length < 3;
  const canSave = title.trim().length >= 3 && fields.length > 0;

  const handleSave = async (nextPublished: boolean) => {
    const normalizedTitle = title.trim();
    if (normalizedTitle.length < 3) {
      setSaveError("Title must be at least 3 characters.");
      return;
    }

    if (fields.length === 0) {
      setSaveError("Add at least one field before saving.");
      return;
    }

    setSaveError("");
    setIsSaving(true);

    try {
      const generatedSlug = slugify(slug || title);
      const safeSlug = generatedSlug.length >= 3 ? generatedSlug : `form-${crypto.randomUUID().slice(0, 8)}`;

      const payload = {
        title: normalizedTitle,
        slug: safeSlug,
        description,
        published: nextPublished,
        schema: { fields }
      };

      const endpoint = mode === "edit" ? "/api/forms/update" : "/api/forms/create";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "edit" ? { id: initialForm?.id, payload } : payload)
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => ({}))) as {
          error?: string | { message?: string; issues?: { formErrors?: string[]; fieldErrors?: Record<string, string[] | undefined> } };
        };
        const err = data.error;
        const message =
          typeof err === "string"
            ? err
            : err?.message ?? (Array.isArray(err?.issues?.formErrors) ? err.issues.formErrors.join("; ") : null) ?? "Failed to save form.";
        setSaveError(message);
        return;
      }

      setPublished(nextPublished);
      setShowSaveModal(false);
      window.location.assign("/admin/forms");
    } catch {
      setSaveError("Failed to save form. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-stretch">
      <aside className="flex max-h-[min(100dvh-5rem,920px)] w-full max-w-full shrink-0 flex-col overflow-hidden rounded-2xl border border-indigo-100/80 bg-gradient-to-b from-white via-white to-indigo-50/40 p-4 shadow-md shadow-indigo-100/40 transition-shadow duration-300 ease-out hover:shadow-lg lg:sticky lg:top-6 lg:max-h-[calc(100dvh-5rem)] lg:w-[min(100%,420px)]">
        <div className="shrink-0 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 p-4 text-white transition-transform duration-300 ease-out">
          <p className="text-xs uppercase tracking-wide text-indigo-100">Sidebar</p>
          <p className="mt-1 text-xs text-indigo-100">
            {selectedFieldId
              ? "Use Back to return to form details and field list."
              : "Scroll the middle area if content is long; Save stays pinned below."}
          </p>
        </div>

        <div
          key={selectedFieldId ? `field-${selectedFieldId}` : "main"}
          className="mt-5 min-h-0 flex-1 overflow-y-auto border-t border-indigo-100/60 pt-5 animate-sidebar-fade-in motion-reduce:animate-none"
        >
          {selectedFieldId ? (
            <div className="space-y-4">
              <Button type="button" className="w-full bg-slate-700 hover:bg-slate-800" onClick={() => selectField(null)}>
                ← Back to form
              </Button>
              <FieldSidebar />
            </div>
          ) : (
            <>
              <div className="space-y-3">
                <h2 className="text-sm font-semibold text-slate-800">Form details</h2>
                <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Form title" />
                {titleTooShort ? <p className="text-xs text-rose-600">Title must be at least 3 characters.</p> : null}
                <Input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="Slug (optional, derived from title)" />
                <Textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Description" />
                <div className="rounded-md border border-slate-200 bg-slate-50/90 p-2 text-xs text-slate-600">
                  Status:{" "}
                  <span className={`rounded-full px-2 py-1 font-semibold ${published ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                    {published ? "Published" : "Draft"}
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-3 border-t border-indigo-100/60 pt-6">
                <h2 className="text-sm font-semibold text-slate-800">Fields</h2>
                <div className="flex flex-col gap-2">
                  <Button className="w-full bg-indigo-600 hover:bg-indigo-700" onClick={() => addField(createBaseField("text"))}>
                    + Text
                  </Button>
                  <Button className="w-full bg-emerald-600 hover:bg-emerald-700" onClick={() => addField(createBaseField("number"))}>
                    + Number
                  </Button>
                  <Button className="w-full bg-violet-600 hover:bg-violet-700" onClick={() => addField(createBaseField("textarea"))}>
                    + Textarea
                  </Button>
                </div>

                <div className="space-y-2 rounded-xl border border-slate-200 bg-white/90 p-3 transition-colors duration-300">
                  <p className="text-sm font-semibold text-slate-800">AI</p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      value={aiPrompt}
                      onChange={(event) => setAiPrompt(event.target.value)}
                      placeholder="Напр.: видали всі поля / видали поля Email і Телефон"
                    />
                    <Button
                      className="shrink-0 bg-fuchsia-600 hover:bg-fuchsia-700"
                      disabled={isAiLoading || aiPrompt.trim().length < 3}
                      onClick={async () => {
                        setIsAiLoading(true);
                        try {
                          const response = await fetch("/api/ai/generate-field", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ prompt: aiPrompt, fields })
                          });
                          const payload = (await response.json()) as
                            | {
                                operation: "add" | "update" | "delete" | "delete_all" | "delete_many" | "noop";
                                field?: FormField;
                                targetFieldId?: string;
                                targetFieldIds?: string[];
                                explanation?: string;
                              }
                            | { error?: { message?: string } };
                          if (!response.ok && "error" in payload && payload.error?.message) {
                            return;
                          }
                          const result = payload as {
                            operation: "add" | "update" | "delete" | "delete_all" | "delete_many" | "noop";
                            field?: FormField;
                            targetFieldId?: string;
                            targetFieldIds?: string[];
                            explanation?: string;
                          };
                          if (result.operation === "add" && result.field) {
                            addField(result.field);
                          } else if (result.operation === "update" && result.field) {
                            replaceField(result.field);
                          } else if (result.operation === "delete_all") {
                            setFields([]);
                          } else if (result.operation === "delete_many" && result.targetFieldIds?.length) {
                            const remove = new Set(result.targetFieldIds);
                            setFields(fields.filter((f) => !remove.has(f.id)));
                          } else if (result.operation === "delete" && result.targetFieldId) {
                            removeField(result.targetFieldId);
                          }
                        } finally {
                          setIsAiLoading(false);
                        }
                      }}
                    >
                      {isAiLoading ? "…" : "Застосувати"}
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="shrink-0 border-t border-indigo-200/80 bg-white/95 pt-4 shadow-[0_-8px_24px_rgba(15,23,42,0.06)] backdrop-blur-sm">
          {!canSave ? <p className="mb-2 text-xs text-slate-500">Use a title of 3+ characters and add at least one field to enable save.</p> : null}
          <Button className="w-full bg-indigo-600 hover:bg-indigo-700" disabled={isSaving || !canSave} onClick={() => setShowSaveModal(true)}>
            {isSaving ? "Saving…" : "Save form"}
          </Button>
        </div>
      </aside>

      <section className="min-w-0 flex-1 rounded-2xl border border-indigo-100 bg-white p-4 shadow-sm transition-shadow duration-300 ease-out hover:shadow-md">
        <div className="mb-4 flex items-center justify-between rounded-xl bg-indigo-50 p-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-indigo-500">Preview</p>
            <p className="text-sm font-semibold text-indigo-900">Click a field — edit it in the sidebar</p>
          </div>
          <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">{fields.length}</span>
        </div>
        <FormPreview fields={fields} onSelect={selectField} />
      </section>

      {showSaveModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl transition-all duration-200 ease-out">
            <h3 className="text-lg font-semibold text-slate-900">Save form</h3>
            <p className="mt-1 text-sm text-slate-600">Publish or keep as draft.</p>
            {saveError ? <p className="mt-2 text-sm text-rose-600">{saveError}</p> : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button className="bg-slate-700 hover:bg-slate-800" onClick={() => setShowSaveModal(false)}>
                Cancel
              </Button>
              <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={isSaving || !canSave} onClick={() => handleSave(true)}>
                Publish
              </Button>
              <Button className="bg-amber-600 hover:bg-amber-700" disabled={isSaving || !canSave} onClick={() => handleSave(false)}>
                Save as draft
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
