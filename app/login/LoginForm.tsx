"use client";

import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { status: "idle" });
  return (
    <form action={action} className="flex w-full flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="email" className="text-sm font-medium">
        Email
      </label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        className="rounded-lg border border-black/20 bg-transparent px-3 py-2"
      />
      <button
        disabled={pending}
        className="rounded-lg bg-green-600 px-4 py-2 font-medium text-white disabled:opacity-60"
      >
        {pending ? "Sending..." : "Email me a sign-in link"}
      </button>
      {state.message ? (
        <p role="status" className={state.status === "error" ? "text-red-600" : "text-green-700"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
