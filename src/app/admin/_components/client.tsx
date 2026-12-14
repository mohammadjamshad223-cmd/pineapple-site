"use client";
import { useActionState, useEffect } from "react";
import { useFormStatus } from "react-dom";
import { loginAction } from "../actions";
import { btn, input, label } from "./styles";

/** Shows the one-shot message from the last action, then forgets it (PHP flash()). */
export function Flash({ message, kind }: { message: string; kind: "ok" | "warn" }) {
  useEffect(() => {
    document.cookie = "pa_admin_flash=; Max-Age=0; path=/admin";
  }, [message]);
  return (
    <div role="status" className={`mb-4 rounded-xl border px-4 py-3 text-[15px] ${kind === "ok" ? "border-green-600/30 bg-green-50 text-green-800" : "border-amber-500/40 bg-amber-50 text-amber-900"}`}>
      {message}
    </div>
  );
}

/** Submit button that disables itself while the action runs (no double bookings from double taps). */
export function Submit({ children, variant = "primary", className = "" }: { children: React.ReactNode; variant?: keyof typeof btn; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${btn[variant]} disabled:opacity-60 ${className}`}>
      {pending ? "Saving…" : children}
    </button>
  );
}

export function LoginForm() {
  const [state, action] = useActionState(loginAction, { error: null });
  return (
    <form action={action} className="mx-auto mt-[10vh] max-w-sm rounded-2xl border border-line bg-white p-6 shadow-sm">
      <h1 className="mb-5 text-2xl font-extrabold">🍍 Pineapple Admin</h1>
      {state.error && <div role="alert" className="mb-4 rounded-xl border border-amber-500/40 bg-amber-50 px-4 py-3 text-amber-900">{state.error}</div>}
      <div className="flex flex-col gap-3">
        <label className={label}>Email <input className={input} type="email" name="email" required autoComplete="username" autoFocus /></label>
        <label className={label}>Password <input className={input} type="password" name="password" required autoComplete="current-password" /></label>
        <Submit className="mt-1 w-full">Log in</Submit>
      </div>
    </form>
  );
}
