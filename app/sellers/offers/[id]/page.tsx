import SellerOfferDetails from "@/app/components/sellers/offers/SellerOfferDetails";

interface SellerOfferPageProps {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ edit?: string | string[] }>;
}

export default async function SellerOfferPage({ params, searchParams }: SellerOfferPageProps) {
    const [{ id }, query] = await Promise.all([params, searchParams]);
    const edit = Array.isArray(query.edit) ? query.edit[0] : query.edit;

    return <SellerOfferDetails id={id} startEditing={edit === "1"} />;
}
