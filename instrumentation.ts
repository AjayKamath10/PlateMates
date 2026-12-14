import * as Sentry from "@sentry/nextjs";
import { baseSentryOptions } from "@/lib/observability/sentry-options";

export async function register() {
  Sentry.init(baseSentryOptions);
}

export const onRequestError = Sentry.captureRequestError;
