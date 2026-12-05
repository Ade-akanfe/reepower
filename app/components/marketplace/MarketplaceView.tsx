"use client";

import Image from "next/image";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import {
    MarketplaceListing,
    marketplaceApi,
} from "@/lib/api/marketplace-api";
import { isAuthenticated } from "@/lib/auth";
import { WalletProvider } from "@/app/context/WalletContext";
import { getListingImage } from "@/app/components/sellers/marketplace/listing-utils";
import SubmitOfferModal from "@/app/components/sellers/marketplace/SubmitOfferModal";
import BuyListingDetailsModal from "./BuyListingDetailsModal";

const pageSize = 12;
const emptyListings: MarketplaceListing[] = [];

type MarketplaceAction = "detail" | "offer";

interface MarketplaceViewProps {
    initialPage: number;
    initialLocation: string;
    initialAction: MarketplaceAction | null;
    initialListingId: number | null;
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to load marketplace listings.";
}

function ListingCard({
    listing,
    onAction,
}: {
    listing: MarketplaceListing;
    onAction: (listing: MarketplaceListing) => void;
}) {
    const image = getListingImage(listing);
    const isBuyRequest = listing.type === "BUY";
    const owner = listing.owner?.business_name || listing.owner?.name || "—";
    const actionLabel = isBuyRequest
        ? (listing.is_mine ? "Your request" : "Make an Offer")
        : "View Details";

    return (
        <article className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition-shadow hover:shadow-md">
            <div className="relative h-28 bg-gray-100 sm:h-48">
                {image ? (
                    <Image
                        src={image}
                        alt={listing.material_type}
                        fill
                        unoptimized
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover"
                    />
                ) : (
                    <div className="flex h-full items-center justify-center text-sm text-gray-500">
                        No image available
                    </div>
                )}
                <span className={`absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold ${
                    !isBuyRequest ? "bg-green-100 text-green-800" : "bg-blue-100 text-blue-800"
                }`}>
                    {listing.type_label}
                </span>
            </div>
            <div className="p-2 sm:p-4">
                <div className="mb-1 flex flex-col gap-0.5 sm:mb-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                    <h2 className="min-w-0 break-words font-parkinsans text-sm font-bold text-black sm:text-lg">{listing.material_type}</h2>
                    <span className="text-[10px] font-medium text-gray-500 sm:shrink-0 sm:text-xs">{listing.status_label}</span>
                </div>
                <p className="mb-2 truncate text-xs text-gray-600 sm:mb-3 sm:text-sm">{listing.location}</p>
                <div className="mb-2 flex flex-col items-start gap-0.5 sm:mb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                    <span className="text-[11px] text-gray-700 sm:text-sm">
                        {Number(listing.quantity).toLocaleString()} kg {listing.quantity_label.toLowerCase()}
                    </span>
                    <span className="break-words text-left text-xs font-bold text-[#144E42] sm:text-right sm:text-sm">
                        {listing.price_display}
                    </span>
                </div>
                <p className="mb-2 truncate text-[10px] text-gray-500 sm:mb-4 sm:text-xs">
                    {isBuyRequest ? "Buyer" : "Seller"}: {owner}
                    {listing.owner?.is_verified && <span className="ml-1 text-green-700">Verified</span>}
                </p>
                <button
                    type="button"
                    onClick={() => onAction(listing)}
                    disabled={isBuyRequest && listing.is_mine}
                    className="w-full rounded-lg bg-[#144E42] px-2 py-2 font-parkinsans text-xs font-semibold text-white transition-colors hover:bg-[#1a6350] disabled:cursor-not-allowed disabled:bg-gray-300 sm:px-4 sm:py-2.5 sm:text-sm"
                >
                    {actionLabel}
                </button>
            </div>
        </article>
    );
}

