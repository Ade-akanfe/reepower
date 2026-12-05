import { NextResponse } from 'next/server';

export async function POST(request: Request) {
    try {
        const body = await request.json();

        // Append the merchant_key securely on the server-side
        const merchantKey = (process.env.MERCHANT_KEY ? process.env.MERCHANT_KEY.trim() : '') || '179C975BA29';
        const payload = {
            phone_number: body.phone_number || body.phoneNumber,
            merchant_key: merchantKey,
        };

        // Forward request to sandbox API
        const response = await fetch('https://sandboxwallet.arecyl.com/api/v1/wallet/request-otp', {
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
                data = { success: false, message: text || 'Non-JSON response received from upstream' };
            }
        }

        // Check if upstream indicates an error
        const isError =
            !response.ok ||
            (data && typeof data === 'object' && (data.success === false || data.status === false)) ||
            (data && typeof data === 'object' && data.response_code && String(data.response_code) !== '00');

        if (isError) {
            const errorMsg =
                data?.response_message ||
                data?.messages ||
                data?.message ||
                data?.error ||
                'Failed to send verification SMS';

            return NextResponse.json(
                {
                    success: false,
                    message: typeof errorMsg === 'string' ? errorMsg : JSON.stringify(errorMsg),
                    ...data,
                },
                { status: response.ok ? 400 : response.status }
            );
        }

        return NextResponse.json(
            {
                success: true,
                ...data,
            },
            { status: 200 }
        );
    } catch (error: any) {
        return NextResponse.json(
            { success: false, message: error.message || 'Internal Server Error while sending OTP' },
            { status: 500 }
        );
    }
}
