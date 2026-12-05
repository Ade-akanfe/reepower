"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError } from "@/lib/api-client";
import { SellerInventoryItem, sellersApi } from "@/lib/api/sellers-api";
import MarketplaceHeader from "./MarketplaceHeader";
import SearchFilterBar from "./SearchFilterBar";
import BuyerRequestCard from "./BuyerRequestCard";
import SubmitOfferModal from "./SubmitOfferModal";
import { getListingImage } from "./listing-utils";

const pageSize = 10;

interface MarketplaceCardListing {
    id: string;
    location: string;
    productName: string;
    quantityNeeded: string;
    pricePerKg: string;
    image: string;
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to load inventory listings.";
}

function getPriceDisplay(listing: SellerInventoryItem): string {
    if (listing.price_display && listing.price_display !== "string") return listing.price_display;
    return `₦${Number(listing.min_price_per_kg).toLocaleString()} - ₦${Number(listing.max_price_per_kg).toLocaleString()}/kg`;
}

export default function MarketplaceView() {
    const [page, setPage] = useState(1);
    const [selectedListing, setSelectedListing] = useState<SellerInventoryItem | null>(null);
    const listingsQuery = useQuery({
        queryKey: ["sellerMarketplaceListings", page],
        queryFn: async () => {
            const response = await sellersApi.getListings({ page, limit: pageSize });
            if (!response.success) {
                throw new Error(response.message || "Unable to load inventory listings.");
            }
            return response;
        },
        retry: false,
    });
    const listings = listingsQuery.data?.data ?? [];
    const totalPages = Math.max(
        1,
        listingsQuery.data?.pagination?.totalPages
            ?? listingsQuery.data?.pages
            ?? listingsQuery.data?.total_pages
            ?? (listingsQuery.data?.pagination?.total
                ? Math.ceil(listingsQuery.data.pagination.total / pageSize)
                : listingsQuery.data?.total
                    ? Math.ceil(listingsQuery.data.total / pageSize)
                    : 1),
    );
    const handleCloseOffer = () => setSelectedListing(null);

    return (
        <div className="min-h-screen w-full bg-white">
            <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <MarketplaceHeader />
                <SearchFilterBar />

                {listingsQuery.isLoading ? (
                    <div className="py-16 text-center text-sm text-gray-500" role="status">
                        Loading inventory listings...
                    </div>
                ) : listingsQuery.error ? (
                    <div className="flex flex-col items-center gap-3 py-16 text-center">
                        <p role="alert" className="text-sm text-red-600">
                            {getErrorMessage(listingsQuery.error)}
                        </p>
                        <button
                            type="button"
                            onClick={() => listingsQuery.refetch()}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                            Try again
                        </button>
                    </div>
                ) : listings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-300 py-16 text-center">
                        <h2 className="text-lg font-semibold text-gray-800">No inventory listings yet</h2>
                        <p className="mt-2 text-sm text-gray-500">Add a product to your inventory to see it here.</p>
                    </div>
                ) : (
                    <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                        {listings.map((listing) => {
                            const cardListing: MarketplaceCardListing = {
                                id: String(listing.id),
                                location: listing.location,
                                productName: listing.material_type,
                                quantityNeeded: `${Number(listing.quantity_available).toLocaleString()}kg Available`,
                                pricePerKg: getPriceDisplay(listing),
                                image: getListingImage(listing),
                            };
                            return (
                                <BuyerRequestCard
                                    key={listing.id}
                                    request={cardListing}
                                    onMakeOffer={() => setSelectedListing(listing)}
                                />
                            );
                        })}
                    </div>
                )}

                {totalPages > 1 && !listingsQuery.error && (
                    <div className="flex items-center justify-center gap-4">
                        <button
                            type="button"
                            onClick={() => setPage((current) => Math.max(1, current - 1))}
                            disabled={page <= 1 || listingsQuery.isFetching}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Previous
                        </button>
                        <span className="text-sm text-gray-600">Page {page} of {totalPages}</span>
                        <button
                            type="button"
                            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                            disabled={page >= totalPages || listingsQuery.isFetching}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Next
                        </button>
                    </div>
                )}
            </div>
            <SubmitOfferModal
                isOpen={selectedListing !== null}
                onClose={handleCloseOffer}
                listing={selectedListing}
            />
        </div>
    );
}
