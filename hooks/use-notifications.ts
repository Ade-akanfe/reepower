import { useMutation, useQuery, useQueryClient, UseMutationResult, UseQueryResult } from "@tanstack/react-query";
import {
    AppNotification,
    NotificationStatus,
    NotificationUnreadCount,
    NotificationsPage,
    notificationsApi,
} from "@/lib/api/notifications-api";

const notificationKeys = {
    all: ["notifications"] as const,
    list: (status: NotificationStatus, page: number) => ["notifications", "list", status, page] as const,
    detail: (id: string | null) => ["notifications", "detail", id] as const,
    unreadCount: ["notificationUnreadCount"] as const,
};

export function useNotifications(
    status: NotificationStatus,
    page: number,
): UseQueryResult<NotificationsPage, Error> {
    return useQuery({
        queryKey: notificationKeys.list(status, page),
        queryFn: () => notificationsApi.getNotifications(page, 20, status),
        staleTime: 30_000,
        refetchOnWindowFocus: true,
    });
}

export function useNotification(id: string | null): UseQueryResult<AppNotification, Error> {
    return useQuery({
        queryKey: notificationKeys.detail(id),
        queryFn: () => notificationsApi.getNotification(id!),
        enabled: id !== null,
        staleTime: 30_000,
    });
}

export function useUnreadNotificationCount(): UseQueryResult<NotificationUnreadCount, Error> {
    return useQuery({
        queryKey: notificationKeys.unreadCount,
        queryFn: () => notificationsApi.getUnreadCount(),
        staleTime: 30_000,
        refetchInterval: 60_000,
        refetchOnWindowFocus: true,
    });
}

function useNotificationAction(
    action: (id: string) => Promise<void>,
): UseMutationResult<void, Error, string> {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: action,
        onSuccess: async () => {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
                queryClient.invalidateQueries({ queryKey: notificationKeys.unreadCount }),
            ]);
        },
    });
}

export function useMarkNotificationRead(): UseMutationResult<void, Error, string> {
    return useNotificationAction((id) => notificationsApi.markAsRead(id));
}

export function useMarkNotificationUnread(): UseMutationResult<void, Error, string> {
    return useNotificationAction((id) => notificationsApi.markAsUnread(id));
}

export function useDeleteNotification(): UseMutationResult<void, Error, string> {
    return useNotificationAction((id) => notificationsApi.deleteNotification(id));
}
