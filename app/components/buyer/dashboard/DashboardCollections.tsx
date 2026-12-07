import Link from "next/link";
import { DashboardRecord } from "@/lib/api/buyers-api";

interface DashboardCollectionsProps {
    materials: DashboardRecord[];
    offers: DashboardRecord[];
}

function getText(record: DashboardRecord, keys: string[], fallback: string): string {
    for (const key of keys) {
        const value = record[key];
        if (typeof value === "string" || typeof value === "number") return String(value);
    }
    return fallback;
}

export default function DashboardCollections({ materials, offers }: DashboardCollectionsProps) {
    return (
        <div className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="flex items-center justify-between border-b border-gray-200 p-6">
                    <h2 className="font-parkinsans text-lg font-bold text-black">Available Materials</h2>
                    <Link href="/marketplace" className="text-sm font-semibold text-[#144E42] hover:underline">
                        See All
                    </Link>
                </div>
                {materials.length === 0 ? (
                    <p className="p-6 text-sm text-gray-500">No available materials right now.</p>
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {materials.map((material, index) => (
                            <li key={getText(material, ["id", "material_id"], String(index))} className="flex items-center justify-between gap-4 p-4">
                                <span className="font-medium text-gray-900">
                                    {getText(material, ["material_type", "name", "material", "title"], "Material")}
                                </span>
                                <span className="text-sm text-gray-600">
                                    {getText(material, ["qty_available", "quantity_available", "quantity", "qty"], "")}
                                    {getText(material, ["unit"], "") ? ` ${getText(material, ["unit"], "")}` : ""}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="flex items-center justify-between border-b border-gray-200 p-6">
                    <h2 className="font-parkinsans text-lg font-bold text-black">Recent Offers</h2>
                    <Link href="/buyers/buy-requests" className="text-sm font-semibold text-[#144E42] hover:underline">
                        See All
                    </Link>
                </div>
                {offers.length === 0 ? (
                    <p className="p-6 text-sm text-gray-500">No recent offers yet.</p>
                ) : (
                    <ul className="divide-y divide-gray-100">
                        {offers.map((offer, index) => (
                            <li key={getText(offer, ["id", "offer_id"], String(index))} className="p-4">
                                <p className="font-medium text-gray-900">
                                    {getText(offer, ["message", "description", "title", "material_type", "material"], "New offer")}
                                </p>
                                <div className="mt-1 flex flex-wrap gap-x-4 text-sm text-gray-600">
                                    <span>{getText(offer, ["seller_name", "sellerName", "user_name", "name"], "")}</span>
                                    <span>{getText(offer, ["amount", "price", "offer_price"], "")}</span>
                                    <span>{getText(offer, ["created_at", "date", "time"], "")}</span>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </div>
    );
}
