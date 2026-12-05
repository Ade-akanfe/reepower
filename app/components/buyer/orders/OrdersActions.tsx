"use client";

import Link from "next/link";
import { useState } from "react";
import { OrderStatus } from "@/lib/api/orders-api";

interface OrdersActionsProps {
    searchQuery: string;
    setSearchQuery: (query: string) => void;
    status: OrderStatus | "";
    setStatus: (status: OrderStatus | "") => void;
}

const statusOptions: { value: OrderStatus | ""; label: string }[] = [
    { value: "", label: "All statuses" },
    { value: "pending_payment", label: "Pending payment" },
    { value: "preparing", label: "Preparing" },
    { value: "ready_for_pickup", label: "Ready for pickup" },
    { value: "completed", label: "Completed" },
    { value: "cancelled", label: "Cancelled" },
];

export default function OrdersActions({
    searchQuery,
    setSearchQuery,
    status,
    setStatus,
}: OrdersActionsProps) {
    const [showMobileFilters, setShowMobileFilters] = useState(false);

    return (
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:flex-wrap">
            <div className="flex-1">
                <div className="relative">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search orders"
                        className="h-12 w-full rounded-lg border border-gray-300 py-0 pl-12 pr-14 text-left font-parkinsans leading-none text-black outline-none transition-all focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42] focus:ring-opacity-20"
                    />
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                        className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                        />
                    </svg>
                    <button
                        type="button"
                        aria-label="Filter orders"
                        aria-expanded={showMobileFilters}
                        aria-controls="buyer-order-mobile-status-menu"
                        onClick={() => setShowMobileFilters((visible) => !visible)}
                        className={`absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-[#144E42] transition-colors hover:bg-gray-100 sm:hidden ${
                            showMobileFilters || status ? "bg-[#E8F5E9]" : ""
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
                            id="buyer-order-mobile-status-menu"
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
                                    aria-pressed={status === option.value}
                                    onClick={() => {
                                        setStatus(option.value);
                                        setShowMobileFilters(false);
                                    }}
                                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${
                                        status === option.value
                                            ? "bg-[#E8F5E9] font-semibold text-[#144E42]"
                                            : "text-gray-700 hover:bg-gray-50"
                                    }`}
                                >
                                    {option.label}
                                    {status === option.value && <span aria-hidden="true">✓</span>}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <select
                id="buyer-order-status-filter"
                aria-label="Filter orders by status"
                value={status}
                onChange={(event) => setStatus(event.target.value as OrderStatus | "")}
                className="select-chevron hidden h-12 min-w-48 appearance-none rounded-lg border border-gray-300 bg-white py-0 pl-4 pr-10 text-left font-parkinsans leading-none text-black focus:border-[#144E42] focus:outline-none sm:block"
            >
                {statusOptions.map((option) => (
                    <option key={option.value || "all"} value={option.value}>{option.label}</option>
                ))}
            </select>
            <Link
                href="/buyers/buy-requests/create"
                className="flex items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#B8EE7D] px-6 py-3 font-parkinsans font-semibold text-[#144E42] transition-colors hover:bg-[#a3d96b]"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    className="w-5 h-5"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 4.5v15m7.5-7.5h-15"
                    />
                </svg>
                Create New Buy Request
            </Link>
        </div>
    );
}
