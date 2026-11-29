"use client";

import { useState } from "react";
import { authApi } from "@/lib/auth-api";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
    const router = useRouter();

    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();

        setLoading(true);
        setError("");

        try {
            await authApi.register({
                username,
                email,
                password,
            });

            router.push(`/verify-email?email=${encodeURIComponent(email)}`);
        } catch {
            setError("Registration failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className='min-h-screen flex items-center justify-center bg-slate-950 p-4'>
            <div className='w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-8'>
                <h1 className='text-3xl font-bold text-white'>
                    Create account
                </h1>

                <p className='mt-2 text-slate-400'>
                    Start building your private AI knowledge base.
                </p>

                <form onSubmit={handleSubmit} className='mt-8 space-y-4'>
                    <input
                        required
                        placeholder='Username'
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className='w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white'
                    />

                    <input
                        required
                        type='email'
                        placeholder='Email'
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className='w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white'
                    />

                    <input
                        required
                        type='password'
                        minLength={8}
                        placeholder='Password'
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className='w-full rounded-lg border border-slate-700 bg-slate-800 p-3 text-white'
                    />

                    {error && <p className='text-sm text-red-400'>{error}</p>}

                    <button
                        disabled={loading}
                        className='w-full rounded-lg bg-blue-600 p-3 font-semibold text-white disabled:opacity-50'
                    >
                        {loading ? "Creating account..." : "Create account"}
                    </button>
                </form>

                <p className='mt-6 text-center text-sm text-slate-400'>
                    Already registered?{" "}
                    <Link href='/login' className='text-blue-400'>
                        Login
                    </Link>
                </p>
            </div>
        </main>
    );
}
