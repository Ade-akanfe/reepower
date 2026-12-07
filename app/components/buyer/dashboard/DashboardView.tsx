"use client";

import React, { useEffect, useMemo, useState } from "react";
import DashboardHeader from "./DashboardHeader";
import WalletCard from "./WalletCard";
import StatsCards from "./StatsCards";
import EarningsChart from "./EarningsChart";
import RecentActivity from "./RecentActivity";
import RecentRequestsTable from "./RecentRequestsTable";
import OngoingOrdersTable from "./OngoingOrdersTable";
import DashboardCollections from "./DashboardCollections";
import {
    BuyerDashboardData,
    BuyerDashboardStats,
    DashboardChartPoint,
    DashboardRecord,
    RecentActivityItem,
    RecentOrder,
    RecentRequest,
    buyersApi,
} from "@/lib/api/buyers-api";

const emptyStats: BuyerDashboardStats = {
    active_requests: 0,
    total_requests: 0,
    new_offer_received: 0,
    ongoing_orders: 0,
    completed_orders: 0,
    total_spent: 0,
};

const emptyDashboardData: BuyerDashboardData = {
    stats: emptyStats,
    available_materials: [],
    charts: { spending_tracker: [], weekly_purchase_trend: [] },
    my_requests: [],
    recent_offers: [],
    recent_orders: [],
    recent_activity: [],
};

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function firstValue(record: JsonRecord, ...keys: string[]): unknown {
    for (const key of keys) {
        if (record[key] !== undefined && record[key] !== null) return record[key];
    }
    return undefined;
}

function numberValue(value: unknown): number {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
}

function stringValue(value: unknown, fallback = ""): string {
    return typeof value === "string" || typeof value === "number" ? String(value) : fallback;
}

function getArray(value: unknown): unknown[] {
    return Array.isArray(value) ? value : [];
}

function normalizeChartPoints(value: unknown, valueKey: "amount" | "value"): DashboardChartPoint[] {
    return getArray(value).filter(isRecord).map((point) => ({
        day: stringValue(point.day),
        date: stringValue(point.date),
        [valueKey]: numberValue(firstValue(point, valueKey, "amount", "value")),
    }));
}

function normalizeRequest(value: unknown, index: number): RecentRequest {
    const request = isRecord(value) ? value : {};
    const id = firstValue(request, "id", "request_id");
    const minimum = firstValue(request, "min_price_per_kg", "min_price");
    const maximum = firstValue(request, "max_price_per_kg", "max_price");
    const quantity = firstValue(request, "quantity_needed", "qty_needed", "qty");
    const budget = minimum !== undefined || maximum !== undefined
        ? `₦${numberValue(minimum).toLocaleString()} - ₦${numberValue(maximum).toLocaleString()}`
        : stringValue(request.budget, "—");

    return {
        id: typeof id === "string" || typeof id === "number" ? id : index + 1,
        request_id: stringValue(request.request_id),
        commodity_type: stringValue(firstValue(request, "material_type", "commodity_type", "commodityType"), "—"),
        qty: quantity === undefined ? "—" : `${stringValue(quantity)} kg`,
        quantity_needed: numberValue(quantity),
        qty_available: numberValue(request.qty_available),
        budget,
        location: stringValue(firstValue(request, "location", "preferred_location"), "—"),
        date_created: formatDate(firstValue(request, "created_at", "date_created", "dateCreated")),
        offers: typeof request.offers === "number" ? request.offers : undefined,
    };
}

function formatDate(value: unknown): string {
    const raw = stringValue(value);
    if (!raw) return "—";
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? raw : date.toLocaleDateString();
}

function normalizeOrder(value: unknown, index: number): RecentOrder {
    const order = isRecord(value) ? value : {};
    const seller = firstValue(order, "seller_name", "sellerName", "seller");
    const sellerName = isRecord(seller)
        ? stringValue(firstValue(seller, "name", "business_name"), "—")
        : stringValue(seller, "—");
    return {
        id: stringValue(firstValue(order, "order_number", "order_code", "id", "order_id", "request_id"), String(index + 1)),
        seller_name: sellerName,
        material: stringValue(firstValue(order, "material", "material_type", "commodity_type"), "—"),
        final_price: stringValue(firstValue(order, "final_price", "finalPrice", "amount"), "—"),
        date_created: stringValue(firstValue(order, "date_created", "created_at", "dateCreated"), "—"),
        trans_type: stringValue(firstValue(order, "trans_type", "transType", "transaction_type"), "—"),
        qty: stringValue(firstValue(order, "qty", "quantity", "quantity_needed"), "—"),
        status: stringValue(firstValue(order, "status", "order_status"), "Pending"),
    };
}

