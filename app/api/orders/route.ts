import { NextResponse } from "next/server";
import { API_CONFIG } from "@/lib/config";

export async function GET(request: Request) {
    const requestUrl = new URL(request.url);
    const query = new URLSearchParams(requestUrl.searchParams);
    if (!query.has("role")) query.set("role", "buyer");
    const upstreamUrl = new URL(`/api/orders?${query.toString()}`, API_CONFIG.BASE_URL);
    const authorization = request.headers.get("authorization");

    try {
        const response = await fetch(upstreamUrl, {
            method: "GET",
            headers: {
                Accept: "application/json",
                ...(authorization ? { Authorization: authorization } : {}),
            },
            cache: "no-store",
        });
        const body = await response.text();
        return new NextResponse(body, {
            status: response.status,
            headers: {
                "Content-Type": response.headers.get("content-type") ?? "application/json",
                "Cache-Control": "no-store",
            },
        });
    } catch (error: unknown) {
        console.error("Orders API proxy request failed", error);
        return NextResponse.json(
            { success: false, message: "Unable to reach the orders service. Please try again." },
            { status: 502 }
        );
    }
}
