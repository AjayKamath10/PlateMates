// Error taxonomy from the implementation plan, section 2.4.1.
export const errorCodes = [
  "VALIDATION_FAILED",
  "UNAUTHENTICATED",
  "FORBIDDEN",
  "NOT_FOUND",
  "CONFLICT",
  "RATE_LIMITED",
  "UPSTREAM_UNAVAILABLE",
  "FEATURE_DISABLED",
] as const;
export type ErrorCode = (typeof errorCodes)[number];

const statusByCode: Record<ErrorCode, number> = {
  VALIDATION_FAILED: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  UPSTREAM_UNAVAILABLE: 502,
  FEATURE_DISABLED: 404, // route acts as 404
};

export type ErrorEnvelope = {
  error: { code: ErrorCode; message: string; details?: Record<string, string>; retryAfter?: number };
};

export function errorResponse(
  code: ErrorCode,
  message: string,
  extra?: { details?: Record<string, string>; retryAfter?: number },
) {
  const body: ErrorEnvelope = { error: { code, message, ...extra } };
  return Response.json(body, { status: statusByCode[code] });
}
