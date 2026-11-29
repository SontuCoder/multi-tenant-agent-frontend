"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const router = useRouter();

    const { user, isAuthenticated, isLoading, logout } = useAuth();

    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            router.replace("/login");
        }
    }, [isLoading, isAuthenticated, router]);

    if (isLoading || !isAuthenticated) {
        return (
            <div className='flex min-h-screen items-center justify-center bg-slate-950 text-white'>
                Loading your workspace...
            </div>
        );
    }

    return (
        <div className='min-h-screen bg-slate-950 text-white'>
            <header className='flex items-center justify-between border-b border-slate-800 px-8 py-4'>
                <div>
                    <h1 className='text-xl font-bold'>AI Platform</h1>
                    <p className='text-xs text-slate-400'>
                        Multi-Tenant Workspace
                    </p>
                </div>

                <div className='flex items-center gap-4'>
                    <span className='text-sm text-slate-300'>
                        {user?.username}
                    </span>

                    <button
                        onClick={async () => {
                            await logout();
                            router.replace("/login");
                        }}
                        className='rounded-lg bg-red-600 px-4 py-2 text-sm'
                    >
                        Logout
                    </button>
                </div>
            </header>

            <main className='p-8'>{children}</main>
        </div>
    );
}
