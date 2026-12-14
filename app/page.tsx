import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Landing() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/map");

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl font-bold">Platemates</h1>
      <p className="text-lg opacity-80">Share your foodprint.</p>
      <Link href="/login" className="rounded-lg bg-green-600 px-5 py-3 font-medium text-white">
        Sign in
      </Link>
    </main>
  );
}
