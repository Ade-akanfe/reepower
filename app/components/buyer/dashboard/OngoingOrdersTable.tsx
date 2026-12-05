import React, { useEffect, useState } from "react";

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
    const [isModalOpen, setIsModalOpen] = useState(false);

    useEffect(() => {
        if (!isModalOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setIsModalOpen(false);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isModalOpen]);

    const list = orders && orders.length > 0 ? orders : [];

    return (
        <>
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-black font-parkinsans">
                            Ongoing Orders
                        </h2>
                        <button
                            type="button"
                            onClick={() => setIsModalOpen(true)}
                            className="text-sm text-[#144E42] font-semibold hover:underline"
                        >
                            See All
                        </button>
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
                                                <button className="p-1 hover:bg-gray-100 rounded transition-colors">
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
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />

                    <div className="relative z-10 w-full max-w-4xl rounded-2xl bg-white p-6 shadow-2xl">
                        <div className="mb-5 flex items-center justify-between">
                            <h3 className="text-xl font-bold text-black font-parkinsans">All Ongoing Orders</h3>
                            <button
                                type="button"
                                onClick={() => setIsModalOpen(false)}
                                className="rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
                                aria-label="Close ongoing orders modal"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {list.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-sm text-gray-500">
                                No ongoing orders yet
                            </div>
                        ) : (
                            <div className="modal-scrollbar max-h-[70vh] overflow-y-auto">
                                <table className="w-full text-left">
                                    <thead className="bg-gray-50 text-sm text-black font-parkinsans">
                                        <tr>
                                            <th className="px-4 py-3">Request ID</th>
                                            <th className="px-4 py-3">Seller Name</th>
                                            <th className="px-4 py-3">Material</th>
                                            <th className="px-4 py-3">Final Price</th>
                                            <th className="px-4 py-3">Date</th>
                                            <th className="px-4 py-3">Trans Type</th>
                                            <th className="px-4 py-3">Qty</th>
                                            <th className="px-4 py-3">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200 text-sm">
                                        {list.map((order, index) => (
                                            <tr key={order.id ?? index}>
                                                <td className="px-4 py-3 text-black font-parkinsans">{order.id ?? "—"}</td>
                                                <td className="px-4 py-3">{order.sellerName ?? order.seller_name ?? "—"}</td>
                                                <td className="px-4 py-3">{order.material ?? "—"}</td>
                                                <td className="px-4 py-3">{order.finalPrice ?? order.final_price ?? "—"}</td>
                                                <td className="px-4 py-3">{order.dateCreated ?? order.date_created ?? "—"}</td>
                                                <td className="px-4 py-3">{order.transType ?? order.trans_type ?? "—"}</td>
                                                <td className="px-4 py-3">{order.qty ?? "—"}</td>
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex max-w-full items-center justify-center whitespace-normal break-words rounded-full px-2.5 py-1 text-center text-xs font-semibold leading-tight ${getOrderStatusClass(order.status ?? "Pending")}`}>
                                                        {order.status ?? "Pending"}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
