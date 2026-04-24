export type FieldType = "text" | "number" | "textarea";

interface BaseField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  required?: boolean;
}

export interface TextField extends BaseField {
  type: "text";
  minLength?: number;
  maxLength?: number;
}

export interface NumberField extends BaseField {
  type: "number";
  min?: number;
  max?: number;
  step?: number;
}

export interface TextAreaField extends BaseField {
  type: "textarea";
  minLength?: number;
  maxLength?: number;
  rows?: number;
}

export type FormField = TextField | NumberField | TextAreaField;

export interface FormSchema {
  fields: FormField[];
}

export interface FormEntity {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  published: boolean;
  schema: FormSchema;
  createdAt: Date;
  updatedAt: Date;
}
