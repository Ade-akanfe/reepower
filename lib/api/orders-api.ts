import { apiClient } from "../api-client";
import { API_CONFIG } from "../config";

export type OrderTab = "all" | "ongoing" | "completed" | "cancelled";
export type OrderStatus =
    | "pending_payment"
    | "preparing"
    | "ready_for_pickup"
    | "completed"
    | "cancelled";
export type OrderTransactionType = "DIRECT" | "REQUEST";

export interface OrdersParams {
    role: "buyer" | "seller";
    tab?: OrderTab;
    status?: OrderStatus;
    trans_type?: OrderTransactionType;
    page: number;
    limit: number;
    search?: string;
}

export interface OrderListItem {
    id: string;
    requestId: string;
    orderNumber: string;
    buyerName: string;
    sellerName: string;
    material: string;
    finalPrice: string;
    dateCreated: string;
    transType: string;
    qty: string;
    status: string;
}

export interface OrderTimelineStep {
    title: string;
    status: "completed" | "active" | "pending";
    date: string;
    time: string;
    description?: string;
}

export interface OrderWaybill {
    receiverName: string;
    receiverPhone: string;
    deliveryAddress: string;
    notes: string;
}

export interface OrderDetail {
    id: string;
    orderNumber: string;
    buyerName: string;
    sellerName: string;
    material: string;
    quantity: string;
    pricePerKg: string;
    totalAmount: string;
    totalAmountValue: number | null;
    dateCreated: string;
    location: string;
    note: string;
    imageUrl: string;
    transType: string;
    status: string;
    statusLabel: string;
    viewerRole: "buyer" | "seller" | "";
    timeline: OrderTimelineStep[];
    actions: string[];
    waybill: OrderWaybill;
}

export interface OrdersResult {
    orders: OrderListItem[];
    total: number;
    totalPages: number;
}

export interface ConfirmOrderPaymentResponse {
    success: boolean;
    message?: string;
}

export interface OrderReceipt {
    receipt_number: string;
    order_number: string;
    trans_type: string;
    trans_type_label: string;
    material_type: string;
    quantity: number;
    price_per_kg: number;
    total_amount: number;
    total_amount_display: string;
    payment_reference: string;
    buyer: {
        id: number;
        name: string;
        location: string;
    };
    seller: {
        id: number;
        name: string;
        business_name: string;
    };
    pickup_location: string;
    ordered_at: string;
    paid_at: string;
    ready_at: string;
    completed_at: string;
}

export interface OrderReceiptResponse {
    success: boolean;
    message?: string;
    data?: OrderReceipt;
}

export interface DirectOrderPayload {
    trans_type: "DIRECT";
    listing_id: number;
    quantity: number;
    pin: string;
    note: string;
    waybill: {
        receiver_name: string;
        receiver_phone: string;
        delivery_address: string;
        notes: string;
    };
}

export interface DirectOrderResponse {
    success: boolean;
    message?: string;
    order_number?: string;
    data?: {
        id?: number | string;
        order_number?: string;
        status?: string;
        order?: {
            order_number?: string;
        };
    };
}

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstValue(record: JsonRecord, keys: string[]): unknown {
    for (const key of keys) {
        const value = record[key];
        if (value !== undefined && value !== null && value !== "") return value;
    }
    return undefined;
}

function toDisplayString(value: unknown, fallback = "—"): string {
    if (typeof value === "string" || typeof value === "number") return String(value);
    return fallback;
}

function getPersonName(value: unknown): string {
    if (!isRecord(value)) return toDisplayString(value);
    return toDisplayString(firstValue(value, ["name", "full_name", "business_name", "first_name"]));
}

function formatCurrency(value: unknown): string {
    if (typeof value === "number" && Number.isFinite(value)) {
        return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(value);
    }
    if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) {
        return new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(Number(value));
    }
    return toDisplayString(value);
}

