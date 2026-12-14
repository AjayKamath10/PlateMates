import { describe, expect, it } from "vitest";
import { isSignupAllowed, safeNext } from "./signup";

describe("isSignupAllowed", () => {
  const owner = "Owner@Example.com";
  it("owner_only admits only the owner (case-insensitive)", () => {
    const c = { SIGNUP_MODE: "owner_only", OWNER_EMAIL: owner } as const;
    expect(isSignupAllowed(c, "owner@example.com")).toBe(true);
    expect(isSignupAllowed(c, "other@example.com")).toBe(false);
  });
  it("denies when email is missing or owner unset", () => {
    expect(isSignupAllowed({ SIGNUP_MODE: "owner_only", OWNER_EMAIL: owner }, null)).toBe(false);
    expect(isSignupAllowed({ SIGNUP_MODE: "owner_only", OWNER_EMAIL: undefined }, "a@b.c")).toBe(false);
  });
  it("invite_code admits only the owner until R8", () => {
    expect(isSignupAllowed({ SIGNUP_MODE: "invite_code", OWNER_EMAIL: owner }, "x@y.z")).toBe(false);
  });
  it("open admits anyone", () => {
    expect(isSignupAllowed({ SIGNUP_MODE: "open", OWNER_EMAIL: owner }, "x@y.z")).toBe(true);
  });
});

describe("safeNext", () => {
  it("allows relative paths", () => expect(safeNext("/map?x=1")).toBe("/map?x=1"));
  it.each(["https://evil.com", "//evil.com", "/\\evil", "", null, undefined])("rejects %s", (v) => {
    expect(safeNext(v)).toBe("/map");
  });
});
