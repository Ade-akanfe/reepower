import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("Authorization");

    const response = await fetch("https://sandboxapi.arecyl.com/api/buyers/dashboard", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(authHeader ? { Authorization: authHeader } : {}),
      },
      cache: "no-store",
    });

    const contentType = response.headers.get("content-type") || "";
    let data: any = null;

    if (contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = { success: false, message: text || "Failed to fetch buyer dashboard data" };
      }
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          success: false,
          message: data?.message || "Failed to fetch buyer dashboard data",
          data: {
            stats: { active_requests: 0, new_offer_received: 0, completed_orders: 0 },
            recent_orders: [],
            recent_requests: [],
            recent_activity: [],
          },
        },
        { status: response.status || 500 }
      );
    }

    return NextResponse.json(
      data ?? {
        success: true,
        data: {
          stats: { active_requests: 0, new_offer_received: 0, completed_orders: 0 },
          recent_orders: [],
          recent_requests: [],
          recent_activity: [],
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Internal Server Error",
        data: {
          stats: { active_requests: 0, new_offer_received: 0, completed_orders: 0 },
          recent_orders: [],
          recent_requests: [],
          recent_activity: [],
        },
      },
      { status: 500 }
    );
  }
}
