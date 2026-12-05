import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();

        const merchantKey = (process.env.MERCHANT_KEY ? process.env.MERCHANT_KEY.trim() : '') || '179C975BA29';
        const payload = {
            ...body,
            merchant_key: merchantKey,
        };

        const response = await fetch('https://sandboxwallet.arecyl.com/api/v1/wallet/set-pin', {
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
            try {
                data = JSON.parse(text);
            } catch {
                data = { success: false, message: text || 'Non-JSON response from upstream' };
            }
        }

        if (!response.ok) {
            return NextResponse.json(
                {
                    success: false,
                    message: data?.response_message || data?.message || 'Failed to set PIN',
                    ...data,
                },
                { status: response.status }
            );
        }

        // Check for embedded error codes even on HTTP 200
        const responseCode = data?.response_code ?? data?.data?.response_code;
        if (responseCode !== undefined && responseCode !== null) {
            const codeStr = String(responseCode).trim();
            if (codeStr !== '00' && codeStr !== '0') {
                return NextResponse.json(
                    {
                        success: false,
                        message: data?.response_message || data?.message || `Set PIN failed (Code: ${codeStr})`,
                        ...data,
                    },
                    { status: 400 }
                );
            }
        }

        return NextResponse.json({ success: true, ...data }, { status: 200 });
    } catch (error: any) {
        return NextResponse.json(
            { success: false, message: error.message || 'Internal Server Error' },
            { status: 500 }
        );
    }
}
