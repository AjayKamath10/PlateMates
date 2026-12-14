import { createClient } from "@supabase/supabase-js";
import { errorResponse } from "@/lib/errors";

export const dynamic = "force-dynamic";

// Keep-alive / health contract (plan 2.4.2). Protected by a secret header so it is not a public probe.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("x-cron-secret") !== secret) {
    return errorResponse("UNAUTHENTICATED", "Missing or invalid secret");
  }

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  // Anonymous no-data RPC: a successful response proves the DB is reachable.
  const { error } = await supabase.rpc("ping");

  return Response.json(
    { ok: !error, db: error ? "unreachable" : "ok", version: process.env.VERCEL_GIT_COMMIT_SHA ?? "dev" },
    { status: error ? 503 : 200 },
  );
}