function normalizeOrder(value: unknown, index: number): OrderListItem | null {
    if (!isRecord(value)) return null;

    const itemValue = firstValue(value, ["listing", "product", "item", "material_details"]);
    const item = isRecord(itemValue) ? itemValue : {};
    const materialValue = firstValue(value, ["material", "material_type", "commodity_type", "product_name"])
        ?? firstValue(item, ["material", "material_type", "name", "title"]);
    const material = isRecord(materialValue)
        ? toDisplayString(firstValue(materialValue, ["name", "title", "material_type"]))
        : toDisplayString(materialValue);
    const sellerValue = firstValue(value, ["seller_name", "sellerName", "seller"]);
    const buyerValue = firstValue(value, ["buyer_name", "buyerName", "buyer"]);
    const sellerName = getPersonName(sellerValue);
    const buyerName = getPersonName(buyerValue);
    const orderId = firstValue(value, ["id", "order_id", "orderId"]);
    const requestId = firstValue(value, ["request_id", "requestId", "order_number", "reference"]);
    const orderNumber = firstValue(value, ["order_number", "order_code", "reference"])
        ?? firstValue(value, ["request_id", "requestId"])
        ?? firstValue(value, ["id", "order_id", "orderId"]);
    const amount = firstValue(value, ["final_price", "finalPrice", "total_amount", "amount", "price"]);

    return {
        id: toDisplayString(orderId, toDisplayString(requestId, `order-${index}`)),
        requestId: toDisplayString(requestId, toDisplayString(orderId)),
        orderNumber: toDisplayString(orderNumber, toDisplayString(orderId, `order-${index}`)),
        buyerName,
        sellerName,
        material,
        finalPrice: formatCurrency(amount),
        dateCreated: toDisplayString(firstValue(value, ["date_created", "created_at", "createdAt"])),
        transType: toDisplayString(firstValue(value, ["trans_type_label", "trans_type", "transType", "transaction_type"])),
        qty: toDisplayString(
            firstValue(value, ["qty", "quantity", "order_quantity", "quantity_needed"])
                ?? firstValue(item, ["quantity", "quantity_available"]),
        ),
        status: toDisplayString(firstValue(value, ["status", "order_status"])),
    };
}

function findOrderList(response: unknown): unknown[] {
    if (Array.isArray(response)) return response;
    if (!isRecord(response)) return [];

    const containers = [response, response.data, response.response_data, response.result]
        .filter(isRecord);
    for (const container of containers) {
        for (const key of ["orders", "data", "items", "results", "records"]) {
            if (Array.isArray(container[key])) return container[key] as unknown[];
        }
    }
    return [];
}

function getImageUrl(record: JsonRecord, item: JsonRecord): string {
    const imageValue = firstValue(record, ["image_url", "primary_image", "image"])
        ?? firstValue(item, ["image_url", "primary_image", "image"]);
    if (typeof imageValue === "string") return normalizeImageUrl(imageValue);
    if (isRecord(imageValue)) return normalizeImageUrl(toDisplayString(firstValue(imageValue, ["image_url", "url"]), ""));

    const images = firstValue(record, ["images"]) ?? firstValue(item, ["images"]);
    if (Array.isArray(images) && images.length > 0) {
        const firstImage = images[0];
        if (typeof firstImage === "string") return normalizeImageUrl(firstImage);
        if (isRecord(firstImage)) {
            return normalizeImageUrl(toDisplayString(firstValue(firstImage, ["image_url", "url"]), ""));
        }
    }
    return "";
}

function normalizeImageUrl(imageUrl: string): string {
    if (!imageUrl || imageUrl === "string") return "";
    try {
        const url = new URL(imageUrl, API_CONFIG.BASE_URL);
        const apiHostname = new URL(API_CONFIG.BASE_URL).hostname;
        if (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === apiHostname) {
            return `${API_CONFIG.BASE_URL}${url.pathname}${url.search}`;
        }
        return imageUrl.startsWith("/") ? url.toString() : imageUrl;
    } catch {
        return imageUrl;
    }
}

