import { z } from "zod";

// FR-AUTH-2: 3-20 chars, [a-z0-9_], case-insensitive unique. Input is normalised to lower case.
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,20}$/, "Use 3-20 characters: letters, numbers or underscore");

export const displayNameSchema = z.string().trim().min(1, "Required").max(50, "Max 50 characters");

export const onboardingSchema = z.object({
  username: usernameSchema,
  displayName: displayNameSchema,
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;
