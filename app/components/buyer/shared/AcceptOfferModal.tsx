"use client";

import React, { useState } from "react";
import Image from "next/image";
import { useQueryClient } from "@tanstack/react-query";
import ErrorMessage from "../../shared/ErrorMessage";
import PinInput from "../../shared/PinInput";
import LoadingDots from "../../shared/LoadingDots";
import { useWallet } from "@/app/context/WalletContext";
import { ApiError } from "@/lib/api-client";
import { offersApi } from "@/lib/api/offers-api";
import { ordersApi } from "@/lib/api/orders-api";
import { Seller } from "../buy-requests/InterestedSellersList";

interface AcceptOfferModalProps {
    isOpen: boolean;
    onClose: () => void;
    seller: Seller | null;
}

type AcceptStep = "confirm" | "pin" | "loading-accept" | "loading-payment" | "payment-error" | "success";

function formatCurrency(value: number): string {
    return new Intl.NumberFormat("en-NG", {
        style: "currency",
        currency: "NGN",
        maximumFractionDigits: 2,
    }).format(value);
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to accept this offer. Please try again.";
}

function isOfferAlreadyAccepted(error: unknown): boolean {
    const message = error instanceof ApiError
        ? error.getFullMessage()
        : error instanceof Error
            ? error.message
            : typeof error === "string"
                ? error
                : "";
    return /offer is already accepted/i.test(message);
}

