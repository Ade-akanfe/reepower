import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const merchantKey = (process.env.MERCHANT_KEY ? process.env.MERCHANT_KEY.trim() : "") || "179C975BA29";

    const payload = {
      pin: body.pin,
      otp: body.otp,
      merchant_key: merchantKey,
    };

    const response = await fetch("https://sandboxwallet.arecyl.com/api/v1/wallet/reset-pin", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(request.headers.get("Authorization") && {
          Authorization: request.headers.get("Authorization") as string,
        }),
      },
      body: JSON.stringify(payload),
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
    const isError =
      !response.ok ||
      (responseCode !== undefined && responseCode !== null && String(responseCode).trim() !== "00" && String(responseCode).trim() !== "0") ||
      data?.success === false ||
      data?.status === false;

    if (isError) {
      return NextResponse.json(
        {
          success: false,
          message:
            data?.response_message ||
            data?.message ||
            data?.error ||
            "Unable to reset wallet PIN. Please check your OTP and try again.",
          response_code: responseCode ?? "01",
          response_message:
            data?.response_message ||
            data?.message ||
            data?.error ||
            "Unable to reset wallet PIN. Please check your OTP and try again.",
          ...data,
        },
        { status: response.ok ? 400 : response.status }
      );
    }

    return NextResponse.json({ success: true, ...data }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error?.message || "Internal Server Error while resetting PIN" },
      { status: 500 }
    );
  }
}
