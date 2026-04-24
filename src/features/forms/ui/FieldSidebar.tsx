import { useMemo } from "react";
import { useFormBuilderStore } from "@/features/forms/application/useFormBuilderStore";
import { Input } from "@/shared/components/Input";
import { Button } from "@/shared/components/Button";

function toOptionalNumber(value: string): number | undefined {
  if (!value.trim()) {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export function FieldSidebar() {
  const selectedFieldId = useFormBuilderStore((state) => state.selectedFieldId);
  const fields = useFormBuilderStore((state) => state.fields);
  const updateField = useFormBuilderStore((state) => state.updateField);
  const removeField = useFormBuilderStore((state) => state.removeField);

  const selectedField = useMemo(() => fields.find((field) => field.id === selectedFieldId), [fields, selectedFieldId]);

  if (!selectedField) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white/80 p-4 text-sm text-slate-500 transition-colors duration-300 hover:border-slate-400">
        Select a field in the preview on the right — its options will appear here.
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-indigo-100 bg-white p-4 shadow-sm transition-all duration-300 ease-out">
      <div>
        <h3 className="text-sm font-semibold text-slate-800">Field settings</h3>
        <p className="text-xs text-slate-500">Type: {selectedField.type}</p>
      </div>
      <Input value={selectedField.label} onChange={(event) => updateField(selectedField.id, { label: event.target.value })} placeholder="Label" />
      <Input value={selectedField.placeholder ?? ""} onChange={(event) => updateField(selectedField.id, { placeholder: event.target.value })} placeholder="Placeholder" />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={Boolean(selectedField.required)} onChange={(event) => updateField(selectedField.id, { required: event.target.checked })} />
        Required
      </label>

      {(selectedField.type === "text" || selectedField.type === "textarea") && (
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={1}
            value={selectedField.minLength ?? ""}
            onChange={(event) => updateField(selectedField.id, { minLength: toOptionalNumber(event.target.value) })}
            placeholder="minLength"
          />
          <Input
            type="number"
            min={1}
            value={selectedField.maxLength ?? ""}
            onChange={(event) => updateField(selectedField.id, { maxLength: toOptionalNumber(event.target.value) })}
            placeholder="maxLength"
          />
        </div>
      )}
      {selectedField.type === "text" || selectedField.type === "textarea" ? (
        <p className="text-xs text-slate-500">Length constraints for text-based fields.</p>
      ) : null}

      {selectedField.type === "textarea" && (
        <Input
          type="number"
          min={1}
          value={selectedField.rows ?? ""}
          onChange={(event) => updateField(selectedField.id, { rows: toOptionalNumber(event.target.value) })}
          placeholder="rows"
        />
      )}

      {selectedField.type === "number" && (
        <div className="grid grid-cols-3 gap-2">
          <Input
            type="number"
            value={selectedField.min ?? ""}
            onChange={(event) => updateField(selectedField.id, { min: toOptionalNumber(event.target.value) })}
            placeholder="min"
          />
          <Input
            type="number"
            value={selectedField.max ?? ""}
            onChange={(event) => updateField(selectedField.id, { max: toOptionalNumber(event.target.value) })}
            placeholder="max"
          />
          <Input
            type="number"
            min={0.01}
            step={0.01}
            value={selectedField.step ?? ""}
            onChange={(event) => updateField(selectedField.id, { step: toOptionalNumber(event.target.value) })}
            placeholder="step"
          />
        </div>
      )}
      {selectedField.type === "number" ? <p className="text-xs text-slate-500">Number constraints and increment step.</p> : null}

      <Button className="bg-rose-600 hover:bg-rose-700" onClick={() => removeField(selectedField.id)}>
        Delete field
      </Button>
    </div>
  );
}
