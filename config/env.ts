import { z } from "zod";

const schema = z.object({
  APP_ENV: z.enum(["local", "staging", "production"]).default("local"),
  SIGNUP_MODE: z.enum(["owner_only", "invite_code", "open"]).default("owner_only"),
  OWNER_EMAIL: z.string().trim().optional(),
});

export type ServerConfig = z.infer<typeof schema>;

/** Server-only config (ADR-006). Do not import from client components. */
export function getServerConfig(): ServerConfig {
  return schema.parse({
    APP_ENV: process.env.APP_ENV || undefined,
    SIGNUP_MODE: process.env.SIGNUP_MODE || undefined,
    OWNER_EMAIL: process.env.OWNER_EMAIL || undefined,
  });
}
