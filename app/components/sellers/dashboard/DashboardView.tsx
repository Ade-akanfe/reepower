"use client";

import React, { useEffect, useState } from "react";
import { ApiError } from "@/lib/api-client";
import { SellerDashboardData, sellersApi } from "@/lib/api/sellers-api";
import DashboardHeader from "./DashboardHeader";
import WalletCard from "./WalletCard";
import StatsCards from "./StatsCards";
import WeeklySalesTrend from "./WeeklySalesTrend";
import TopLevelBar from "./TopLevelBar";
import EarningsChart from "./EarningsChart";
import RecentActivity from "./RecentActivity";
import RecentOffersTable from "./RecentOffersTable";
import RecentOrdersTable from "./RecentOrdersTable";
import InventorySummaryTable from "./InventorySummaryTable";
import RecentBuyerRequest from "./RecentBuyerRequest";

const emptyDashboard: SellerDashboardData = {
    stats: {
        materials_listed: 0,
        in_stock: 0,
        low_stock: 0,
        out_of_stock: 0,
        ongoing_orders: 0,
        total_earnings: 0,
    },
    charts: {
        weekly_sales_trend: [],
        earnings_tracker: [],
        top_stock_levels: [],
    },
    recent_activity: [],
    recent_orders: [],
    recent_offers: [],
    inventory_summary: [],
    recent_buyer_requests: [],
};

function formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function formatCurrency(value: number): string {
    return `NGN ${value.toLocaleString()}`;
}

function formatActivityTime(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to load seller dashboard.";
}

export default function DashboardView() {
    const [dashboard, setDashboard] = useState(emptyDashboard);
    const [isLoading, setIsLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [dashboardRefreshKey, setDashboardRefreshKey] = useState(0);

    useEffect(() => {
        let isCurrent = true;

        sellersApi.getDashboard()
            .then((response) => {
                if (!isCurrent) return;
                if (!response.success || !response.data) {
                    throw new Error(response.message || "Unable to load seller dashboard.");
                }
                setDashboard(response.data);
                setErrorMessage("");
            })
            .catch((error: unknown) => {
                if (isCurrent) setErrorMessage(getErrorMessage(error));
            })
            .finally(() => {
                if (isCurrent) setIsLoading(false);
            });

        return () => {
            isCurrent = false;
        };
    }, [dashboardRefreshKey]);

    const salesData = dashboard.charts.weekly_sales_trend.map((point) => ({
        day: point.day,
        sales: point.value ?? 0,
    }));
    const stockLevels = dashboard.charts.top_stock_levels.map((item) => ({
        name: item.name,
        details: item.display_text,
        percentage: item.total > 0
            ? Math.min(100, Math.max(0, (item.remaining / item.total) * 100))
            : 0,
    }));
    const earningsData = dashboard.charts.earnings_tracker.map((point) => ({
        day: point.day,
        amount: point.amount ?? 0,
    }));
    const recentActivity = dashboard.recent_activity.map((activity, index) => ({
        id: `${activity.type}-${activity.time}-${index}`,
        type: activity.type,
        message: activity.message,
        time: formatActivityTime(activity.time),
        icon: activity.type === "stock_alert" ? "⚠️" : "•",
    }));
    const recentOffers = dashboard.recent_offers.map((offer) => ({
        id: offer.id,
        headerRequest: offer.needed_request,
        buyerLocation: offer.buyer_location,
        buyerOffer: offer.buyer_offer,
        myOfferPrice: offer.my_offer_price,
        submitted: formatDate(offer.submitted),
        status: offer.status,
    }));
    const recentOrders = dashboard.recent_orders.map((order) => ({
        id: order.id,
        requestId: order.order_number,
        buyerName: order.buyer_name || "Buyer",
        material: order.material,
        qty: `${order.quantity} kg`,
        pricePerKg: formatCurrency(order.price_per_kg),
        amountPaid: order.amount_display || formatCurrency(order.total_amount),
        dateCreated: formatDate(order.created_at),
        status: order.status,
    }));
    const inventoryItems = dashboard.inventory_summary.map((item) => ({
        id: item.id,
        listing: item,
        headedRequest: item.material_type,
        stockQuantity: `${item.quantity_available + item.quantity_sold} kg`,
        remainingQty: `${item.quantity_available} kg`,
        noOfOrders: item.orders_count,
        defaultPricePerKg: item.price_display || `${formatCurrency(item.min_price_per_kg)} - ${formatCurrency(item.max_price_per_kg)}/kg`,
        submitted: formatDate(item.created_at),
        status: item.stock_label,
        statusColor: item.stock_status === "in_stock"
            ? "green" as const
            : item.stock_status === "out_of_stock"
                ? "red" as const
                : "yellow" as const,
    }));
    const buyerRequests = dashboard.recent_buyer_requests.map((request) => ({
        id: String(request.id),
        location: request.location,
        productName: request.material_type,
        quantityNeeded: request.quantity_display || `${request.quantity_needed} kg Needed`,
        pricePerKg: request.price_range,
        image: request.image && request.image !== "string"
            ? request.image
            : "/images/pet-bottles.jpg",
    }));

    return (
        <div className="w-full bg-white">
            <div className="container mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 py-8">
                <DashboardHeader />
                {errorMessage && (
                    <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {errorMessage}
                    </div>
                )}
                {isLoading && (
                    <p className="mb-6 text-sm text-gray-500" role="status">Loading dashboard...</p>
                )}
                <WalletCard />
                <StatsCards stats={dashboard.stats} />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                    <WeeklySalesTrend data={salesData} />
                    <TopLevelBar items={stockLevels} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                    <EarningsChart data={earningsData} />
                    <RecentActivity activities={recentActivity} />
                </div>

                <RecentOffersTable offers={recentOffers} />
                <RecentOrdersTable orders={recentOrders} />
                <InventorySummaryTable
                    items={inventoryItems}
                    onInventoryChanged={() => setDashboardRefreshKey((key) => key + 1)}
                />
                <RecentBuyerRequest requests={buyerRequests} />
            </div>
        </div>
    );
}
