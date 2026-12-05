import { apiClient } from '../api-client';

export interface BuyerRequest {
    id: number;
    request_id: string;
    user_id: number;
    material_type: string;
    qty_needed: number;
    description?: string;
    location?: string;
    status?: string;
    min_price_per_kg?: string | number;
    max_price_per_kg?: string | number;
    created_at?: string;
    image?: string;
    buyer?: {
        id: number;
        name: string;
    };
    user?: {
        name: string;
        business_name?: string;
    };
    [key: string]: unknown;
}

export interface BuyerRequestsResponse {
    success: boolean;
    data: BuyerRequest[];
    count: number;
    pages: number;
    total: number;
    message?: string;
}

export interface MarketplaceListingImage {
    id: number;
    image_url: string;
    is_primary: boolean;
    sort_order: number;
}

export interface MarketplaceListingOwner {
    id: number;
    name: string;
    business_name?: string | null;
    user_type: "buyer" | "seller" | string;
    is_verified: boolean;
    location?: string | null;
}

export interface MarketplaceListing {
    id: number;
    listing_code: string;
    type: "BUY" | "SELL";
    type_label: string;
    material_type: string;
    quantity: number;
    quantity_label: string;
    min_price_per_kg: number;
    max_price_per_kg: number;
    price_display: string;
    location: string;
    description: string;
    status: string;
    status_label: string;
    primary_image: string | null;
    images: MarketplaceListingImage[];
    owner: MarketplaceListingOwner | null;
    is_mine: boolean;
    offers_count: number | null;
    created_at: string;
}

export interface MarketplaceListingsResponse {
    success: boolean;
    data: MarketplaceListing[];
    counts: {
        all: number;
        buy: number;
        sell: number;
    };
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
    message?: string;
}

export interface MarketplaceListingsParams {
    page?: number;
    limit?: number;
    location?: string;
    sort_by?: "created_at";
    sort_order?: "asc" | "desc";
}

export const marketplaceApi = {
    async getListings(params: MarketplaceListingsParams = {}): Promise<MarketplaceListingsResponse> {
        const query = new URLSearchParams({
            page: String(params.page ?? 1),
            limit: String(params.limit ?? 12),
            sort_by: params.sort_by ?? "created_at",
            sort_order: params.sort_order ?? "desc",
        });
        if (params.location?.trim()) query.set("location", params.location.trim());

        return apiClient.get<MarketplaceListingsResponse>(
            `/api/marketplace/listings?${query.toString()}`,
            { headers: { Accept: "*/*" } },
        );
    },

    /**
     * Get all buyer requests with pagination
     */
    async getBuyerRequests(page: number = 1, limit: number = 10): Promise<BuyerRequestsResponse> {
        const query = new URLSearchParams({
            page: String(page),
            limit: String(limit),
        });
        return apiClient.get<BuyerRequestsResponse>(
            `/api/buyers/requests?${query.toString()}`,
            { headers: { Accept: "*/*" } },
        );
    },
};
