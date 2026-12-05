"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api-client";
import { ordersApi } from "@/lib/api/orders-api";
import { MarketplaceListing } from "@/lib/api/marketplace-api";
import { useWallet } from "@/app/context/WalletContext";
import ListingImageGallery from "./ListingImageGallery";
import PinInput from "@/app/components/shared/PinInput";

interface WaybillDetails {
    receiver_name: string;
    receiver_phone: string;
    delivery_address: string;
    notes: string;
}

type CheckoutStep = "listing" | "waybill" | "pin" | "success";

interface BuyListingDetailsModalProps {
    listing: MarketplaceListing | null;
    onClose: () => void;
}

function formatPrice(value: number): string {
    return `₦${Number(value).toLocaleString()}`;
}

function formatCurrency(value: number): string {
    return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 2,
    }).format(value);
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to place this order. Please try again.";
}

export default function BuyListingDetailsModal({ listing, onClose }: BuyListingDetailsModalProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const { walletData, walletState, walletError, needsPinSetup, storedPhone, loadWalletByPhone, retryWalletLoad } = useWallet();
    const userQuery = useCurrentUser(listing !== null);
    const listingId = listing?.id ?? null;
    const [quantity, setQuantity] = useState("1");
    const [step, setStep] = useState<CheckoutStep>("listing");
    const [waybill, setWaybill] = useState<WaybillDetails>({
        receiver_name: "",
        receiver_phone: "",
        delivery_address: "",
        notes: "",
    });
    const [orderNote, setOrderNote] = useState("");
    const [pin, setPin] = useState("");
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [orderNumber, setOrderNumber] = useState("");

    useEffect(() => {
        setQuantity("1");
        setStep("listing");
        setWaybill({
            receiver_name: "",
            receiver_phone: "",
            delivery_address: "",
            notes: "",
        });
        setOrderNote("");
        setPin("");
        setError("");
        setIsSubmitting(false);
        setOrderNumber("");
    }, [listingId]);

    useEffect(() => {
        if (listingId === null || !userQuery.data?.user) return;

        const user = userQuery.data.user;
        const profileAddress = user.address?.trim()
            || [user.lga, user.state].filter(Boolean).join(", ");
        setWaybill((current) => ({
            receiver_name: current.receiver_name || user.name?.trim() || user.business_name?.trim() || "",
            receiver_phone: current.receiver_phone || user.phone?.trim() || "",
            delivery_address: current.delivery_address || profileAddress,
            notes: current.notes,
        }));
    }, [listingId, userQuery.data?.user]);

    if (!listing) return null;

    const selectedQuantity = Number(quantity);
    const isQuantityValid = Number.isInteger(selectedQuantity)
        && selectedQuantity > 0
        && selectedQuantity <= listing.quantity;

    const updateWaybill = (field: keyof WaybillDetails, value: string) => {
        setWaybill((current) => ({ ...current, [field]: value }));
    };

    const continueToWaybill = () => {
        setError("");
        if (!isQuantityValid) {
            setError(`Enter a whole number between 1 and ${listing.quantity.toLocaleString()} kg.`);
            return;
        }
        setStep("waybill");
    };

    const confirmWaybill = () => {
        setError("");
        if (
            !waybill.receiver_name.trim()
            || !waybill.receiver_phone.trim()
            || !waybill.delivery_address.trim()
        ) {
            setError("Enter the receiver's name, phone number, and delivery address to continue.");
            return;
        }
        if (walletState === "loading") {
            setError("Your wallet is still loading. Please wait and try again.");
            return;
        }
        if (walletState === "error") {
            setError(walletError || "Your wallet could not be checked. Please try again.");
            return;
        }
        if (walletState !== "active" || !walletData) {
            setError("You need an active wallet before you can place this order.");
            return;
        }
        if (needsPinSetup) {
            setError("Complete your wallet PIN setup before placing an order.");
            return;
        }
        if (!Number.isFinite(walletData.balance) || walletData.balance < 0) {
            setError("Your wallet balance is unavailable. Please open your wallet and try again.");
            return;
        }
        setStep("pin");
    };

    const placeOrder = async () => {
        if (pin.length !== 6) {
            setError("Enter your 6-digit transaction PIN.");
            return;
        }

        setIsSubmitting(true);
        setError("");
        try {
            const response = await ordersApi.createDirectOrder({
                trans_type: "DIRECT",
                listing_id: listing.id,
                quantity: selectedQuantity,
                pin,
                note: orderNote.trim(),
                waybill: {
                    receiver_name: waybill.receiver_name.trim(),
                    receiver_phone: waybill.receiver_phone.trim(),
                    delivery_address: waybill.delivery_address.trim(),
                    notes: waybill.notes.trim(),
                },
            });

            setOrderNumber(
                (response.data?.order_number ?? response.data?.order?.order_number ?? response.order_number)?.trim() ?? "",
            );
            setPin("");
            setStep("success");
            void queryClient.invalidateQueries({ queryKey: ["orders"] });
            void queryClient.invalidateQueries({ queryKey: ["buyerDashboard"] });
            void queryClient.invalidateQueries({ queryKey: ["marketplaceListings"] });
            if (storedPhone) void loadWalletByPhone(storedPhone);
        } catch (submitError) {
            setError(getErrorMessage(submitError));
            setPin("");
        } finally {
            setIsSubmitting(false);
        }
    };

    const goToOrder = () => {
        if (!orderNumber) return;
        onClose();
        router.push(`/buyers/orders/track-order/${encodeURIComponent(orderNumber)}`);
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="marketplace-buy-detail-title"
            onClick={() => {
                if (!isSubmitting) onClose();
            }}
        >
            <section
                className="relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSubmitting}
                    aria-label="Close listing details"
                    className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white p-0 text-gray-600 shadow hover:bg-gray-100 disabled:opacity-50"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true" className="h-5 w-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 6l12 12M18 6 6 18" />
                    </svg>
                </button>

                <div className="modal-dialog-content modal-scrollbar m-1 rounded-xl p-5 sm:p-8">
                <div className="grid gap-6 md:grid-cols-2">
                    <div className="min-w-0">
                        <ListingImageGallery
                            listingId={listing.id}
                            images={listing.images}
                            primaryImage={listing.primary_image}
                            alt={listing.material_type}
                        />
                    </div>

                    <div className="flex min-w-0 flex-col">
                        <span className="mb-2 w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">
                            {listing.type_label}
                        </span>
                        <h2 id="marketplace-buy-detail-title" className="text-2xl font-bold text-[#144E42]">
                            {listing.material_type}
                        </h2>
                        <p className="mt-2 text-sm text-gray-600">{listing.location}</p>
                        <p className="mt-4 text-2xl font-bold text-[#144E42]">
                            {listing.price_display || `${formatPrice(listing.min_price_per_kg)} - ${formatPrice(listing.max_price_per_kg)}/kg`}
                        </p>
                        <p className="mt-1 text-sm text-gray-600">
                            {Number(listing.quantity).toLocaleString()} kg available
                        </p>
                    </div>
                </div>

                {listing.description && (
                    <div className="mt-6 border-t border-gray-100 pt-5">
                        <h3 className="mb-2 font-semibold text-black">Description</h3>
                        <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">{listing.description}</p>
                    </div>
                )}

                <div className="mt-6 border-t border-gray-100 pt-5">
                    {step === "listing" && (
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
                            <label className="w-full max-w-md text-sm font-medium text-gray-700">
                                Quantity to buy (kg)
                                <input
                                    type="number"
                                    min={1}
                                    max={listing.quantity}
                                    step={1}
                                    value={quantity}
                                    onChange={(event) => setQuantity(event.target.value)}
                                    aria-label="Quantity to buy in kilograms"
                                    className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-3 text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                />
                            </label>
                            <button
                                type="button"
                                onClick={continueToWaybill}
                                className="w-fit rounded-lg bg-[#B8EE7D] px-5 py-3 font-semibold text-[#144E42] hover:bg-[#a3d96b]"
                            >
                                Buy Now
                            </button>
                        </div>
                    )}

                    {step === "waybill" && (
                        <div>
                            <div className="mb-4 flex items-center justify-between gap-3">
                                <div>
                                    <h3 className="font-parkinsans text-lg font-bold text-[#144E42]">Waybill details</h3>
                                    <p className="mt-1 text-sm text-gray-600">
                                        Confirm where this {selectedQuantity.toLocaleString()} kg order should be delivered.
                                    </p>
                                </div>
                                {userQuery.isFetching && <span className="text-xs text-gray-500">Loading your profile...</span>}
                            </div>
                            {userQuery.isError && (
                                <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800" role="status">
                                    We could not preload your profile details. Enter the receiver information below.
                                </p>
                            )}
                            <div className="mb-4 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700" role="status">
                                {walletState === "loading" && "Checking your wallet..."}
                                {walletState === "error" && (
                                    <span className="flex flex-wrap items-center justify-between gap-2">
                                        <span>{walletError || "Unable to check your wallet."}</span>
                                        <button type="button" onClick={() => void retryWalletLoad()} className="font-semibold text-[#144E42] underline">
                                            Retry
                                        </button>
                                    </span>
                                )}
                                {walletState === "no-wallet" && (
                                    <span className="flex flex-wrap items-center justify-between gap-2">
                                        <span>You need a wallet to pay for this order.</span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                onClose();
                                                router.push("/buyers/wallet");
                                            }}
                                            className="font-semibold text-[#144E42] underline"
                                        >
                                            Create wallet
                                        </button>
                                    </span>
                                )}
                                {walletState === "active" && walletData && (
                                    <span>Available wallet balance: <strong>{formatCurrency(walletData.balance)}</strong></span>
                                )}
                                {walletState === "active" && needsPinSetup && (
                                    <span className="block text-amber-800">Finish wallet PIN setup before purchasing.</span>
                                )}
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="text-sm font-medium text-gray-700">
                                    Receiver name
                                    <input
                                        type="text"
                                        autoComplete="name"
                                        value={waybill.receiver_name}
                                        onChange={(event) => updateWaybill("receiver_name", event.target.value)}
                                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                    />
                                </label>
                                <label className="text-sm font-medium text-gray-700">
                                    Receiver phone
                                    <input
                                        type="tel"
                                        autoComplete="tel"
                                        value={waybill.receiver_phone}
                                        onChange={(event) => updateWaybill("receiver_phone", event.target.value)}
                                        className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                    />
                                </label>
                                <label className="text-sm font-medium text-gray-700 sm:col-span-2">
                                    Delivery address
                                    <textarea
                                        rows={2}
                                        autoComplete="street-address"
                                        value={waybill.delivery_address}
                                        onChange={(event) => updateWaybill("delivery_address", event.target.value)}
                                        className="mt-1 w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                    />
                                </label>
                                <label className="text-sm font-medium text-gray-700 sm:col-span-2">
                                    Delivery notes
                                    <textarea
                                        rows={2}
                                        value={waybill.notes}
                                        onChange={(event) => updateWaybill("notes", event.target.value)}
                                        placeholder="Optional instructions for the delivery"
                                        className="mt-1 w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                    />
                                </label>
                                <label className="text-sm font-medium text-gray-700 sm:col-span-2">
                                    Order note
                                    <textarea
                                        rows={2}
                                        value={orderNote}
                                        onChange={(event) => setOrderNote(event.target.value)}
                                        placeholder="Optional note for the seller"
                                        className="mt-1 w-full resize-y rounded-lg border border-gray-300 px-3 py-2.5 text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                    />
                                </label>
                            </div>
                            <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setError("");
                                        setStep("listing");
                                    }}
                                    className="rounded-lg border border-gray-200 px-4 py-3 font-medium text-gray-600 hover:bg-gray-50"
                                >
                                    Back
                                </button>
                                <button
                                    type="button"
                                    onClick={confirmWaybill}
                                    className="rounded-lg bg-[#B8EE7D] px-5 py-3 font-semibold text-[#144E42] hover:bg-[#a3d96b]"
                                >
                                    Confirm details
                                </button>
                            </div>
                        </div>
                    )}

                    {step === "pin" && (
                        <div className="mx-auto max-w-xl">
                            <h3 className="text-center font-parkinsans text-xl font-bold text-[#144E42]">Confirm and pay</h3>
                            <dl className="my-5 space-y-3 rounded-xl bg-gray-50 p-4 text-sm">
                                <div className="flex justify-between gap-4">
                                    <dt className="text-gray-500">Quantity</dt>
                                    <dd className="font-semibold text-black">{selectedQuantity.toLocaleString()} kg</dd>
                                </div>
                                <div className="flex justify-between gap-4">
                                    <dt className="text-gray-500">Available balance</dt>
                                    <dd className="font-semibold text-black">{walletData ? formatCurrency(walletData.balance) : "Unavailable"}</dd>
                                </div>
                                <div>
                                    <dt className="text-gray-500">Receiver</dt>
                                    <dd className="mt-1 font-semibold text-black">{waybill.receiver_name} · {waybill.receiver_phone}</dd>
                                </div>
                                <div>
                                    <dt className="text-gray-500">Delivery address</dt>
                                    <dd className="mt-1 font-semibold text-black">{waybill.delivery_address}</dd>
                                </div>
                            </dl>
                            <p className="mb-4 text-center text-sm text-gray-600">
                                Enter your 6-digit transaction PIN to place this order and pay from your wallet.
                            </p>
                            <div className="mb-5 overflow-x-auto py-1">
                                <PinInput length={6} value={pin} onChange={setPin} inputType="password" />
                            </div>
                            <div className="flex flex-col-reverse gap-3 sm:flex-row">
                                <button
                                    type="button"
                                    disabled={isSubmitting}
                                    onClick={() => {
                                        setPin("");
                                        setError("");
                                        setStep("waybill");
                                    }}
                                    className="flex-1 rounded-lg border border-gray-200 px-4 py-3 font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Back
                                </button>
                                <button
                                    type="button"
                                    disabled={pin.length !== 6 || isSubmitting}
                                    onClick={() => void placeOrder()}
                                    className="flex-1 rounded-lg bg-[#B8EE7D] px-5 py-3 font-semibold text-[#144E42] hover:bg-[#a3d96b] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isSubmitting ? "Placing order..." : "Confirm PIN and Pay"}
                                </button>
                            </div>
                        </div>
                    )}

                    {step === "success" && (
                        <div className="py-6 text-center">
                            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700" aria-hidden="true">
                                ✓
                            </div>
                            <h3 className="mt-4 font-parkinsans text-xl font-bold text-[#144E42]">Order placed successfully</h3>
                            <p className="mt-2 text-sm text-gray-600">
                                {orderNumber ? `Your order number is ${orderNumber}.` : "Your payment was confirmed and the order was created."}
                            </p>
                            <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                                {orderNumber && (
                                    <button
                                        type="button"
                                        onClick={goToOrder}
                                        className="rounded-lg bg-[#144E42] px-5 py-3 font-semibold text-white hover:bg-[#0f3b32]"
                                    >
                                        View order
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="rounded-lg border border-gray-200 px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    )}

                    {error && step !== "success" && (
                        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
                            {error}
                        </p>
                    )}
                </div>
                </div>
            </section>
        </div>
    );
}