export default function AcceptOfferModal({
    isOpen,
    onClose,
    seller,
}: AcceptOfferModalProps) {
    const queryClient = useQueryClient();
    const { walletData, walletState, storedPhone, loadWalletByPhone } = useWallet();
    const [step, setStep] = useState<AcceptStep>("confirm");
    const [pin, setPin] = useState("");
    const [error, setError] = useState("");
    const [acceptedOrderNumber, setAcceptedOrderNumber] = useState<string | null>(null);

    if (!isOpen || !seller) return null;

    const hasValidAmount = Number.isFinite(seller.totalAmountValue) && seller.totalAmountValue > 0;
    const hasEnoughBalance = walletData !== null && walletData.balance >= seller.totalAmountValue;

    const handleConfirmOffer = () => {
        setError("");

        if (walletState !== "active" || !walletData) {
            setError("Your wallet balance is unavailable. Please open your wallet and try again.");
            return;
        }
        if (!hasValidAmount) {
            setError("The offer total is unavailable. Please refresh the request and try again.");
            return;
        }
        if (!hasEnoughBalance) {
            setError("Your wallet balance is not enough to pay for this offer.");
            return;
        }

        setStep("pin");
    };

    const handleConfirmPayment = async (orderNumber: string, pin: string) => {
        setStep("loading-payment");
        setError("");

        try {
            const response = await ordersApi.confirmPayment(orderNumber, pin);
            if (!response.success) {
                throw new Error(response.message || "Unable to confirm payment for this order.");
            }

            setStep("success");
            void queryClient.invalidateQueries({ queryKey: ["buyerRequestOffers"] });
            void queryClient.invalidateQueries({ queryKey: ["buyRequest"] });
            void queryClient.invalidateQueries({ queryKey: ["orders"] });
            if (storedPhone) {
                void loadWalletByPhone(storedPhone);
            }
        } catch (paymentError) {
            setError(getErrorMessage(paymentError));
            setPin("");
            setStep("pin");
        }
    };

    const continuePaymentForAcceptedOffer = async (pin: string) => {
        try {
            const response = await offersApi.getOffer(String(seller.id));
            if (!response.success) {
                throw new Error(response.message || "Unable to load the accepted offer.");
            }

            const orderNumber = response.data.order?.order_number;
            if (!orderNumber?.trim()) {
                throw new Error("The accepted offer does not include an order number for payment confirmation.");
            }

            const normalizedOrderNumber = orderNumber.trim();
            setAcceptedOrderNumber(normalizedOrderNumber);
            await handleConfirmPayment(normalizedOrderNumber, pin);
        } catch (existingOfferError) {
            setError(getErrorMessage(existingOfferError));
            setPin("");
            setStep("payment-error");
        }
    };

    const handleAcceptOffer = async () => {
        if (pin.length !== 6 || step === "loading-accept" || step === "loading-payment") return;
        setError("");

        if (acceptedOrderNumber) {
            await handleConfirmPayment(acceptedOrderNumber, pin);
            return;
        }

        if (walletState !== "active" || !walletData) {
            setError("Your wallet balance is unavailable. Please open your wallet and try again.");
            setStep("confirm");
            return;
        }
        if (!hasValidAmount) {
            setError("The offer total is unavailable. Please refresh the request and try again.");
            setStep("confirm");
            return;
        }
        if (!hasEnoughBalance) {
            setError("Your wallet balance is not enough to pay for this offer.");
            setStep("confirm");
            return;
        }

        setStep("loading-accept");
        try {
            const response = await offersApi.acceptOffer(seller.id);
            if (!response.success) {
                if (isOfferAlreadyAccepted(response.message)) {
                    await continuePaymentForAcceptedOffer(pin);
                    return;
                }
                throw new Error(response.message || "Unable to accept this offer.");
            }
            const orderNumber = response.data?.order?.order_number;
            if (!orderNumber?.trim()) {
                setError("The offer was accepted, but the response did not include an order number for payment confirmation. Please contact support.");
                setStep("payment-error");
                return;
            }
            const normalizedOrderNumber = orderNumber.trim();
            setAcceptedOrderNumber(normalizedOrderNumber);
            await handleConfirmPayment(normalizedOrderNumber, pin);
        } catch (acceptError) {
            if (isOfferAlreadyAccepted(acceptError)) {
                await continuePaymentForAcceptedOffer(pin);
                return;
            }
            setError(getErrorMessage(acceptError));
            setPin("");
            setStep("pin");
        }
    };

    const handleClose = () => {
        if (step === "loading-accept" || step === "loading-payment") return;
        setStep("confirm");
        setPin("");
        setError("");
        setAcceptedOrderNumber(null);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <button
                type="button"
                aria-label="Close offer confirmation"
                className="absolute inset-0 bg-black/30 backdrop-blur-sm"
                onClick={handleClose}
                disabled={step === "loading-accept" || step === "loading-payment"}
            />
            <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="accept-offer-title"
                className="relative w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl"
            >
                {step !== "loading-accept" && step !== "loading-payment" && step !== "success" && (
                    <button
                        type="button"
                        onClick={handleClose}
                        aria-label="Close"
                        className="absolute right-4 top-4 z-10 text-gray-400 hover:text-gray-600"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-6 w-6">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                )}

                {step === "confirm" && (
                    <div>
                        <h2 id="accept-offer-title" className="mb-5 pr-8 text-lg font-bold text-black font-parkinsans">
                            Confirm offer and make payment
                        </h2>

                        <div className="mb-5 flex gap-4 rounded-xl border border-gray-100 bg-gray-50 p-4">
                            {seller.image ? (
                                <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                                    <Image
                                        src={seller.image}
                                        alt={seller.materialType}
                                        fill
                                        unoptimized
                                        className="object-cover"
                                    />
                                </div>
                            ) : (
                                <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-lg bg-gray-100 px-2 text-center text-sm text-gray-500">
                                    {seller.materialType}
                                </div>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="text-sm text-gray-500">{seller.materialType}</p>
                                <p className="mt-1 font-semibold text-black">{seller.name}</p>
                                {seller.businessName && (
                                    <p className="text-sm text-gray-600">{seller.businessName}</p>
                                )}
                                <p className="mt-1 text-sm text-gray-600">{seller.location}</p>
                                <p className="mt-3 text-sm text-gray-700">
                                    {seller.offerQuantity.toLocaleString()} kg at {seller.price}/{seller.unitPrice}
                                </p>
                            </div>
                        </div>

                        <dl className="mb-5 space-y-3 rounded-xl bg-[#E8F5E9] p-4 text-sm">
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-600">Available balance</dt>
                                <dd className="font-semibold text-[#144E42]">
                                    {walletData ? formatCurrency(walletData.balance) : "Unavailable"}
                                </dd>
                            </div>
                            <div className="flex justify-between gap-4">
                                <dt className="text-gray-600">Payment total</dt>
                                <dd className="font-bold text-black">{seller.totalAmount}</dd>
                            </div>
                        </dl>

                        {error && <ErrorMessage message={error} className="mb-4" />}

                        <div className="space-y-3">
                            <button
                                type="button"
                                onClick={handleConfirmOffer}
                                className="w-full rounded-lg bg-[#B8EE7D] py-3 font-parkinsans font-bold text-[#144E42] transition-colors hover:bg-[#a3d96b]"
                            >
                                Confirm Offer and Make Payment
                            </button>
                            <button
                                type="button"
                                onClick={handleClose}
                                className="w-full rounded-lg border border-gray-200 py-3 font-medium text-gray-600 transition-colors hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                )}

                {(step === "pin" || step === "payment-error") && (
                    <div className="py-4 text-center">
                        <h2 id="accept-offer-title" className="mb-2 text-lg font-bold text-black font-parkinsans">
                            {step === "payment-error" && !acceptedOrderNumber
                                ? "Payment Confirmation Needs Attention"
                                : "Enter Transaction PIN"}
                        </h2>
                        {step === "pin" && (
                            <p className="mb-6 text-sm text-gray-500">
                                Enter your 6-digit PIN to pay {seller.totalAmount} and accept this offer.
                            </p>
                        )}

                        {error && <ErrorMessage message={error} className="mb-5 text-left" />}

                        {acceptedOrderNumber && (
                            <p className="mb-5 text-sm text-gray-600">
                                Your offer has been accepted. Enter your PIN again to retry payment confirmation for order {acceptedOrderNumber}.
                            </p>
                        )}
                        {step === "pin" && (
                            <>
                                <div className="mb-7">
                                    <PinInput length={6} value={pin} onChange={setPin} inputType="password" />
                                </div>

                                <button
                                    type="button"
                                    onClick={() => void handleAcceptOffer()}
                                    disabled={pin.length !== 6}
                                    className="w-full rounded-lg bg-[#B8EE7D] py-3 font-parkinsans font-bold text-[#144E42] transition-colors hover:bg-[#a3d96b] disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {acceptedOrderNumber ? "Confirm Payment" : "Confirm PIN and Pay"}
                                </button>
                            </>
                        )}
                        {step === "payment-error" && !acceptedOrderNumber && (
                            <button
                                type="button"
                                onClick={handleClose}
                                className="w-full rounded-lg border border-gray-200 py-3 font-medium text-gray-600 hover:bg-gray-50"
                            >
                                Close
                            </button>
                        )}
                        {step === "payment-error" && acceptedOrderNumber && (
                            <button
                                type="button"
                                onClick={() => setStep("pin")}
                                className="w-full rounded-lg bg-[#B8EE7D] py-3 font-parkinsans font-bold text-[#144E42] hover:bg-[#a3d96b]"
                            >
                                Retry Payment Confirmation
                            </button>
                        )}
                        {step === "pin" && (
                            <button
                                type="button"
                                onClick={() => {
                                    setPin("");
                                    setError("");
                                    setStep(acceptedOrderNumber ? "payment-error" : "confirm");
                                }}
                                className="mt-3 w-full rounded-lg border border-gray-200 py-3 font-medium text-gray-600 hover:bg-gray-50"
                            >
                                Back
                            </button>
                        )}
                    </div>
                )}

                {step === "loading-accept" && (
                    <div className="py-12">
                        <LoadingDots text="Verifying PIN and accepting offer..." />
                    </div>
                )}

                {step === "loading-payment" && (
                    <div className="py-12">
                        <LoadingDots text="Confirming payment..." />
                    </div>
                )}

                {step === "success" && (
                    <div className="py-8 text-center">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-8 w-8 text-green-600">
                                <path fillRule="evenodd" d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <h2 id="accept-offer-title" className="mb-2 text-xl font-bold text-black font-parkinsans">
                            Offer Accepted
                        </h2>
                        <p className="mb-6 text-gray-500">
                            Payment was confirmed and the offer from {seller.name} was accepted.
                        </p>
                        <button
                            type="button"
                            onClick={handleClose}
                            className="w-full rounded-lg bg-[#B8EE7D] py-3 font-parkinsans font-bold text-[#144E42] hover:bg-[#a3d96b]"
                        >
                            Done
                        </button>
                    </div>
                )}
            </section>
        </div>
    );
}
