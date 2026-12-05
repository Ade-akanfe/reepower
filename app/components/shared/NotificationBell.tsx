"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
    AppNotification,
    NotificationStatus,
} from "@/lib/api/notifications-api";
import {
    useDeleteNotification,
    useMarkNotificationRead,
    useMarkNotificationUnread,
    useNotification,
    useNotifications,
    useUnreadNotificationCount,
} from "@/hooks/use-notifications";

type MarketplaceRole = "buyer" | "seller";

function formatNotificationDate(value?: string | null): string | null {
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(date);
}

function getNotificationDestination(notification: AppNotification, role: MarketplaceRole): string | null {
    const link = notification.link ?? (typeof notification.data?.link === "string" ? notification.data.link : null);
    if (!link || !link.startsWith("/") || link.startsWith("//")) return null;

    const orderMatch = link.match(/^\/orders\/([^/?#]+)$/);
    if (orderMatch) {
        const orderNumber = encodeURIComponent(orderMatch[1]);
        return role === "buyer"
            ? `/buyers/orders/track-order/${orderNumber}`
            : `/sellers/orders/${orderNumber}`;
    }

    const offerMatch = link.match(/^\/offers\/([^/?#]+)$/);
    if (offerMatch && role === "seller") {
        return `/sellers/offers/${encodeURIComponent(offerMatch[1])}`;
    }
    if (offerMatch && role === "buyer") {
        const requestId = notification.data?.listing_id;
        if (typeof requestId === "string" || typeof requestId === "number") {
            return `/buyers/buy-requests/${encodeURIComponent(String(requestId))}`;
        }
    }

    if (link === "/wallet") return role === "buyer" ? "/buyers/wallet" : "/sellers/wallet";
    const rolePrefix = role === "buyer" ? "/buyers/" : "/sellers/";
    return link.startsWith(rolePrefix) ? link : null;
}

function NotificationBell({ role }: { role: MarketplaceRole }) {
    const [isOpen, setIsOpen] = useState(false);
    const unreadCountQuery = useUnreadNotificationCount();
    const unreadCount = unreadCountQuery.data?.total ?? 0;

    useEffect(() => {
        if (!isOpen) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setIsOpen(false);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen]);

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="relative flex gap-2 rounded-xl bg-white px-3 py-[18px] transition-colors hover:shadow-sm md:gap-4 md:px-5"
                aria-label={`Open notifications${unreadCount ? `, ${unreadCount} unread` : ""}`}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="h-5 w-5 text-[#144E42] md:h-6 md:w-6"
                    aria-hidden="true"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                    />
                </svg>
                {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>
            {isOpen && <NotificationInbox role={role} onClose={() => setIsOpen(false)} />}
        </>
    );
}

function NotificationInbox({
    role,
    onClose,
}: {
    role: MarketplaceRole;
    onClose: () => void;
}) {
    const router = useRouter();
    const [status, setStatus] = useState<NotificationStatus>("all");
    const [page, setPage] = useState(1);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [deleteConfirmationId, setDeleteConfirmationId] = useState<string | null>(null);
    const notificationsQuery = useNotifications(status, page);
    const detailQuery = useNotification(selectedId);
    const markRead = useMarkNotificationRead();
    const markUnread = useMarkNotificationUnread();
    const deleteNotification = useDeleteNotification();

    const notifications = notificationsQuery.data?.items ?? [];
    const totalPages = notificationsQuery.data?.pagination.totalPages ?? 1;
    const mutationError = markRead.error ?? markUnread.error ?? deleteNotification.error;

    const changeStatus = (nextStatus: NotificationStatus) => {
        setStatus(nextStatus);
        setPage(1);
        setSelectedId(null);
        setDeleteConfirmationId(null);
    };

    const toggleReadState = (notification: AppNotification) => {
        const id = String(notification.id);
        if (notification.is_read) markUnread.mutate(id);
        else markRead.mutate(id);
    };

    const openNotification = (notification: AppNotification) => {
        setSelectedId(String(notification.id));
        if (!notification.is_read) {
            markRead.mutate(String(notification.id));
        }
    };

    const removeNotification = (id: string) => {
        deleteNotification.mutate(id, {
            onSuccess: () => {
                if (selectedId === id) setSelectedId(null);
                setDeleteConfirmationId(null);
            },
        });
    };

    const openRelatedPage = (notification: AppNotification) => {
        const destination = getNotificationDestination(notification, role);
        if (!destination) return;
        onClose();
        router.push(destination);
    };

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-5">
            <button
                type="button"
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                onClick={onClose}
                aria-label="Close notifications"
            />
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="notification-dialog-title"
                className="relative z-10 flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-6">
                    <div>
                        <h2 id="notification-dialog-title" className="font-parkinsans text-xl font-bold text-[#144E42]">
                            Notifications
                        </h2>
                        <p className="mt-1 text-xs text-gray-500">
                            {unreadCountText(notificationsQuery.data?.unreadCount)}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                        aria-label="Close notifications"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {selectedId === null ? (
                    <>
                        <div className="flex items-center gap-2 border-b border-gray-100 px-5 py-3 sm:px-6">
                            {(["all", "read"] as const).map((filter) => (
                                <button
                                    key={filter}
                                    type="button"
                                    onClick={() => changeStatus(filter)}
                                    aria-pressed={status === filter}
                                    className={`rounded-full px-4 py-2 text-sm font-semibold capitalize transition-colors ${
                                        status === filter
                                            ? "bg-[#144E42] text-white"
                                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                                    }`}
                                >
                                    {filter === "all" ? "All" : "Read"}
                                </button>
                            ))}
                        </div>

                        <div className="modal-scrollbar min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
                            {mutationError && (
                                <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                                    {mutationError.message}
                                </p>
                            )}
                            {notificationsQuery.isPending ? (
                                <p className="py-12 text-center text-sm text-gray-500">Loading notifications...</p>
                            ) : notificationsQuery.isError ? (
                                <div className="py-10 text-center">
                                    <p className="text-sm text-red-700" role="alert">{notificationsQuery.error.message}</p>
                                    <button
                                        type="button"
                                        onClick={() => void notificationsQuery.refetch()}
                                        className="mt-3 text-sm font-semibold text-[#144E42] underline"
                                    >
                                        Try again
                                    </button>
                                </div>
                            ) : notifications.length === 0 ? (
                                <p className="py-12 text-center text-sm text-gray-500">No notifications to show.</p>
                            ) : (
                                <div className="space-y-3">
                                    {notifications.map((notification) => {
                                        const id = String(notification.id);
                                        const isDeleting = deleteNotification.isPending && deleteNotification.variables === id;
                                        return (
                                            <article
                                                key={id}
                                                className={`rounded-xl border p-4 ${
                                                    notification.is_read ? "border-gray-200 bg-white" : "border-[#b8d5ca] bg-[#f5faf7]"
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => openNotification(notification)}
                                                        className="min-w-0 flex-1 text-left"
                                                    >
                                                        <span className="flex items-center gap-2">
                                                            <span className="text-sm font-semibold text-[#144E42]">
                                                                {notification.title}
                                                            </span>
                                                            {!notification.is_read && (
                                                                <span className="h-2 w-2 shrink-0 rounded-full bg-[#1f8a5b]" aria-label="Unread" />
                                                            )}
                                                        </span>
                                                        <span className="mt-1 block line-clamp-2 text-sm text-gray-600">
                                                            {notification.message}
                                                        </span>
                                                    </button>
                                                    {formatNotificationDate(notification.created_at ?? notification.read_at) && (
                                                        <time className="shrink-0 text-right text-xs text-gray-500">
                                                            {formatNotificationDate(notification.created_at ?? notification.read_at)}
                                                        </time>
                                                    )}
                                                </div>

                                                {deleteConfirmationId === id ? (
                                                    <div className="mt-3 flex items-center justify-end gap-2 border-t border-gray-200 pt-3">
                                                        <span className="mr-auto text-xs text-gray-600">Delete this notification?</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteConfirmationId(null)}
                                                            className="rounded-md px-2 py-1 text-xs font-semibold text-gray-600 hover:bg-gray-100"
                                                        >
                                                            Keep
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={isDeleting}
                                                            onClick={() => removeNotification(id)}
                                                            className="rounded-md bg-red-600 px-2 py-1 text-xs font-semibold text-white disabled:opacity-50"
                                                        >
                                                            {isDeleting ? "Deleting..." : "Delete"}
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-gray-200 pt-3">
                                                        <button
                                                            type="button"
                                                            disabled={markRead.isPending || markUnread.isPending}
                                                            onClick={() => toggleReadState(notification)}
                                                            className="rounded-md px-2 py-1 text-xs font-semibold text-[#144E42] hover:bg-[#eaf3ef] disabled:opacity-50"
                                                        >
                                                            Mark as {notification.is_read ? "unread" : "read"}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setDeleteConfirmationId(id)}
                                                            className="rounded-md px-2 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                                                        >
                                                            Delete
                                                        </button>
                                                    </div>
                                                )}
                                            </article>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {totalPages > 1 && (
                            <div className="flex items-center justify-between border-t border-gray-100 px-5 py-3 sm:px-6">
                                <button
                                    type="button"
                                    disabled={page <= 1}
                                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 disabled:opacity-40"
                                >
                                    Previous
                                </button>
                                <span className="text-xs text-gray-500">Page {page} of {totalPages}</span>
                                <button
                                    type="button"
                                    disabled={page >= totalPages}
                                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                                    className="rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 disabled:opacity-40"
                                >
                                    Next
                                </button>
                            </div>
                        )}
                    </>
                ) : (
                    <NotificationDetail
                        query={detailQuery}
                        onBack={() => setSelectedId(null)}
                        onToggleRead={toggleReadState}
                        onDelete={() => setDeleteConfirmationId(selectedId)}
                        deleteConfirmation={deleteConfirmationId === selectedId}
                        onCancelDelete={() => setDeleteConfirmationId(null)}
                        onConfirmDelete={() => removeNotification(selectedId)}
                        isDeleting={deleteNotification.isPending}
                        actionError={mutationError?.message}
                        onOpenRelatedPage={openRelatedPage}
                        role={role}
                    />
                )}
            </section>
        </div>
    );
}

function unreadCountText(count?: number): string {
    if (count === undefined) return "Your latest notifications";
    return `${count} unread`;
}

function NotificationDetail({
    query,
    onBack,
    onToggleRead,
    onDelete,
    deleteConfirmation,
    onCancelDelete,
    onConfirmDelete,
    isDeleting,
    actionError,
    onOpenRelatedPage,
    role,
}: {
    query: ReturnType<typeof useNotification>;
    onBack: () => void;
    onToggleRead: (notification: AppNotification) => void;
    onDelete: () => void;
    deleteConfirmation: boolean;
    onCancelDelete: () => void;
    onConfirmDelete: () => void;
    isDeleting: boolean;
    actionError?: string;
    onOpenRelatedPage: (notification: AppNotification) => void;
    role: MarketplaceRole;
}) {
    const notification = query.data;
    const destination = notification ? getNotificationDestination(notification, role) : null;

    return (
        <div className="modal-scrollbar min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
            <button
                type="button"
                onClick={onBack}
                className="mb-5 text-sm font-semibold text-[#144E42] hover:underline"
            >
                ← Back to notifications
            </button>
            {query.isPending ? (
                <p className="py-10 text-center text-sm text-gray-500">Loading notification...</p>
            ) : query.isError ? (
                <div className="py-8 text-center">
                    <p className="text-sm text-red-700" role="alert">{query.error.message}</p>
                    <button type="button" onClick={() => void query.refetch()} className="mt-3 text-sm font-semibold text-[#144E42] underline">
                        Try again
                    </button>
                </div>
            ) : notification ? (
                <article>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                        <span className="rounded-full bg-gray-100 px-2.5 py-1 capitalize">{notification.category}</span>
                        {formatNotificationDate(notification.created_at ?? notification.read_at) && (
                            <span>{formatNotificationDate(notification.created_at ?? notification.read_at)}</span>
                        )}
                    </div>
                    <h3 className="mt-3 font-parkinsans text-xl font-bold text-[#144E42]">{notification.title}</h3>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">{notification.message}</p>

                    {notification.delivery && (
                        <div className="mt-5 rounded-xl bg-gray-50 p-4 text-xs text-gray-600">
                            <p className="font-semibold text-gray-700">Delivery status</p>
                            {Object.entries(notification.delivery).map(([channel, status]) => (
                                <p key={channel} className="mt-1 capitalize">{channel}: {status}</p>
                            ))}
                        </div>
                    )}

                    {actionError && <p className="mt-4 text-sm text-red-700" role="alert">{actionError}</p>}

                    {deleteConfirmation ? (
                        <div className="mt-6 flex items-center justify-end gap-3 rounded-xl border border-red-100 bg-red-50 p-3">
                            <span className="mr-auto text-sm text-red-800">Delete this notification?</span>
                            <button type="button" onClick={onCancelDelete} className="text-sm font-semibold text-gray-600">
                                Keep
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={onConfirmDelete}
                                className="rounded-lg bg-red-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-50"
                            >
                                {isDeleting ? "Deleting..." : "Delete"}
                            </button>
                        </div>
                    ) : (
                        <div className="mt-6 flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => onToggleRead(notification)}
                                className="rounded-lg border border-[#144E42] px-3 py-2 text-sm font-semibold text-[#144E42] hover:bg-[#f1f7f4]"
                            >
                                Mark as {notification.is_read ? "unread" : "read"}
                            </button>
                            <button
                                type="button"
                                onClick={onDelete}
                                className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
                            >
                                Delete
                            </button>
                            {destination && (
                                <button
                                    type="button"
                                    onClick={() => onOpenRelatedPage(notification)}
                                    className="ml-auto rounded-lg bg-[#144E42] px-3 py-2 text-sm font-semibold text-white hover:bg-[#0f3b32]"
                                >
                                    Open related page
                                </button>
                            )}
                        </div>
                    )}
                </article>
            ) : (
                <p className="py-10 text-center text-sm text-gray-500">This notification is unavailable.</p>
            )}
        </div>
    );
}

export default NotificationBell;
