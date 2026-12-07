import React from "react";
import Link from "next/link";
import Image from "next/image";

interface BuyerRequest {
    id: string;
    location: string;
    productName: string;
    quantityNeeded: string;
    pricePerKg: string;
    image: string;
}

interface RecentBuyerRequestProps {
    requests: BuyerRequest[];
}

export default function RecentBuyerRequest({ requests }: RecentBuyerRequestProps) {
    return (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-black font-parkinsans">
                        Recent Buyer Request
                    </h2>
                    <Link
                        href="/marketplace"
                        className="text-sm text-[#144E42] font-semibold hover:underline"
                    >
                        See All
                    </Link>
                </div>
            </div>
            <div className="p-6">
                <div className="grid w-full grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                        {requests.length === 0 ? (
                            <p className="col-span-full py-6 text-center text-sm text-gray-500">
                                No recent buyer requests
                            </p>
                        ) : requests.map((request) => (
                            <div key={request.id} className="h-full overflow-hidden rounded-xl border border-gray-200 bg-white transition-shadow hover:shadow-lg">
                                <div className="flex h-full flex-col md:flex-row">
                                    <div className="relative h-48 w-full shrink-0 bg-gray-100 md:h-auto md:min-h-48 md:w-2/5">
                                        <Image
                                            src={request.image}
                                            alt={request.productName}
                                            fill
                                            className="object-cover"
                                            unoptimized
                                        />
                                    </div>

                                    <div className="flex min-w-0 flex-1 flex-col p-4">
                                        <div className="mb-2 flex items-center gap-1 text-xs text-gray-600">
                                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                                                <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" />
                                                <circle cx="12" cy="9" r="2.5" fill="white" />
                                            </svg>
                                            <span className="font-parkinsans">{request.location}</span>
                                        </div>

                                        <h3 className="mb-1 break-words text-base font-bold text-black font-parkinsans">
                                            {request.productName}
                                        </h3>

                                        <p className="mb-3 text-sm text-gray-600 font-parkinsans">
                                            {request.quantityNeeded}
                                        </p>

                                        <div className="mt-auto">
                                            <span className="mb-2 block break-words text-lg font-bold text-[#144E42] font-parkinsans">
                                                {request.pricePerKg}
                                            </span>
                                            <Link href={`/marketplace?continue=offer&listing=${encodeURIComponent(request.id)}`} className="block w-full rounded-lg bg-[#144E42] px-3 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-[#1a6350] font-parkinsans">
                                                Make an Offer
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ))}
                </div>
            </div>
        </div>
    );
}