export default function MarketplaceView({
    initialPage,
    initialLocation,
    initialAction,
    initialListingId,
}: MarketplaceViewProps) {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [page, setPage] = useState(initialPage);
    const [location, setLocation] = useState(initialLocation);
    const [locationInput, setLocationInput] = useState(initialLocation);
    const [selectedSellListing, setSelectedSellListing] = useState<MarketplaceListing | null>(null);
    const [selectedOfferListing, setSelectedOfferListing] = useState<MarketplaceListing | null>(null);
    const handledIntent = useRef(false);

    const listingsQuery = useQuery({
        queryKey: ["marketplaceListings", page, location],
        queryFn: async () => {
            const response = await marketplaceApi.getListings({
                page,
                limit: pageSize,
                location,
                sort_by: "created_at",
                sort_order: "desc",
            });
            if (!response.success) {
                throw new Error(response.message || "Unable to load marketplace listings.");
            }
            return response;
        },
        retry: false,
    });

    const listings = listingsQuery.data?.data ?? emptyListings;
    const totalPages = Math.max(1, listingsQuery.data?.pagination?.totalPages ?? 1);
    const intentListing = initialListingId === null
        ? undefined
        : listings.find((item) => item.id === initialListingId);
    const intentSellListing = initialAction === "detail"
        && isAuthenticated()
        && intentListing?.type === "SELL"
        ? intentListing
        : null;
    const intentOfferListing = initialAction === "offer"
        && isAuthenticated()
        && intentListing?.type === "BUY"
        && !intentListing.is_mine
        ? intentListing
        : null;
    const activeSellListing = selectedSellListing ?? intentSellListing;

    useEffect(() => {
        if (!initialAction || !listingsQuery.isSuccess || listingsQuery.isFetching || handledIntent.current) return;

        if (!intentListing) {
            handledIntent.current = true;
            toast.error("This marketplace listing is no longer available.");
            router.replace("/marketplace");
            return;
        }

        handledIntent.current = true;
        if (!isAuthenticated()) {
            const params = new URLSearchParams({
                continue: initialAction,
                page: String(page),
                location,
            });
            if (initialListingId !== null) params.set("listing", String(initialListingId));
            const returnPath = `/marketplace?${params.toString()}`;
            router.replace(`/auth?redirect=${encodeURIComponent(returnPath)}`);
            return;
        }

        if (!intentSellListing && !intentOfferListing) {
            toast.error("This marketplace listing is no longer available for that action.");
            router.replace("/marketplace");
        }
    }, [
        initialAction,
        initialListingId,
        intentSellListing,
        intentOfferListing,
        intentListing,
        listingsQuery.isFetching,
        listingsQuery.isSuccess,
        location,
        page,
        router,
    ]);

    const closeSellListing = () => {
        setSelectedSellListing(null);
        if (initialAction === "detail") router.replace("/marketplace");
    };

    const requireLogin = (action: MarketplaceAction, listing: MarketplaceListing) => {
        const params = new URLSearchParams({
            continue: action,
            listing: String(listing.id),
            page: String(page),
            location,
        });
        const returnPath = `/marketplace?${params.toString()}`;
        router.push(`/auth?redirect=${encodeURIComponent(returnPath)}`);
    };

    const handleListingAction = (listing: MarketplaceListing) => {
        if (!isAuthenticated()) {
            requireLogin(listing.type === "BUY" ? "offer" : "detail", listing);
            return;
        }

        if (listing.type === "BUY") {
            if (listing.is_mine) return;
            setSelectedOfferListing(listing);
        } else {
            setSelectedSellListing(listing);
        }
    };

    const handleLocationSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setPage(1);
        setLocation(locationInput.trim());
    };

    const closeOfferModal = () => setSelectedOfferListing(null);

    return (
        <main className="min-h-screen w-full bg-white">
            <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <header className="mb-7">
                    <h1 className="font-parkinsans text-3xl font-bold text-[#144E42] sm:text-4xl">Marketplace</h1>
                    <p className="mt-2 text-sm text-gray-600">
                        Browse buy requests and materials offered for sale in one place.
                    </p>
                </header>

                <form onSubmit={handleLocationSubmit} className="mb-7 flex flex-col gap-3 sm:flex-row">
                    <label className="flex-1">
                        <span className="sr-only">Filter listings by location</span>
                        <input
                            type="search"
                            value={locationInput}
                            onChange={(event) => setLocationInput(event.target.value)}
                            placeholder="Filter by location"
                            className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                        />
                    </label>
                    <button
                        type="submit"
                        className="rounded-lg bg-[#144E42] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1a6350]"
                    >
                        Search
                    </button>
                </form>

                {listingsQuery.data?.counts && (
                    <p className="mb-4 text-sm text-gray-500">
                        {listingsQuery.data.counts.all.toLocaleString()} listings ·{" "}
                        {listingsQuery.data.counts.buy.toLocaleString()} buy requests ·{" "}
                        {listingsQuery.data.counts.sell.toLocaleString()} for sale
                    </p>
                )}

                {listingsQuery.isLoading ? (
                    <div className="py-16 text-center text-sm text-gray-500" role="status">
                        Loading marketplace listings...
                    </div>
                ) : listingsQuery.error ? (
                    <div className="flex flex-col items-center gap-3 py-16 text-center">
                        <p role="alert" className="text-sm text-red-600">
                            {getErrorMessage(listingsQuery.error)}
                        </p>
                        <button
                            type="button"
                            onClick={() => void listingsQuery.refetch()}
                            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                        >
                            Try again
                        </button>
                    </div>
                ) : listings.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-gray-300 py-16 text-center">
                        <h2 className="text-lg font-semibold text-gray-800">No listings found</h2>
                        <p className="mt-2 text-sm text-gray-500">Try another location.</p>
                    </div>
                ) : (
                    <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                        {listings.map((listing) => (
                            <ListingCard key={listing.id} listing={listing} onAction={handleListingAction} />
                        ))}
                    </div>
                )}

                {listingsQuery.data && totalPages > 1 && (
                    <nav aria-label="Marketplace pagination" className="flex items-center justify-center gap-4">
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
                    </nav>
                )}
            </div>

            {activeSellListing && (
                <WalletProvider>
                    <BuyListingDetailsModal listing={activeSellListing} onClose={closeSellListing} />
                </WalletProvider>
            )}
            <SubmitOfferModal
                isOpen={selectedOfferListing !== null || intentOfferListing !== null}
                onClose={() => {
                    closeOfferModal();
                    if (initialAction === "offer") router.replace("/marketplace");
                }}
                onSubmitted={() => queryClient.invalidateQueries({ queryKey: ["marketplaceListings"] })}
                listing={selectedOfferListing ?? intentOfferListing}
            />
        </main>
    );
}
