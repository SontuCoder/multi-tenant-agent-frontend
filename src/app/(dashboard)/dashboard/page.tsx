"use client";

import { useAuth } from "@/hooks/useAuth";

export default function DashboardPage() {
    const { user } = useAuth();

    return (
        <div className='space-y-8'>
            <div>
                <h2 className='text-3xl font-bold'>
                    Welcome, {user?.username}
                </h2>

                <p className='mt-2 text-slate-400'>
                    Manage your AI knowledge and business processes.
                </p>
            </div>

            <div className='grid gap-6 md:grid-cols-3'>
                <div className='rounded-xl border border-slate-800 bg-slate-900 p-6'>
                    <h3 className='text-slate-400'>Tenant</h3>
                    <p className='mt-3 text-xl font-semibold'>
                        {user?.tenant_id}
                    </p>
                </div>

                <div className='rounded-xl border border-slate-800 bg-slate-900 p-6'>
                    <h3 className='text-slate-400'>Role</h3>
                    <p className='mt-3 text-xl font-semibold'>{user?.role}</p>
                </div>

                <div className='rounded-xl border border-slate-800 bg-slate-900 p-6'>
                    <h3 className='text-slate-400'>Account status</h3>
                    <p className='mt-3 text-xl font-semibold text-green-400'>
                        {user?.is_active ? "Active" : "Inactive"}
                    </p>
                </div>
            </div>
        </div>
    );
}
