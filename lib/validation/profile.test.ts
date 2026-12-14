import { describe, expect, it } from "vitest";
import { displayNameSchema, usernameSchema } from "./profile";

describe("usernameSchema (FR-AUTH-2)", () => {
  it.each(["abc", "a_b", "user_123", "a".repeat(20)])("accepts %s", (v) => {
    expect(usernameSchema.safeParse(v).success).toBe(true);
  });
  it.each(["ab", "a".repeat(21), "has space", "dash-ed", "émile", "a.b", ""])("rejects %s", (v) => {
    expect(usernameSchema.safeParse(v).success).toBe(false);
  });
  it("normalises case and whitespace", () => {
    expect(usernameSchema.parse("  Ajay_K ")).toBe("ajay_k");
  });
});

describe("displayNameSchema", () => {
  it("bounds length 1-50", () => {
    expect(displayNameSchema.safeParse("").success).toBe(false);
    expect(displayNameSchema.safeParse("x").success).toBe(true);
    expect(displayNameSchema.safeParse("x".repeat(50)).success).toBe(true);
    expect(displayNameSchema.safeParse("x".repeat(51)).success).toBe(false);
  });
});
