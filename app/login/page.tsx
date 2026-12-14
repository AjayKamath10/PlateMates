import { LoginForm } from "./LoginForm";
import { safeNext } from "@/lib/identity/signup";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const sp = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-bold">Sign in to Platemates</h1>
      {sp.error ? <p className="text-red-600">That link is invalid or expired. Request a new one.</p> : null}
      <LoginForm next={safeNext(sp.next)} />
    </main>
  );
}
