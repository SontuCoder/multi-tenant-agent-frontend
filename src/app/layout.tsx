import type { Metadata } from "next";
import { AuthProvider } from "@/providers/auth-provider";
// @ts-expect-error CSS side-effect imports are processed by Next.js.
import "./globals.css";

export const metadata: Metadata = {
  title: "Tenant Workspace | AI Agent Platform",
  description: "Secure multi-tenant AI agent workspace",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body><AuthProvider>{children}</AuthProvider></body>
    </html>
  );
}
