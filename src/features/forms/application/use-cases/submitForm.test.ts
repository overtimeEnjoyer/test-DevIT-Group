import { describe, it, expect, vi } from "vitest";
import { executeSubmitForm } from "./submitForm";
import type { FormRepository } from "@/features/forms/infrastructure/formRepository";
import type { FormEntity } from "@/features/forms/domain/types";

const publishedForm = (slug: string): FormEntity => ({
  id: "form-1",
  title: "T",
  slug,
  description: null,
  published: true,
  schema: {
    fields: [
      {
        id: "f1",
        type: "text",
        label: "Name",
        placeholder: "",
        required: true,
        minLength: 1,
        maxLength: 50
      }
    ]
  },
  createdAt: new Date(),
  updatedAt: new Date()
});

describe("executeSubmitForm", () => {
  it("returns FORM_NOT_FOUND when form is missing", async () => {
    const repo = {
      getBySlug: vi.fn().mockResolvedValue(null),
      createSubmission: vi.fn()
    } as unknown as FormRepository;

    const result = await executeSubmitForm(repo, "missing", { f1: "ok" });
    expect(result).toEqual({ ok: false, code: "FORM_NOT_FOUND", message: "Form not found or not published" });
    expect(repo.createSubmission).not.toHaveBeenCalled();
  });

  it("returns FORM_NOT_FOUND when form is draft", async () => {
    const draft = { ...publishedForm("x"), published: false };
    const repo = {
      getBySlug: vi.fn().mockResolvedValue(draft),
      createSubmission: vi.fn()
    } as unknown as FormRepository;

    const result = await executeSubmitForm(repo, "x", { f1: "ok" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("FORM_NOT_FOUND");
  });

  it("persists submission on valid payload", async () => {
    const form = publishedForm("contact");
    const repo = {
      getBySlug: vi.fn().mockResolvedValue(form),
      createSubmission: vi.fn().mockResolvedValue(undefined)
    } as unknown as FormRepository;

    const result = await executeSubmitForm(repo, "contact", { f1: "Ada" });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data).toEqual({ name: "Ada" });
    expect(repo.createSubmission).toHaveBeenCalledWith("form-1", { name: "Ada" });
  });

  it("maps Cyrillic labels to readable keys", async () => {
    const form: FormEntity = {
      ...publishedForm("cyr"),
      schema: {
        fields: [
          { id: "id-a", type: "text", label: "Поле один", required: true, minLength: 1, maxLength: 100 },
          { id: "id-b", type: "text", label: "Друге", required: true, minLength: 1, maxLength: 100 }
        ]
      }
    };
    const repo = {
      getBySlug: vi.fn().mockResolvedValue(form),
      createSubmission: vi.fn().mockResolvedValue(undefined)
    } as unknown as FormRepository;

    const result = await executeSubmitForm(repo, "cyr", { "id-a": "a", "id-b": "b" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data).toEqual({ поле_один: "a", друге: "b" });
    }
    expect(repo.createSubmission).toHaveBeenCalledWith("form-1", { поле_один: "a", друге: "b" });
  });
});
