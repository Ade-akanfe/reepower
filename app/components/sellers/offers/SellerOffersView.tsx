"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/lib/api-client";
import { offersApi, SellerOffer } from "@/lib/api/offers-api";
import OrdersPagination from "@/app/components/buyer/orders/OrdersPagination";
import LoadingDots from "@/app/components/shared/LoadingDots";
import CancelOfferModal from "./CancelOfferModal";

const pageSize = 10;
type OfferStatusTab = "pending" | "accepted" | "rejected" | "cancelled";

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to load your offers.";
}

function formatDate(value: string): string {
    if (!value) return "—";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

function getStatusClass(status: string): string {
    const normalized = status.toLowerCase();
    if (normalized === "accepted") return "bg-green-100 text-green-700";
    if (normalized === "rejected" || normalized === "cancelled") return "bg-red-100 text-red-700";
    return "bg-yellow-100 text-yellow-800";
}

function offerAllows(offer: SellerOffer, action: "edit" | "cancel"): boolean {
    if (offer.actions) return offer.actions.includes(action);
    return offer.status.toLowerCase() === "pending";
}

export default function SellerOffersView() {
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState<OfferStatusTab>("pending");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [openMenuId, setOpenMenuId] = useState<number | null>(null);
    const [cancelTarget, setCancelTarget] = useState<SellerOffer | null>(null);
    const [cancellingId, setCancellingId] = useState<number | null>(null);
    const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);
    const actionButtonRef = useRef<HTMLButtonElement | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);

    const offersQuery = useQuery({
        queryKey: ["sellerOffers", "sent", activeTab, page],
        queryFn: async () => {
            const response = await offersApi.getOffers({
                box: "sent",
                status: activeTab,
                page,
                limit: pageSize,
            });
            if (!response.success) {
                throw new Error(response.message || "Unable to load your offers.");
            }
            return response;
        },
        retry: false,
    });

    const offers = offersQuery.data?.data ?? [];
    const visibleOffers = useMemo(() => {
        const searchTerm = search.trim().toLowerCase();
        return offers.filter((offer) => {
            const matchesSearch = !searchTerm
                || offer.buyer?.name.toLowerCase().includes(searchTerm)
                || offer.buyer?.business_name?.toLowerCase().includes(searchTerm)
                || offer.request.material_type.toLowerCase().includes(searchTerm)
                || String(offer.id).includes(searchTerm);
            return matchesSearch;
        });
    }, [offers, search]);

    const totalPages = Math.max(1, offersQuery.data?.pagination?.totalPages ?? 1);
    const errorMessage = offersQuery.error ? getErrorMessage(offersQuery.error) : "";
    const openOffer = visibleOffers.find((offer) => offer.id === openMenuId);

    useEffect(() => {
        if (openMenuId === null) return;

        const closeMenu = () => {
            setOpenMenuId(null);
            setMenuPosition(null);
        };
        const handlePointerDown = (event: PointerEvent) => {
            const target = event.target as Node;
            if (menuRef.current?.contains(target) || actionButtonRef.current?.contains(target)) return;
            closeMenu();
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") closeMenu();
        };

        document.addEventListener("pointerdown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        window.addEventListener("scroll", closeMenu, true);
        window.addEventListener("resize", closeMenu);
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
            window.removeEventListener("scroll", closeMenu, true);
            window.removeEventListener("resize", closeMenu);
        };
    }, [openMenuId]);

    const toggleActionsMenu = (event: React.MouseEvent<HTMLButtonElement>, offer: SellerOffer) => {
        if (openMenuId === offer.id) {
            setOpenMenuId(null);
            setMenuPosition(null);
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();
        const menuWidth = 176;
        const menuItems = 1
            + Number(offerAllows(offer, "edit"))
            + Number(offerAllows(offer, "cancel"));
        const menuHeight = Math.min(menuItems * 36 + 8, window.innerHeight - 16);
        const hasRoomBelow = window.innerHeight - rect.bottom >= menuHeight + 8;
        const hasRoomAbove = rect.top >= menuHeight + 8;
        const top = hasRoomBelow || !hasRoomAbove
            ? Math.min(rect.bottom + 8, window.innerHeight - menuHeight - 8)
            : rect.top - menuHeight - 8;
        const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));

        actionButtonRef.current = event.currentTarget;
        setMenuPosition({ top, left });
        setOpenMenuId(offer.id);
    };

    const handleCancel = async () => {
        if (!cancelTarget) return;
        setCancellingId(cancelTarget.id);
        try {
            const response = await offersApi.cancelOffer(String(cancelTarget.id));
            if (!response.success) {
                throw new Error(response.message || "Unable to cancel this offer.");
            }
            toast.success(response.message || "Offer cancelled successfully.");
            setCancelTarget(null);
            await queryClient.invalidateQueries({ queryKey: ["sellerOffers"] });
            await queryClient.invalidateQueries({ queryKey: ["sellerOffer", String(cancelTarget.id)] });
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setCancellingId(null);
        }
    };

    return (
        <main className="container mx-auto px-4 py-8 sm:px-6 lg:px-12 xl:px-16">
            <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <h1 className="font-parkinsans text-2xl font-bold text-black sm:text-3xl">My Offers on Requests</h1>
                <Link
                    href="/sellers/inventory/create"
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#B8EE7D] px-5 py-3 font-parkinsans font-semibold text-[#144E42] transition-colors hover:bg-[#a3d96b]"
                >
                    <span aria-hidden="true" className="text-xl leading-none">+</span>
                    Add Product to Inventory
                </Link>
            </header>

            <div className="mb-5 flex flex-col gap-4 sm:flex-row">
                <label className="relative block flex-1">
                    <span className="sr-only">Search offers</span>
                    <input
                        type="search"
                        value={search}
                        onChange={(event) => {
                            setSearch(event.target.value);
                            setPage(1);
                        }}
                        placeholder="Search for product"
                        className="w-full rounded-lg border border-gray-300 py-3 pl-11 pr-4 text-sm text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                    />
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" aria-hidden="true" className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
                    </svg>
                </label>
            </div>

            <div className="mb-5 flex flex-wrap justify-center gap-3 sm:justify-start">
                {(["pending", "accepted", "rejected", "cancelled"] as const).map((tab) => (
                    <button
                        key={tab}
                        type="button"
                        onClick={() => {
                            setActiveTab(tab);
                            setPage(1);
                        }}
                        aria-pressed={activeTab === tab}
                        className={`rounded-lg px-5 py-2.5 font-semibold capitalize transition-colors ${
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
                    <table className="w-full min-w-[1000px]">
                        <thead className="bg-[#E8F5E9]">
                            <tr>
                                {["Buyer's Name", "Needed Request", "Buyer's Offer", "My Offer Price", "Submitted", "Status", "Action"].map((heading) => (
                                    <th key={heading} scope="col" className="px-5 py-4 text-left text-sm font-semibold text-black">
                                        {heading}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {offersQuery.isLoading ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center">
                                        <LoadingDots text="Loading offers..." />
                                    </td>
                                </tr>
                            ) : errorMessage ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center" role="alert">
                                        <p className="text-sm text-red-600">{errorMessage}</p>
                                        <button
                                            type="button"
                                            onClick={() => void offersQuery.refetch()}
                                            className="mt-2 text-sm font-semibold text-[#144E42] underline"
                                        >
                                            Try again
                                        </button>
                                    </td>
                                </tr>
                            ) : visibleOffers.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-6 py-12 text-center text-sm text-gray-500">
                                        No {activeTab} offers found.
                                    </td>
                                </tr>
                            ) : visibleOffers.map((offer) => (
                                <tr key={offer.id} className="hover:bg-gray-50">
                                    <td className="px-5 py-5 text-sm text-black">
                                        {offer.buyer?.business_name || offer.buyer?.name || "—"}
                                    </td>
                                    <td className="px-5 py-5 text-sm text-black">
                                        <span className="block font-medium">{offer.request.material_type}</span>
                                        <span className="text-xs text-gray-500">{offer.request.qty_needed.toLocaleString()} kg needed</span>
                                    </td>
                                    <td className="px-5 py-5 text-sm text-black">{offer.buyer_offer_display}</td>
                                    <td className="px-5 py-5 text-sm font-semibold text-black">{offer.my_offer_price_display}</td>
                                    <td className="px-5 py-5 text-sm text-black">{formatDate(offer.submitted_at)}</td>
                                    <td className="px-5 py-5 text-sm">
                                        <span className={`inline-flex max-w-full items-center justify-center whitespace-normal break-words rounded-full px-3 py-1 text-center text-xs font-semibold leading-tight ${getStatusClass(offer.status)}`}>
                                            {offer.status_label || offer.status}
                                        </span>
                                    </td>
                                    <td className="relative px-5 py-5 text-sm">
                                        <button
                                            type="button"
                                            aria-label={`Actions for offer ${offer.id}`}
                                            aria-expanded={openMenuId === offer.id}
                                            onClick={(event) => toggleActionsMenu(event, offer)}
                                            className="rounded-md p-1 text-gray-600 hover:bg-gray-100 hover:text-[#144E42]"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true" className="h-5 w-5">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 12.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5ZM12 18.75a.75.75 0 1 1 0-1.5.75.75 0 0 1 0 1.5Z" />
                                            </svg>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            {offersQuery.data && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm text-gray-500">
                        {offersQuery.data.pagination.total.toLocaleString()} offer{offersQuery.data.pagination.total === 1 ? "" : "s"}
                    </p>
                    <OrdersPagination currentPage={page} totalPages={totalPages} setCurrentPage={setPage} />
                </div>
            )}

            {openOffer && menuPosition && typeof document !== "undefined" && createPortal(
                <div
                    ref={menuRef}
                    className="fixed z-[100] min-w-44 overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-xl"
                    style={{
                        top: menuPosition.top,
                        left: menuPosition.left,
                        maxHeight: "calc(100vh - 16px)",
                    }}
                >
                    <Link
                        href={`/sellers/offers/${openOffer.id}`}
                        onClick={() => {
                            setOpenMenuId(null);
                            setMenuPosition(null);
                        }}
                        className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                        View Details
                    </Link>
                    {offerAllows(openOffer, "edit") && (
                        <Link
                            href={`/sellers/offers/${openOffer.id}?edit=1`}
                            onClick={() => {
                                setOpenMenuId(null);
                                setMenuPosition(null);
                            }}
                            className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                        >
                            Edit Offer
                        </Link>
                    )}
                    {offerAllows(openOffer, "cancel") && (
                        <button
                            type="button"
                            onClick={() => {
                                setOpenMenuId(null);
                                setMenuPosition(null);
                                setCancelTarget(openOffer);
                            }}
                            className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                        >
                            Cancel Offer
                        </button>
                    )}
                </div>,
                document.body,
            )}

            <CancelOfferModal
                isOpen={cancelTarget !== null}
                isLoading={cancellingId !== null}
                onClose={() => setCancelTarget(null)}
                onConfirm={handleCancel}
            />
        </main>
    );
}
