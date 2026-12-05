"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import { SellerInventoryItem } from "@/lib/api/sellers-api";
import { MarketplaceListing } from "@/lib/api/marketplace-api";
import { offersApi } from "@/lib/api/offers-api";
import ListingImageGallery from "@/app/components/marketplace/ListingImageGallery";
import { getListingImage } from "./listing-utils";

type OfferListing = SellerInventoryItem | MarketplaceListing;

interface SubmitOfferModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmitted?: () => void;
    listing: OfferListing | null;
}

type ModalStep = "form" | "confirm" | "loading" | "success";

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to submit your offer.";
}

function getListingPrice(listing: OfferListing): string {
    if (listing.price_display && listing.price_display !== "string") return listing.price_display;
    return `₦${Number(listing.min_price_per_kg).toLocaleString()} - ₦${Number(listing.max_price_per_kg).toLocaleString()}/kg`;
}

function getOfferQuantityLimit(listing: OfferListing): number {
    return "quantity" in listing ? listing.quantity : listing.quantity_available;
}

export default function SubmitOfferModal({ isOpen, onClose, onSubmitted, listing }: SubmitOfferModalProps) {
    const [step, setStep] = useState<ModalStep>("form");
    const [offerQuantity, setOfferQuantity] = useState("");
    const [offerPrice, setOfferPrice] = useState("");
    const [message, setMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    useEffect(() => {
        if (!isOpen) return;
        setStep("form");
        setOfferQuantity("");
        setOfferPrice("");
        setMessage("");
        setSuccessMessage("");
    }, [isOpen, listing?.id]);

    if (!isOpen || !listing) return null;

    const offerQuantityLimit = getOfferQuantityLimit(listing);
    const quantityDescription = "type" in listing && listing.type === "BUY"
        ? "requested by buyer"
        : "available";

    const handleClose = () => {
        if (step === "loading") return;
        setStep("form");
        setOfferQuantity("");
        setOfferPrice("");
        setMessage("");
        setSuccessMessage("");
        onClose();
    };

    const handleReview = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const quantity = Number(offerQuantity);
        const price = Number(offerPrice);
        if (!Number.isInteger(quantity) || quantity <= 0 || quantity > offerQuantityLimit) {
            toast.error(`Offer quantity must be a whole number between 1 and ${offerQuantityLimit} kg.`);
            return;
        }
        if (!Number.isFinite(price) || price <= 0) {
            toast.error("Offer price must be greater than zero.");
            return;
        }
        setStep("confirm");
    };

    const handleConfirm = async () => {
        const listingId = Number(listing.id);
        if (!Number.isSafeInteger(listingId)) {
            toast.error("This listing has an invalid ID and cannot receive offers.");
            return;
        }

        setStep("loading");
        try {
            const response = await offersApi.createOffer({
                listing_id: listingId,
                offer_price_per_kg: Number(offerPrice),
                offer_quantity: Number(offerQuantity),
                message: message.trim(),
            });
            if (!response.success) {
                throw new Error(response.message || "Unable to submit your offer.");
            }
            setSuccessMessage(response.message || `Your offer for ${listing.material_type} was submitted.`);
            setStep("success");
            onSubmitted?.();
            toast.success(response.message || "Offer submitted successfully.");
        } catch (error) {
            toast.error(getErrorMessage(error));
            setStep("confirm");
        }
    };

    const listingImage = getListingImage(listing);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-offer-title"
            onClick={handleClose}
        >
            <div
                className="modal-scrollbar relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white px-6 py-8 shadow-xl sm:px-12"
                onClick={(event) => event.stopPropagation()}
            >
                {step !== "loading" && (
                    <button
                        type="button"
                        onClick={handleClose}
                        aria-label="Close offer dialog"
                        className="absolute right-4 top-4 z-10 text-gray-400 hover:text-gray-600"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                )}

                {step === "form" && (
                    <>
                        <h2 id="submit-offer-title" className="mb-6 text-center text-xl font-bold text-black font-parkinsans">
                            Make an Offer
                        </h2>
                        <div className="mb-4">
                            <ListingImageGallery
                                listingId={listing.id}
                                images={listing.images}
                                primaryImage={listing.primary_image}
                                alt={listing.material_type}
                            />
                        </div>
                        <div className="mb-6">
                            <div className="mb-2 flex items-start justify-between gap-4">
                                <div>
                                    <h3 className="text-base font-bold text-black font-parkinsans">{listing.material_type}</h3>
                                    <p className="text-sm text-gray-600 font-parkinsans">
                                        {Number(offerQuantityLimit).toLocaleString()} kg {quantityDescription}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="mb-1 text-xs text-gray-600 font-parkinsans">{listing.location}</p>
                                    <p className="text-base font-bold text-black font-parkinsans">{getListingPrice(listing)}</p>
                                </div>
                            </div>
                            {listing.description && <p className="text-sm text-gray-600">{listing.description}</p>}
                            <p className="mt-2 text-xs text-gray-400">{listing.listing_code}</p>
                        </div>

                        <form onSubmit={handleReview} className="mb-5 space-y-4">
                            <div>
                                <label htmlFor="offer-quantity" className="mb-2 block text-sm font-semibold text-black font-parkinsans">
                                    Offer Quantity (kg)
                                </label>
                                <input
                                    id="offer-quantity"
                                    type="number"
                                    min="1"
                                    max={offerQuantityLimit}
                                    step="1"
                                    value={offerQuantity}
                                    onChange={(event) => setOfferQuantity(event.target.value)}
                                    required
                                    placeholder="e.g. 500"
                                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#144E42]"
                                />
                                <p className="mt-1 text-xs text-gray-500">
                                    Maximum offer quantity: {Number(offerQuantityLimit).toLocaleString()} kg.
                                </p>
                            </div>
                            <div>
                                <label htmlFor="offer-price" className="mb-2 block text-sm font-semibold text-black font-parkinsans">
                                    Offer Price per kg (₦)
                                </label>
                                <input
                                    id="offer-price"
                                    type="number"
                                    min="0.01"
                                    step="any"
                                    value={offerPrice}
                                    onChange={(event) => setOfferPrice(event.target.value)}
                                    required
                                    placeholder="e.g. 1,200"
                                    className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#144E42]"
                                />
                            </div>
                            <div>
                                <label htmlFor="offer-message" className="mb-2 block text-sm font-semibold text-black font-parkinsans">
                                    Message (optional)
                                </label>
                                <textarea
                                    id="offer-message"
                                    rows={3}
                                    value={message}
                                    onChange={(event) => setMessage(event.target.value)}
                                    placeholder="Add a message about your offer."
                                    className="w-full resize-y rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#144E42]"
                                />
                            </div>
                            <button
                                type="submit"
                                className="w-full rounded-lg bg-[#B8EE7D] px-6 py-3 font-semibold text-[#164E43] transition-colors hover:bg-[#a8de6d]"
                            >
                                Review Offer
                            </button>
                        </form>
                    </>
                )}

                {step === "confirm" && (
                    <>
                        <h2 id="submit-offer-title" className="mb-6 text-center text-xl font-bold text-black font-parkinsans">
                            Confirm Offer
                        </h2>
                        <div className="mb-6 flex items-start justify-between gap-4 border-b border-gray-200 pb-4">
                            <div>
                                <h3 className="text-base font-bold text-black font-parkinsans">{listing.material_type}</h3>
                                <p className="text-sm text-gray-600">{listing.location}</p>
                                <p className="mt-1 text-sm text-gray-600">
                                    {Number(offerQuantityLimit).toLocaleString()} kg {quantityDescription}
                                </p>
                            </div>
                            {listingImage && (
                                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                                    <Image src={listingImage} alt={listing.material_type} fill unoptimized className="object-cover" />
                                </div>
                            )}
                        </div>
                        <dl className="mb-6 space-y-4">
                            <div className="flex justify-between gap-4">
                                <dt className="text-sm text-gray-600">Offer quantity</dt>
                                <dd className="text-sm font-semibold text-black">{Number(offerQuantity).toLocaleString()} kg</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-sm text-gray-600">Offer price per kg</dt>
                                <dd className="text-sm font-semibold text-black">₦{Number(offerPrice).toLocaleString()}</dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-sm text-gray-600">Message</dt>
                                <dd className="max-w-[65%] text-right text-sm text-black">{message.trim() || "No message"}</dd>
                            </div>
                        </dl>
                        <div className="space-y-3">
                            <button
                                type="button"
                                onClick={handleConfirm}
                                className="w-full rounded-lg bg-[#B8EE7D] px-6 py-3 font-semibold text-black transition-colors hover:bg-[#a8de6d]"
                            >
                                Confirm and Submit Offer
                            </button>
                            <button
                                type="button"
                                onClick={() => setStep("form")}
                                className="w-full rounded-lg border-2 border-gray-300 bg-white px-6 py-3 font-semibold text-black transition-colors hover:bg-gray-50"
                            >
                                Edit Offer
                            </button>
                        </div>
                    </>
                )}

                {step === "loading" && (
                    <div className="flex min-h-[300px] flex-col items-center justify-center">
                        <div className="mb-4 flex gap-2">
                            {[0, 150, 300].map((delay) => (
                                <div key={delay} className="h-3 w-3 animate-bounce rounded-full bg-[#144E42]" style={{ animationDelay: `${delay}ms` }} />
                            ))}
                        </div>
                        <p className="text-gray-600 font-parkinsans">Submitting your offer...</p>
                    </div>
                )}

                {step === "success" && (
                    <div className="flex flex-col items-center justify-center py-12 text-center">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-8 w-8 text-green-600">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                            </svg>
                        </div>
                        <h3 className="mb-2 text-xl font-bold text-black font-parkinsans">Offer Submitted Successfully</h3>
                        <p className="mb-6 text-gray-600 font-parkinsans">{successMessage}</p>
                        <button
                            type="button"
                            onClick={handleClose}
                            className="rounded-lg bg-[#144E42] px-8 py-3 font-semibold text-white transition-colors hover:bg-[#1a6350]"
                        >
                            OK
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
