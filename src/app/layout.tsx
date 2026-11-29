import type { Metadata } from "next";
import AppProviders from "@/providers/AppProviders";
import "./globals.css";

export const metadata: Metadata = {
    title: "Multi-Tenant AI Platform",
    description: "AI-powered document intelligence platform",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang='en'>
            <body>
                <AppProviders>{children}</AppProviders>
            </body>
        </html>
    );
}
