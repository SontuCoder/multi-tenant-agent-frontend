
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { tenantApi } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";

export default function CreateTenantPage() {
    const router = useRouter();
    const { refreshTenants, chooseTenant } = useAuth();

    const [name, setName] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleCreateTenant(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        const trimmedName = name.trim();

        if (!trimmedName) {
            setError("Tenant name is required.");
            return;
        }

        if (trimmedName.length > 100) {
            setError("Tenant name cannot exceed 100 characters.");
            return;
        }

        if (!/^[a-zA-Z0-9_ ]+$/.test(trimmedName)) {
            setError(
                "Only letters, numbers, spaces and underscores are allowed."
            );
            return;
        }

        setSubmitting(true);
        setError(null);

        try {
            // 1. Create tenant.
            await tenantApi.createTenant({
                name: trimmedName,
            });

            // 2. Redirect to tenant selection page.
            router.replace("/select-tenant");

        } catch (cause) {
            setError(
                cause instanceof Error
                    ? cause.message
                    : "Unable to create tenant."
            );
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="create-tenant-page">
            <section className="create-tenant-card">

                <div className="create-tenant-icon">
                    🏢
                </div>

                <p className="eyebrow">WORKSPACE MANAGEMENT</p>

                <h1>Create a new tenant</h1>

                <p className="create-tenant-description">
                    Create an organization workspace for your business.
                    Your workspace will have its own isolated knowledge base.
                </p>

                <form
                    className="create-tenant-form"
                    onSubmit={handleCreateTenant}
                >
                    <div className="form-group">
                        <label htmlFor="tenant-name">
                            Organization name
                        </label>

                        <input
                            id="tenant-name"
                            type="text"
                            value={name}
                            onChange={(event) => setName(event.target.value)}
                            placeholder="e.g. Finance Department"
                            maxLength={100}
                            required
                            disabled={submitting}
                        />

                        <span className="create-tenant-hint">
                            Letters, numbers, spaces and underscores are allowed.
                        </span>
                    </div>

                    {error && (
                        <p className="create-tenant-error" role="alert">
                            {error}
                        </p>
                    )}

                    <div className="create-tenant-actions">
                        <button
                            type="submit"
                            className="create-tenant-submit"
                            disabled={submitting}
                        >
                            {submitting ? "Creating tenant..." : "Create Workspace"}
                        </button>

                        <button
                            type="button"
                            className="create-tenant-cancel"
                            onClick={() => router.push("/select-tenant")}
                            disabled={submitting}
                        >
                            Cancel and go back
                        </button>
                    </div>
                </form>

            </section>
        </main>
    );
}
