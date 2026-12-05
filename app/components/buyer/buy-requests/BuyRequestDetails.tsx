"use client";

import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import EmptyInterestedSellers from "./EmptyInterestedSellers";
import InterestedSellersList, { Seller } from "./InterestedSellersList";
import AcceptOfferModal from "../shared/AcceptOfferModal";
import SellerProfile from "../shared/SellerProfile";
import { useBuyRequest } from "@/hooks/use-buyers";
import { normalizeListingImageUrl } from "@/app/components/sellers/marketplace/listing-utils";
import { offersApi } from "@/lib/api/offers-api";
import OrdersPagination from "../orders/OrdersPagination";

export default function BuyRequestDetails({ id = "12345" }: { id?: string }) {
    const router = useRouter();
    const { data: requestResponse, isLoading, error } = useBuyRequest(id);
    const request = requestResponse?.data;
    const [offersPage, setOffersPage] = useState(1);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isImagesModalOpen, setIsImagesModalOpen] = useState(false);
    const [selectedSeller, setSelectedSeller] = useState<Seller | null>(null);
    const [viewingProfileSeller, setViewingProfileSeller] = useState<Seller | null>(null);

    const offersQuery = useQuery({
        queryKey: ["buyerRequestOffers", id, offersPage],
        queryFn: async () => {
            const response = await offersApi.getOffers({
                box: "received",
                status: "pending",
                listing_id: id,
                page: offersPage,
                limit: 10,
            });
            if (!response.success) {
                throw new Error(response.message || "Unable to load interested sellers.");
            }
            return response;
        },
        enabled: Boolean(request),
        retry: false,
        placeholderData: (previousData) => previousData,
    });

    // Map API data to component structure
    const requestData = useMemo(() => {
        if (!request) return null;

        const images = (request.images ?? [])
            .slice()
            .sort((left, right) => left.sort_order - right.sort_order)
            .map((image) => ({
                ...image,
                image_url: normalizeListingImageUrl(image.image_url),
            }))
            .filter((image) => image.image_url);
        const primaryImage = images.find((image) => image.is_primary) ?? images[0];

        return {
            id: request.request_id || request.id || id,
            materialType: request.material_type,
            quantity: `${request.qty_needed}kg`,
            location: request.preferred_location,
            priceRange: `₦${Number(request.min_price_per_kg).toLocaleString()} - ₦${Number(request.max_price_per_kg).toLocaleString()}`,
            preferredQuantity: `${request.preferred_quantity}kg`,
            dateCreated: new Date(request.created_at).toLocaleDateString(),
            note: request.description,
            image: primaryImage?.image_url ?? null,
            images,
        };
    }, [request, id]);

    if (isLoading) {
        return (
            <div className="w-full min-h-screen flex items-center justify-center">
                <div className="w-12 h-12 border-4 border-[#144E42] border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (error || !requestData) {
        return <div className="p-8 text-center">Request not found or error loading data</div>;
    }

    const offers = offersQuery.data?.data ?? [];
    const sellers: Seller[] = offers.map((offer) => ({
        id: offer.id,
        name: offer.seller?.name || "Seller",
        businessName: offer.seller?.business_name,
        location: offer.seller?.location || "Location not provided",
        description: offer.message || "",
        price: offer.my_offer_price_display,
        unitPrice: "kg",
        image: normalizeListingImageUrl(offer.request.image || ""),
        materialType: offer.request.material_type,
        offerQuantity: offer.offer_quantity,
        totalAmount: offer.total_amount_display,
        totalAmountValue: Number(offer.total_amount),
        actions: offer.actions ?? [],
    }));
    const offersCount = offersQuery.data?.pagination.total ?? 0;
    const hasOffers = sellers.length > 0;

    const handleAcceptOffer = (seller: Seller) => {
        setSelectedSeller(seller);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedSeller(null);
    };

    const handleViewProfile = (seller: Seller) => {
        setViewingProfileSeller(seller);
    };

    const handleBackFromProfile = () => {
        setViewingProfileSeller(null);
    };

    return (
        <div className="w-full bg-white min-h-screen">
            <div className="container mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 py-8">
                {/* Back Button */}
                <Link
                    href="/buyers/buy-requests"
                    className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-[#144E42] mb-6"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                        className="w-4 h-4"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
                        />
                    </svg>
                    Back
                </Link>

                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <h1 className="text-2xl md:text-3xl font-bold text-black font-parkinsans">
                        Buy Request #{requestData?.id || id}
                    </h1>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => router.push(`/buyers/buy-requests/create?edit=${id}`)}
                            className="px-6 py-2.5 bg-[#B8EE7D] text-[#144E42] font-semibold rounded-lg font-parkinsans hover:bg-[#a3d96b] transition-colors"
                        >
                            Edit Request
                        </button>
                        <button className="p-2.5 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="w-5 h-5 text-gray-600"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M12 6.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 12.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 18.75a.75.75 0 110-1.5.75.75 0 010 1.5z"
                                />
                            </svg>
                        </button>
                    </div>
                </div>

                {viewingProfileSeller ? (
                    <SellerProfile
                        seller={viewingProfileSeller}
                        onBack={handleBackFromProfile}
                    />
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                        {/* Left Column: Request Details */}
                        <div className="lg:col-span-1 space-y-6">
                            <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
                                {/* Image */}
                                <div className="relative w-full h-48 rounded-lg overflow-hidden mb-4 bg-gray-100">
                                    {requestData.image ? (
                                        <Image
                                            src={requestData.image}
                                            alt={requestData.materialType}
                                            fill
                                            unoptimized
                                            className="object-cover"
                                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                        />
                                    ) : (
                                        <div className="flex h-full items-center justify-center text-sm text-gray-500">
                                            No images uploaded
                                        </div>
                                    )}
                                </div>

                                {/* Info */}
                                <div className="space-y-4">
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="font-bold text-lg text-black font-parkinsans">
                                                {requestData.materialType}
                                            </h3>
                                            <p className="text-sm font-bold text-black mt-1">
                                                {requestData.quantity}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <div className="flex items-center gap-1 text-xs text-gray-500 justify-end">
                                                <svg
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    viewBox="0 0 24 24"
                                                    fill="currentColor"
                                                    className="w-3 h-3 text-green-600"
                                                >
                                                    <path
                                                        fillRule="evenodd"
                                                        d="M11.54 22.351l.07.04.028.016a.76.76 0 00.723 0l.028-.015.071-.041a16.975 16.975 0 001.144-.742 19.58 19.58 0 002.683-2.282c1.944-1.99 3.963-4.98 3.963-8.827a8.25 8.25 0 00-16.5 0c0 3.846 2.02 6.837 3.963 8.827a19.58 19.58 0 002.682 2.282 16.975 16.975 0 001.145.742zM12 13.5a3 3 0 100-6 3 3 0 000 6z"
                                                        clipRule="evenodd"
                                                    />
                                                </svg>
                                                {requestData.location}
                                            </div>
                                            <p className="text-sm font-bold text-black mt-1">
                                                {requestData.priceRange}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="border-t border-gray-100 pt-4 space-y-3 text-sm">
                                        <div className="flex justify-between">
                                            <span className="text-gray-500 font-medium">
                                                Preferred Quantity
                                            </span>
                                            <span className="text-black font-medium">
                                                {requestData.preferredQuantity}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500 font-medium">
                                                Uploaded Images
                                            </span>
                                            <button
                                                type="button"
                                                onClick={() => setIsImagesModalOpen(true)}
                                                disabled={requestData.images.length === 0}
                                                className="text-gray-500 underline font-medium hover:text-[#144E42] disabled:cursor-not-allowed disabled:no-underline disabled:opacity-50"
                                            >
                                                View Images ({requestData.images.length})
                                            </button>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500 font-medium">
                                                Date Created
                                            </span>
                                            <span className="text-black font-medium">
                                                {requestData.dateCreated}
                                            </span>
                                        </div>
                                        <div className="flex justify-between">
                                            <span className="text-gray-500 font-medium">Note</span>
                                            <span className="text-black font-medium">
                                                {requestData.note}
                                            </span>
                                        </div>
                                    </div>

                                </div>
                            </div>
                        </div>

                        {/* Right Column: Interested Sellers */}
                        <div className="lg:col-span-2">
                            <div className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm min-h-[500px]">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-lg font-bold text-black font-parkinsans">
                                        Interested Sellers
                                    </h2>
                                    <span className="text-sm text-gray-500">
                                        ({offersCount} interested seller{offersCount === 1 ? "" : "s"})
                                    </span>
                                </div>

                                {offersQuery.isLoading ? (
                                    <div className="py-16 text-center text-sm text-gray-500" role="status">
                                        Loading interested sellers...
                                    </div>
                                ) : offersQuery.error ? (
                                    <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700" role="alert">
                                        <p>{offersQuery.error instanceof Error ? offersQuery.error.message : "Unable to load interested sellers."}</p>
                                        <button
                                            type="button"
                                            onClick={() => void offersQuery.refetch()}
                                            className="mt-2 font-semibold underline"
                                        >
                                            Try again
                                        </button>
                                    </div>
                                ) : hasOffers ? (
                                    <InterestedSellersList
                                        sellers={sellers}
                                        onAcceptOffer={handleAcceptOffer}
                                        onViewProfile={handleViewProfile}
                                    />
                                ) : (
                                    <EmptyInterestedSellers />
                                )}
                                {!offersQuery.error && offersQuery.data && (
                                    <div className="mt-6 flex flex-col gap-3 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                                        <p className="text-sm text-gray-500">
                                            Showing {sellers.length === 0 ? 0 : (offersPage - 1) * 10 + 1}
                                            {" "}to {Math.min(offersPage * 10, offersCount)} of {offersCount} interested seller{offersCount === 1 ? "" : "s"}
                                        </p>
                                        <OrdersPagination
                                            currentPage={offersPage}
                                            totalPages={offersQuery.data.pagination.totalPages}
                                            setCurrentPage={setOffersPage}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Accept Offer Modal */}
            <AcceptOfferModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                seller={selectedSeller}
            />

            {isImagesModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="buy-request-images-title"
                    onClick={() => setIsImagesModalOpen(false)}
                >
                    <section
                        className="modal-scrollbar max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="mb-5 flex items-center justify-between gap-4">
                            <h2 id="buy-request-images-title" className="text-lg font-bold text-black">
                                Uploaded Images
                            </h2>
                            <button
                                type="button"
                                onClick={() => setIsImagesModalOpen(false)}
                                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Close
                            </button>
                        </div>
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {requestData.images.map((image, index) => (
                                <div key={image.id} className="relative aspect-[4/3] overflow-hidden rounded-lg bg-gray-100">
                                    <Image
                                        src={image.image_url}
                                        alt={`${requestData.materialType} image ${index + 1}`}
                                        fill
                                        unoptimized
                                        className="object-cover"
                                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                    />
                                    {image.is_primary && (
                                        <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-1 text-xs font-medium text-[#144E42]">
                                            Primary
                                        </span>
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            )}
        </div>
    );
}
