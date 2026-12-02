"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { TENANT_ROLE_LABELS } from "@/lib/types";

export default function SelectTenantPage() {
  const { user, status, tenants, activeTenant, chooseTenant, logout, refreshTenants } = useAuth();
  const router = useRouter();
  const [selectedId, setSelectedId] = useState("");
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
  
  useEffect(() => {
  let isMounted = true;

  async function loadTenants() {
    try {
      setError(null);
      await refreshTenants();
    } catch (cause) {
      if (isMounted) {
        setError(
          cause instanceof Error
            ? cause.message
            : "Could not load tenants."
        );
      }
    }
  }

  loadTenants();

  return () => {
    isMounted = false;
  };
}, [refreshTenants]);

  async function handleContinue() {
    if (!selectedId) return;
    setSubmitting(true);
    setError(null);
    try {
      await chooseTenant(selectedId);
      router.replace(`/dashboard?tenant=${encodeURIComponent(selectedId)}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not select this tenant.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <header className="topbar">
        <div className="brand-inline"><span className="brand-mark small">M</span><span>AI Agent Platform</span></div>
        <button className="text-button" onClick={logout}>Sign out</button>
      </header>
      <section className="content-wrap narrow">
        <p className="eyebrow">WORKSPACE ACCESS</p>
        <h1>Select a tenant</h1>
        <p className="muted">Welcome <b>{user?.username ?`, ${user.username}` : ""}</b>. Choose the organization you want to work in.</p>

        {tenants.length === 0 ? (
          <div className="empty-state">
            <h2>No tenant memberships found</h2>
            <p className="muted">Your account is authenticated, but the API did not return any tenant memberships. Ask an administrator to add you to a tenant.</p>
          </div>
        ) : (
          <div className="tenant-list" role="radiogroup" aria-label="Available tenants">
            {tenants.map((tenant) => (
              <button
                type="button"
                key={tenant.tenant_id}
                className={`tenant-option ${selectedId === tenant.tenant_id ? "selected" : ""}`}
                role="radio"
                aria-checked={selectedId === tenant.tenant_id}
                onClick={() => setSelectedId(tenant.tenant_id)}
              >
                <span className="tenant-avatar">{tenant.name.slice(0, 1).toUpperCase()}</span>
                <span className="tenant-copy"><strong>{tenant.name}</strong></span>
                <span className="role-pill">Role: {TENANT_ROLE_LABELS[tenant.role]}</span>
                <span className="radio-indicator" />
              </button>
            ))}
          </div>
        )}
        {error && <p className="error-message" role="alert">{error}</p>}
        {tenants.length > 0 && <button className="primary-button continue-button" onClick={handleContinue} disabled={!selectedId || submitting}>{submitting ? "Opening workspace…" : "Continue to workspace"}</button>}
        <button
          type="button"
          className="secondary-button create-tenant-button"
          onClick={() => router.push("/create-tenant")}
        >
          + Create New Tenant
        </button>
        <p className="account-caption">Signed in as <strong>{user?.email}</strong></p>
      </section>
    </main>
  );
}
