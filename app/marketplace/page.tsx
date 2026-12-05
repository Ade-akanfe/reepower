import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
import MarketplaceView from "../components/marketplace/MarketplaceView";

interface MarketplacePageProps {
    searchParams: Promise<{
        page?: string | string[];
        location?: string | string[];
        continue?: string | string[];
        listing?: string | string[];
    }>;
}

function firstValue(value?: string | string[]): string | undefined {
    return Array.isArray(value) ? value[0] : value;
}

export default async function MarketplacePage({ searchParams }: MarketplacePageProps) {
    const params = await searchParams;
    const requestedPage = Number(firstValue(params.page));
    const action = firstValue(params.continue);
    const listingId = Number(firstValue(params.listing));

    return (
        <>
            <Header />
            <MarketplaceView
                initialPage={Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1}
                initialLocation={firstValue(params.location) ?? ""}
                initialAction={action === "detail" || action === "offer" ? action : null}
                initialListingId={Number.isSafeInteger(listingId) && listingId > 0 ? listingId : null}
            />
            <Footer />
        </>
    );
}
