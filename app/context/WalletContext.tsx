"use client";

import React, { createContext, useContext, useState, ReactNode, useEffect, useCallback } from "react";
import { walletApi } from "@/lib/api/wallet-api";
import { authApi } from "@/lib/api/auth-api";
import { ApiError } from "@/lib/api-client";

export interface Transaction {
    id: string;
    type: "credit" | "debit";
    amount: number;
    description: string;
    date: string;
    status: "completed" | "pending" | "failed";
}

export interface WalletData {
    accountName?: string;
    bankName?: string;
    accountNumber?: string;
    balance: number;
    transactions: Transaction[];
    email: string;
    phoneNumber: string;
    bvn: string;
}

type WalletState = "loading" | "no-wallet" | "pin-login" | "active" | "error";
type WalletLookupResult =
    | { status: "active" }
    | { status: "no-wallet" }
    | { status: "error"; message: string };

function normalizePhoneNumber(value: unknown): string {
    if (typeof value !== "string" && typeof value !== "number") return "";
    const digits = String(value).replace(/\D/g, "");
    if (digits.startsWith("234") && digits.length === 13) return `0${digits.slice(3)}`;
    if (digits.length === 10) return `0${digits}`;
    return digits;
}

async function getAuthenticatedUserPhone(): Promise<string> {
    const response = await authApi.getCurrentUser();
    if (!response?.success || !response.user) {
        throw new Error("Unable to verify your signed-in account. Please sign in again.");
    }

    const phone = response.user.phone?.trim();
    if (!phone) {
        throw new Error("Your account does not have a phone number. Update your profile before setting up a wallet.");
    }

    localStorage.setItem("user_data", JSON.stringify(response.user));
    return phone;
}

