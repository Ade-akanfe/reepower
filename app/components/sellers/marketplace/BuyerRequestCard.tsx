import React from "react";
import Image from "next/image";

interface BuyerRequest {
    id: string;
    location: string;
    productName: string;
    quantityNeeded: string;
    pricePerKg: string;
    image: string;
}

interface BuyerRequestCardProps {
    request: BuyerRequest;
    onMakeOffer: (request: BuyerRequest) => void;
}

export default function BuyerRequestCard({ request, onMakeOffer }: BuyerRequestCardProps) {
    return (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
            {/* Image */}
            <div className="relative h-28 bg-gray-100 sm:h-40">
                {request.image ? (
                    <Image
                        src={request.image}
                        alt={request.productName}
                        fill
                        unoptimized
                        className="object-cover"
                    />
                ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 text-gray-400">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-8 w-8">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5l4.5-4.5a2.121 2.121 0 013 0L15 16.5m-2.25-2.25l1.5-1.5a2.121 2.121 0 013 0L21 18M3 6.75A2.25 2.25 0 015.25 4.5h13.5A2.25 2.25 0 0121 6.75v10.5a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 17.25V6.75z" />
                        </svg>
                        <span className="text-xs">No image</span>
                    </div>
                )}
            </div>

            {/* Content */}
            <div className="p-2 sm:p-4">
                {/* Location */}
                <div className="mb-1 flex min-w-0 items-center gap-1 text-[11px] text-gray-600 sm:mb-2 sm:text-xs">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
                        <circle cx="12" cy="9" r="2.5" fill="white" />
                    </svg>
                    <span className="min-w-0 break-words font-parkinsans">{request.location}</span>
                </div>

                {/* Product Name */}
                <h3 className="mb-1 break-words font-parkinsans text-sm font-bold text-black sm:mb-2 sm:text-base">
                    {request.productName}
                </h3>

                {/* Quantity and Price on same line */}
                <div className="mb-2 flex flex-col items-start gap-0.5 sm:mb-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-[11px] text-gray-600 font-parkinsans sm:text-sm">
                        {request.quantityNeeded}
                    </span>
                    <span className="break-words text-xs font-bold text-[#144E42] font-parkinsans sm:text-base">
                        {request.pricePerKg}
                    </span>
                </div>

                {/* Full Width Button */}
                <button
                    onClick={() => onMakeOffer(request)}
                    className="w-full rounded-lg bg-[#144E42] px-2 py-2 font-parkinsans text-xs font-semibold text-white transition-colors hover:bg-[#1a6350] sm:px-4 sm:py-2.5 sm:text-sm"
                >
                    Make an Offer
                </button>
            </div>
        </div>
    );
}
