"use client";

import Image from "next/image";
import { useState } from "react";
import { normalizeListingImageUrl } from "@/app/components/sellers/marketplace/listing-utils";

interface ListingImage {
    image_url: string;
    is_primary?: boolean;
    sort_order?: number;
}

interface ListingImageGalleryProps {
    listingId: string | number;
    images?: ListingImage[];
    primaryImage?: string | null;
    alt: string;
}

export default function ListingImageGallery({
    listingId,
    images = [],
    primaryImage,
    alt,
}: ListingImageGalleryProps) {
    const [selection, setSelection] = useState<{ listingId: string | number; index: number } | null>(null);
    const galleryImages = images
        .slice()
        .sort((left, right) => (left.sort_order ?? 0) - (right.sort_order ?? 0))
        .map((image) => ({
            url: normalizeListingImageUrl(image.image_url),
            isPrimary: image.is_primary ?? false,
        }))
        .filter((image) => image.url);

    if (galleryImages.length === 0) {
        const fallbackImage = normalizeListingImageUrl(primaryImage);
        if (fallbackImage) galleryImages.push({ url: fallbackImage, isPrimary: true });
    }

    const primaryIndex = galleryImages.findIndex((image) => image.isPrimary);
    const initialIndex = primaryIndex >= 0 ? primaryIndex : 0;
    const imageIndex = selection?.listingId === listingId
        ? Math.min(selection.index, Math.max(galleryImages.length - 1, 0))
        : initialIndex;
    const currentImage = galleryImages[imageIndex]?.url;

    return (
        <div>
            <div className="relative min-h-56 overflow-hidden rounded-xl bg-gray-100">
                {currentImage ? (
                    <Image
                        key={currentImage}
                        src={currentImage}
                        alt={`${alt} image ${imageIndex + 1}`}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                    />
                ) : (
                    <div className="flex h-full min-h-56 items-center justify-center text-sm text-gray-500">
                        No image available
                    </div>
                )}
            </div>
            {galleryImages.length > 0 && (
                <div className="mt-3 flex items-center justify-between gap-3">
                    <button
                        type="button"
                        onClick={() => setSelection({
                            listingId,
                            index: (imageIndex - 1 + galleryImages.length) % galleryImages.length,
                        })}
                        disabled={galleryImages.length < 2}
                        aria-label="Show previous image"
                        className="rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true" className="h-5 w-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
                        </svg>
                    </button>
                    <span className="rounded-md border border-gray-200 px-3 py-1.5 text-sm font-medium text-gray-700">
                        {imageIndex + 1} / {galleryImages.length}
                    </span>
                    <button
                        type="button"
                        onClick={() => setSelection({
                            listingId,
                            index: (imageIndex + 1) % galleryImages.length,
                        })}
                        disabled={galleryImages.length < 2}
                        aria-label="Show next image"
                        className="rounded-lg border border-gray-300 p-2 text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true" className="h-5 w-5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
                        </svg>
                    </button>
                </div>
            )}
        </div>
    );
}
