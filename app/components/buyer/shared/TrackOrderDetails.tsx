"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery } from "@tanstack/react-query";
import { FormEvent, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import { getAccountRole, getUserType } from "@/lib/auth";
import { OrderReceipt, ordersApi } from "@/lib/api/orders-api";
import LoadingDots from "@/app/components/shared/LoadingDots";
import ErrorMessage from "@/app/components/shared/ErrorMessage";
import PinInput from "@/app/components/shared/PinInput";
import { useWallet } from "@/app/context/WalletContext";

interface TrackOrderDetailsProps {
    id: string;
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to load order details.";
}

function formatReceiptDate(value: string): string {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export default function TrackOrderDetails({ id }: TrackOrderDetailsProps) {
    const queryClient = useQueryClient();
    const { walletData, walletState, storedPhone, loadWalletByPhone } = useWallet();
    const [accountRole, setAccountRole] = useState<"buyer" | "seller" | null>(null);
    const [selectedUserType, setSelectedUserType] = useState<"buyer" | "seller" | null>(null);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [isPaying, setIsPaying] = useState(false);
    const [isConfirmingReceipt, setIsConfirmingReceipt] = useState(false);
    const [isEditingWaybill, setIsEditingWaybill] = useState(false);
    const [isSavingWaybill, setIsSavingWaybill] = useState(false);
    const [receipt, setReceipt] = useState<OrderReceipt | null>(null);
    const [isLoadingReceipt, setIsLoadingReceipt] = useState(false);
    const [pin, setPin] = useState("");
    const [paymentError, setPaymentError] = useState("");
    const [receiptError, setReceiptError] = useState("");
    const [receiptLoadError, setReceiptLoadError] = useState("");
    const [waybillError, setWaybillError] = useState("");
    const [deliveryAddress, setDeliveryAddress] = useState("");
    const [waybillNotes, setWaybillNotes] = useState("");

    useEffect(() => {
        setAccountRole(getAccountRole());
        setSelectedUserType(getUserType());
    }, []);

    const orderQuery = useQuery({
        queryKey: ["buyerOrder", id],
        queryFn: () => ordersApi.getOrderDetails(id),
        enabled: Boolean(id),
        retry: false,
    });

    const order = orderQuery.data;
    const errorMessage = orderQuery.error ? getErrorMessage(orderQuery.error) : "";

    useEffect(() => {
        if (!order) return;
        setDeliveryAddress(order.waybill.deliveryAddress);
        setWaybillNotes(order.waybill.notes);
    }, [order]);

    if (orderQuery.isPending) {
        return (
            <main className="container mx-auto flex min-h-96 items-center justify-center px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <LoadingDots text="Loading order details..." />
            </main>
        );
    }

    if (errorMessage || !order) {
        return (
            <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <Link href="/buyers/orders" className="mb-6 inline-flex text-sm font-semibold text-[#144E42] hover:underline">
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

    const quantity = order.quantity === "—"
        ? "—"
        : /kg/i.test(order.quantity)
            ? order.quantity
            : `${order.quantity} kg`;
    const isBuyerMode = selectedUserType === "buyer"
        || (selectedUserType !== "seller" && accountRole === "buyer");
    const normalizedStatus = order.status.toLowerCase().replace(/[-\s]/g, "_");
    const normalizedStatusLabel = order.statusLabel.toLowerCase().replace(/[-\s]/g, "_");
    const availableActions = order.actions.map((action) => action.toLowerCase().replace(/[-\s]/g, "_"));
    const isOrderCompleted = ["completed", "complete"].includes(normalizedStatus)
        || ["completed", "complete"].includes(normalizedStatusLabel);
    const isCompletedOrCancelled = isOrderCompleted
        || normalizedStatus === "cancelled"
        || normalizedStatusLabel === "cancelled";
    const paymentPendingStatuses = new Set([
        "pending_payment",
        "awaiting_payment",
        "payment_pending",
    ]);
    const canPayOrder = isBuyerMode && (
        paymentPendingStatuses.has(normalizedStatus)
        || paymentPendingStatuses.has(normalizedStatusLabel)
        || ["pay", "pay_order", "pay_now", "make_payment"].some((action) => availableActions.includes(action))
    );
    const canConfirmReceipt = isBuyerMode && (
        normalizedStatus === "ready_for_pickup"
        || normalizedStatusLabel === "ready_for_pickup"
        || availableActions.includes("confirm_receipt")
    );
    const canEditWaybill = isBuyerMode && !isCompletedOrCancelled;
    const hasWaybillAddress = Boolean(order.waybill.deliveryAddress.trim());
    const canViewReceipt = isBuyerMode && isOrderCompleted;
    const hasValidPaymentAmount = order.totalAmountValue !== null
        && Number.isFinite(order.totalAmountValue)
        && order.totalAmountValue > 0;
    const hasEnoughBalance = walletData !== null
        && order.totalAmountValue !== null
        && walletData.balance >= order.totalAmountValue;

    const handleStartPayment = () => {
        if (!isBuyerMode) return;
        setPaymentError("");
        if (walletState !== "active" || !walletData) {
            setPaymentError("Your wallet balance is unavailable. Please open your wallet and try again.");
            return;
        }
        if (!hasValidPaymentAmount) {
            setPaymentError("The order total is unavailable. Please refresh the order and try again.");
            return;
        }
        if (!hasEnoughBalance) {
            setPaymentError("Your wallet balance is not enough to pay for this order.");
            return;
        }
        setPin("");
        setIsPaymentModalOpen(true);
    };

    const handlePayOrder = async () => {
        if (pin.length !== 6 || isPaying || !canPayOrder) return;
        setPaymentError("");

        if (walletState !== "active" || !walletData) {
            setPaymentError("Your wallet balance is unavailable. Please open your wallet and try again.");
            return;
        }
        if (!hasValidPaymentAmount) {
            setPaymentError("The order total is unavailable. Please refresh the order and try again.");
            return;
        }
        if (!hasEnoughBalance) {
            setPaymentError("Your wallet balance is not enough to pay for this order.");
            return;
        }

        setIsPaying(true);
        try {
            const response = await ordersApi.confirmPayment(order.orderNumber, pin);
            if (!response.success) {
                throw new Error(response.message || "Unable to confirm payment for this order.");
            }

            setIsPaymentModalOpen(false);
            setPin("");
            void queryClient.invalidateQueries({ queryKey: ["orders"] });
            await orderQuery.refetch();
            if (storedPhone) {
                void loadWalletByPhone(storedPhone);
            }
        } catch (error) {
            setPaymentError(getErrorMessage(error));
        } finally {
            setIsPaying(false);
        }
    };

    const handleConfirmReceipt = async () => {
        if (!canConfirmReceipt || isConfirmingReceipt) return;
        setReceiptError("");
        setIsConfirmingReceipt(true);

        try {
            const response = await ordersApi.confirmReceipt(order.orderNumber);
            if (!response.success) {
                throw new Error(response.message || "Unable to confirm receipt for this order.");
            }

            void queryClient.invalidateQueries({ queryKey: ["orders"] });
            void queryClient.invalidateQueries({ queryKey: ["sellerOrders"] });
            void queryClient.invalidateQueries({ queryKey: ["sellerOrder"] });
            await orderQuery.refetch({ throwOnError: true });
        } catch (error) {
            setReceiptError(getErrorMessage(error));
        } finally {
            setIsConfirmingReceipt(false);
        }
    };

    const handleViewReceipt = async () => {
        if (!canViewReceipt || isLoadingReceipt) return;
        setReceiptLoadError("");
        setIsLoadingReceipt(true);

        try {
            const response = await ordersApi.getReceipt(order.orderNumber);
            if (!response.success || !response.data) {
                throw new Error(response.message || "Unable to load the order receipt.");
            }
            setReceipt(response.data);
        } catch (error) {
            setReceiptLoadError(getErrorMessage(error));
        } finally {
            setIsLoadingReceipt(false);
        }
    };

    const handleSaveWaybill = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!canEditWaybill || isSavingWaybill) return;

        const normalizedAddress = deliveryAddress.trim();
        if (!normalizedAddress) {
            setWaybillError("Enter a delivery address.");
            return;
        }

        setWaybillError("");
        setIsSavingWaybill(true);
        try {
            const response = await ordersApi.updateWaybill(order.orderNumber, {
                delivery_address: normalizedAddress,
                notes: waybillNotes.trim(),
            });
            if (!response.success) {
                throw new Error(response.message || "Unable to update the delivery address.");
            }

            await orderQuery.refetch({ throwOnError: true });
            setIsEditingWaybill(false);
        } catch (error) {
            setWaybillError(getErrorMessage(error));
        } finally {
            setIsSavingWaybill(false);
        }
    };

    return (
        <main className="w-full min-h-screen bg-white">
            <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <Link
                    href="/buyers/orders"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-[#144E42]"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
                    </svg>
                    Back to My Orders
                </Link>

                <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <h1 className="font-parkinsans text-2xl font-bold text-black sm:text-3xl">
                        Order #{order.orderNumber}
                    </h1>
                    <div className="flex flex-wrap items-center gap-3">
                        <span className={`w-fit max-w-full break-words rounded-full px-4 py-2 text-center text-sm font-semibold capitalize leading-tight ${isOrderCompleted ? "bg-[#E8F5E9] text-[#2E7D32]" : "bg-[#FFF9C4] text-[#8A5A00]"}`}>
                            {order.statusLabel}
                        </span>
                        {canPayOrder && (
                            <button
                                type="button"
                                onClick={handleStartPayment}
                                className="rounded-lg bg-[#B8EE7D] px-5 py-2.5 font-parkinsans font-semibold text-[#144E42] transition-colors hover:bg-[#a3d96b]"
                            >
                                Pay Now
                            </button>
                        )}
                        {canConfirmReceipt && (
                            <button
                                type="button"
                                onClick={() => void handleConfirmReceipt()}
                                disabled={isConfirmingReceipt}
                                className="rounded-lg bg-[#B8EE7D] px-5 py-2.5 font-parkinsans font-semibold text-[#144E42] transition-colors hover:bg-[#a3d96b] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isConfirmingReceipt ? "Confirming Receipt..." : "Confirm Receipt"}
                            </button>
                        )}
                        {canViewReceipt && (
                            <button
                                type="button"
                                onClick={() => void handleViewReceipt()}
                                disabled={isLoadingReceipt}
                                className="rounded-lg border border-[#144E42] px-5 py-2.5 font-parkinsans font-semibold text-[#144E42] transition-colors hover:bg-[#E8F5E9] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {isLoadingReceipt ? "Loading Receipt..." : "View Receipt"}
                            </button>
                        )}
                    </div>
                </header>

                {receiptError && !isPaymentModalOpen && (
                    <ErrorMessage message={receiptError} className="mb-6" />
                )}

                {paymentError && !isPaymentModalOpen && (
                    <ErrorMessage message={paymentError} className="mb-6" />
                )}
                {receiptLoadError && (
                    <ErrorMessage message={receiptLoadError} className="mb-6" />
                )}

                <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                    <section className="space-y-6 lg:col-span-1">
                        <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                            {order.imageUrl ? (
                                <div className="relative mb-4 h-48 w-full overflow-hidden rounded-lg bg-gray-100">
                                    <Image
                                        src={order.imageUrl}
                                        alt={order.material}
                                        fill
                                        unoptimized
                                        className="object-cover"
                                    />
                                </div>
                            ) : (
                                <div className="mb-4 flex h-48 items-center justify-center rounded-lg bg-gray-100 text-sm text-gray-500">
                                    No image available
                                </div>
                            )}

                            <div className="space-y-4">
                                <div className="flex items-start justify-between gap-4">
                                    <div>
                                        <h2 className="font-parkinsans text-lg font-bold text-black">{order.material}</h2>
                                        <p className="mt-1 text-sm font-bold text-black">{quantity}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xs text-gray-500">{order.location}</p>
                                        <p className="mt-1 text-sm font-bold text-black">{order.totalAmount}</p>
                                    </div>
                                </div>

                                <dl className="space-y-3 border-t border-gray-100 pt-4 text-sm">
                                    <div className="flex justify-between gap-4">
                                        <dt className="font-medium text-gray-500">Seller</dt>
                                        <dd className="text-right font-medium text-black">{order.sellerName}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="font-medium text-gray-500">Price per kg</dt>
                                        <dd className="text-right font-medium text-black">{order.pricePerKg}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="font-medium text-gray-500">Date</dt>
                                        <dd className="text-right font-medium text-black">{order.dateCreated}</dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="font-medium text-gray-500">Order type</dt>
                                        <dd className="text-right font-medium text-black">{order.transType}</dd>
                                    </div>
                                    {order.note !== "—" && (
                                        <div className="flex justify-between gap-4">
                                            <dt className="font-medium text-gray-500">Note</dt>
                                            <dd className="max-w-[65%] text-right font-medium text-black">{order.note}</dd>
                                        </div>
                                    )}
                                </dl>
                            </div>
                        </div>

                        <section className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm">
                            <div className="mb-4 flex items-center justify-between gap-3">
                                <h2 className="font-parkinsans text-lg font-bold text-black">Waybill</h2>
                                {canEditWaybill && !isEditingWaybill && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setWaybillError("");
                                            setIsEditingWaybill(true);
                                        }}
                                        className="text-sm font-semibold text-[#144E42] underline hover:text-[#1a6350]"
                                    >
                                        {hasWaybillAddress ? "Edit Waybill" : "Add Waybill"}
                                    </button>
                                )}
                            </div>

                            {waybillError && (
                                <ErrorMessage message={waybillError} className="mb-4" />
                            )}

                            {isEditingWaybill ? (
                                <form onSubmit={handleSaveWaybill} className="space-y-4">
                                    <label className="block text-sm font-medium text-gray-700">
                                        Delivery address
                                        <textarea
                                            value={deliveryAddress}
                                            onChange={(event) => setDeliveryAddress(event.target.value)}
                                            rows={3}
                                            required
                                            disabled={isSavingWaybill}
                                            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20 disabled:bg-gray-100"
                                        />
                                    </label>
                                    <label className="block text-sm font-medium text-gray-700">
                                        Delivery notes
                                        <textarea
                                            value={waybillNotes}
                                            onChange={(event) => setWaybillNotes(event.target.value)}
                                            rows={2}
                                            disabled={isSavingWaybill}
                                            className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20 disabled:bg-gray-100"
                                        />
                                    </label>
                                    <div className="flex flex-col gap-2 sm:flex-row">
                                        <button
                                            type="submit"
                                            disabled={isSavingWaybill}
                                            className="rounded-lg bg-[#144E42] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1a6350] disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {isSavingWaybill ? "Saving..." : "Save Waybill"}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setDeliveryAddress(order.waybill.deliveryAddress);
                                                setWaybillNotes(order.waybill.notes);
                                                setWaybillError("");
                                                setIsEditingWaybill(false);
                                            }}
                                            disabled={isSavingWaybill}
                                            className="rounded-lg border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <dl className="space-y-3 text-sm">
                                    {order.waybill.receiverName && (
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-gray-500">Receiver</dt>
                                            <dd className="text-right font-medium text-black">{order.waybill.receiverName}</dd>
                                        </div>
                                    )}
                                    {order.waybill.receiverPhone && (
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-gray-500">Phone</dt>
                                            <dd className="text-right font-medium text-black">{order.waybill.receiverPhone}</dd>
                                        </div>
                                    )}
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-gray-500">Address</dt>
                                        <dd className="max-w-[65%] break-words text-right font-medium text-black">
                                            {order.waybill.deliveryAddress || "Not provided"}
                                        </dd>
                                    </div>
                                    <div className="flex justify-between gap-4">
                                        <dt className="text-gray-500">Notes</dt>
                                        <dd className="max-w-[65%] break-words text-right font-medium text-black">
                                            {order.waybill.notes || "—"}
                                        </dd>
                                    </div>
                                </dl>
                            )}
                        </section>
                    </section>

                    <section className="lg:col-span-2">
                        <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
                            <h2 className="mb-6 font-parkinsans text-lg font-bold text-black">Track Order</h2>
                            <div className="relative pl-4">
                                <div className="absolute bottom-4 left-[27px] top-2 w-0.5 bg-gray-200" aria-hidden="true" />
                                <ol className="space-y-8">
                                    {order.timeline.map((step, index) => (
                                        <li key={`${step.title}-${index}`} className="relative flex items-start gap-6">
                                            <span className="relative z-10 shrink-0">
                                                {step.status === "completed" ? (
                                                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#144E42] text-white">
                                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true" className="h-4 w-4">
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="m5 12 4 4L19 6" />
                                                        </svg>
                                                    </span>
                                                ) : step.status === "active" ? (
                                                    <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#B8EE7D] bg-white">
                                                        <span className="h-2.5 w-2.5 rounded-full bg-[#B8EE7D]" />
                                                    </span>
                                                ) : (
                                                    <span className="block h-6 w-6 rounded-full bg-gray-200" />
                                                )}
                                            </span>
                                            <div className="flex flex-1 items-start justify-between gap-4 pt-0.5">
                                                <div>
                                                    <h3 className={`text-sm font-bold ${step.status === "pending" ? "text-gray-400" : "text-black"}`}>
                                                        {step.title}
                                                    </h3>
                                                    {step.description && (
                                                        <p className="mt-1 text-sm text-gray-500">{step.description}</p>
                                                    )}
                                                    {step.status === "active" && (
                                                        <span className="mt-1 inline-block rounded bg-green-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-green-700">
                                                            In Progress
                                                        </span>
                                                    )}
                                                </div>
                                                {(step.date || step.time) && (
                                                    <div className="shrink-0 text-right">
                                                        {step.date && <p className="text-xs font-bold text-black">{step.date}</p>}
                                                        {step.time && <p className="text-xs text-gray-500">{step.time}</p>}
                                                    </div>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            {isPaymentModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <button
                        type="button"
                        aria-label="Close payment dialog"
                        className="absolute inset-0"
                        onClick={() => {
                            if (!isPaying) {
                                setIsPaymentModalOpen(false);
                                setPaymentError("");
                            }
                        }}
                        disabled={isPaying}
                    />
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="order-payment-title"
                        className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <h2 id="order-payment-title" className="text-xl font-bold text-black font-parkinsans">
                            Pay for Order
                        </h2>
                        <p className="mt-2 text-sm text-gray-500">
                            Enter your 6-digit transaction PIN to pay for order {order.orderNumber}.
                        </p>

                        <dl className="mt-5 space-y-3 rounded-xl bg-[#E8F5E9] p-4 text-sm">
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-600">Available balance</dt>
                                <dd className="font-semibold text-[#144E42]">
                                    {walletData
                                        ? new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(walletData.balance)
                                        : "Unavailable"}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-600">Order total</dt>
                                <dd className="font-bold text-black">{order.totalAmount}</dd>
                            </div>
                        </dl>

                        {paymentError && <ErrorMessage message={paymentError} className="mt-4" />}

                        <div className="my-6">
                            <PinInput length={6} value={pin} onChange={setPin} inputType="password" />
                        </div>

                        <button
                            type="button"
                            onClick={() => void handlePayOrder()}
                            disabled={pin.length !== 6 || isPaying}
                            className="w-full rounded-lg bg-[#B8EE7D] py-3 font-parkinsans font-bold text-[#144E42] transition-colors hover:bg-[#a3d96b] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isPaying ? "Confirming Payment..." : "Confirm Payment"}
                        </button>
                        <button
                            type="button"
                            disabled={isPaying}
                            onClick={() => {
                                setIsPaymentModalOpen(false);
                                setPaymentError("");
                            }}
                            className="mt-3 w-full rounded-lg border border-gray-200 py-3 font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                    </section>
                </div>
            )}

            {receipt && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <button
                        type="button"
                        aria-label="Close receipt"
                        className="absolute inset-0"
                        onClick={() => setReceipt(null)}
                    />
                    <section
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="order-receipt-title"
                        className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7"
                    >
                        <div className="mb-5 flex items-start justify-between gap-4">
                            <div>
                                <h2 id="order-receipt-title" className="font-parkinsans text-xl font-bold text-black">
                                    Payment Receipt
                                </h2>
                                <p className="mt-1 text-sm text-gray-500">{receipt.receipt_number}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setReceipt(null)}
                                className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-50"
                            >
                                Close
                            </button>
                        </div>

                        <dl className="space-y-3 text-sm">
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Order</dt>
                                <dd className="text-right font-medium text-black">{receipt.order_number}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Order type</dt>
                                <dd className="text-right font-medium text-black">{receipt.trans_type_label}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Material</dt>
                                <dd className="text-right font-medium text-black">{receipt.material_type}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Quantity</dt>
                                <dd className="text-right font-medium text-black">{receipt.quantity.toLocaleString()} kg</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Price per kg</dt>
                                <dd className="text-right font-medium text-black">
                                    {new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(receipt.price_per_kg)}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-4 border-t border-gray-100 pt-3">
                                <dt className="font-semibold text-gray-700">Total paid</dt>
                                <dd className="text-right font-bold text-[#144E42]">{receipt.total_amount_display}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Payment reference</dt>
                                <dd className="max-w-[65%] break-all text-right font-medium text-black">{receipt.payment_reference}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Buyer</dt>
                                <dd className="text-right font-medium text-black">{receipt.buyer.name}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Seller</dt>
                                <dd className="text-right font-medium text-black">
                                    {receipt.seller.business_name || receipt.seller.name}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Pickup location</dt>
                                <dd className="max-w-[65%] break-words text-right font-medium text-black">{receipt.pickup_location}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Ordered</dt>
                                <dd className="text-right font-medium text-black">{formatReceiptDate(receipt.ordered_at)}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Paid</dt>
                                <dd className="text-right font-medium text-black">{formatReceiptDate(receipt.paid_at)}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Ready for pickup</dt>
                                <dd className="text-right font-medium text-black">{formatReceiptDate(receipt.ready_at)}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Completed</dt>
                                <dd className="text-right font-medium text-black">{formatReceiptDate(receipt.completed_at)}</dd>
                            </div>
                        </dl>
                    </section>
                </div>
            )}
        </main>
    );
}
