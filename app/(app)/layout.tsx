import { requireProfile } from "@/lib/identity/session";

// Everything inside (app) requires a signed-in user with a completed profile.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireProfile();
  return <>{children}</>;
}
