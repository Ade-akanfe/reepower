import { apiClient, ApiError } from '../api-client';

export interface CreateWalletPayload {
    bvn: string;
    phone_number: string;
    email: string;
    account_name: string;
}

export interface CreateWalletResponse {
    success?: boolean;
    status?: boolean;
    response_code?: string;
    response_message?: string;
    message?: string;
    data?: {
        wallet_id?: string;
        account_number?: string;
        account_name?: string;
        bank_name?: string;
        balance?: string | number;
        [key: string]: any;
    };
}

export interface WalletDetailsResponse {
    success: boolean;
    status?: boolean;
    response_code?: string;
    response_message?: string;
    response_data?: {
        customer_id?: string;
        merchant_id?: string;
        customer_name?: string;
        virtual_account_no?: string;
        virtual_account_name?: string;
        customer_phone?: string;
        customer_email?: string;
        total_credit?: number;
        total_debit?: number;
        available_balance?: number;
        net_balance?: number;
        hold_balance?: number;
        customer_status?: string;
        [key: string]: any;
    };
    // Legacy shape support
    data?: {
        balance?: string | number;
        account_number?: string;
        account_name?: string;
        bank_name?: string;
        [key: string]: any;
    };
}

export interface WalletBank {
    id: number | string;
    name: string;
    slug?: string;
    code?: string;
    [key: string]: any;
}

export interface WalletBanksResponse {
    success: boolean;
    response_code?: string;
    response_message?: string;
    response_data?: WalletBank[];
    data?: WalletBank[];
}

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

function formatInformativeMessage(rawMsg: string): string {
    const lower = rawMsg.toLowerCase().trim();
    if (lower.includes('duplicate request') || lower.includes('duplicate')) {
        return 'Duplicate Request: A wallet creation request with these details (phone number, email, or BVN) has already been submitted or already exists.';
    }
    if (lower.includes('already have a wallet') || lower.includes('already have wallet') || lower.includes('already exists')) {
        return 'This phone number already has a wallet. Please use a different number or go back to your wallet.';
    }
    return rawMsg;
}

/**
 * Helper to inspect wallet API responses for any error conditions
 */
export function extractWalletError(data: any): string | null {
    if (!data) return null;

    let parsed = data;
    if (typeof data === 'string') {
        try {
            parsed = JSON.parse(data);
        } catch {
            return data;
        }
    }

    const payload = parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;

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
        if (codeStr !== '00' && codeStr !== '0') {
            const raw = rawMsg || `Please enter a valid customer BVN (Code: ${codeStr})`;
            return formatInformativeMessage(raw);
        }
    }

    if (rawMsg) {
        const lower = rawMsg.toLowerCase();
        if (
            lower.includes('duplicate') ||
            lower.includes('invalid') ||
            lower.includes('already exist') ||
            lower.includes('already have a wallet') ||
            lower.includes('already have wallet') ||
            lower.includes('failed') ||
            lower.includes('not found') ||
            lower.includes('error')
        ) {
            return formatInformativeMessage(rawMsg);
        }
    }

    if (parsed.success === false || payload.success === false) {
        return formatInformativeMessage(rawMsg || 'Wallet creation failed');
    }

    if (
        parsed.status === false ||
        payload.status === false ||
        parsed.status === 'failed' ||
        parsed.status === 'error' ||
        payload.status === 'failed' ||
        payload.status === 'error'
    ) {
        return formatInformativeMessage(rawMsg || 'Wallet creation failed');
    }

    return null;
}

/**
 * Wallet API service
 */
export const walletApi = {
    /**
     * Request OTP for wallet creation (deprecated)
     */
    async requestOtp(phoneNumber: string): Promise<any> {
        return apiClient.post('/api/wallet/request-otp', { phone_number: phoneNumber }, { useLocal: true });
    },

    /**
     * Fetch bank list for wallet funding flows
     */
    async getBanks(): Promise<WalletBanksResponse> {
        return apiClient.get<WalletBanksResponse>('/api/wallet/banks', { useLocal: true });
    },

    /**
     * Set PIN for a wallet after creation
     */
    async setPin(phoneNumber: string, pin: string): Promise<any> {
        return apiClient.post('/api/wallet/set-pin', { phone_number: phoneNumber, pin }, { useLocal: true });
    },

    /**
     * Reset wallet transaction PIN after OTP is supplied
     */
    async resetPin(pin: string, otp: string): Promise<any> {
        return apiClient.post('/api/wallet/reset-pin', { pin, otp }, { useLocal: true });
    },

    /**
     * Transfer funds from one wallet to another wallet
     */
    async walletToWalletTransfer(payload: {
        debit_customer_wallet_no: string;
        credit_customer_wallet_no: string;
        amount: number;
        pin: string;
        desc: string;
    }): Promise<any> {
        return apiClient.post('/api/wallet/wallet-to-wallet-transfer', payload, { useLocal: true });
    },

    /**
     * Requery a wallet transaction status by payment reference
     */
    async requeryTransaction(paymentRef: string): Promise<any> {
        return apiClient.post('/api/wallet/requery-transaction', { payment_ref: paymentRef }, { useLocal: true });
    },

    /**
     * Transfer funds from wallet to bank account
     */
    async transferFunds(payload: {
        wallet_no: string;
        amount: number;
        bank_account: string;
        bank_code: string;
        account_name: string;
        pin: string;
        desc: string;
    }): Promise<any> {
        return apiClient.post('/api/wallet/transfer-funds', payload, { useLocal: true });
    },

    /**
     * Fetch wallet payment history
     */
    async getPaymentHistory(walletNo: string): Promise<any> {
        return apiClient.post('/api/wallet/payment-history', { wallet_no: walletNo }, { useLocal: true });
    },

    /**
     * Fetch wallet transfer history
     */
    async getTransferHistory(walletNo: string): Promise<any> {
        return apiClient.post('/api/wallet/transfer-history', { wallet_no: walletNo }, { useLocal: true });
    },

    /**
     * Fetch account name from bank account using wallet number and bank account details
     */
    async nameEnquiry(payload: {
        wallet_no: string;
        bank_account: string;
        bank_code: string;
    }): Promise<any> {
        return apiClient.post('/api/wallet/name-enquiry', payload, { useLocal: true });
    },

    /**
     * Create a new wallet
     */
    async createWallet(payload: CreateWalletPayload): Promise<CreateWalletResponse> {
        const res = await apiClient.post<CreateWalletResponse>('/api/wallet/create-wallet', payload, { useLocal: true });

        const nestedMessage =
            res && typeof res === 'object' && res.message && typeof res.message === 'object'
                ? parseRawMessage(res.message)
                : null;

        const error = extractWalletError(res) || (nestedMessage && /already have/i.test(nestedMessage) ? formatInformativeMessage(nestedMessage) : null);
        if (error) {
            throw new ApiError(400, error, res);
        }

        return res;
    },

    /**
     * Get wallet details by phone number
     */
    async getWalletDetails(phoneNumber: string): Promise<WalletDetailsResponse> {
        return apiClient.post<WalletDetailsResponse>('/api/wallet/details', { phone_number: phoneNumber }, { useLocal: true });
    },

    /**
     * Get wallet balance by virtual account number
     */
    async getWalletBalance(walletNo: string): Promise<any> {
        return apiClient.post<any>('/api/wallet/balance', { wallet_no: walletNo }, { useLocal: true });
    },
};
