import SellerOrderDetails from "@/app/components/sellers/orders/SellerOrderDetails";

export default async function SellerOrderDetailsPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    return <SellerOrderDetails id={id} />;
}
