import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** Onboarding gate (FR-AUTH-2 AC2): signed in + completed profile, else redirect. */
export async function requireProfile() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) redirect("/onboarding");
  return { user, profile };
}
