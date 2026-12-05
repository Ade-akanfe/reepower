import { apiClient } from "../api-client";

export interface OfferImage {
    id?: number | string;
    image_url: string;
    is_primary?: boolean;
    sort_order?: number;
}

export interface OfferRequestDetails {
    listing_id: number;
    material_type: string;
    location: string;
    qty_needed: number;
    min_price_per_kg: string | number;
    max_price_per_kg: string | number;
    price_display: string;
    image?: string | null;
    images?: OfferImage[];
    description?: string;
}

export interface OfferParticipant {
    id: number;
    name: string;
    business_name?: string | null;
    location?: string | null;
}

export interface SellerOffer {
    id: number;
    status: string;
    status_label: string;
    viewer_role: "seller" | "buyer" | string;
    offer_price_per_kg: number | string;
    offer_quantity: number;
    total_amount: number | string;
    my_offer_price_display: string;
    total_amount_display: string;
    message: string;
    request: OfferRequestDetails;
    buyer_offer_display: string;
    buyer?: OfferParticipant | null;
    seller?: OfferParticipant | null;
    order?: {
        id: number;
        order_number: string;
        status: string;
    } | null;
    submitted_at: string;
    updated_at: string;
    actions?: string[];
}

export interface CreateOfferPayload {
    listing_id: number;
    offer_price_per_kg: number;
    offer_quantity: number;
    message: string;
}

export interface CreateOfferResponse {
    success: boolean;
    message?: string;
    data?: SellerOffer;
}

export interface SellerOffersResponse {
    success: boolean;
    data: SellerOffer[];
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
    message?: string;
}

export interface SellerOfferResponse {
    success: boolean;
    data: SellerOffer;
    message?: string;
}

export interface AcceptOfferResponse {
    success: boolean;
    data?: {
        order?: {
            id?: number | string;
            order_number?: string;
        };
        [key: string]: unknown;
    };
    message?: string;
}

export interface UpdateOfferPayload {
    offer_price_per_kg: number;
    offer_quantity: number;
    message: string;
}

export interface SellerOffersParams {
    page: number;
    limit: number;
    box?: "sent" | "received";
    status?: string;
    listing_id?: number | string;
}

export const offersApi = {
    createOffer(payload: CreateOfferPayload): Promise<CreateOfferResponse> {
        return apiClient.post<CreateOfferResponse>("/api/offers", payload);
    },

    getOffers(params: SellerOffersParams): Promise<SellerOffersResponse> {
        const query = new URLSearchParams({
            page: String(params.page),
            limit: String(params.limit),
        });
        if (params.box) query.set("box", params.box);
        if (params.status) query.set("status", params.status);
        if (params.listing_id !== undefined) query.set("listing_id", String(params.listing_id));
        return apiClient.get<SellerOffersResponse>(`/api/offers?${query.toString()}`, {
            headers: { Accept: "application/json" },
        });
    },

    getOffer(id: string): Promise<SellerOfferResponse> {
        return apiClient.get<SellerOfferResponse>(`/api/offers/${encodeURIComponent(id)}`, {
            headers: { Accept: "application/json" },
        });
    },

    acceptOffer(id: number | string): Promise<AcceptOfferResponse> {
        return apiClient.request<AcceptOfferResponse>(
            `/api/offers/${encodeURIComponent(String(id))}/accept`,
            {
                method: "PATCH",
                headers: { Accept: "application/json" },
            },
        );
    },

    updateOffer(id: string, payload: UpdateOfferPayload): Promise<SellerOfferResponse> {
        return apiClient.put<SellerOfferResponse>(`/api/offers/${encodeURIComponent(id)}`, payload, {
            headers: { Accept: "application/json" },
        });
    },

    cancelOffer(id: string): Promise<CreateOfferResponse> {
        return apiClient.request<CreateOfferResponse>(
            `/api/offers/${encodeURIComponent(id)}/cancel`,
            {
                method: "PATCH",
                headers: { Accept: "application/json" },
            },
        );
    },
};
