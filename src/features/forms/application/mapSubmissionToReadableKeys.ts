import type { FormField } from "@/features/forms/domain/types";
import { slugify } from "@/shared/utils/text";

function baseKeyFromField(field: FormField): string {
  const ascii = slugify(field.label)
    .replace(/-/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  if (ascii.length > 0) return ascii.length > 80 ? ascii.slice(0, 80) : ascii;

  const unicode = field.label
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_|_$/g, "");
  if (unicode.length > 0) return unicode.length > 80 ? unicode.slice(0, 80) : unicode;

  return `field_${field.id.replace(/-/g, "_")}`.slice(0, 64);
}

export function mapSubmissionIdsToReadableKeys(fields: FormField[], dataById: Record<string, unknown>): Record<string, unknown> {
  const used = new Set<string>();
  const out: Record<string, unknown> = {};

  for (const field of fields) {
    if (!Object.prototype.hasOwnProperty.call(dataById, field.id)) continue;
    const value = dataById[field.id];
    let base = baseKeyFromField(field);
    if (!base) base = `field_${field.id.replace(/-/g, "_")}`;

    let key = base;
    let n = 1;
    while (used.has(key)) {
      n += 1;
      key = `${base}_${n}`;
    }
    used.add(key);
    out[key] = value;
  }

  return out;
}
