
"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { authApi, ApiError } from "@/lib/api";
import { useAuth } from "@/providers/auth-provider";

function VerifyEmailContent() {
    const router = useRouter();
    const { status,activeTenant } = useAuth();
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
    
    const searchParams = useSearchParams();
    const token = searchParams.get("token");
    const email = searchParams.get("email");

    const [verifying, setVerifying] = useState(false);
    const [resending, setResending] = useState(false);

    const [verified, setVerified] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [countdown, setCountdown] = useState(0);


    // Verify email only when button is clicked
    async function handleVerify() {
        if (!token || verifying) return;

        setVerifying(true);
        setError("");
        setSuccess("");

        try {
            const result = await authApi.verifyEmail(token);

            setVerified(true);
            setSuccess(
                result.message || "Your email has been verified successfully."
            );
        } catch (cause) {
            setError(
                cause instanceof ApiError
                    ? cause.message
                    : "Email verification failed. Please try again."
            );
        } finally {
            setVerifying(false);
        }
    }

    // Resend verification email
    async function handleResend() {
        if (!email || resending || countdown > 0) return;

        setResending(true);
        setError("");
        setSuccess("");

        try {
            const result = await authApi.resendVerification(email);

            setSuccess(
                result.message ||
                "Verification email sent. Please check your inbox."
            );

            setCountdown(60);

            const interval = window.setInterval(() => {
                setCountdown((previous) => {
                    if (previous <= 1) {
                        window.clearInterval(interval);
                        return 0;
                    }

                    return previous - 1;
                });
            }, 1000);

        } catch (cause) {
            setError(
                cause instanceof ApiError
                    ? cause.message
                    : "Unable to resend verification email."
            );
        } finally {
            setResending(false);
        }
    }

    // MODE 1: Registration completed
    if (!token && email) {
        return (
            <main className="auth-shell">
                <section className="auth-card">

                    <div className="brand-mark">M</div>

                    <p className="eyebrow">
                        MULTI-TENANT AI PLATFORM
                    </p>

                    <div className="verification-icon">
                        <span>✉</span>
                    </div>

                    <h1>Check your email</h1>

                    <p className="muted">
                        Verification mail sent to your email address.
                        Please check your inbox to verify your account.
                    </p>

                    <p className="verification-email">
                        {email}
                    </p>

                    <p className="muted">
                        If you haven't received the email,
                        check your spam folder or send it again.
                    </p>

                    {error && (
                        <p className="error-message" role="alert">
                            {error}
                        </p>
                    )}

                    {success && (
                        <p className="success-message" role="status">
                            {success}
                        </p>
                    )}

                    <button
                        className="primary-button"
                        type="button"
                        onClick={handleResend}
                        disabled={resending || countdown > 0}
                    >
                        {resending
                            ? "Sending..."
                            : countdown > 0
                                ? `Resend in ${countdown}s`
                                : "Resend verification email"}
                    </button>

                    <p className="auth-switch">
                        Already verified?{" "}
                        <Link href="/login">Sign in</Link>
                    </p>

                    <p className="footnote">
                        Secure email verification protects your account.
                    </p>

                </section>
            </main>
        );
    }

    // MODE 2: Opened through email verification link
    if (token) {
        return (
            <main className="auth-shell">
                <section className="auth-card">

                    <div className="brand-mark">M</div>

                    <p className="eyebrow">
                        MULTI-TENANT AI PLATFORM
                    </p>

                    <div className={`verification-icon ${verified ? "success-icon" : ""}`}>
                        {verified ? "✓" : "✉"}
                    </div>

                    <h1>
                        {verified
                            ? "Email verified!"
                            : "Verify your email"}
                    </h1>

                    <p className="muted">
                        {verified
                            ? "Your email address has been successfully verified. You can now sign in to your account."
                            : "Click the button below to verify your email address and activate your account."}
                    </p>

                    {error && (
                        <p className="error-message" role="alert">
                            {error}
                        </p>
                    )}

                    {success && (
                        <p className="success-message" role="status">
                            {success}
                        </p>
                    )}

                    {!verified && (
                        <button
                            className="primary-button"
                            type="button"
                            onClick={handleVerify}
                            disabled={verifying}
                        >
                            {verifying ? "Verifying..." : "Verify Email"}
                        </button>
                    )}

                    {verified && (
                        <button
                            className="primary-button"
                            type="button"
                            onClick={() => router.replace("/login")}
                        >
                            Continue to Login
                        </button>
                    )}

                    <p className="footnote">
                        Your account is protected by secure email verification.
                    </p>

                </section>
            </main>
        );
    }

    // Invalid URL
    return (
        <main className="auth-shell">
            <section className="auth-card">

                <div className="brand-mark">M</div>

                <p className="eyebrow">
                    MULTI-TENANT AI PLATFORM
                </p>

                <h1>Invalid verification link</h1>

                <p className="muted">
                    No email address or verification token was provided.
                    Please register or open the link sent to your email.
                </p>

                <Link href="/register" className="primary-button">
                    Create account
                </Link>

                <p className="auth-switch">
                    Already registered?{" "}
                    <Link href="/login">Sign in</Link>
                </p>

            </section>
        </main>
    );
}

export default function VerifyEmailPage() {
    return (
        <Suspense
            fallback={
                <div className="screen-loader">
                    <span className="spinner" />
                    Loading...
                </div>
            }
        >
            <VerifyEmailContent />
        </Suspense>
    );
}
