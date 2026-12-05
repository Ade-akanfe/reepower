"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api-client";
import { OrderStatus, OrderTab, ordersApi } from "@/lib/api/orders-api";
import OrdersPagination from "@/app/components/buyer/orders/OrdersPagination";
import LoadingDots from "@/app/components/shared/LoadingDots";

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to load your orders.";
}

function formatDate(value: string): string {
    if (!value || value === "—") return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function getStatusClass(status: string): string {
    const normalized = status.toLowerCase().replace(/[-\s]/g, "_");
    if (normalized === "completed" || normalized === "complete") return "bg-[#E8F5E9] text-[#2E7D32]";
    if (normalized === "cancelled") return "bg-red-100 text-red-700";
    return "bg-[#FFF9C4] text-[#F57F17]";
}

const statusOptions: { value: OrderStatus | ""; label: string }[] = [
    { value: "", label: "All statuses" },
    { value: "pending_payment", label: "Pending payment" },
    { value: "preparing", label: "Preparing" },
    { value: "ready_for_pickup", label: "Ready for pickup" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
];

export default function SellerOrdersView() {
    const [activeTab, setActiveTab] = useState<OrderTab>("all");
    const [statusFilter, setStatusFilter] = useState<OrderStatus | "">("");
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [showMobileFilters, setShowMobileFilters] = useState(false);

    useEffect(() => {
        const timer = window.setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
        return () => window.clearTimeout(timer);
    }, [searchQuery]);

    const ordersQuery = useQuery({
        queryKey: ["sellerOrders", activeTab, statusFilter, currentPage, debouncedSearch],
        queryFn: () => ordersApi.getOrders({
            role: "seller",
            tab: activeTab,
            status: statusFilter || undefined,
            page: currentPage,
            limit: 10,
            search: debouncedSearch,
        }),
        retry: false,
        placeholderData: keepPreviousData,
    });

    const orders = ordersQuery.data?.orders ?? [];
    const totalPages = Math.max(1, ordersQuery.data?.totalPages ?? 1);
    const errorMessage = ordersQuery.error ? getErrorMessage(ordersQuery.error) : "";

    return (
        <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h1 className="font-parkinsans text-2xl font-bold text-black sm:text-3xl">My Orders</h1>
                <Link
                    href="/sellers/inventory/create"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#B8EE7D] px-5 py-3 font-parkinsans font-semibold text-[#144E42] transition-colors hover:bg-[#a3d96b]"
                >
                    <span aria-hidden="true" className="text-xl leading-none">+</span>
                    Add Product to Inventory
                </Link>
            </div>

            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
                <div className="relative block flex-1">
                    <span className="sr-only">Search orders</span>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(event) => {
                            setSearchQuery(event.target.value);
                            setCurrentPage(1);
                        }}
                        placeholder="Search orders"
                        className="h-12 w-full rounded-lg border border-gray-300 py-0 pl-11 pr-14 text-left font-parkinsans leading-none text-black outline-none transition-all focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                    />
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                        aria-hidden="true"
                        className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                    </svg>
                    <button
                        type="button"
                        aria-label="Filter orders"
                        aria-expanded={showMobileFilters}
                        aria-controls="seller-order-mobile-status-menu"
                        onClick={() => setShowMobileFilters((visible) => !visible)}
                        className={`absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-[#144E42] transition-colors hover:bg-gray-100 sm:hidden ${
                            showMobileFilters || statusFilter ? "bg-[#E8F5E9]" : ""
                        }`}
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth={1.8}
                            stroke="currentColor"
                            className="h-5 w-5"
                            aria-hidden="true"
                        >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 5h16l-6.5 7.5v5l-3 1.5v-6.5L4 5Z" />
                        </svg>
                    </button>
                    {showMobileFilters && (
                        <div
                            id="seller-order-mobile-status-menu"
                            role="group"
                            aria-label="Filter orders by status"
                            className="absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-gray-200 bg-white p-2 shadow-xl sm:hidden"
                        >
                            <p className="px-3 py-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                Status
                            </p>
                            {statusOptions.map((option) => (
                                <button
                                    key={option.value || "all"}
                                    type="button"
                                    aria-pressed={statusFilter === option.value}
                                    onClick={() => {
                                        setStatusFilter(option.value);
                                        setCurrentPage(1);
                                        setShowMobileFilters(false);
                                    }}
                                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                                        statusFilter === option.value
                                            ? "bg-[#E8F5E9] font-semibold text-[#144E42]"
                                            : "text-gray-700 hover:bg-gray-50"
                                    }`}
                                >
                                    {option.label}
                                    {statusFilter === option.value && <span aria-hidden="true">✓</span>}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
                <select
                    id="seller-order-status-filter"
                    aria-label="Filter orders by status"
                    value={statusFilter}
                    onChange={(event) => {
                        setStatusFilter(event.target.value as OrderStatus | "");
                        setCurrentPage(1);
                    }}
                    className="select-chevron hidden h-12 min-w-48 appearance-none rounded-lg border border-gray-300 bg-white py-0 pl-4 pr-10 text-left font-parkinsans leading-none text-black focus:border-[#144E42] focus:outline-none sm:block"
                >
                    {statusOptions.map((option) => (
                        <option key={option.value || "all"} value={option.value}>{option.label}</option>
                    ))}
                </select>
            </div>

            <div className="mb-5 flex flex-wrap justify-center gap-3 sm:justify-start">
                {(["all", "ongoing", "completed", "cancelled"] as const).map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        onClick={() => {
                            setActiveTab(tab);
                            setCurrentPage(1);
                        }}
                        aria-pressed={activeTab === tab}
                        className={`rounded-lg px-5 py-2.5 font-parkinsans font-semibold capitalize transition-colors ${
                            activeTab === tab
                                ? "bg-[#144E42] text-white"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                        }`}
                    >
                        {tab}
                    </button>
                ))}
            </div>

            <section className="mb-6 overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1050px]">
                        <thead className="bg-[#E8F5E9]">
                            <tr>
                                {["Request ID", "Buyer Name", "Material", "Final Price", "Date Created", "Trans Type", "Qty", "Status", "Action"].map((heading) => (
                                    <th key={heading} scope="col" className="px-5 py-4 text-left font-parkinsans text-sm font-semibold text-black">
                                        {heading}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {ordersQuery.isLoading ? (
                                <tr>
                                    <td colSpan={9} className="px-6 py-12 text-center">
                                        <LoadingDots text="Loading orders..." />
                                    </td>
                                </tr>
                            ) : errorMessage ? (
                                <tr>
                                    <td colSpan={9} className="px-6 py-12 text-center" role="alert">
                                        <p className="text-sm text-red-600">{errorMessage}</p>
                                        <button
                                            type="button"
                                            onClick={() => void ordersQuery.refetch()}
                                            className="mt-2 text-sm font-semibold text-[#144E42] underline"
                                        >
                                            Try again
                                        </button>
                                    </td>
                                </tr>
                            ) : orders.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-6 py-12 text-center text-sm text-gray-500">
                                        No {activeTab} orders found.
                                    </td>
                                </tr>
                            ) : orders.map((order) => (
                                <tr key={order.id} className="hover:bg-gray-50">
                                    <td className="px-5 py-5 text-sm text-black">
                                        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-gray-400" />
                                        {order.requestId}
                                    </td>
                                    <td className="px-5 py-5 text-sm text-black">{order.buyerName}</td>
                                    <td className="px-5 py-5 text-sm text-black">{order.material}</td>
                                    <td className="px-5 py-5 text-sm font-semibold text-black">{order.finalPrice}</td>
                                    <td className="px-5 py-5 text-sm text-black">{formatDate(order.dateCreated)}</td>
                                    <td className="px-5 py-5 text-sm text-black">{order.transType}</td>
                                    <td className="px-5 py-5 text-sm text-black">{order.qty}</td>
                                    <td className="px-5 py-5 text-sm">
                                        <span className={`inline-flex max-w-full items-center justify-center whitespace-normal break-words rounded-full px-3 py-1 text-center text-xs font-semibold capitalize leading-tight ${getStatusClass(order.status)}`}>
                                            {order.status.replace(/[_-]/g, " ")}
                                        </span>
                                    </td>
                                    <td className="px-5 py-5 text-sm">
                                        <Link
                                            href={`/sellers/orders/${encodeURIComponent(order.orderNumber)}`}
                                            aria-label={`View order ${order.requestId}`}
                                            title="View order details"
                                            className="inline-flex rounded-md p-1 text-gray-600 hover:bg-gray-100 hover:text-[#144E42]"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true" className="h-5 w-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 12.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 18.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z" />
                                            </svg>
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {ordersQuery.data && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-gray-500">
                        {ordersQuery.data.total.toLocaleString()} order{ordersQuery.data.total === 1 ? "" : "s"}
                    </p>
                    <OrdersPagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        setCurrentPage={setCurrentPage}
                    />
                </div>
            )}
        </main>
    );
}
