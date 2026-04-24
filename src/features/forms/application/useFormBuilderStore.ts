import { create } from "zustand";
import type { FormField } from "@/features/forms/domain/types";

interface FormBuilderState {
  fields: FormField[];
  selectedFieldId: string | null;
  setFields: (fields: FormField[]) => void;
  addField: (field: FormField) => void;
  selectField: (id: string | null) => void;
  updateField: (id: string, payload: Partial<FormField>) => void;
  replaceField: (field: FormField) => void;
  removeField: (id: string) => void;
}

export const useFormBuilderStore = create<FormBuilderState>((set) => ({
  fields: [],
  selectedFieldId: null,
  setFields: (fields) => set({ fields, selectedFieldId: null }),
  addField: (field) => set((state) => ({ fields: [...state.fields, field] })),
  selectField: (id) => set({ selectedFieldId: id }),
  updateField: (id, payload) => set((state) => ({ fields: state.fields.map((field) => (field.id === id ? ({ ...field, ...payload } as FormField) : field)) })),
  replaceField: (field) =>
    set((state) => ({
      fields: state.fields.map((f) => (f.id === field.id ? field : f))
    })),
  removeField: (id) => set((state) => ({ fields: state.fields.filter((field) => field.id !== id), selectedFieldId: state.selectedFieldId === id ? null : state.selectedFieldId }))
}));
