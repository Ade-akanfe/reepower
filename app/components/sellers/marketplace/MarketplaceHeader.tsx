import React from "react";

export default function MarketplaceHeader() {
    return (
        <div className="mb-8">
            <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                <div>
                    <h1 className="text-2xl lg:text-3xl font-bold text-black font-parkinsans mb-2">
                        Seller&apos;s Market Place
                    </h1>
                    <p className="text-sm text-gray-600 font-parkinsans">
                        Browse your available inventory listings and manage the products you have in stock.
                    </p>
                </div>
            </div>
        </div>
    );
}
