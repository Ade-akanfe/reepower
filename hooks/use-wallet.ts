import { useMutation, UseMutationResult, useQueryClient } from '@tanstack/react-query';
import {
    walletApi,
    CreateWalletPayload,
    CreateWalletResponse,
    WalletDetailsResponse
} from '@/lib/api/wallet-api';
import { ApiError } from '@/lib/api-client';

/**
 * Hook for requesting wallet OTP (deprecated — kept for compatibility)
 */
export function useRequestOtp(): UseMutationResult<any, ApiError, string> {
    return useMutation({
        mutationFn: (phoneNumber: string) => walletApi.requestOtp(phoneNumber),
    });
}

/**
 * Hook for wallet creation
 */
export function useCreateWallet(): UseMutationResult<CreateWalletResponse, ApiError, CreateWalletPayload> {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (payload: CreateWalletPayload) => walletApi.createWallet(payload),
        retry: false,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['walletDetails'] });
        }
    });
}

/**
 * Hook for fetching wallet details by phone number
 */
export function useWalletDetails(): UseMutationResult<WalletDetailsResponse, ApiError, string> {
    return useMutation({
        mutationFn: (phoneNumber: string) => walletApi.getWalletDetails(phoneNumber),
        retry: 1,
    });
}

/**
 * Hook for fetching wallet balance by virtual account number
 */
export function useWalletBalance(): UseMutationResult<any, ApiError, string> {
    return useMutation({
        mutationFn: (walletNo: string) => walletApi.getWalletBalance(walletNo),
        retry: 1,
    });
}

/**
 * Hook for setting PIN after wallet creation
 */
export function useSetPin(): UseMutationResult<any, ApiError, { phoneNumber: string; pin: string }> {
    return useMutation({
        mutationFn: ({ phoneNumber, pin }: { phoneNumber: string; pin: string }) =>
            walletApi.setPin(phoneNumber, pin),
        retry: false,
    });
}
