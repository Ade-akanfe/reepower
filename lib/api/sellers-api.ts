import { apiClient } from "../api-client";

export interface SellerDashboardStats {
    materials_listed: number;
    in_stock: number;
    low_stock: number;
    out_of_stock: number;
    ongoing_orders: number;
    total_earnings: number;
}

export interface SellerDashboardChartPoint {
    day: string;
    date: string;
    value?: number;
    amount?: number;
}

export interface SellerStockLevel {
    listing_id: string | number;
    name: string;
    remaining: number;
    total: number;
    display_text: string;
}

export interface SellerDashboardActivity {
    type: string;
    message: string;
    time: string;
}

export interface SellerDashboardOrder {
    id: string | number;
    order_number: string;
    trans_type: string;
    buyer_name: string;
    material: string;
    quantity: number;
    price_per_kg: number;
    total_amount: number;
    amount_display: string;
    status: string;
    created_at: string;
}

export interface SellerDashboardOffer {
    id: string | number;
    needed_request: string;
    buyer_location: string;
    buyer_offer: string;
    my_offer_price: string;
    offer_quantity: number;
    submitted: string;
    status: string;
}

export interface SellerInventoryImage {
    id: string | number;
    image_url: string;
    is_primary: boolean;
    sort_order: number;
}

export interface SellerInventoryItem {
    id: string | number;
    listing_code: string;
    material_type: string;
    quantity_available: number;
    min_price_per_kg: number;
    max_price_per_kg: number;
    price_display: string;
    location: string;
    description: string;
    stock_status: string;
    stock_label: string;
    orders_count: number;
    quantity_sold: number;
    primary_image: string;
    images: SellerInventoryImage[];
    created_at: string;
}

export interface SellerBuyerRequest {
    id: string | number;
    buyer_name: string;
    image: string;
    location: string;
    material_type: string;
    quantity_needed: number;
    quantity_display: string;
    price_range: string;
    created_at: string;
}

export interface SellerDashboardData {
    stats: SellerDashboardStats;
    charts: {
        weekly_sales_trend: SellerDashboardChartPoint[];
        earnings_tracker: SellerDashboardChartPoint[];
        top_stock_levels: SellerStockLevel[];
    };
    recent_activity: SellerDashboardActivity[];
    recent_orders: SellerDashboardOrder[];
    recent_offers: SellerDashboardOffer[];
    inventory_summary: SellerInventoryItem[];
    recent_buyer_requests: SellerBuyerRequest[];
}

export interface SellerDashboardResponse {
    success: boolean;
    data: SellerDashboardData;
    message?: string;
}

export interface CreateInventoryListingPayload {
    material_type: string;
    quantity_available: number;
    min_price_per_kg: number;
    max_price_per_kg: number;
    location: string;
    description: string;
    images: string[];
}

export interface CreateInventoryListingResponse {
    success: boolean;
    message?: string;
    data?: SellerInventoryItem;
}

export type InventoryStockFilter = "low_stock" | "in_stock" | "out_of_stock";

export interface SellerListingsParams {
    page?: number;
    limit?: number;
    min_price?: number;
    max_price?: number;
    stock_status?: InventoryStockFilter;
}

export interface SellerListingsResponse {
    success: boolean;
    data: SellerInventoryItem[];
    count?: number;
    total?: number;
    pages?: number;
    total_pages?: number;
    pagination?: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
    message?: string;
}

export interface SellerListingDetailResponse {
    success: boolean;
    data?: SellerInventoryItem;
    message?: string;
}

export interface UpdateInventoryListingResponse {
    success: boolean;
    message?: string;
    data?: SellerInventoryItem;
}

export const sellersApi = {
    getDashboard(): Promise<SellerDashboardResponse> {
        return apiClient.get<SellerDashboardResponse>("/api/sellers/dashboard", { useLocal: true });
    },
    createInventoryListing(payload: CreateInventoryListingPayload): Promise<CreateInventoryListingResponse> {
        return apiClient.post<CreateInventoryListingResponse>("/api/sellers/create-listings", payload);
    },
    getListings(params: SellerListingsParams = {}): Promise<SellerListingsResponse> {
        const query = new URLSearchParams({
            page: String(params.page ?? 1),
            limit: String(params.limit ?? 10),
            sort_by: "created_at",
            sort_order: "desc",
        });
        if (params.min_price !== undefined) query.set("min_price", String(params.min_price));
        if (params.max_price !== undefined) query.set("max_price", String(params.max_price));
        if (params.stock_status) query.set("stock_status", params.stock_status);
        return apiClient.get<SellerListingsResponse>(`/api/sellers/listings?${query.toString()}`);
    },
    getListing(id: string | number): Promise<SellerListingDetailResponse> {
        return apiClient.get<SellerListingDetailResponse>(
            `/api/sellers/listings/${encodeURIComponent(String(id))}`,
        );
    },
    updateInventoryListing(id: string | number, payload: FormData): Promise<UpdateInventoryListingResponse> {
        return apiClient.putFormData<UpdateInventoryListingResponse>(
            `/api/sellers/listings/${encodeURIComponent(String(id))}`,
            payload,
        );
    },
    deleteInventoryListing(id: string | number): Promise<UpdateInventoryListingResponse> {
        return apiClient.delete<UpdateInventoryListingResponse>(
            `/api/sellers/listings/${encodeURIComponent(String(id))}`,
        );
    },
};
