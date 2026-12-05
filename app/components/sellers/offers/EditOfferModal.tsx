"use client";

import { FormEvent, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import { offersApi, SellerOffer } from "@/lib/api/offers-api";

interface EditOfferModalProps {
    offer: SellerOffer;
    onClose: () => void;
    onUpdated: () => void;
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to update your offer.";
}

export default function EditOfferModal({ offer, onClose, onUpdated }: EditOfferModalProps) {
    const [price, setPrice] = useState(String(offer.offer_price_per_kg));
    const [quantity, setQuantity] = useState(String(offer.offer_quantity));
    const [message, setMessage] = useState(offer.message ?? "");
    const [isSaving, setIsSaving] = useState(false);

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const priceValue = Number(price);
        const quantityValue = Number(quantity);

        if (!Number.isFinite(priceValue) || priceValue <= 0) {
            toast.error("Offer price must be greater than zero.");
            return;
        }
        if (!Number.isInteger(quantityValue) || quantityValue <= 0 || quantityValue > offer.request.qty_needed) {
            toast.error(`Offer quantity must be a whole number between 1 and ${offer.request.qty_needed} kg.`);
            return;
        }

        setIsSaving(true);
        try {
            const response = await offersApi.updateOffer(String(offer.id), {
                offer_price_per_kg: priceValue,
                offer_quantity: quantityValue,
                message: message.trim(),
            });
            if (!response.success) {
                throw new Error(response.message || "Unable to update your offer.");
            }
            toast.success(response.message || "Offer updated successfully.");
            onUpdated();
            onClose();
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-offer-title"
            onClick={() => {
                if (!isSaving) onClose();
            }}
        >
            <section
                className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="mb-5 flex items-center justify-between gap-4">
                    <h2 id="edit-offer-title" className="text-xl font-bold text-[#144E42]">Edit Offer</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isSaving}
                        aria-label="Close edit offer dialog"
                        className="rounded-full p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true" className="h-5 w-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                <p className="mb-5 text-sm text-gray-600">
                    Update your offer for {offer.request.material_type}.
                </p>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label htmlFor="edit-offer-quantity" className="mb-1.5 block text-sm font-semibold text-gray-800">
                            Offer Quantity (kg)
                        </label>
                        <input
                            id="edit-offer-quantity"
                            type="number"
                            min={1}
                            max={offer.request.qty_needed}
                            step={1}
                            required
                            value={quantity}
                            onChange={(event) => setQuantity(event.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                        />
                    </div>
                    <div>
                        <label htmlFor="edit-offer-price" className="mb-1.5 block text-sm font-semibold text-gray-800">
                            Offer Price per kg (₦)
                        </label>
                        <input
                            id="edit-offer-price"
                            type="number"
                            min="0.01"
                            step="any"
                            required
                            value={price}
                            onChange={(event) => setPrice(event.target.value)}
                            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                        />
                    </div>
                    <div>
                        <label htmlFor="edit-offer-message" className="mb-1.5 block text-sm font-semibold text-gray-800">
                            Message
                        </label>
                        <textarea
                            id="edit-offer-message"
                            rows={3}
                            value={message}
                            onChange={(event) => setMessage(event.target.value)}
                            className="w-full resize-y rounded-lg border border-gray-300 px-4 py-2.5 text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                        />
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            disabled={isSaving}
                            onClick={onClose}
                            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSaving}
                            className="rounded-lg bg-[#B8EE7D] px-5 py-2.5 text-sm font-semibold text-[#144E42] hover:bg-[#a3d96b] disabled:opacity-50"
                        >
                            {isSaving ? "Saving..." : "Save Changes"}
                        </button>
                    </div>
                </form>
            </section>
        </div>
    );
}
