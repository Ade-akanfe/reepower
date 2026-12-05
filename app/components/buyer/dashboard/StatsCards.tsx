import React from "react";
import { BuyerDashboardStats } from "@/lib/api/buyers-api";

interface StatsCardsProps {
    stats?: BuyerDashboardStats;
}

export default function StatsCards({ stats }: StatsCardsProps) {
    const cards = [
        { label: "Active Requests", value: stats?.active_requests ?? 0, colors: "from-orange-50 to-orange-100 border-orange-200" },
        { label: "Total Requests", value: stats?.total_requests ?? 0, colors: "from-blue-50 to-blue-100 border-blue-200" },
        { label: "New Offers Received", value: stats?.new_offer_received ?? 0, colors: "from-purple-50 to-purple-100 border-purple-200" },
        { label: "Ongoing Orders", value: stats?.ongoing_orders ?? 0, colors: "from-yellow-50 to-yellow-100 border-yellow-200" },
        { label: "Completed Orders", value: stats?.completed_orders ?? 0, colors: "from-green-50 to-green-100 border-green-200" },
        {
            label: "Total Spent",
            value: new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 2 }).format(stats?.total_spent ?? 0),
            colors: "from-teal-50 to-teal-100 border-teal-200",
        },
    ];

    return (
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {cards.map((card) => (
                <div key={card.label} className={`rounded-xl border bg-gradient-to-br p-6 ${card.colors}`}>
                    <p className="mb-2 text-sm text-gray-600">{card.label}</p>
                    <p className="font-parkinsans text-3xl font-semibold text-black">{card.value}</p>
                </div>
            ))}
        </div>
    );
}
