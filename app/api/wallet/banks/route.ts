import { NextResponse } from "next/server";

export async function GET() {
  try {
    const response = await fetch("https://sandboxwallet.arecyl.com/api/v1/wallet/banks", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    const contentType = response.headers.get("content-type");
    let data: any;
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = { success: false, message: text || "Non-JSON response from upstream" };
      }
    }

    const responseCode = data?.response_code ?? data?.data?.response_code;
    const upstreamSuccess = responseCode === undefined || responseCode === null || String(responseCode).trim() === "00" || String(responseCode).trim() === "0";

    if (!response.ok || !upstreamSuccess || data?.success === false || data?.status === false) {
      return NextResponse.json(
        {
          success: false,
          message: data?.response_message || data?.message || "Unable to load available banks",
          response_code: responseCode ?? "01",
          response_message: data?.response_message || data?.message || "Unable to load available banks",
          ...data,
        },
        { status: response.ok ? 400 : response.status }
      );
    }

    const banks = data?.response_data ?? data?.data ?? [];

    return NextResponse.json(
      {
        success: true,
        response_code: responseCode ?? "00",
        response_data: banks,
        data: banks,
      },
      { status: 200 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
