"use client";

import { useActionState, useEffect, useState } from "react";
import { checkUsername, createProfile, type OnboardingState } from "./actions";

export function OnboardingForm() {
  const [state, action, pending] = useActionState<OnboardingState, FormData>(createProfile, {});
  const [username, setUsername] = useState("");
  const [check, setCheck] = useState<{ available: boolean; message?: string } | null>(null);

  // Debounced availability check (FR-AUTH-2 AC1).
  useEffect(() => {
    if (username.length === 0) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      const result = await checkUsername(username);
      if (!cancelled) setCheck(result);
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [username]);

  const usernameMessage = state.fieldErrors?.username ?? (username ? check?.message : undefined);
  const fieldClass = "rounded-lg border border-black/20 bg-transparent px-3 py-2";

  return (
    <form action={action} className="flex w-full flex-col gap-3">
      <label htmlFor="username" className="text-sm font-medium">
        Username
      </label>
      <input
        id="username"
        name="username"
        required
        autoComplete="off"
        autoCapitalize="none"
        value={username}
        onChange={(e) => {
          setUsername(e.target.value);
          setCheck(null);
        }}
        aria-describedby="username-msg"
        className={fieldClass}
      />
      <p id="username-msg" aria-live="polite" className={check?.available ? "text-green-700" : "text-red-600"}>
        {username && check?.available ? "Available" : usernameMessage}
      </p>

      <label htmlFor="displayName" className="text-sm font-medium">
        Display name
      </label>
      <input id="displayName" name="displayName" required maxLength={50} className={fieldClass} />
      {state.fieldErrors?.displayName ? <p className="text-red-600">{state.fieldErrors.displayName}</p> : null}

      {state.formError ? (
        <p role="alert" className="text-red-600">
          {state.formError}
        </p>
      ) : null}
      <button
        disabled={pending || check?.available === false}
        className="rounded-lg bg-green-600 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {pending ? "Saving..." : "Continue"}
      </button>
    </form>
  );
}
