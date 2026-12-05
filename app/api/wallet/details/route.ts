import { NextResponse } from 'next/server';

function parseRawMessage(val: any): string | null {
    if (!val) return null;
    if (typeof val === 'string') return val.trim();
    if (Array.isArray(val)) return val.map((item) => String(item)).join(', ').trim();
    if (typeof val === 'object') {
        try {
            const flattened = Object.values(val)
                .flatMap((v) => {
                    if (v === null || v === undefined) return [];
                    if (typeof v === 'object') return [parseRawMessage(v) ?? JSON.stringify(v)];
                    return [String(v)];
                })
                .filter(Boolean)
                .join(', ');
            return flattened.trim();
        } catch {
            return JSON.stringify(val);
        }
    }
    return String(val);
}

function looksLikeWalletAlreadyExists(data: any): boolean {
    if (!data) return false;
    const nestedMessage =
        parseRawMessage(data?.message) ||
        parseRawMessage(data?.response_message) ||
        parseRawMessage(data?.error) ||
        parseRawMessage(data?.data?.message) ||
        parseRawMessage(data?.data?.response_message) ||
        parseRawMessage(data?.data?.error);

    if (!nestedMessage) return false;
    const normalized = nestedMessage.toLowerCase();
    return (
        normalized.includes('already have a wallet') ||
        normalized.includes('already have wallet') ||
        normalized.includes('already exists') ||
        normalized.includes('phone number already have a wallet')
    );
}

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const merchantKey = (process.env.MERCHANT_KEY ? process.env.MERCHANT_KEY.trim() : '') || '179C975BA29';

        const payload = {
            phone_number: body.phone_number,
            merchant_key: merchantKey,
        };

        const response = await fetch('https://sandboxwallet.arecyl.com/api/v1/wallet/wallet-details', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(request.headers.get('Authorization') && {
                    'Authorization': request.headers.get('Authorization') as string,
                }),
            },
            body: JSON.stringify(payload),
        });

        const contentType = response.headers.get('content-type');
        let data: any;
        if (contentType && contentType.includes('application/json')) {
            data = await response.json();
        } else {
            const text = await response.text();
            try { data = JSON.parse(text); } catch { data = { success: false, message: text || 'Non-JSON response from upstream' }; }
        }

        const responseCode = data?.response_code ?? data?.data?.response_code;
        const walletError =
            !response.ok ||
            (responseCode !== undefined && responseCode !== null && String(responseCode).trim() !== '00' && String(responseCode).trim() !== '0') ||
            data?.success === false ||
            data?.status === false ||
            looksLikeWalletAlreadyExists(data);

        if (walletError) {
            return NextResponse.json(
                {
                    success: false,
                    response_code: responseCode ?? '01',
                    response_message: data?.response_message || data?.message || 'Wallet not found for this phone number',
                    ...data,
                },
                { status: 400 }
            );
        }

        return NextResponse.json({ success: true, ...data }, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { success: false, message: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
