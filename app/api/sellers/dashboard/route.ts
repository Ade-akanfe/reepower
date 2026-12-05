import { NextResponse } from "next/server";
import { API_CONFIG } from "@/lib/config";

export async function GET(request: Request) {
    const authorization = request.headers.get("authorization");

    try {
        const response = await fetch(new URL("/api/sellers/dashboard", API_CONFIG.BASE_URL), {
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
        console.error("Seller dashboard proxy request failed", error);
        return NextResponse.json(
            { success: false, message: "Unable to reach the seller dashboard service. Please try again." },
            { status: 502 }
        );
    }
}
