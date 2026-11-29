"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";

export default function LoginPage() {
    const router = useRouter();
    const { login } = useAuth();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setError("");
        setLoading(true);

        try {
            await login({ email, password });
            router.replace("/dashboard");
        } catch (err: unknown) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Login failed. Please try again.",
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className='min-h-screen flex items-center justify-center bg-slate-950 p-4'>
            <div className='w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-xl'>
                <h1 className='text-3xl font-bold text-white'>Welcome back</h1>

                <p className='mt-2 text-slate-400'>
                    Sign in to your AI workspace.
                </p>

                <form onSubmit={handleSubmit} className='mt-8 space-y-5'>
                    <div>
                        <label className='mb-2 block text-sm text-slate-300'>
                            Email
                        </label>

                        <input
                            type='email'
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className='w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500'
                            placeholder='you@example.com'
                        />
                    </div>

                    <div>
                        <label className='mb-2 block text-sm text-slate-300'>
                            Password
                        </label>

                        <input
                            type='password'
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className='w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white outline-none focus:border-blue-500'
                            placeholder='Enter password'
                        />
                    </div>

                    {error && <p className='text-sm text-red-400'>{error}</p>}

                    <div className='text-right'>
                        <Link
                            href='/forgot-password'
                            className='text-sm text-blue-400 hover:underline'
                        >
                            Forgot password?
                        </Link>
                    </div>

                    <button
                        type='submit'
                        disabled={loading}
                        className='w-full rounded-lg bg-blue-600 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50'
                    >
                        {loading ? "Signing in..." : "Sign in"}
                    </button>
                </form>

                <p className='mt-6 text-center text-sm text-slate-400'>
                    Don't have an account?{" "}
                    <Link
                        href='/register'
                        className='text-blue-400 hover:underline'
                    >
                        Register
                    </Link>
                </p>
            </div>
        </main>
    );
}
