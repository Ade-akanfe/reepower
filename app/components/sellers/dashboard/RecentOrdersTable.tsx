import React from "react";
import Link from "next/link";

interface Order {
    id?: string | number;
    requestId: string;
    buyerName: string;
    buyerAvatar?: string;
    material: string;
    qty: string;
    pricePerKg: string;
    amountPaid: string;
    dateCreated: string;
    status: string;
}

interface RecentOrdersTableProps {
    orders: Order[];
}

function getOrderStatusClass(status: string): string {
    const normalized = status.toLowerCase().replace(/[-\s]/g, "_");
    return ["completed", "complete"].includes(normalized)
        ? "bg-[#E8F5E9] text-[#2E7D32]"
        : "bg-yellow-100 text-yellow-700";
}

export default function RecentOrdersTable({ orders }: RecentOrdersTableProps) {
    return (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-8">
            <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-black font-parkinsans">
                        Recent Orders
                    </h2>
                    <Link
                        href="/sellers/orders"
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
                                Order Number
                            </th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                Buyer Name
                            </th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                Material
                            </th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                Qty
                            </th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                Price/kg
                            </th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                Amount Paid
                            </th>
                            <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                Date Created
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
                        {orders.length === 0 ? (
                            <tr>
                                <td colSpan={9} className="px-6 py-6 text-center text-sm text-gray-500">
                                    No recent orders yet
                                </td>
                            </tr>
                        ) : orders.map((order, index) => (
                            <tr key={order.id ?? index} className="hover:bg-gray-50 transition-colors">
                                <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                    {order.requestId}
                                </td>
                                <td className="px-6 py-4 text-sm">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-full bg-orange-200 flex items-center justify-center text-xs font-semibold text-orange-700">
                                            {order.buyerName.charAt(0).toUpperCase()}
                                        </div>
                                        <span className="text-black font-parkinsans">{order.buyerName}</span>
                                    </div>
                                </td>
                                <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                    {order.material}
                                </td>
                                <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                    {order.qty}
                                </td>
                                <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                    {order.pricePerKg}
                                </td>
                                <td className="px-6 py-4 text-sm text-black font-parkinsans font-semibold">
                                    {order.amountPaid}
                                </td>
                                <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                    {order.dateCreated}
                                </td>
                                <td className="px-6 py-4 text-sm">
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getOrderStatusClass(order.status)}`}>
                                        {order.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-sm">
                                    <Link href={`/sellers/orders/${encodeURIComponent(order.requestId)}`} aria-label={`View order ${order.requestId}`} className="inline-flex rounded p-1.5 transition-colors hover:bg-gray-100">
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
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
