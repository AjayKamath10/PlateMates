"use server";

import { redirect } from "next/navigation";
import { getServerConfig } from "@/config/env";
import { createClient } from "@/lib/supabase/server";
import { isSignupAllowed } from "@/lib/identity/signup";
import { onboardingSchema, usernameSchema } from "@/lib/validation/profile";

export type OnboardingState = { fieldErrors?: Record<string, string>; formError?: string };

export async function checkUsername(raw: string): Promise<{ available: boolean; message?: string }> {
  const parsed = usernameSchema.safeParse(raw);
  if (!parsed.success) return { available: false, message: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("is_username_available", { candidate: parsed.data });
  if (error) return { available: false, message: "Could not check availability" };
  return data ? { available: true } : { available: false, message: "That username is taken" };
}

export async function createProfile(_prev: OnboardingState, formData: FormData): Promise<OnboardingState> {
  const parsed = onboardingSchema.safeParse({
    username: formData.get("username"),
    displayName: formData.get("displayName"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] = i.message;
    return { fieldErrors };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // App-level gate; the database enforces the same rule via RLS (signup_allowlist).
  if (!isSignupAllowed(getServerConfig(), user.email)) {
    return { formError: "Platemates is invite-only right now." };
  }

  const { error } = await supabase
    .from("profiles")
    .insert({ id: user.id, username: parsed.data.username, display_name: parsed.data.displayName });

  if (error) {
    if (error.code === "23505") return { fieldErrors: { username: "That username is taken" } };
    if (error.code === "42501") return { formError: "Platemates is invite-only right now." };
    return { formError: "Something went wrong. Please try again." };
  }
  redirect("/map");
}
