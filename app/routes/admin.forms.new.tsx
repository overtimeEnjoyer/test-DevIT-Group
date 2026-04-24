import { FormBuilderEditor } from "@/features/forms/ui/FormBuilderEditor";

export default function NewFormPage() {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
        <p className="text-xs uppercase tracking-wide text-emerald-600">Create</p>
        <h2 className="text-xl font-bold text-emerald-900">New form</h2>
      </div>
      <FormBuilderEditor mode="create" />
    </div>
  );
}