interface WalletContextType {
    walletState: WalletState;
    walletError: string | null;
    hasWallet: boolean;
    walletData: WalletData | null;
    storedPhone: string | null;
    /** True right after wallet creation — dashboard should show PIN setup modal */
    needsPinSetup: boolean;
    createWallet: (data: Omit<WalletData, "balance" | "transactions">) => void;
    completePinSetup: () => void;
    loadWalletByPhone: (phoneNumber: string) => Promise<WalletLookupResult>;
    retryWalletLoad: () => Promise<void>;
    updateBalance: (amount: number) => void;
    addTransaction: (transaction: Omit<Transaction, "id">) => void;
    signOut: () => void;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export function WalletProvider({ children }: { children: ReactNode }) {
    const [storedPhone, setStoredPhone] = useState<string | null>(null);
    const [walletData, setWalletData] = useState<WalletData | null>(null);
    const [walletState, setWalletState] = useState<WalletState>("loading");
    const [walletError, setWalletError] = useState<string | null>(null);
    const [needsPinSetup, setNeedsPinSetup] = useState(false);

    const applyWalletData = useCallback((raw: unknown, phone: string) => {
        const wallet = raw as {
            response_data?: Record<string, unknown>;
            data?: Record<string, unknown>;
        } | null | undefined;
        const rd = wallet?.response_data;
        const d = wallet?.data;
        const nextData: WalletData = {
            balance: Number((rd?.available_balance ?? rd?.net_balance ?? d?.balance ?? 0) as number | string | undefined),
            accountNumber: String(rd?.virtual_account_no ?? d?.account_number ?? ""),
            accountName: String(rd?.virtual_account_name ?? rd?.customer_name ?? d?.account_name ?? ""),
            bankName: "Access Bank",
            transactions: [],
            email: String(rd?.customer_email ?? d?.email ?? ""),
            phoneNumber: String(rd?.customer_phone ?? d?.customer_phone ?? d?.phone_number ?? phone),
            bvn: "",
        };

        setWalletData(nextData);
        setWalletError(null);
        setWalletState("active");
    }, []);

    const loadWalletByPhone = useCallback(async (phoneNumber: string): Promise<WalletLookupResult> => {
        try {
            const res = await walletApi.getWalletDetails(phoneNumber) as any;
            const nestedMessage =
                typeof res?.message === 'string'
                    ? res.message
                    : typeof res?.message === 'object'
                        ? JSON.stringify(res.message)
                        : '';
            const hasWalletAlreadyError = /already have a wallet|already have wallet|already exists|phone number already/i.test(nestedMessage || '');

            if (res && res.success && !hasWalletAlreadyError) {
                const walletDetails = res?.response_data ?? res?.data?.response_data ?? res?.data ?? res;
                const walletPhone = walletDetails?.customer_phone ?? walletDetails?.phone_number;
                const walletEmail = walletDetails?.customer_email ?? walletDetails?.email;
                const storedUser = JSON.parse(localStorage.getItem("user_data") || "null");
                const expectedEmail = typeof storedUser?.email === "string"
                    ? storedUser.email.trim().toLowerCase()
                    : "";
                const hasWalletPhone = typeof walletPhone === "string" && !!walletPhone.trim();
                const hasWalletEmail = typeof walletEmail === "string" && !!walletEmail.trim();

                if (
                    hasWalletPhone &&
                    normalizePhoneNumber(walletPhone) !== normalizePhoneNumber(phoneNumber)
                ) {
                    return {
                        status: "error",
                        message: "The wallet service returned a different account. We did not load it.",
                    };
                }
                if (
                    expectedEmail &&
                    typeof walletEmail === "string" &&
                    walletEmail.trim() &&
                    walletEmail.trim().toLowerCase() !== expectedEmail
                ) {
                    return {
                        status: "error",
                        message: "The wallet service returned a different account. We did not load it.",
                    };
                }
                if (
                    !(
                        hasWalletPhone &&
                        normalizePhoneNumber(walletPhone) === normalizePhoneNumber(phoneNumber)
                    ) &&
                    !(
                        hasWalletEmail &&
                        expectedEmail &&
                        walletEmail.trim().toLowerCase() === expectedEmail
                    )
                ) {
                    return {
                        status: "error",
                        message: "We could not verify that this wallet belongs to your signed-in account.",
                    };
                }

                setStoredPhone(phoneNumber);
                applyWalletData(res, phoneNumber);
                return { status: "active" };
            }
            return { status: "no-wallet" };
        } catch (error) {
            if (
                error instanceof ApiError &&
                (error.status === 404 || /wallet.*not found|no wallet/i.test(error.message))
            ) {
                return { status: "no-wallet" };
            }
            return {
                status: "error",
                message: error instanceof Error ? error.message : "Unable to check wallet status.",
            };
        }
    }, [applyWalletData]);

    useEffect(() => {
        if (typeof window === "undefined") return;

        let isCancelled = false;

        void (async () => {
            setWalletError(null);
            try {
                const userPhone = await getAuthenticatedUserPhone();
                if (isCancelled) return;
                setStoredPhone(userPhone);
                const result = await loadWalletByPhone(userPhone);
                if (isCancelled) return;

                if (result.status === "active") {
                    setWalletState("active");
                    return;
                }

                setWalletData(null);
                if (result.status === "error") {
                    setWalletError(result.message);
                    setWalletState("error");
                    return;
                }

                setStoredPhone(null);
                setWalletState("no-wallet");
            } catch (error) {
                if (isCancelled) return;
                setWalletData(null);
                setStoredPhone(null);
                setWalletError(error instanceof Error ? error.message : "Unable to verify your signed-in account.");
                setWalletState("error");
            }
        })();

        return () => {
            isCancelled = true;
        };
    }, [loadWalletByPhone]);

    const retryWalletLoad = useCallback(async () => {
        setWalletError(null);
        setWalletState("loading");
        try {
            const userPhone = await getAuthenticatedUserPhone();
            setStoredPhone(userPhone);
            const result = await loadWalletByPhone(userPhone);
            if (result.status === "active") return;

            setWalletData(null);
            if (result.status === "error") {
                setWalletError(result.message);
                setWalletState("error");
                return;
            }

            setStoredPhone(null);
            setWalletState("no-wallet");
        } catch (error) {
            setWalletData(null);
            setStoredPhone(null);
            setWalletError(error instanceof Error ? error.message : "Unable to verify your signed-in account.");
            setWalletState("error");
        }
    }, [loadWalletByPhone]);

    /**
     * Called immediately after wallet creation (before PIN setup).
     * Navigates to the dashboard and triggers PIN setup modal.
     */
    const createWallet = useCallback((data: Omit<WalletData, "balance" | "transactions">) => {
        if (typeof window === "undefined") return;

        const nextWalletData: WalletData = {
            ...data,
            balance: 0,
            transactions: [],
        };

        setStoredPhone(data.phoneNumber);
        setWalletData(nextWalletData);
        setWalletError(null);
        setNeedsPinSetup(true);
        setWalletState("active");
    }, []);

    /**
     * Called after PIN is successfully set — dismisses PIN setup modal.
     */
    const completePinSetup = useCallback(() => {
        setNeedsPinSetup(false);
    }, []);

    const updateBalance = useCallback((amount: number) => {
        setWalletData(prev => {
            if (!prev) return prev;
            return { ...prev, balance: prev.balance + amount };
        });
    }, []);

    const addTransaction = useCallback((transaction: Omit<Transaction, "id">) => {
        setWalletData(prev => {
            if (!prev) return prev;
            return {
                ...prev,
                transactions: [{ ...transaction, id: Date.now().toString() }, ...prev.transactions],
            };
        });
    }, []);

    const signOut = useCallback(() => {
        setStoredPhone(null);
        setWalletData(null);
        setNeedsPinSetup(false);
        setWalletError(null);
        setWalletState("no-wallet");
    }, []);

    return (
        <WalletContext.Provider
            value={{
                walletState,
                walletError,
                hasWallet: walletState === "active",
                walletData,
                storedPhone,
                needsPinSetup,
                createWallet,
                completePinSetup,
                loadWalletByPhone,
                retryWalletLoad,
                updateBalance,
                addTransaction,
                signOut,
            }}
        >
            {children}
        </WalletContext.Provider>
    );
}

export function useWallet() {
    const context = useContext(WalletContext);
    if (context === undefined) {
        throw new Error("useWallet must be used within a WalletProvider");
    }
    return context;
}
