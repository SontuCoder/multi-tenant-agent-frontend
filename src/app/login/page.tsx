"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/providers/auth-provider";

export default function LoginPage() {
  const { status, login, activeTenant } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);


useEffect(() => {
  if (status !== "authenticated") return;

  if (activeTenant) {
    router.replace(
      `/dashboard?tenant=${encodeURIComponent(activeTenant.tenant_id)}`
    );
  } else {
    router.replace("/select-tenant");
  }
}, [status, activeTenant, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(email.trim(), password);
      router.replace("/select-tenant");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Login failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (status === "loading" || status === "authenticated") {
    return <div className="screen-loader"><span className="spinner" />Redirecting…</div>;
  }

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <div className="brand-mark">M</div>
        <p className="eyebrow">MULTI-TENANT AI PLATFORM</p>
        <h1>Welcome back</h1>
        <p className="muted">Sign in to access your tenant workspace.</p>
        <form onSubmit={handleSubmit} className="form-stack">
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="username" placeholder="you@company.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="primary-button" type="submit" disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="auth-switch">
          Have no account?{" "}
          <Link href="/register">Sign up</Link>
        </p>
        <p className="footnote">Your account and tenant data are protected by authenticated access.</p>
      </section>
    </main>
  );
}
