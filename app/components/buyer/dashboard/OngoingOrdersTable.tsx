import React from "react";
import Link from "next/link";

interface Order {
    id?: string | number;
    seller_name?: string;
    sellerName?: string;
    material?: string;
    final_price?: string;
    finalPrice?: string;
    date_created?: string;
    dateCreated?: string;
    trans_type?: string;
    transType?: string;
    qty?: string;
    status?: string;
}

interface OngoingOrdersTableProps {
    orders: Order[];
}

function getOrderStatusClass(status: string): string {
    const normalized = status.toLowerCase().replace(/[-\s]/g, "_");
    return ["completed", "complete"].includes(normalized)
        ? "bg-[#E8F5E9] text-[#2E7D32]"
        : "bg-[#FFF9C4] text-[#F57F17]";
}

export default function OngoingOrdersTable({ orders }: OngoingOrdersTableProps) {
    const list = orders && orders.length > 0 ? orders : [];

    return (
        <>
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-black font-parkinsans">
                            Ongoing Orders
                        </h2>
                        <Link
                            href="/buyers/orders"
                            className="text-sm text-[#144E42] font-semibold hover:underline"
                        >
                            See All
                        </Link>
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Request ID
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Seller Name
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Material
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Final Price
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Date Created
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Trans Type
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Qty
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Status
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Action
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {list.length === 0 ? (
                                <tr>
                                    <td colSpan={9} className="px-6 py-6 text-center text-sm text-gray-500">
                                        No ongoing orders yet
                                    </td>
                                </tr>
                            ) : (
                                list.slice(0, 3).map((order, index) => (
                                    <tr key={order.id ?? index} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {order.id ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {order.sellerName ?? order.seller_name ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {order.material ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans font-semibold">
                                            {order.finalPrice ?? order.final_price ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {order.dateCreated ?? order.date_created ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {order.transType ?? order.trans_type ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {order.qty ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm">
                                            <span className={`inline-flex max-w-full items-center justify-center whitespace-normal break-words rounded-full px-3 py-1 text-center text-xs font-semibold leading-tight ${getOrderStatusClass(order.status ?? "Pending")}`}>
                                                {order.status ?? "Pending"}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm">
                                            <div className="relative group">
                                                <Link href={`/buyers/orders/track-order/${encodeURIComponent(String(order.id ?? ""))}`} aria-label={`View order ${order.id ?? ""}`} className="inline-flex rounded p-1 transition-colors hover:bg-gray-100">
                                                    <svg
                                                        xmlns="http://www.w3.org/2000/svg"
                                                        fill="none"
                                                        viewBox="0 0 24 24"
                                                        strokeWidth={1.5}
                                                        stroke="currentColor"
                                                        className="w-5 h-5 text-gray-600"
                                                    >
                                                        <path
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                            d="M12 6.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 12.75a.75.75 0 110-1.5.75.75 0 010 1.5zM12 18.75a.75.75 0 110-1.5.75.75 0 010 1.5z"
                                                        />
                                                    </svg>
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </>
    );
}
