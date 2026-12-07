"use client";

import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import { marketplaceApi, MarketplaceListing } from "@/lib/api/marketplace-api";
import { getListingImage } from "@/app/components/sellers/marketplace/listing-utils";
import RecyclablesGrid from "./RecyclablesGrid";

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to load marketplace listings.";
}

function toListingCard(listing: MarketplaceListing) {
    const action = listing.type === "BUY" ? "offer" : "detail";
    return {
        id: listing.id,
        image: getListingImage(listing),
        type: listing.material_type,
        weight: `${listing.quantity.toLocaleString()} kg`,
        price: listing.price_display,
        href: `/marketplace?continue=${action}&listing=${listing.id}`,
        actionLabel: listing.type === "BUY" ? "Make an Offer" : "View Details",
    };
}

export default function LandingMarketplaceSections() {
    const listingsQuery = useQuery({
        queryKey: ["landingMarketplaceListings"],
        queryFn: async () => {
            const response = await marketplaceApi.getListings({ page: 1, limit: 12 });
            if (!response.success) {
                throw new Error(response.message || "Unable to load marketplace listings.");
            }
            return response.data;
        },
        retry: false,
    });

    const listings = listingsQuery.data ?? [];
    const sellListings = listings.filter((listing) => listing.type === "SELL").slice(0, 4);
    const buyRequests = listings.filter((listing) => listing.type === "BUY").slice(0, 4);
    const statusMessage = listingsQuery.isPending
        ? "Loading current marketplace listings..."
        : listingsQuery.error
            ? getErrorMessage(listingsQuery.error)
            : "No active listings in this category right now.";

    return (
        <>
            <RecyclablesGrid
                title="Purchase Waste Recyclables Available Near You"
                titleHighlight="Near You"
                description="Browse current seller listings and make secure purchases through escrow."
                items={sellListings.map(toListingCard)}
                statusMessage={statusMessage}
                statusIsError={Boolean(listingsQuery.error)}
            />
            <RecyclablesGrid
                title="Make an Offer on Buyer Requests"
                titleHighlight="Buyer Requests"
                description="Find buyer requests for recyclable materials and submit an offer that meets their needs."
                items={buyRequests.map(toListingCard)}
                statusMessage={statusMessage}
                statusIsError={Boolean(listingsQuery.error)}
            />
        </>
    );
}
