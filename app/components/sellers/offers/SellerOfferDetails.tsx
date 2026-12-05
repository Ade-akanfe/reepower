"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import { offersApi } from "@/lib/api/offers-api";
import LoadingDots from "@/app/components/shared/LoadingDots";
import ListingImageGallery from "@/app/components/marketplace/ListingImageGallery";
import CancelOfferModal from "./CancelOfferModal";
import EditOfferModal from "./EditOfferModal";

interface SellerOfferDetailsProps {
    id: string;
    startEditing?: boolean;
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to load offer details.";
}

function formatDate(value: string): string {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function getStatusClass(status: string): string {
    const normalized = status.toLowerCase();
    if (normalized === "accepted") return "bg-green-100 text-green-700";
    if (normalized === "rejected" || normalized === "cancelled") return "bg-red-100 text-red-700";
    return "bg-yellow-100 text-yellow-800";
}

export default function SellerOfferDetails({ id, startEditing = false }: SellerOfferDetailsProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [isEditOpen, setIsEditOpen] = useState(startEditing);
    const [isCancelOpen, setIsCancelOpen] = useState(false);
    const [isCancelling, setIsCancelling] = useState(false);

    const offerQuery = useQuery({
        queryKey: ["sellerOffer", id],
        queryFn: async () => {
            const response = await offersApi.getOffer(id);
            if (!response.success) {
                throw new Error(response.message || "Unable to load offer details.");
            }
            return response.data;
        },
        retry: false,
    });

    const offer = offerQuery.data;
    const errorMessage = offerQuery.error ? getErrorMessage(offerQuery.error) : "";
    const canEdit = offer?.actions?.includes("edit") ?? offer?.status.toLowerCase() === "pending";
    const canCancel = offer?.actions?.includes("cancel") ?? offer?.status.toLowerCase() === "pending";

    const closeEditModal = () => {
        setIsEditOpen(false);
        if (startEditing) router.replace(`/sellers/offers/${encodeURIComponent(id)}`);
    };

    const handleCancel = async () => {
        if (!offer) return;
        setIsCancelling(true);
        try {
            const response = await offersApi.cancelOffer(String(offer.id));
            if (!response.success) {
                throw new Error(response.message || "Unable to cancel this offer.");
            }
            toast.success(response.message || "Offer cancelled successfully.");
            await queryClient.invalidateQueries({ queryKey: ["sellerOffers"] });
            await queryClient.invalidateQueries({ queryKey: ["sellerOffer", id] });
            router.push("/sellers/offers");
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setIsCancelling(false);
            setIsCancelOpen(false);
        }
    };

    if (offerQuery.isLoading) {
        return (
            <main className="container mx-auto flex min-h-96 items-center justify-center px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <LoadingDots text="Loading offer details..." />
            </main>
        );
    }

    if (errorMessage || !offer) {
        return (
            <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <Link href="/sellers/offers" className="mb-6 inline-flex text-sm font-semibold text-[#144E42] hover:underline">
                    ← Back to My Offers
                </Link>
                <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700" role="alert">
                    {errorMessage || "Offer details are unavailable."}
                    <button
                        type="button"
                        onClick={() => void offerQuery.refetch()}
                        className="ml-3 font-semibold underline"
                    >
                        Try again
                    </button>
                </div>
            </main>
        );
    }

    const buyerName = offer.buyer?.business_name || offer.buyer?.name || "—";
    const buyerLocation = offer.buyer?.location || offer.request.location || "—";
    const status = offer.status_label || offer.status;

    return (
        <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
            <Link href="/sellers/offers" className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-[#144E42]">
                <span aria-hidden="true">←</span>
                Back
            </Link>

            <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">Offer on Buy Request</p>
                    <h1 className="mt-1 font-parkinsans text-2xl font-bold text-black sm:text-3xl">
                        Buy Request Offer #{offer.request.listing_id}
                    </h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex max-w-full items-center justify-center whitespace-normal break-words rounded-full px-3 py-2 text-center text-sm font-semibold leading-tight ${getStatusClass(offer.status)}`}>
                        {status}
                    </span>
                    {canEdit && (
                        <button
                            type="button"
                            onClick={() => setIsEditOpen(true)}
                            className="rounded-lg bg-[#B8EE7D] px-5 py-2.5 text-sm font-semibold text-[#144E42] hover:bg-[#a3d96b]"
                        >
                            Edit Offer
                        </button>
                    )}
                    {canCancel && (
                        <button
                            type="button"
                            onClick={() => setIsCancelOpen(true)}
                            className="rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50"
                        >
                            Cancel Offer
                        </button>
                    )}
                </div>
            </header>

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.1fr)]">
                <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                    <ListingImageGallery
                        listingId={offer.request.listing_id}
                        images={offer.request.images}
                        primaryImage={offer.request.image}
                        alt={offer.request.material_type}
                    />
                    <div className="mt-4">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <h2 className="font-parkinsans text-lg font-bold text-black">
                                    {offer.request.material_type}
                                </h2>
                                <p className="mt-1 text-sm font-semibold text-gray-700">
                                    {offer.request.qty_needed.toLocaleString()} kg needed
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-gray-500">Buyer&apos;s price range</p>
                                <p className="mt-1 text-sm font-bold text-black">{offer.request.price_display}</p>
                            </div>
                        </div>

                        <dl className="mt-5 space-y-3 border-t border-gray-100 pt-4 text-sm">
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Buyer</dt>
                                <dd className="text-right font-medium text-black">{buyerName}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Buyer&apos;s location</dt>
                                <dd className="text-right font-medium text-black">{buyerLocation}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Submitted</dt>
                                <dd className="text-right font-medium text-black">{formatDate(offer.submitted_at)}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-500">Request note</dt>
                                <dd className="max-w-[65%] text-right font-medium text-black">
                                    {offer.request.description || "—"}
                                </dd>
                            </div>
                        </dl>
                        {offer.status.toLowerCase() === "pending" && (
                            <p className="mt-5 rounded-lg bg-green-50 p-4 text-sm leading-6 text-green-900">
                                <strong>Note:</strong> Your offer is waiting for the buyer&apos;s response. You can edit or cancel it while it is pending.
                            </p>
                        )}
                    </div>
                </section>

                <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
                    <h2 className="mb-5 font-parkinsans text-xl font-bold text-black">My Offer Details</h2>
                    <dl className="divide-y divide-gray-100">
                        <div className="flex justify-between gap-4 py-4">
                            <dt className="text-sm text-gray-600">Offer Quantity</dt>
                            <dd className="text-right text-sm font-semibold text-black">
                                {offer.offer_quantity.toLocaleString()} kg
                            </dd>
                        </div>
                        <div className="flex justify-between gap-4 py-4">
                            <dt className="text-sm text-gray-600">My Offer Price per kg</dt>
                            <dd className="text-right text-sm font-semibold text-black">{offer.my_offer_price_display}</dd>
                        </div>
                        <div className="flex justify-between gap-4 py-4">
                            <dt className="text-sm text-gray-600">Total Amount</dt>
                            <dd className="text-right text-sm font-semibold text-black">{offer.total_amount_display}</dd>
                        </div>
                        <div className="flex justify-between gap-4 py-4">
                            <dt className="text-sm text-gray-600">Description</dt>
                            <dd className="max-w-[65%] text-right text-sm text-black">{offer.message || "—"}</dd>
                        </div>
                        <div className="flex justify-between gap-4 py-4">
                            <dt className="text-sm text-gray-600">Last updated</dt>
                            <dd className="text-right text-sm text-black">{formatDate(offer.updated_at)}</dd>
                        </div>
                    </dl>
                    {offer.order && (
                        <Link
                            href={`/sellers/orders/${encodeURIComponent(offer.order.order_number)}`}
                            className="mt-5 inline-flex rounded-lg bg-[#B8EE7D] px-5 py-3 text-sm font-semibold text-[#144E42] hover:bg-[#a3d96b]"
                        >
                            View Order {offer.order.order_number}
                        </Link>
                    )}
                </section>
            </div>

            {isEditOpen && canEdit && (
                <EditOfferModal
                    offer={offer}
                    onClose={closeEditModal}
                    onUpdated={() => {
                        void queryClient.invalidateQueries({ queryKey: ["sellerOffer", id] });
                        void queryClient.invalidateQueries({ queryKey: ["sellerOffers"] });
                    }}
                />
            )}
            <CancelOfferModal
                isOpen={isCancelOpen}
                isLoading={isCancelling}
                onClose={() => setIsCancelOpen(false)}
                onConfirm={handleCancel}
            />
        </main>
    );
}
