import React from "react";
import { Seller } from "../buy-requests/InterestedSellersList";

interface SellerProfileDetailsProps {
    seller: Seller;
}

export default function SellerProfileDetails({ seller }: SellerProfileDetailsProps) {
    return (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
            <section className="mb-6">
                <h3 className="mb-3 text-sm font-bold text-black font-parkinsans">Seller Details</h3>
                <dl className="divide-y divide-gray-100 rounded-lg border border-gray-100 bg-white px-4">
                    <div className="flex justify-between gap-4 py-4">
                        <dt className="text-sm text-gray-500">Name</dt>
                        <dd className="text-right text-sm font-medium text-black">{seller.name}</dd>
                    </div>
                    {seller.businessName && (
                        <div className="flex justify-between gap-4 py-4">
                            <dt className="text-sm text-gray-500">Business</dt>
                            <dd className="text-right text-sm font-medium text-black">{seller.businessName}</dd>
                        </div>
                    )}
                    <div className="flex justify-between gap-4 py-4">
                        <dt className="text-sm text-gray-500">Location</dt>
                        <dd className="text-right text-sm font-medium text-black">{seller.location}</dd>
                    </div>
                </dl>
            </section>

            <section>
                <h3 className="mb-3 text-sm font-bold text-black font-parkinsans">Offer Details</h3>
                <dl className="divide-y divide-gray-100 rounded-lg border border-gray-100 bg-white px-4">
                    <div className="flex justify-between gap-4 py-4">
                        <dt className="text-sm text-gray-500">Price per kg</dt>
                        <dd className="text-right text-sm font-medium text-black">{seller.price}/{seller.unitPrice}</dd>
                    </div>
                    <div className="flex justify-between gap-4 py-4">
                        <dt className="text-sm text-gray-500">Quantity</dt>
                        <dd className="text-right text-sm font-medium text-black">{seller.offerQuantity.toLocaleString()} kg</dd>
                    </div>
                    <div className="flex justify-between gap-4 py-4">
                        <dt className="text-sm text-gray-500">Total</dt>
                        <dd className="text-right text-sm font-medium text-black">{seller.totalAmount}</dd>
                    </div>
                    {seller.description && (
                        <div className="flex justify-between gap-4 py-4">
                            <dt className="text-sm text-gray-500">Message</dt>
                            <dd className="max-w-[65%] text-right text-sm font-medium text-black">{seller.description}</dd>
                        </div>
                    )}
                </dl>
            </section>
        </div>
    );
}