function normalizeActivity(value: unknown, index: number): RecentActivityItem {
    const activity = isRecord(value) ? value : {};
    return {
        id: typeof activity.id === "string" || typeof activity.id === "number" ? activity.id : index + 1,
        type: stringValue(activity.type, "activity"),
        message: stringValue(firstValue(activity, "message", "description", "title", "type"), "Recent activity"),
        time: stringValue(firstValue(activity, "time", "created_at", "date"), "—"),
        icon: stringValue(activity.icon, "•"),
    };
}

function normalizeRecords(value: unknown): DashboardRecord[] {
    return getArray(value).flatMap((record) => {
        if (isRecord(record)) return [record];
        if (typeof record === "string" || typeof record === "number") return [{ name: record }];
        return [];
    });
}

function normalizeDashboardData(response: unknown): BuyerDashboardData {
    const root = isRecord(response) ? response : {};
    const payload = isRecord(root.data) ? root.data : root;
    const statsValue = isRecord(payload.stats) ? payload.stats : {};
    const chartsValue = isRecord(payload.charts) ? payload.charts : {};

    return {
        stats: {
            active_requests: numberValue(statsValue.active_requests),
            total_requests: numberValue(statsValue.total_requests),
            new_offer_received: numberValue(statsValue.new_offer_received),
            ongoing_orders: numberValue(statsValue.ongoing_orders),
            completed_orders: numberValue(statsValue.completed_orders),
            total_spent: numberValue(statsValue.total_spent),
        },
        available_materials: normalizeRecords(payload.available_materials),
        charts: {
            spending_tracker: normalizeChartPoints(chartsValue.spending_tracker, "amount"),
            weekly_purchase_trend: normalizeChartPoints(chartsValue.weekly_purchase_trend, "value"),
        },
        my_requests: getArray(payload.my_requests ?? payload.recent_requests).map(normalizeRequest),
        recent_offers: normalizeRecords(payload.recent_offers),
        recent_orders: getArray(payload.recent_orders).map(normalizeOrder),
        recent_activity: getArray(payload.recent_activity).map(normalizeActivity),
    };
}

export default function DashboardView() {
    const [dashboardData, setDashboardData] = useState<BuyerDashboardData>(emptyDashboardData);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;

        const fetchDashboardData = async () => {
            try {
                const response = await buyersApi.getDashboard();
                if (!isMounted) return;
                setDashboardData(normalizeDashboardData(response));
                setLoadError(null);
            } catch (error: unknown) {
                if (!isMounted) return;
                setLoadError(error instanceof Error ? error.message : "Unable to load dashboard data.");
            } finally {
                if (isMounted) setIsLoading(false);
            }
        };

        void fetchDashboardData();
        return () => {
            isMounted = false;
        };
    }, []);

    const chartData = useMemo(() => {
        const spending = dashboardData.charts.spending_tracker;
        const purchases = dashboardData.charts.weekly_purchase_trend;
        const points = new Map<string, { day: string; amount: number; purchases: number }>();

        spending.forEach((point, index) => {
            const key = point.date || point.day || String(index);
            points.set(key, {
                day: point.day || point.date || "—",
                amount: numberValue(point.amount),
                purchases: 0,
            });
        });

        purchases.forEach((point, index) => {
            const key = point.date || point.day || String(index);
            const existing = points.get(key) ?? {
                day: point.day || point.date || "—",
                amount: 0,
                purchases: 0,
            };
            existing.purchases = numberValue(point.value);
            points.set(key, existing);
        });

        return Array.from(points.values());
    }, [dashboardData.charts]);

    return (
        <div className="relative w-full bg-white">
            {isLoading && (
                <div className="absolute inset-0 z-50 flex min-h-[400px] items-center justify-center bg-white/50 backdrop-blur-sm">
                    <div className="h-12 w-12 animate-spin rounded-full border-b-2 border-[#144E42]" />
                </div>
            )}
            <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <DashboardHeader />
                <WalletCard />
                {loadError && (
                    <p role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        Dashboard data could not be loaded: {loadError}
                    </p>
                )}
                <StatsCards stats={dashboardData.stats} />

                <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <EarningsChart data={chartData} />
                    <RecentActivity activities={dashboardData.recent_activity} />
                </div>

                <DashboardCollections
                    materials={dashboardData.available_materials}
                    offers={dashboardData.recent_offers}
                />
                <RecentRequestsTable requests={dashboardData.my_requests} />
                <OngoingOrdersTable orders={dashboardData.recent_orders} />
            </div>
        </div>
    );
}
