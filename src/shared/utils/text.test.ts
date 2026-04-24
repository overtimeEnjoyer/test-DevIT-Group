import { describe, it, expect } from "vitest";
import { slugify } from "./text";

describe("slugify", () => {
  it("normalizes spaces and strips unsafe chars", () => {
    expect(slugify("  Hello World!!  ")).toBe("hello-world");
  });

  it("collapses multiple hyphens", () => {
    expect(slugify("a---b")).toBe("a-b");
  });
});
