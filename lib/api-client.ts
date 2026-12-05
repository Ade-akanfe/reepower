import { API_CONFIG } from './config';

export interface ValidationError {
    field: string;
    message: string;
    value?: any;
}

export class ApiError extends Error {
    constructor(
        public status: number,
        public message: string,
        public data?: any,
        public errors?: ValidationError[]
    ) {
        super(message);
        this.name = 'ApiError';
    }

    /**
     * Get formatted error message including validation errors
     */
    getFullMessage(): string {
        if (this.errors && this.errors.length > 0) {
            const validationMessages = this.errors.map(err => err.message).join(', ');
            return validationMessages;
        }
        return this.message;
    }
}

export interface ApiResponse<T = any> {
    data?: T;
    message?: string;
    error?: string;
    success?: boolean;
    errors?: ValidationError[];
}

/**
 * Base API client for making HTTP requests
 */
export const apiClient = {
    async request<T = any>(
        endpoint: string,
        options: RequestInit & { useLocal?: boolean } = {}
    ): Promise<T> {
        const { useLocal, ...fetchOptions } = options;
        const url = useLocal ? endpoint : `${API_CONFIG.BASE_URL}${endpoint}`;

        // Get auth token from localStorage if available
        const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null;
        const isFormData = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;

        const config: RequestInit = {
            ...fetchOptions,
            headers: {
                ...(!isFormData && { 'Content-Type': 'application/json' }),
                ...(token && { 'Authorization': `Bearer ${token}` }),
                ...fetchOptions.headers,
            },
        };

        try {
            const response = await fetch(url, config);
            const responseText = await response.text();
            let data: unknown;
            if (responseText) {
                try {
                    data = JSON.parse(responseText);
                } catch {
                    data = { message: responseText };
                }
            }

            if (!response.ok) {
                const errorData = data && typeof data === 'object'
                    ? data as Record<string, unknown>
                    : {};
                const rawMsg =
                    errorData.messages ||
                    errorData.response_message ||
                    errorData.message ||
                    (errorData.data && typeof errorData.data === 'object'
                        ? (errorData.data as Record<string, unknown>).messages
                            || (errorData.data as Record<string, unknown>).response_message
                            || (errorData.data as Record<string, unknown>).message
                        : undefined) ||
                    errorData.error ||
                    'An error occurred';
                const strMsg = typeof rawMsg === 'string'
                    ? rawMsg
                    : Array.isArray(rawMsg)
                        ? rawMsg.join(', ')
                        : JSON.stringify(rawMsg) ?? 'An error occurred';
                const errorMsg = strMsg.toLowerCase().includes('duplicate')
                    ? 'Duplicate Request: A wallet creation request with these details (phone number, email, or BVN) has already been submitted or already exists.'
                    : strMsg;
                const errors = Array.isArray(errorData.errors)
                    ? errorData.errors as ValidationError[]
                    : undefined;
                throw new ApiError(
                    response.status,
                    errorMsg,
                    data,
                    errors // Include validation errors
                );
            }

            return data as T;
        } catch (error) {
            if (error instanceof ApiError) {
                throw error;
            }

            // Network or other errors
            throw new ApiError(
                0,
                error instanceof Error ? error.message : 'Network error occurred'
            );
        }
    },

    async get<T = any>(endpoint: string, options?: RequestInit & { useLocal?: boolean }): Promise<T> {
        return this.request<T>(endpoint, { ...options, method: 'GET' });
    },

    async post<T = any>(
        endpoint: string,
        body?: any,
        options?: RequestInit & { useLocal?: boolean }
    ): Promise<T> {
        return this.request<T>(endpoint, {
            ...options,
            method: 'POST',
            body: JSON.stringify(body),
        });
    },

    async put<T = any>(
        endpoint: string,
        body?: any,
        options?: RequestInit & { useLocal?: boolean }
    ): Promise<T> {
        return this.request<T>(endpoint, {
            ...options,
            method: 'PUT',
            body: JSON.stringify(body),
        });
    },

    async putFormData<T = any>(
        endpoint: string,
        body: FormData,
        options?: RequestInit & { useLocal?: boolean }
    ): Promise<T> {
        return this.request<T>(endpoint, {
            ...options,
            method: 'PUT',
            body,
        });
    },

    async delete<T = any>(endpoint: string, options?: RequestInit & { useLocal?: boolean }): Promise<T> {
        return this.request<T>(endpoint, { ...options, method: 'DELETE' });
    },
};
