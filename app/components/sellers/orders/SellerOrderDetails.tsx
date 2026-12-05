"use client";

import Image from "next/image";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ApiError } from "@/lib/api-client";
import { getUserType } from "@/lib/auth";
import { ordersApi } from "@/lib/api/orders-api";
import LoadingDots from "@/app/components/shared/LoadingDots";

interface SellerOrderDetailsProps {
    id: string;
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to load order details.";
}

function formatDate(value: string): string {
    if (!value || value === "—") return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function formatTimelineDate(value: string): string {
    if (!value || value === "—") return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export default function SellerOrderDetails({ id }: SellerOrderDetailsProps) {
    const [selectedUserType, setSelectedUserType] = useState<"buyer" | "seller" | null>(null);
    const [pendingAction, setPendingAction] = useState<"ready-for-pickup" | null>(null);
    const [actionError, setActionError] = useState("");

    useEffect(() => {
        setSelectedUserType(getUserType());
    }, []);

    const orderQuery = useQuery({
        queryKey: ["sellerOrder", id],
        queryFn: () => ordersApi.getOrderDetails(id),
        retry: false,
    });

    const order = orderQuery.data;
    const errorMessage = orderQuery.error ? getErrorMessage(orderQuery.error) : "";

    if (orderQuery.isLoading) {
        return (
            <main className="container mx-auto flex min-h-96 items-center justify-center px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <LoadingDots text="Loading order details..." />
            </main>
        );
    }

    if (errorMessage || !order) {
        return (
            <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <Link href="/sellers/orders" className="mb-6 inline-flex text-sm font-semibold text-[#144E42] hover:underline">
                    ← Back to My Orders
                </Link>
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700" role="alert">
                    {errorMessage || "Order details are unavailable."}
                    <button
                        type="button"
                        onClick={() => void orderQuery.refetch()}
                        className="ml-3 font-semibold underline"
                    >
                        Try again
                    </button>
                </div>
            </main>
        );
    }

    const status = order.statusLabel.replace(/[_-]/g, " ");
    const isCompletedStatus = [order.status, order.statusLabel].some((value) =>
        ["completed", "complete"].includes(value.toLowerCase().replace(/[-\s]/g, "_")),
    );
    const orderType = order.transType.toLowerCase().includes("direct") ? "Direct Order" : "Request Order";
    const quantityLabel = order.quantity === "—"
        ? "—"
        : /kg/i.test(order.quantity)
            ? order.quantity
            : `${order.quantity} kg`;
    const isSellerMode = selectedUserType === "seller"
        && (!order.viewerRole || order.viewerRole === "seller");
    const availableActions = order.actions.map((action) => action.toLowerCase().replace(/[-\s]/g, "_"));
    const canMarkReadyForPickup = isSellerMode && (
        availableActions.includes("mark_ready_for_pickup")
        || order.status.toLowerCase().replace(/[-\s]/g, "_") === "preparing"
    );

    const handleMarkReadyForPickup = async () => {
        if (!canMarkReadyForPickup || pendingAction !== null) return;
        setPendingAction("ready-for-pickup");
        setActionError("");

        try {
            const response = await ordersApi.markReadyForPickup(order.orderNumber);
            if (!response.success) {
                throw new Error(response.message || "Unable to update this order.");
            }
            await orderQuery.refetch({ throwOnError: true });
        } catch (error) {
            setActionError(getErrorMessage(error));
        } finally {
            setPendingAction(null);
        }
    };

    return (
        <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
            <Link href="/sellers/orders" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-[#144E42]">
                <span aria-hidden="true">←</span>
                Back to My Orders
            </Link>

            <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">{orderType}</p>
                    <h1 className="mt-1 font-parkinsans text-2xl font-bold text-black sm:text-3xl">
                        {orderType} #{order.orderNumber}
                    </h1>
                </div>
                <span className={`inline-flex w-fit max-w-full break-words rounded-full px-4 py-2 text-center text-sm font-semibold capitalize leading-tight ${isCompletedStatus ? "bg-[#E8F5E9] text-[#2E7D32]" : "bg-[#FFF9C4] text-[#8A5A00]"}`}>
                    {status}
                </span>
            </header>

            {canMarkReadyForPickup && (
                <div className="mb-6 flex flex-col gap-3 sm:flex-row">
                    <button
                        type="button"
                        onClick={() => void handleMarkReadyForPickup()}
                        disabled={pendingAction !== null}
                        className="rounded-lg bg-[#B8EE7D] px-5 py-3 font-semibold text-[#144E42] transition-colors hover:bg-[#a3d96b] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {pendingAction === "ready-for-pickup" ? "Updating Order..." : "Mark Ready for Pickup"}
                    </button>
                </div>
            )}

            {actionError && (
                <p role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {actionError}
                </p>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.4fr)]">
                <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                    {order.imageUrl ? (
                        <div className="relative h-56 bg-gray-100 sm:h-64">
                            <Image
                                src={order.imageUrl}
                                alt={order.material}
                                fill
                                unoptimized
                                sizes="(max-width: 1024px) 100vw, 40vw"
                                className="object-cover"
                            />
                        </div>
                    ) : (
                        <div className="flex h-56 items-center justify-center bg-gray-100 text-sm text-gray-500 sm:h-64">
                            No image available
                        </div>
                    )}
                    <div className="p-5">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="font-parkinsans text-xl font-bold text-black">{order.material}</h2>
                                <p className="mt-1 text-sm font-semibold text-gray-700">{quantityLabel}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-gray-500">Total amount</p>
                                <p className="mt-1 font-parkinsans font-bold text-black">{order.totalAmount}</p>
                            </div>
                        </div>

                        <dl className="mt-5 space-y-3 border-t border-gray-100 pt-4 text-sm">
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Buyer</dt>
                                <dd className="text-right font-medium text-black">{order.buyerName}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Price per kg</dt>
                                <dd className="text-right font-medium text-black">{order.pricePerKg}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Location</dt>
                                <dd className="text-right font-medium text-black">{order.location}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Date created</dt>
                                <dd className="text-right font-medium text-black">{formatDate(order.dateCreated)}</dd>
                            </div>
                        </dl>
                    </div>
                </section>

                <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
                    <h2 className="mb-7 font-parkinsans text-xl font-bold text-black">Track Order</h2>
                    <div className="relative pl-2">
                        <div className="absolute bottom-8 left-[19px] top-2 w-0.5 bg-gray-200" aria-hidden="true" />
                        <ol className="space-y-7">
                            {order.timeline.map((step, index) => (
                                <li key={`${step.title}-${index}`} className="relative flex items-start gap-5">
                                    <span className="relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white">
                                        {step.status === "completed" ? (
                                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#144E42] text-white" aria-label="Completed">
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true" className="h-4 w-4">
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 4 4L19 6" />
                                                </svg>
                                            </span>
                                        ) : step.status === "active" ? (
                                            <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#B8EE7D]" aria-label="In progress">
                                                <span className="h-2.5 w-2.5 rounded-full bg-[#B8EE7D]" />
                                            </span>
                                        ) : (
                                            <span className="h-6 w-6 rounded-full bg-gray-200" aria-label="Pending" />
                                        )}
                                    </span>
                                    <div className="flex flex-1 items-start justify-between gap-4 pt-0.5">
                                        <div>
                                            <h3 className={`font-semibold ${step.status === "pending" ? "text-gray-400" : "text-black"}`}>
                                                {step.title}
                                            </h3>
                                            {step.status === "active" && (
                                                <span className="mt-1 inline-block rounded bg-green-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-green-700">
                                                    In Progress
                                                </span>
                                            )}
                                        </div>
                                        {(step.date || step.time) && (
                                            <time className="shrink-0 text-right text-xs text-gray-500">
                                            {step.date && <span className="block font-semibold text-black">{formatTimelineDate(step.date)}</span>}
                                                {step.time && <span className="block">{step.time}</span>}
                                            </time>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    </div>
                </section>
            </div>
        </main>
    );
}
