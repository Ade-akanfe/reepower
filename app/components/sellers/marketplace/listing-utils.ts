import { API_CONFIG } from "@/lib/config";

interface ListingImageSource {
    images?: { image_url: string; is_primary?: boolean }[];
    primary_image?: string | null;
}

export function normalizeListingImageUrl(imageUrl?: string | null): string {
    if (!imageUrl || imageUrl === "string") return "";

    try {
        const url = new URL(imageUrl, API_CONFIG.BASE_URL);
        const apiHostname = new URL(API_CONFIG.BASE_URL).hostname;
        if (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === apiHostname) {
            return `${API_CONFIG.BASE_URL}${url.pathname}${url.search}`;
        }
        return imageUrl.startsWith("/") ? url.toString() : imageUrl;
    } catch {
        return imageUrl;
    }
}

export function getListingImage(listing: ListingImageSource): string {
    const imageUrl = listing.images?.find((image) => image.is_primary)?.image_url
        || listing.images?.[0]?.image_url
        || listing.primary_image;

    return normalizeListingImageUrl(imageUrl);
}
