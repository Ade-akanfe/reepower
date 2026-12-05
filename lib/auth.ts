/**
 * Authentication utility functions
 */

/**
 * Check if user is authenticated by verifying token exists
 */
export function isAuthenticated(): boolean {
    if (typeof window === 'undefined') return false;

    const token = localStorage.getItem('auth_token');
    return !!token;
}

/**
 * Get authentication token from localStorage
 */
export function getAuthToken(): string | null {
    if (typeof window === 'undefined') return null;

    return localStorage.getItem('auth_token');
}

/**
 * Get user data from localStorage
 */
export function getUserData(): Record<string, unknown> | null {
    if (typeof window === 'undefined') return null;

    const userData = localStorage.getItem('user_data');
    if (!userData) return null;

    const parsed: unknown = JSON.parse(userData);
    return isRecord(parsed) ? parsed : null;
}

/**
 * Get user type from localStorage
 */
export function getUserType(): 'buyer' | 'seller' | null {
    if (typeof window === 'undefined') return null;

    const userType = localStorage.getItem('user_type');
    if (userType === 'seller') return 'seller';
    if (userType === 'buyer' || userType === 'individual') return 'buyer';
    return null;
}

export function getAccountRole(): 'buyer' | 'seller' | null {
    const userData = getUserData();
    if (!isRecord(userData)) return null;

    if (userData.user_type === 'seller') return 'seller';
    if (userData.user_type === 'buyer' || userData.user_type === 'individual') return 'buyer';
    return null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getLoginResponseRecords(response: unknown): Record<string, unknown>[] {
    const records: Record<string, unknown>[] = [];
    const queue: Array<{ value: unknown; depth: number }> = [{ value: response, depth: 0 }];

    while (queue.length > 0) {
        const next = queue.shift();
        if (!next || next.depth > 3 || !isRecord(next.value)) continue;

        records.push(next.value);
        for (const key of ['data', 'response_data', 'result', 'payload']) {
            const nested = next.value[key];
            if (isRecord(nested)) queue.push({ value: nested, depth: next.depth + 1 });
        }
    }

    return records;
}

export function getLoginToken(response: unknown): string | null {
    for (const record of getLoginResponseRecords(response)) {
        for (const key of ['token', 'access_token', 'auth_token']) {
            const value = record[key];
            if (typeof value === 'string' && value.trim()) return value.trim();
        }
    }

    return null;
}

export function getLoginUser(response: unknown): Record<string, unknown> | null {
    for (const record of getLoginResponseRecords(response)) {
        for (const key of ['user', 'profile']) {
            if (isRecord(record[key])) return record[key];
        }
    }

    return null;
}

export function getMarketplaceRedirect(value: string | null): string | null {
    if (!value || !value.startsWith("/")) return null;

    try {
        const origin = "https://marketplace-redirect.invalid";
        const target = new URL(value, origin);
        if (target.origin !== origin || target.pathname !== "/marketplace") return null;
        return `${target.pathname}${target.search}${target.hash}`;
    } catch {
        return null;
    }
}

export function getMarketplaceLoginRole(value: string | null): 'buyer' | 'seller' | null {
    const redirect = getMarketplaceRedirect(value);
    if (!redirect) return null;

    const target = new URL(redirect, "https://marketplace-redirect.invalid");
    const action = target.searchParams.get("continue");

    if (action === "detail") return "buyer";
    if (action === "offer") return "seller";
    return null;
}

/**
 * Clear all authentication data
 */
import { clearAuthToken } from './cookies';

/**
 * Clear all authentication data
 */
export function clearAuthData(): void {
    if (typeof window === 'undefined') return;

    // Clear all localStorage data
    localStorage.clear();

    // Clear cookies
    clearAuthToken();
}

/**
 * Logout user and clear auth data
 */
export function logout(): void {
    // // Optional: Call API to invalidate session on server
    // try {
    //     fetch('/api/auth/logout', { method: 'POST' });
    // } catch (error) {
    //     console.error('Logout API call failed:', error);
    // }

    clearAuthData();
    window.location.href = '/auth';
}
