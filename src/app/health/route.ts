import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
    const backendUrl =
        process.env.BACKEND_HEALTH_URL;

    if (!backendUrl) {
        console.error("Health check failed: Backend URL is missing.");

        return NextResponse.json(
            {
                status: "unhealthy",
                message: "Backend URL is not configured.",
            },
            { status: 503 },
        );
    }

    const startedAt = Date.now();

    try {
        const response = await fetch(
            `${backendUrl.replace(/\/$/, "")}`,
            {
                method: "GET",
                cache: "no-store",
                signal: AbortSignal.timeout(10000),
            },
        );

        const duration = Date.now() - startedAt;

        if (!response.ok) {
            console.error("Backend health check failed:", {
                statusCode: response.status,
                duration,
            });

            return NextResponse.json(
                {
                    status: "unhealthy",
                    backend: "unhealthy",
                    duration_ms: duration,
                },
                { status: 503 },
            );
        }

        console.log("Backend health check successful:", {
            statusCode: response.status,
            duration,
        });

        return NextResponse.json({
            status: "healthy",
            backend: "healthy",
            duration_ms: duration,
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        const duration = Date.now() - startedAt;

        console.error("Backend health check error:", {
            message: error instanceof Error ? error.message : "Unknown error",
            duration,
        });

        return NextResponse.json(
            {
                status: "unhealthy",
                backend: "unreachable",
                duration_ms: duration,
            },
            { status: 503 },
        );
    }
}
