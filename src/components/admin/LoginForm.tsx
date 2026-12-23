"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ADMIN_SETTINGS_URL, Spinner } from "./ui";

function Eye({ off }: { off: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {off && <path d="M4 4l16 16" />}
    </svg>
  );
}

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not sign in.");
        setBusy(false); // let them try again
        return;
      }
      // Stay in the loading state until the studio page takes over (no flash of an enabled button).
      router.replace("/admin?welcome=1");
      router.refresh();
      return;
    } catch {
      setError("Network problem. Try again.");
    }
    setBusy(false);
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-4">
      <label className="block text-sm font-medium text-ink">
        Email
        <input
          type="email"
          name="email"
          autoFocus
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 w-full rounded-2xl border border-black/12 px-4 py-3 text-base outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
        />
      </label>
      <label className="block text-sm font-medium text-ink">
        Password
        <span className="relative mt-1.5 block">
          <input
            type={show ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-2xl border border-black/12 py-3 pr-14 pl-4 text-base outline-none transition focus:border-brand focus:ring-4 focus:ring-brand/15"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            title={show ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-1.5 my-auto grid size-10 place-items-center rounded-full text-muted transition hover:bg-black/5 hover:text-ink"
          >
            <Eye off={show} />
          </button>
        </span>
      </label>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || !email.trim() || !password}
        className="btn-primary-shadow relative isolate w-full overflow-hidden rounded-full bg-brand px-6 py-3.5 text-[17px] font-medium text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="inline-flex items-center justify-center gap-2">
          {busy && <Spinner className="size-5" />}
          {busy ? "Signing in…" : "Sign in"}
        </span>
      </button>
      <p className="text-center text-sm text-muted">
        Forgot it?{" "}
        <a href={ADMIN_SETTINGS_URL} target="_blank" rel="noreferrer" className="font-medium text-brand underline-offset-2 hover:underline">
          Reset it in Sanity
        </a>
        <span className="mt-1 block text-xs">Opens Admin settings: type a new password (or email) there and press Publish.</span>
      </p>
    </form>
  );
}
