"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { OrderStatus, ordersApi } from "@/lib/api/orders-api";
import OrdersActions from "./OrdersActions";
import OrdersTabs from "./OrdersTabs";
import OrdersTable from "./OrdersTable";
import OrdersPagination from "./OrdersPagination";

type ActiveTab = "all" | "ongoing" | "completed" | "cancelled";

export default function OrdersView() {
    const [activeTab, setActiveTab] = useState<ActiveTab>("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [status, setStatus] = useState<OrderStatus | "">("");
    const [currentPage, setCurrentPage] = useState(1);
    useEffect(() => {
        const timeout = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
        return () => window.clearTimeout(timeout);
    }, [searchQuery]);

    const ordersQuery = useQuery({
        queryKey: ["orders", "buyer", activeTab, status, debouncedSearch, currentPage],
        queryFn: () => ordersApi.getOrders({
            role: "buyer",
            tab: activeTab,
            status: status || undefined,
            page: currentPage,
            limit: 10,
            search: debouncedSearch || undefined,
        }),
        placeholderData: keepPreviousData,
    });
    const orders = ordersQuery.data?.orders ?? [];
    const totalPages = ordersQuery.data?.totalPages ?? 0;
    const isLoading = ordersQuery.isPending;
    const error = ordersQuery.error instanceof Error
        ? ordersQuery.error.message
        : ordersQuery.error
            ? "Unable to load your orders."
            : null;

    const resetPage = () => setCurrentPage(1);
    const handleTabChange = (tab: ActiveTab) => {
        setActiveTab(tab);
        resetPage();
    };
    const handleSearchChange = (query: string) => {
        setSearchQuery(query);
        resetPage();
    };
    const handleStatusChange = (nextStatus: OrderStatus | "") => {
        setStatus(nextStatus);
        resetPage();
    };
    return (
        <div className="w-full bg-white">
            <div className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
                <div className="mb-8">
                    <h1 className="font-parkinsans text-3xl font-bold text-black sm:text-4xl lg:text-5xl">
                        My Orders
                    </h1>
                </div>

                <OrdersActions
                    searchQuery={searchQuery}
                    setSearchQuery={handleSearchChange}
                    status={status}
                    setStatus={handleStatusChange}
                />
                <OrdersTabs activeTab={activeTab} setActiveTab={handleTabChange} />

                {error && (
                    <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        {error}
                    </p>
                )}

                <OrdersTable orders={orders} isLoading={isLoading} />

                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <p aria-live="polite" className="text-sm text-gray-500">
                        {isLoading ? "Loading orders..." : `Showing ${orders.length} order${orders.length === 1 ? "" : "s"}`}
                    </p>
                    <OrdersPagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        setCurrentPage={setCurrentPage}
                    />
                </div>
            </div>
        </div>
    );
}
