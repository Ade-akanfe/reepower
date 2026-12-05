"use client";

interface CancelOfferModalProps {
    isOpen: boolean;
    isLoading: boolean;
    onClose: () => void;
    onConfirm: () => void;
}

export default function CancelOfferModal({
    isOpen,
    isLoading,
    onClose,
    onConfirm,
}: CancelOfferModalProps) {
    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancel-offer-title"
            onClick={() => {
                if (!isLoading) onClose();
            }}
        >
            <section
                className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
                onClick={(event) => event.stopPropagation()}
            >
                <h2 id="cancel-offer-title" className="text-lg font-bold text-gray-900">
                    Cancel this offer?
                </h2>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                    This will withdraw your offer from the buyer&apos;s request. This action cannot be undone.
                </p>
                <div className="mt-6 flex justify-end gap-3">
                    <button
                        type="button"
                        disabled={isLoading}
                        onClick={onClose}
                        className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                        Keep Offer
                    </button>
                    <button
                        type="button"
                        disabled={isLoading}
                        onClick={onConfirm}
                        className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                        {isLoading ? "Cancelling..." : "Cancel Offer"}
                    </button>
                </div>
            </section>
        </div>
    );
}
