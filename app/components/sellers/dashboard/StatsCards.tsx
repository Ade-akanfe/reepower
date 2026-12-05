import React from "react";
import { SellerDashboardStats } from "@/lib/api/sellers-api";

interface StatsCardsProps {
    stats: SellerDashboardStats;
}

const cards = [
    { key: "materials_listed", label: "Materials Listed", color: "orange" },
    { key: "in_stock", label: "In Stock", color: "purple" },
    { key: "low_stock", label: "Low Stock", color: "pink" },
    { key: "out_of_stock", label: "Out of Stock", color: "teal" },
    { key: "ongoing_orders", label: "Ongoing Orders", color: "blue" },
] as const;

const cardColors = {
    orange: "from-orange-50 to-orange-100 border-orange-200",
    purple: "from-purple-50 to-purple-100 border-purple-200",
    pink: "from-pink-50 to-pink-100 border-pink-200",
    teal: "from-teal-50 to-teal-100 border-teal-200",
    blue: "from-blue-50 to-blue-100 border-blue-200",
};

export default function StatsCards({ stats }: StatsCardsProps) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-8">
            {cards.map((card) => (
                <div
                    key={card.key}
                    className={`rounded-xl border bg-gradient-to-br p-6 ${cardColors[card.color]}`}
                >
                    <p className="mb-3 text-sm text-gray-600">{card.label}</p>
                    <p className="font-parkinsans text-4xl font-semibold text-black">
                        {stats[card.key].toLocaleString()}
                    </p>
                </div>
            ))}
        </div>
    );
}
