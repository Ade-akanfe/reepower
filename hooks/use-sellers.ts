import { useMutation, UseMutationResult } from "@tanstack/react-query";
import {
    CreateInventoryListingPayload,
    CreateInventoryListingResponse,
    sellersApi,
} from "@/lib/api/sellers-api";
import { ApiError } from "@/lib/api-client";

export function useCreateInventoryListing(): UseMutationResult<
    CreateInventoryListingResponse,
    ApiError,
    CreateInventoryListingPayload
> {
    return useMutation({
        mutationFn: (payload) => sellersApi.createInventoryListing(payload),
    });
}
