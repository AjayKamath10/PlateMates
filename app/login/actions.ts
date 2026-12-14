"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/identity/signup";

export type LoginState = { status: "idle" | "sent" | "error"; message?: string };

const emailSchema = z.string().trim().email("Enter a valid email");

export async function sendMagicLink(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "http";
  const next = safeNext(String(formData.get("next") ?? ""));

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: { emailRedirectTo: `${proto}://${host}/auth/callback?next=${encodeURIComponent(next)}` },
  });
  if (error) return { status: "error", message: "Could not send the link. Try again shortly." };
  return { status: "sent", message: "Check your email for the sign-in link." };
}
