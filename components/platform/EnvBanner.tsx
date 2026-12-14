import { getServerConfig } from "@/config/env";

/** Visible only outside production so staging is never mistaken for the real app. */
export function EnvBanner() {
  const { APP_ENV } = getServerConfig();
  if (APP_ENV === "production") return null;
  return (
    <div role="status" className="bg-amber-400 px-3 py-1 text-center text-xs font-medium text-black">
      {APP_ENV.toUpperCase()} environment
    </div>
  );
}
