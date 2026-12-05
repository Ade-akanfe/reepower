import { NextResponse } from "next/server";

function parseRawMessage(val: any): string | null {
  if (!val) return null;
  if (typeof val === "string") return val.trim();
  if (Array.isArray(val)) {
    return val
      .map((item) => String(item))
      .join(", ")
      .trim();
  }
  if (typeof val === "object") {
    try {
      const flattened = Object.values(val)
        .flatMap((v) => {
          if (v === null || v === undefined) return [];
          if (typeof v === "object") return [parseRawMessage(v) ?? JSON.stringify(v)];
          return [String(v)];
        })
        .filter(Boolean)
        .join(", ");
      return flattened.trim();
    } catch {
      return JSON.stringify(val);
    }
  }
  return String(val);
}

function formatInformativeMessage(rawMsg: string): string {
  const lower = rawMsg.toLowerCase().trim();
  if (lower.includes("duplicate request") || lower.includes("duplicate")) {
    return "Duplicate Request: A wallet creation request with these details (phone number, email, or BVN) has already been submitted or already exists.";
  }
  if (
    lower.includes("already have a wallet") ||
    lower.includes("already have wallet") ||
    lower.includes("already exists") ||
    lower.includes("already have")
  ) {
    return "This phone number already has a wallet. Please use a different number or continue with your existing wallet.";
  }
  return rawMsg;
}

function extractWalletError(data: any): string | null {
  if (!data) return "No response received from wallet service";

  let parsed = data;
  if (typeof data === "string") {
    try {
      parsed = JSON.parse(data);
    } catch {
      return data;
    }
  }

  const payload =
    parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;

  const responseCode =
    parsed.response_code ??
    payload.response_code ??
    parsed.code ??
    payload.code ??
    parsed.responseCode ??
    payload.responseCode;

  const rawMsg =
    parseRawMessage(parsed.messages) ||
    parseRawMessage(payload.messages) ||
    parseRawMessage(parsed.response_message) ||
    parseRawMessage(payload.response_message) ||
    parseRawMessage(parsed.message) ||
    parseRawMessage(payload.message) ||
    parseRawMessage(parsed.error) ||
    parseRawMessage(payload.error);

  if (responseCode !== undefined && responseCode !== null) {
    const codeStr = String(responseCode).trim();
    if (codeStr !== "00" && codeStr !== "0") {
      const raw = rawMsg || `Please enter a valid customer BVN (Code: ${codeStr})`;
      return formatInformativeMessage(raw);
    }
  }

  if (rawMsg) {
    const lower = rawMsg.toLowerCase();
    if (
      lower.includes("duplicate") ||
      lower.includes("invalid") ||
      lower.includes("already exist") ||
      lower.includes("already have a wallet") ||
      lower.includes("already have wallet") ||
      lower.includes("already have") ||
      lower.includes("failed") ||
      lower.includes("not found") ||
      lower.includes("error")
    ) {
      return formatInformativeMessage(rawMsg);
    }
  }

  if (
    parsed.success === false ||
    payload.success === false ||
    parsed.status === false ||
    payload.status === false ||
    parsed.status === "failed" ||
    parsed.status === "error" ||
    payload.status === "failed" ||
    payload.status === "error"
  ) {
    return formatInformativeMessage(rawMsg || "Wallet creation failed");
  }

  if (parsed.message && typeof parsed.message === "object") {
    const nestedMessage = parseRawMessage(parsed.message);
    if (nestedMessage && /already have/i.test(nestedMessage)) {
      return formatInformativeMessage(nestedMessage);
    }
  }

  if (payload.message && typeof payload.message === "object") {
    const nestedMessage = parseRawMessage(payload.message);
    if (nestedMessage && /already have/i.test(nestedMessage)) {
      return formatInformativeMessage(nestedMessage);
    }
  }

  return null;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Append the merchant_key securely on the server-side
    const merchantKey =
      (process.env.MERCHANT_KEY ? process.env.MERCHANT_KEY.trim() : "") ||
      "179C975BA29";
    const payload = {
      ...body,
      merchant_key: merchantKey,
    };

    // /wallet/create-wallet
    // https://sandboxwallet.arecyl.com/api/v1/wallet/create-wallet - Production Server

    // Forward request to sandbox api
    const response = await fetch(
      "https://sandboxwallet.arecyl.com/api/v1/wallet/create-wallet",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          // Forward authorization header if it exists
          ...(request.headers.get("Authorization") && {
            Authorization: request.headers.get("Authorization") as string,
          }),
        },
        body: JSON.stringify(payload),
      },
    );

    // Parse response. Since API response can sometimes be empty or non-JSON on error,
    // handle both JSON and potential text responses.
    const contentType = response.headers.get("content-type");
    let data: any;
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      try {
        data = JSON.parse(text);
      } catch {
        data = {
          success: false,
          message: text || "Non-JSON response received from upstream",
        };
      }
    }

    const walletError =
      (!response.ok &&
        (data?.response_message ||
          data?.message ||
          "Upstream request failed")) ||
      extractWalletError(data);

    if (walletError) {
      return NextResponse.json(
        {
          success: false,
          message: walletError,
          response_code:
            data?.response_code ?? data?.data?.response_code ?? "01",
          response_message: walletError,
          ...data,
        },
        { status: 400 },
      );
    }

    const nestedWalletMessage =
      data && typeof data === "object" && data.message && typeof data.message === "object"
        ? parseRawMessage(data.message)
        : null;

    if (nestedWalletMessage && /already have/i.test(nestedWalletMessage)) {
      return NextResponse.json(
        {
          success: false,
          message: formatInformativeMessage(nestedWalletMessage),
          response_code: data?.response_code ?? data?.data?.response_code ?? "01",
          response_message: formatInformativeMessage(nestedWalletMessage),
          ...data,
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        ...data,
      },
      { status: 200 },
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Internal Server Error" },
      { status: 500 },
    );
  }
}
