import { apiClient } from "../api-client";

export type NotificationStatus = "all" | "read";

export interface AppNotification {
    id: number | string;
    type: string;
    category: string;
    title: string;
    message: string;
    link?: string | null;
    data?: Record<string, unknown> | null;
    is_read: boolean;
    read_at?: string | null;
    created_at?: string;
    delivery?: Record<string, string>;
}

export interface NotificationsPage {
    items: AppNotification[];
    unreadCount: number;
    pagination: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}

export interface NotificationUnreadCount {
    total: number;
    byCategory: Record<string, number>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAppNotification(value: unknown): value is AppNotification {
    return isRecord(value)
        && (typeof value.id === "number" || typeof value.id === "string")
        && typeof value.type === "string"
        && typeof value.category === "string"
        && typeof value.title === "string"
        && typeof value.message === "string"
        && typeof value.is_read === "boolean";
}

function getErrorMessage(response: Record<string, unknown>, fallback: string): string {
    const message = response.message ?? response.response_message;
    return typeof message === "string" && message.trim() ? message : fallback;
}

function assertSuccessfulResponse(response: unknown, fallback: string): asserts response is Record<string, unknown> {
    if (!isRecord(response)) {
        throw new Error(fallback);
    }
    if (response.success === false) {
        throw new Error(getErrorMessage(response, fallback));
    }
}

export const notificationsApi = {
    async getNotifications(page = 1, limit = 20, status: NotificationStatus = "all"): Promise<NotificationsPage> {
        const query = new URLSearchParams({
            page: String(page),
            limit: String(limit),
            status,
        });
        const response = await apiClient.get<unknown>(`/api/notifications?${query.toString()}`, {
            headers: { Accept: "application/json" },
        });
        assertSuccessfulResponse(response, "Unable to load notifications.");

        if (!Array.isArray(response.data) || !response.data.every(isAppNotification)) {
            throw new Error("The notifications response was invalid.");
        }
        const items = response.data;

        const pagination = isRecord(response.pagination) ? response.pagination : {};
        const readNumber = (value: unknown, fallback: number): number => {
            const number = Number(value);
            return Number.isFinite(number) && number >= 0 ? number : fallback;
        };
        return {
            items,
            unreadCount: readNumber(response.unread_count, 0),
            pagination: {
                total: readNumber(pagination.total, items.length),
                page: readNumber(pagination.page, page),
                limit: readNumber(pagination.limit, limit),
                totalPages: readNumber(pagination.totalPages, 1),
            },
        };
    },

    async getUnreadCount(): Promise<NotificationUnreadCount> {
        const response = await apiClient.get<unknown>("/api/notifications/unread-count", {
            headers: { Accept: "application/json" },
        });
        assertSuccessfulResponse(response, "Unable to load the unread notification count.");
        const data = isRecord(response.data) ? response.data : null;
        if (!data) {
            throw new Error("The unread notification response was invalid.");
        }

        const rawCategories = isRecord(data.by_category) ? data.by_category : {};
        const byCategory = Object.fromEntries(
            Object.entries(rawCategories).map(([category, value]) => [category, Number(value) || 0]),
        );
        const total = Number(data.total);
        if (!Number.isFinite(total) || total < 0) {
            throw new Error("The unread notification response was invalid.");
        }
        return { total, byCategory };
    },

    async getNotification(id: number | string): Promise<AppNotification> {
        const response = await apiClient.get<unknown>(`/api/notifications/${encodeURIComponent(String(id))}`, {
            headers: { Accept: "application/json" },
        });
        assertSuccessfulResponse(response, "Unable to load this notification.");
        if (!isRecord(response.data)) {
            throw new Error("The notification response was invalid.");
        }
        return response.data as unknown as AppNotification;
    },

    async markAsRead(id: number | string): Promise<void> {
        const response = await apiClient.request<unknown>(
            `/api/notifications/${encodeURIComponent(String(id))}/read`,
            { method: "PATCH", headers: { Accept: "application/json" } },
        );
        assertSuccessfulResponse(response, "Unable to mark the notification as read.");
    },

    async markAsUnread(id: number | string): Promise<void> {
        const response = await apiClient.request<unknown>(
            `/api/notifications/${encodeURIComponent(String(id))}/unread`,
            { method: "PATCH", headers: { Accept: "application/json" } },
        );
        assertSuccessfulResponse(response, "Unable to mark the notification as unread.");
    },

    async deleteNotification(id: number | string): Promise<void> {
        const response = await apiClient.delete<unknown>(
            `/api/notifications/${encodeURIComponent(String(id))}`,
            { headers: { Accept: "application/json" } },
        );
        assertSuccessfulResponse(response, "Unable to delete the notification.");
    },
};
