"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import { SellerInventoryItem, sellersApi } from "@/lib/api/sellers-api";

interface InventoryListingActionsProps {
    listing: SellerInventoryItem;
    onChanged: (change: "updated" | "deleted") => void;
}

interface ListingFormData {
    material_type: string;
    quantity_available: string;
    min_price_per_kg: string;
    max_price_per_kg: string;
    location: string;
    description: string;
    images: File[];
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to update inventory listing.";
}

export default function InventoryListingActions({ listing, onChanged }: InventoryListingActionsProps) {
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [imagesToDelete, setImagesToDelete] = useState<string[]>([]);
    const [editingListing, setEditingListing] = useState(listing);
    const [formData, setFormData] = useState<ListingFormData>({
        material_type: "",
        quantity_available: "",
        min_price_per_kg: "",
        max_price_per_kg: "",
        location: "",
        description: "",
        images: [],
    });
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);

    const imagePreviews = useMemo(
        () => formData.images.map((image) => URL.createObjectURL(image)),
        [formData.images],
    );

    useEffect(() => {
        return () => imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    }, [imagePreviews]);

    useEffect(() => {
        if (!isMenuOpen) return;
        const handlePointerDown = (event: PointerEvent) => {
            const target = event.target;
            if (
                target instanceof Node
                && !menuRef.current?.contains(target)
                && !menuButtonRef.current?.contains(target)
            ) {
                setIsMenuOpen(false);
            }
        };
        const closeOnScroll = () => setIsMenuOpen(false);
        document.addEventListener("pointerdown", handlePointerDown);
        window.addEventListener("scroll", closeOnScroll, true);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            window.removeEventListener("scroll", closeOnScroll, true);
        };
    }, [isMenuOpen]);

    const handleChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = event.target;
        setFormData((previous) => ({ ...previous, [name]: value }));
    };

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedImages = Array.from(event.target.files ?? []);
        if (selectedImages.length) {
            setFormData((previous) => ({ ...previous, images: [...previous.images, ...selectedImages] }));
        }
        event.target.value = "";
    };

    const handleOpenEdit = () => {
        setIsMenuOpen(false);
        setIsEditOpen(true);
        setEditingListing(listing);
        setFormData({
            material_type: listing.material_type,
            quantity_available: String(listing.quantity_available),
            min_price_per_kg: String(listing.min_price_per_kg),
            max_price_per_kg: String(listing.max_price_per_kg),
            location: listing.location,
            description: listing.description || "",
            images: [],
        });
        setImagesToDelete([]);
    };

    const handleUpdate = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const minPrice = Number(formData.min_price_per_kg);
        const maxPrice = Number(formData.max_price_per_kg);
        const quantity = Number(formData.quantity_available);
        if (maxPrice < minPrice) {
            toast.error("Maximum price must be greater than or equal to minimum price.");
            return;
        }
        if (!Number.isInteger(quantity) || quantity < 0) {
            toast.error("Quantity available must be a whole number of 0 or more.");
            return;
        }

        const payload = new FormData();
        payload.append("material_type", formData.material_type);
        payload.append("quantity_available", String(quantity));
        payload.append("min_price_per_kg", String(minPrice));
        payload.append("max_price_per_kg", String(maxPrice));
        payload.append("location", formData.location);
        payload.append("description", formData.description);
        payload.append("images_to_delete", imagesToDelete.join(","));
        formData.images.forEach((image) => payload.append("images", image));

        setIsSaving(true);
        try {
            const response = await sellersApi.updateInventoryListing(listing.id, payload);
            if (response.success === false) {
                throw new Error(response.message || "Unable to update inventory listing.");
            }
            toast.success(response.message || "Inventory listing updated successfully.");
            setIsEditOpen(false);
            onChanged("updated");
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async () => {
        setIsDeleting(true);
        try {
            const response = await sellersApi.deleteInventoryListing(listing.id);
            if (response?.success === false) {
                throw new Error(response.message || "Unable to delete inventory listing.");
            }
            toast.success(response?.message || "Inventory listing deleted successfully.");
            setIsDeleteOpen(false);
            onChanged("deleted");
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setIsDeleting(false);
        }
    };

    const toggleImageForDeletion = (imageId: string) => {
        setImagesToDelete((previous) => previous.includes(imageId)
            ? previous.filter((id) => id !== imageId)
            : [...previous, imageId]);
    };

    const handleMenuToggle = () => {
        if (isMenuOpen) {
            setIsMenuOpen(false);
            return;
        }

        const buttonRect = menuButtonRef.current?.getBoundingClientRect();
        if (!buttonRect) return;

        const menuWidth = 176;
        const menuHeight = 92;
        const top = buttonRect.bottom + menuHeight + 4 <= window.innerHeight
            ? buttonRect.bottom + 4
            : buttonRect.top - menuHeight - 4;
        const left = Math.max(8, Math.min(buttonRect.right - menuWidth, window.innerWidth - menuWidth - 8));
        setMenuPosition({ top, left });
        setIsMenuOpen(true);
    };

    return (
        <>
            <div className="relative">
                <button
                    ref={menuButtonRef}
                    type="button"
                    aria-label={`Actions for ${listing.material_type}`}
                    aria-expanded={isMenuOpen}
                    onClick={handleMenuToggle}
                    className="rounded p-1.5 transition-colors hover:bg-gray-100"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5 text-gray-600">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 12.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 18.75a.75.75 0 110-1.5.75.75 0 010 1.5z" />
                    </svg>
                </button>
                {isMenuOpen && menuPosition && createPortal(
                    <div
                        ref={menuRef}
                        style={{ top: menuPosition.top, left: menuPosition.left }}
                        onClick={(event) => event.stopPropagation()}
                        className="fixed z-[70] w-44 rounded-lg border border-gray-100 bg-white py-1 shadow-lg"
                    >
                        <button
                            type="button"
                            onClick={() => void handleOpenEdit()}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zM16.862 4.487L19.5 7.125" />
                            </svg>
                            Update listing
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setIsMenuOpen(false);
                                setIsDeleteOpen(true);
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 7.5h12m-10.5 0v12h9v-12m-6 3v6m3-6v6M9 7.5V4.875A.375.375 0 019.375 4.5h5.25a.375.375 0 01.375.375V7.5" />
                            </svg>
                            Delete listing
                        </button>
                    </div>,
                    document.body,
                )}
            </div>

            {isEditOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby={`edit-listing-${listing.id}`}>
                    <div dir="ltr" className="modal-scrollbar max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-7">
                        <div className="mb-5 flex items-center justify-between gap-4">
                            <h2 id={`edit-listing-${listing.id}`} className="text-xl font-bold text-[#144E42]">Update Inventory Listing</h2>
                            <button type="button" onClick={() => setIsEditOpen(false)} aria-label="Close update form" className="rounded p-2 text-gray-500 hover:bg-gray-100">✕</button>
                        </div>
                        <form onSubmit={handleUpdate} className="space-y-4">
                            <div>
                                <label htmlFor={`material-${listing.id}`} className="mb-1 block text-sm font-medium text-left text-gray-700">Material Type *</label>
                                <input id={`material-${listing.id}`} name="material_type" value={formData.material_type} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-black" />
                            </div>
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor={`quantity-${listing.id}`} className="mb-1 block text-sm font-medium text-left text-gray-700">Quantity Available (kg) *</label>
                                    <input id={`quantity-${listing.id}`} name="quantity_available" type="number" min="0" step="1" value={formData.quantity_available} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-black" />
                                </div>
                                <div>
                                    <label htmlFor={`min-price-${listing.id}`} className="mb-1 block text-sm font-medium text-left text-gray-700">Min Price per kg *</label>
                                    <input id={`min-price-${listing.id}`} name="min_price_per_kg" type="number" min="0" step="any" value={formData.min_price_per_kg} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-black" />
                                </div>
                                <div>
                                    <label htmlFor={`max-price-${listing.id}`} className="mb-1 block text-sm text-left font-medium text-gray-700">Max Price per kg *</label>
                                    <input id={`max-price-${listing.id}`} name="max_price_per_kg" type="number" min={formData.min_price_per_kg || "0"} step="any" value={formData.max_price_per_kg} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-black" />
                                </div>
                                <div>
                                    <label htmlFor={`location-${listing.id}`} className="mb-1 block text-sm text-left font-medium text-gray-700">Location *</label>
                                    <input id={`location-${listing.id}`} name="location" value={formData.location} onChange={handleChange} required className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-black" />
                                </div>
                            </div>
                            <div>
                                <label htmlFor={`description-${listing.id}`} className="mb-1 block text-left text-sm font-medium text-gray-700">Description</label>
                                <textarea id={`description-${listing.id}`} name="description" rows={3} value={formData.description} onChange={handleChange} className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-black" />
                            </div>
                            {editingListing.images?.length > 0 && (
                                <div>
                                    <p className="mb-2 text-sm font-medium text-left text-gray-700">Current images (select to remove)</p>
                                    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                                        {editingListing.images.map((image) => {
                                            const imageId = String(image.id);
                                            const isMarkedForRemoval = imagesToDelete.includes(imageId);
                                            return (
                                                <button
                                                    key={imageId}
                                                    type="button"
                                                    onClick={() => toggleImageForDeletion(imageId)}
                                                    aria-pressed={isMarkedForRemoval}
                                                    className={`relative aspect-square overflow-hidden rounded-lg border-2 ${isMarkedForRemoval ? "border-red-500 opacity-50" : "border-gray-200"}`}
                                                >
                                                    <Image src={image.image_url} alt="Inventory listing" fill unoptimized className="object-cover" sizes="120px" />
                                                    <span className="absolute inset-x-0 bottom-0 bg-black/65 py-1 text-center text-xs text-white">
                                                        {isMarkedForRemoval ? "Will be removed" : "Keep image"}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                            <div>
                                <label htmlFor={`new-images-${listing.id}`} className="mb-1 block text-left text-sm font-medium text-gray-700">Add images</label>
                                <input id={`new-images-${listing.id}`} type="file" accept="image/*" multiple onChange={handleImageChange} className="block w-full text-sm text-gray-600" />
                                {imagePreviews.length > 0 && <p className="mt-1 text-xs text-gray-500">{imagePreviews.length} new image(s) selected</p>}
                            </div>
                            <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:justify-start">
                                <button type="button" onClick={() => setIsEditOpen(false)} disabled={isSaving} className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">Cancel</button>
                                <button type="submit" disabled={isSaving} className="rounded-lg bg-[#144E42] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0f3b32] disabled:opacity-60">{isSaving ? "Saving..." : "Save Changes"}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {isDeleteOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby={`delete-listing-${listing.id}`}
                    onClick={() => !isDeleting && setIsDeleteOpen(false)}
                >
                    <div dir="ltr" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(event) => event.stopPropagation()}>
                        <h2 id={`delete-listing-${listing.id}`} className="text-xl text-left font-bold text-gray-900">Delete listing?</h2>
                        <p className="mt-2 text-left text-sm text-gray-600">
                            Do you really want to delete <strong>{listing.material_type}</strong> from your inventory? This action cannot be undone.
                        </p>
                        <div className="mt-6 flex justify-start gap-3">
                            <button type="button" onClick={() => setIsDeleteOpen(false)} disabled={isDeleting} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60">Cancel</button>
                            <button type="button" onClick={handleDelete} disabled={isDeleting} className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60">{isDeleting ? "Deleting..." : "Delete listing"}</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