function normalizeOrderDetail(order: JsonRecord, fallbackId: string): OrderDetail {
    const itemValue = firstValue(order, ["listing", "product", "item", "material_details"]);
    const item = isRecord(itemValue) ? itemValue : {};
    const materialValue = firstValue(order, ["material", "material_type", "commodity_type", "product_name"])
        ?? firstValue(item, ["material", "material_type", "name", "title"]);
    const buyerValue = firstValue(order, ["buyer_name", "buyerName", "buyer"])
        ?? firstValue(order, ["customer", "user"]);
    const sellerValue = firstValue(order, ["seller_name", "sellerName", "seller"]);
    const quantity = firstValue(order, ["quantity_bought_display", "quantity_bought", "quantity", "qty", "order_quantity", "quantity_needed"])
        ?? firstValue(item, ["quantity", "quantity_available"]);
    const unitPrice = firstValue(order, ["price_per_kg", "unit_price", "offer_price_per_kg"]);
    const totalAmountDisplay = firstValue(order, ["price_purchased_display", "total_amount_display"]);
    const totalAmount = firstValue(order, ["total_amount", "price_purchased", "final_price", "amount", "price"]);
    const totalAmountValue = typeof totalAmount === "number"
        ? totalAmount
        : typeof totalAmount === "string" && totalAmount.trim() !== ""
            ? Number(totalAmount)
            : Number.NaN;
    const orderStatus = toDisplayString(firstValue(order, ["status", "order_status"]), "");
    const viewerRoleValue = toDisplayString(firstValue(order, ["viewer_role"]), "").toLowerCase();
    const waybillValue = firstValue(order, ["waybill"]);
    const waybill = isRecord(waybillValue) ? waybillValue : {};
    const orderId = firstValue(order, ["id", "order_id", "orderId"]);
    const orderNumber = firstValue(order, ["order_number", "order_code", "reference", "request_id"]);
    const formattedUnitPrice = toDisplayString(
        firstValue(order, ["price_per_kg_display"]),
        formatCurrency(unitPrice),
    );

    return {
        id: toDisplayString(orderId, fallbackId),
        orderNumber: toDisplayString(orderNumber, toDisplayString(orderId, fallbackId)),
        buyerName: getPersonName(buyerValue),
        sellerName: getPersonName(sellerValue),
        material: isRecord(materialValue)
            ? getPersonName(materialValue)
            : toDisplayString(materialValue),
        quantity: toDisplayString(quantity),
        pricePerKg: unitPrice === undefined
            ? "—"
            : /\/kg$/i.test(formattedUnitPrice)
                ? formattedUnitPrice
                : `${formattedUnitPrice}/kg`,
        totalAmount: toDisplayString(totalAmountDisplay, formatCurrency(totalAmount)),
        totalAmountValue: Number.isFinite(totalAmountValue) ? totalAmountValue : null,
        dateCreated: toDisplayString(firstValue(order, ["date_created_display", "created_at", "date_created", "createdAt"])),
        location: toDisplayString(
            firstValue(order, ["location", "delivery_location", "pickup_location"])
                ?? firstValue(item, ["location"]),
        ),
        note: toDisplayString(firstValue(order, ["note", "description"])),
        imageUrl: getImageUrl(order, item),
        transType: toDisplayString(firstValue(order, ["trans_type_label", "trans_type", "transaction_type", "transType"])),
        status: orderStatus || "—",
        statusLabel: toDisplayString(firstValue(order, ["status_label"]), orderStatus || "—"),
        viewerRole: viewerRoleValue === "buyer" || viewerRoleValue === "seller" ? viewerRoleValue : "",
        timeline: normalizeTimeline(order, orderStatus),
        actions: Array.isArray(order.actions)
            ? order.actions.filter((action): action is string => typeof action === "string")
            : [],
        waybill: {
            receiverName: toDisplayString(firstValue(waybill, ["receiver_name"]), ""),
            receiverPhone: toDisplayString(firstValue(waybill, ["receiver_phone"]), ""),
            deliveryAddress: toDisplayString(firstValue(waybill, ["delivery_address"]), ""),
            notes: toDisplayString(firstValue(waybill, ["notes"]), ""),
        },
    };
}

function normalizeTimeline(value: JsonRecord, orderStatus: string): OrderTimelineStep[] {
    const timelineValue = firstValue(value, ["tracking", "timeline", "tracking_steps", "tracking_events"]);
    if (Array.isArray(timelineValue)) {
        const steps = timelineValue
            .filter(isRecord)
            .map((step) => {
                const rawStatus = toDisplayString(firstValue(step, ["status", "state"]), "pending").toLowerCase();
                const status: OrderTimelineStep["status"] = ["completed", "complete", "done"].includes(rawStatus)
                    ? "completed"
                    : ["active", "in_progress", "current"].includes(rawStatus)
                        ? "active"
                        : "pending";
                return {
                    title: toDisplayString(firstValue(step, ["title", "label", "name", "status"])),
                    status,
                    date: toDisplayString(firstValue(step, ["date", "completed_at", "created_at"]), ""),
                    time: toDisplayString(firstValue(step, ["time"]), ""),
                    description: toDisplayString(firstValue(step, ["description", "message"]), ""),
                };
            })
            .filter((step) => step.title !== "—");
        if (steps.length > 0) return steps;
    }

    const titles = [
        "Payment Received",
        "Seller Preparing Order",
        "Ready for Pickup",
        "Product Loaded",
        "Seller Confirmed",
        "Order Completed",
    ];
    const status = orderStatus.toLowerCase().replace(/[\s-]+/g, "_");
    const currentIndex = status === "pending_payment" || status === "cancelled"
        ? -1
        : status.includes("prepar") || status.includes("processing")
            ? 1
            : status.includes("ready")
                ? 2
                : status.includes("load")
                    ? 3
                    : status.includes("confirm")
                        ? 4
                        : status.includes("complet")
                            ? 5
                            : 0;
    return titles.map((title, index) => ({
        title,
        status: index < currentIndex ? "completed" : index === currentIndex ? "active" : "pending",
        date: "",
        time: "",
    }));
}

