"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import {
    InventoryStockFilter,
    sellersApi,
} from "@/lib/api/sellers-api";
import InventoryListingActions from "./InventoryListingActions";
import LoadingDots from "../../shared/LoadingDots";

interface ListingFilters {
    min_price?: number;
    max_price?: number;
    stock_status?: InventoryStockFilter;
}

const pageSize = 10;

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to load inventory listings.";
}

function formatPrice(value: number): string {
    return `₦${Number(value).toLocaleString()}`;
}

export default function InventoryListingsPage() {
    const [page, setPage] = useState(1);
    const [reloadKey, setReloadKey] = useState(0);
    const [filterForm, setFilterForm] = useState({
        min_price: "",
        max_price: "",
        stock_status: "" as "" | InventoryStockFilter,
    });
    const [filters, setFilters] = useState<ListingFilters>({});

    const listingsQuery = useQuery({
        queryKey: ["sellerListings", page, filters, reloadKey],
        queryFn: async () => {
            const response = await sellersApi.getListings({ page, limit: pageSize, ...filters });
            if (!response.success) {
                throw new Error(response.message || "Unable to load inventory listings.");
            }
            return response;
        },
        retry: false,
    });
    const listings = Array.isArray(listingsQuery.data?.data) ? listingsQuery.data.data : [];
    const isLoading = listingsQuery.isLoading || listingsQuery.isFetching;
    const errorMessage = listingsQuery.error ? getErrorMessage(listingsQuery.error) : "";
    const totalPages = Math.max(
        1,
        listingsQuery.data?.pagination?.totalPages
            ?? listingsQuery.data?.pages
            ?? listingsQuery.data?.total_pages
            ?? (listingsQuery.data?.pagination?.total
                ? Math.ceil(listingsQuery.data.pagination.total / pageSize)
                : listingsQuery.data?.total
                    ? Math.ceil(listingsQuery.data.total / pageSize)
                    : 1),
    );

    const handleApplyFilters = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const minPrice = filterForm.min_price === "" ? undefined : Number(filterForm.min_price);
        const maxPrice = filterForm.max_price === "" ? undefined : Number(filterForm.max_price);
        if (minPrice !== undefined && maxPrice !== undefined && maxPrice < minPrice) {
            toast.error("Maximum price must be greater than or equal to minimum price.");
            return;
        }

        setPage(1);
        setFilters({
            min_price: minPrice,
            max_price: maxPrice,
            stock_status: filterForm.stock_status || undefined,
        });
    };

    const handleClearFilters = () => {
        setFilterForm({ min_price: "", max_price: "", stock_status: "" });
        setFilters({});
        setPage(1);
    };

    const handleListingChanged = (change: "updated" | "deleted") => {
        if (change === "deleted" && listings.length === 1 && page > 1) {
            setPage((current) => Math.max(1, current - 1));
            return;
        }
        setReloadKey((key) => key + 1);
    };

    return (
        <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <header className="flex flex-col gap-4 border-b border-gray-200 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                    <div>
                        <h2 id="inventory-listings-title" className="text-xl font-bold text-[#144E42] sm:text-2xl">
                            My Inventory
                        </h2>
                        <p className="mt-1 text-sm text-gray-500">View, filter, update, or remove your product listings.</p>
                    </div>
                    <Link
                        href="/sellers/inventory/create"
                        className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#B8EE7D] px-4 py-2.5 text-sm font-semibold text-[#144E42] hover:bg-[#a3d96b]"
                    >
                        Add to Product Inventory
                    </Link>
                </header>

                <form onSubmit={handleApplyFilters} className="grid grid-cols-1 gap-3 border-b border-gray-200 bg-gray-50 px-5 py-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.2fr_auto_auto] sm:px-7">
                    <div>
                        <label htmlFor="inventory-min-price" className="mb-1 block text-xs font-semibold text-gray-600">Minimum price</label>
                        <input
                            id="inventory-min-price"
                            type="number"
                            min="0"
                            step="any"
                            placeholder="Min price/kg"
                            value={filterForm.min_price}
                            onChange={(event) => setFilterForm((previous) => ({ ...previous, min_price: event.target.value }))}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-black"
                        />
                    </div>
                    <div>
                        <label htmlFor="inventory-max-price" className="mb-1 block text-xs font-semibold text-gray-600">Maximum price</label>
                        <input
                            id="inventory-max-price"
                            type="number"
                            min={filterForm.min_price || "0"}
                            step="any"
                            placeholder="Max price/kg"
                            value={filterForm.max_price}
                            onChange={(event) => setFilterForm((previous) => ({ ...previous, max_price: event.target.value }))}
                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-black"
                        />
                    </div>
                    <div>
                        <label htmlFor="inventory-stock-status" className="mb-1 block text-xs font-semibold text-gray-600">Stock status</label>
                        <select
                            id="inventory-stock-status"
                            value={filterForm.stock_status}
                            onChange={(event) => setFilterForm((previous) => ({
                                ...previous,
                                stock_status: event.target.value as "" | InventoryStockFilter,
                            }))}
                            className="select-chevron w-full appearance-none rounded-lg border border-gray-300 bg-white py-2 pl-3 pr-10 text-sm text-black"
                        >
                            <option value="">All stock statuses</option>
                            <option value="low_stock">Low stock</option>
                            <option value="in_stock">In stock</option>
                            <option value="out_of_stock">Out of stock</option>
                        </select>
                    </div>
                    <button type="submit" className="self-end rounded-lg bg-[#144E42] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0f3b32]">Apply filters</button>
                    <button type="button" onClick={handleClearFilters} className="self-end rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100">Clear</button>
                </form>

                <div className="overflow-x-auto">
                    {isLoading ? (
                        <div className="flex min-h-64 items-center justify-center">
                            <LoadingDots text="Loading inventory listings..." />
                        </div>
                    ) : errorMessage ? (
                        <div className="flex min-h-64 flex-col items-center justify-center gap-3 px-5 text-center">
                            <p role="alert" className="text-sm text-red-600">{errorMessage}</p>
                            <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">Try again</button>
                        </div>
                    ) : (
                        <table className="w-full min-w-[850px]">
                            <thead className="sticky top-0 bg-white shadow-sm">
                                <tr>
                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Material</th>
                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Available</th>
                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Price/kg</th>
                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Location</th>
                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Stock</th>
                                    <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">Listed</th>
                                    <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-gray-500">Action</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {listings.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-5 py-12 text-center text-sm text-gray-500">No inventory listings match these filters.</td>
                                    </tr>
                                ) : listings.map((listing) => (
                                    <tr key={listing.id} className="hover:bg-gray-50">
                                        <td className="px-5 py-4 text-sm font-semibold text-gray-900">{listing.material_type}</td>
                                        <td className="px-5 py-4 text-sm text-gray-700">{Number(listing.quantity_available).toLocaleString()} kg</td>
                                        <td className="px-5 py-4 text-sm text-gray-700">
                                            {formatPrice(listing.min_price_per_kg)} - {formatPrice(listing.max_price_per_kg)}
                                        </td>
                                        <td className="px-5 py-4 text-sm text-gray-700">{listing.location}</td>
                                        <td className="px-5 py-4 text-sm text-gray-700">{listing.stock_label || listing.stock_status || "—"}</td>
                                        <td className="px-5 py-4 text-sm text-gray-700">
                                            {listing.created_at ? new Date(listing.created_at).toLocaleDateString() : "—"}
                                        </td>
                                        <td className="px-5 py-4 text-right">
                                            <InventoryListingActions listing={listing} onChanged={handleListingChanged} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>

                <footer className="flex items-center justify-between border-t border-gray-200 px-5 py-4 sm:px-7">
                    <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
                    <div className="flex gap-2">
                        <button
                            type="button"
                            onClick={() => setPage((current) => Math.max(1, current - 1))}
                            disabled={page <= 1 || isLoading}
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Previous
                        </button>
                        <button
                            type="button"
                            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                            disabled={page >= totalPages || isLoading}
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Next
                        </button>
                    </div>
                </footer>
            </section>
        </main>
    );
}
