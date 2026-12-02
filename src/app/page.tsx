"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";

export default function HomePage() {
  const { status, activeTenant } = useAuth();
  const router = useRouter();
  useEffect(() => {
  if (status === "loading") return;

  if (status === "unauthenticated") {
    router.replace("/login");
    return;
  }

  if (status === "authenticated") {
    if (activeTenant) {
      router.replace(
        `/dashboard?tenant=${encodeURIComponent(activeTenant.tenant_id)}`
      );
    } else {
      router.replace("/select-tenant");
    }
  }
}, [status, activeTenant, router]);
  return <div className="screen-loader"><span className="spinner" />Loading workspace…</div>;
}
