
"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";

const ROUTES_WITHOUT_TENANT = [
  "/select-tenant",
  "/create-tenant",
];

export function AuthGuard({ children }: { children: ReactNode }) {
  const { status, activeTenant } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const requiresTenant = !ROUTES_WITHOUT_TENANT.includes(pathname);
  // console.log("AUTH GUARD DEBUG", {pathname, status, activeTenant, requiresTenant, activeTenantId: activeTenant?.tenant_id});

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.replace("/login");
      return;
    }

    if (status === "authenticated" && requiresTenant && !activeTenant) {
      router.replace("/select-tenant");
    }
  }, [status, activeTenant, requiresTenant, router]);

  if (
    status === "loading" ||
    status === "unauthenticated" ||
    (status === "authenticated" && requiresTenant && !activeTenant)
  ) {
    return (
      <div className="screen-loader">
        <span className="spinner" />
        Checking your session…
      </div>
    );
  }

  return <>{children}</>;
}
