import Link from "next/link";

interface Request {
    id?: string | number;
    request_id?: string;
    material_type?: string;
    commodity_type?: string;
    commodityType?: string;
    qty?: string | number;
    quantity_needed?: number;
    qty_available?: number;
    location?: string;
    date_created?: string;
    dateCreated?: string;
    offers?: number | null;
}

interface RecentRequestsTableProps {
    requests: Request[];
}

export default function RecentRequestsTable({ requests }: RecentRequestsTableProps) {
    const list = requests && requests.length > 0 ? requests : [];

    return (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-8">
                <div className="p-6 border-b border-gray-200">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-black font-parkinsans">
                            Recent Requests
                        </h2>
                        <Link
                            href="/buyers/buy-requests"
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
                                    Commodity Type
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Qty
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Available
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Location
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Date Created
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Offers
                                </th>
                                <th className="px-6 py-3 text-left text-sm font-semibold text-black font-parkinsans">
                                    Action
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {list.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="px-6 py-6 text-center text-sm text-gray-500">
                                        No recent requests yet
                                    </td>
                                </tr>
                            ) : (
                                list.slice(0, 3).map((request, index) => (
                                    <tr key={request.id ?? index} className="hover:bg-gray-50 transition-colors">
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {request.request_id || request.id || "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {request.material_type ?? request.commodityType ?? request.commodity_type ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {request.qty ?? (request.quantity_needed !== undefined ? `${request.quantity_needed} kg` : "—")}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {request.qty_available !== undefined ? `${request.qty_available} kg` : "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {request.location ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {request.dateCreated ?? request.date_created ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-black font-parkinsans">
                                            {request.offers ?? "—"}
                                        </td>
                                        <td className="px-6 py-4 text-sm">
                                            <Link href={`/buyers/buy-requests/${request.id}`} className="inline-block rounded-lg bg-[#B8EE7D] px-4 py-1.5 font-parkinsans text-xs font-semibold text-[#144E42] transition-colors hover:bg-[#a3d96b]">
                                                View
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
    );
}