function findNumber(response: unknown, keys: string[]): number | undefined {
    if (!isRecord(response)) return undefined;
    const containers = [response, response.meta, response.pagination, response.data, response.response_data]
        .filter(isRecord);
    for (const container of containers) {
        for (const key of keys) {
            const value = Number(container[key]);
            if (Number.isFinite(value) && value >= 0) return value;
        }
    }
    return undefined;
}

export const ordersApi = {
    async createDirectOrder(payload: DirectOrderPayload): Promise<DirectOrderResponse> {
        const response = await apiClient.post<DirectOrderResponse>("/api/orders", payload, {
            headers: { Accept: "application/json" },
        });
        if (!response.success) {
            throw new Error(response.message || "Unable to place this order.");
        }
        return response;
    },

    async confirmPayment(orderNumber: string, pin: string): Promise<ConfirmOrderPaymentResponse> {
        return apiClient.request<ConfirmOrderPaymentResponse>(
            `/api/orders/${encodeURIComponent(orderNumber)}/confirm-payment`,
            {
                method: "PATCH",
                body: JSON.stringify({ pin }),
                headers: { Accept: "application/json" },
            },
        );
    },

    async confirmReceipt(orderNumber: string): Promise<ConfirmOrderPaymentResponse> {
        return apiClient.request<ConfirmOrderPaymentResponse>(
            `/api/orders/${encodeURIComponent(orderNumber)}/confirm-receipt`,
            {
                method: "PATCH",
                headers: { Accept: "application/json" },
            },
        );
    },

    async markReadyForPickup(orderNumber: string): Promise<ConfirmOrderPaymentResponse> {
        return apiClient.request<ConfirmOrderPaymentResponse>(
            `/api/orders/${encodeURIComponent(orderNumber)}/ready-for-pickup`,
            {
                method: "PATCH",
                headers: { Accept: "application/json" },
            },
        );
    },

    async updateWaybill(
        orderNumber: string,
        waybill: { delivery_address: string; notes: string },
    ): Promise<ConfirmOrderPaymentResponse> {
        return apiClient.request<ConfirmOrderPaymentResponse>(
            `/api/orders/${encodeURIComponent(orderNumber)}/waybill`,
            {
                method: "PATCH",
                body: JSON.stringify({ waybill }),
                headers: { Accept: "application/json" },
            },
        );
    },

    async getReceipt(orderNumber: string): Promise<OrderReceiptResponse> {
        return apiClient.get<OrderReceiptResponse>(
            `/api/orders/${encodeURIComponent(orderNumber)}/receipt`,
            { headers: { Accept: "application/json" } },
        );
    },

    async getOrders(params: OrdersParams): Promise<OrdersResult> {
        const query = new URLSearchParams({
            role: params.role,
            page: String(params.page),
            limit: String(params.limit),
        });
        if (params.tab) query.set("tab", params.tab);
        if (params.status) query.set("status", params.status);
        if (params.trans_type) query.set("trans_type", params.trans_type);
        if (params.search?.trim()) query.set("search", params.search.trim());

        const response = await apiClient.get<unknown>(`/api/orders?${query.toString()}`, {
            headers: { Accept: "application/json" },
        });
        const records = findOrderList(response);
        const orders = records
            .map((record, index) => normalizeOrder(record, index))
            .filter((order): order is OrderListItem => order !== null);
        const total = findNumber(response, ["total", "total_count", "count"]) ?? orders.length;
        const totalPages = findNumber(response, ["total_pages", "totalPages", "pages", "last_page"])
            ?? Math.ceil(total / params.limit);

        return { orders, total, totalPages };
    },

    async getOrderDetails(orderNumber: string): Promise<OrderDetail> {
        const response = await apiClient.get<unknown>(
            `/api/orders/${encodeURIComponent(orderNumber)}`,
            { headers: { Accept: "application/json" } },
        );
        if (!isRecord(response) || response.success === false) {
            const message = isRecord(response) ? toDisplayString(response.message) : "";
            throw new Error(message || "Unable to load order details.");
        }

        const order = isRecord(response.data)
            ? response.data
            : isRecord(response.response_data)
                ? response.response_data
                : response;
        return normalizeOrderDetail(order, orderNumber);
    },
};
