import { FormField } from "@/features/forms/domain/types";
import { Textarea } from "@/shared/components/Textarea";

export function FormPreview({ fields, onSelect }: { fields: FormField[]; onSelect: (id: string) => void }) {
  if (fields.length === 0) {
    return <div className="rounded-xl border border-dashed border-indigo-300 bg-indigo-50 p-6 text-sm text-indigo-700">No fields yet. Add one from controls.</div>;
  }

  return (
    <div className="space-y-3">
      {fields.map((field) => (
        <button
          type="button"
          key={field.id}
          className="block w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-indigo-300 hover:bg-white"
          onClick={() => onSelect(field.id)}
        >
          <p className="mb-2 inline-block rounded-full bg-indigo-100 px-2 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-700">
            {field.type}
          </p>
          <label className="mb-1 block text-sm font-medium text-slate-800">{field.label}</label>
          {field.type === "textarea" ? (
            <Textarea disabled placeholder={field.placeholder} rows={field.rows ?? 3} />
          ) : (
            <input
              disabled
              type={field.type === "number" ? "number" : "text"}
              placeholder={field.placeholder}
              className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
            />
          )}
        </button>
      ))}
    </div>
  );
}
