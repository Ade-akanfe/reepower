import { apiClient } from '../api-client';

export interface BuyerDashboardStats {
    active_requests: number;
    total_requests: number;
    new_offer_received: number;
    ongoing_orders: number;
    completed_orders: number;
    total_spent: number;
}

export interface DashboardChartPoint {
    day?: string;
    date?: string;
    amount?: number;
    value?: number;
}

export interface DashboardRecord {
    [key: string]: unknown;
}

export interface RecentOrder {
    id?: string | number;
    seller_name?: string;
    sellerName?: string;
    material?: string;
    final_price?: string;
    finalPrice?: string;
    date_created?: string;
    dateCreated?: string;
    trans_type?: string;
    transType?: string;
    qty?: string;
    status?: string;
}

export interface RecentRequest {
    id?: string | number;
    request_id?: string;
    material_type?: string;
    commodity_type?: string;
    quantity_needed?: number;
    qty_needed?: number;
    qty_available?: number;
    min_price_per_kg?: string | number;
    max_price_per_kg?: string | number;
    preferred_quantity?: number;
    location?: string;
    preferred_location?: string;
    qty?: string | number;
    budget?: string | number;
    image?: string | null;
    images?: string[];
    created_at?: string;
    date_created?: string;
    offers?: number | null;
}

export interface RecentActivityItem {
    id?: string | number;
    type?: string;
    message?: string;
    time?: string;
    icon?: string;
    created_at?: string;
    date?: string;
}

export interface BuyerDashboardData {
    stats: BuyerDashboardStats;
    available_materials: DashboardRecord[];
    charts: {
        spending_tracker: DashboardChartPoint[];
        weekly_purchase_trend: DashboardChartPoint[];
    };
    my_requests: RecentRequest[];
    recent_offers: DashboardRecord[];
    recent_orders: RecentOrder[];
    recent_activity: RecentActivityItem[];
}

export interface BuyerDashboardResponse {
    success: boolean;
    data: BuyerDashboardData;
}

export interface CreateBuyRequestPayload {
    material_type: string;
    quantity_needed: number;
    preferred_quantity: number;
    min_price_per_kg: number;
    max_price_per_kg: number;
    preferred_location: string;
    description: string;
    images: string[];
}

export interface EditBuyRequestPayload {
    material_type: string;
    quantity_needed: number;
    preferred_quantity: number;
    min_price_per_kg: number;
    max_price_per_kg: number;
    preferred_location: string;
    description: string;
    images_to_delete: string;
    images: File[];
}

export interface CreateBuyRequestResponse {
    success: boolean;
    message: string;
    data?: {
        request_id?: string;
        [key: string]: any;
    };
}

export interface BuyRequestImage {
    id: number;
    image_url: string;
    is_primary: boolean;
    sort_order: number;
}

export interface BuyRequestDetail {
    id: number;
    request_id?: string;
    user_id: number;
    type: string;
    material_type: string;
    qty_needed: number;
    qty_available: number;
    preferred_quantity: number;
    min_price_per_kg: string | number;
    max_price_per_kg: string | number;
    preferred_location: string;
    description: string;
    created_at: string;
    user?: {
        id: number;
        name: string;
    };
    images?: BuyRequestImage[];
}

export interface BuyRequestDetailResponse {
    success: boolean;
    message?: string;
    data?: BuyRequestDetail;
}

export interface BuyRequestItem {
    id: number;
    request_id?: string;
    material_type: string;
    qty_needed: number;
    preferred_quantity: number;
    min_price_per_kg: string;
    max_price_per_kg: string;
    preferred_location: string;
    description: string;
    images: string[];
    qty_available: number;
    type: string;
    user?: {
        id: number;
        name: string;
    };
    user_id: number;
    created_at: string;
    offers?: number;
    status?: "Active" | "Fulfilled" | "Expired";
}

export interface BuyRequestsResponse {
    success: boolean;
    count: number;
    total: number;
    pages: number;
    data: BuyRequestItem[];
}

export interface BuyRequestsParams {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
}

/**
 * Buyers API service
 */
export const buyersApi = {
    /**
     * Get buyer dashboard data
     */
    async getDashboard(): Promise<BuyerDashboardResponse> {
        return apiClient.get<BuyerDashboardResponse>('/api/buyers/dashboard');
    },

    /**
     * Create a new buy request
     */
    async createRequest(payload: CreateBuyRequestPayload): Promise<CreateBuyRequestResponse> {
        return apiClient.post<CreateBuyRequestResponse>('/api/buyers/create-request', payload);
    },

    /**
     * Edit an existing buy request
     */
    async editRequest(id: string, payload: EditBuyRequestPayload): Promise<CreateBuyRequestResponse> {
        const formData = new FormData();
        formData.append('material_type', payload.material_type);
        formData.append('quantity_needed', String(payload.quantity_needed));
        formData.append('preferred_quantity', String(payload.preferred_quantity));
        formData.append('min_price_per_kg', String(payload.min_price_per_kg));
        formData.append('max_price_per_kg', String(payload.max_price_per_kg));
        formData.append('preferred_location', payload.preferred_location);
        formData.append('description', payload.description);
        formData.append('images_to_delete', payload.images_to_delete);
        payload.images.forEach((image) => formData.append('images', image));

        return apiClient.putFormData<CreateBuyRequestResponse>(`/api/buyers/edit-request/${id}`, formData);
    },

    /**
     * Get paginated buy requests
     */
    async getBuyRequests(params?: BuyRequestsParams): Promise<BuyRequestsResponse> {
        const queryParams = new URLSearchParams();
        if (params?.page) queryParams.append('page', params.page.toString());
        if (params?.limit) queryParams.append('limit', params.limit.toString());
        if (params?.status) queryParams.append('status', params.status);
        if (params?.search) queryParams.append('search', params.search);

        const queryString = queryParams.toString();
        const url = `/api/buyers/requests${queryString ? `?${queryString}` : ''}`;

        return apiClient.get<BuyRequestsResponse>(url);
    },

    /**
     * Get a single buy request
     */
    async getRequest(id: string): Promise<BuyRequestDetailResponse> {
        return apiClient.get<BuyRequestDetailResponse>(`/api/buyers/requests/${id}`);
    },

    /**
     * Delete a buy request
     */
    async deleteRequest(id: string): Promise<any> {
        return apiClient.delete(`/api/buyers/delete-request/${id}`);
    },
};
