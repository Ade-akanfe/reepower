"use client";

import React, { useState, useRef, useEffect } from "react";

interface WalletVerificationModalProps {
    isOpen: boolean;
    step: "email-sent" | "phone-verify" | "enter-pin" | "confirm-pin" | "success";
    onClose: () => void;
    onVerifyPhone: (code: string) => void;
    onPhoneCodeVerified: (code: string) => void;
    onEnterPin: (pin: string) => void;
    onConfirmPin: (pin: string) => void;
    onSuccess: () => void;
    phoneNumber?: string;
}

export default function WalletVerificationModal({
    isOpen,
    step,
    onClose,
    onVerifyPhone,
    onPhoneCodeVerified,
    onEnterPin,
    onConfirmPin,
    onSuccess,
    phoneNumber = "",
}: WalletVerificationModalProps) {
    const [phoneCode, setPhoneCode] = useState("");
    const [pin, setPin] = useState("");
    const [confirmPinValue, setConfirmPinValue] = useState("");

    const phoneInputRefs = useRef<(HTMLInputElement | null)[]>([]);
    const pinInputRefs = useRef<(HTMLInputElement | null)[]>([]);
    const confirmPinInputRefs = useRef<(HTMLInputElement | null)[]>([]);

    const handleClose = () => {
        setPhoneCode("");
        setPin("");
        setConfirmPinValue("");
        onClose();
    };

    // Close modal on Escape key press
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && isOpen) {
                handleClose();
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen]);

    if (!isOpen) return null;

    const handlePhoneVerifySubmit = () => {
        if (phoneCode.length === 6) {
            onPhoneCodeVerified(phoneCode);
        }
    };

    const handleEnterPinSubmit = () => {
        if (pin.length === 6) {
            onEnterPin(pin);
        }
    };

    const handleConfirmPinSubmit = () => {
        if (confirmPinValue.length === 6) {
            onConfirmPin(confirmPinValue);
        }
    };

    const handlePaste = (
        e: React.ClipboardEvent<HTMLInputElement>,
        setCode: (code: string) => void,
        refs: React.MutableRefObject<(HTMLInputElement | null)[]>,
        maxLength: number
    ) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, maxLength);
        if (pastedData) {
            setCode(pastedData);
            const focusIndex = Math.min(pastedData.length, maxLength - 1);
            refs.current[focusIndex]?.focus();
        }
    };

    const handleDigitInput = (
        value: string,
        index: number,
        code: string,
        setCode: (code: string) => void,
        refs: React.MutableRefObject<(HTMLInputElement | null)[]>,
        maxLength: number
    ) => {
        if (value && /^\d$/.test(value)) {
            const newCode = code.split("");
            newCode[index] = value;
            setCode(newCode.join(""));
            if (index < maxLength - 1) {
                refs.current[index + 1]?.focus();
            }
        } else if (!value) {
            const newCode = code.split("");
            newCode[index] = "";
            setCode(newCode.join(""));
        }
    };

    const handleBackspace = (
        e: React.KeyboardEvent<HTMLInputElement>,
        index: number,
        refs: React.MutableRefObject<(HTMLInputElement | null)[]>
    ) => {
        if (e.key === "Backspace" && !e.currentTarget.value && index > 0) {
            refs.current[index - 1]?.focus();
        }
    };

    const renderDigitInputs = (
        count: number,
        code: string,
        setCode: (code: string) => void,
        refs: React.MutableRefObject<(HTMLInputElement | null)[]>
    ) => {
        return (
            <div className="flex gap-2 md:gap-3 justify-center">
                {[...Array(count)].map((_, index) => (
                    <input
                        key={index}
                        ref={(el) => {
                            refs.current[index] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={code[index] || ""}
                        onChange={(e) =>
                            handleDigitInput(e.target.value, index, code, setCode, refs, count)
                        }
                        onKeyDown={(e) => handleBackspace(e, index, refs)}
                        onPaste={(e) => handlePaste(e, setCode, refs, count)}
                        className="w-12 h-12 text-center text-black text-xl font-bold rounded-lg border-2 border-gray-300 focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42] focus:ring-opacity-20 outline-none transition-all"
                    />
                ))}
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop with Blur */}
            <div
                className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity cursor-pointer"
                onClick={handleClose}
                aria-label="Close modal backdrop"
            />

            {/* Modal Content */}
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 transform transition-all scale-100 text-center z-10">
                {/* Close Button 'X' */}
                <button
                    type="button"
                    onClick={handleClose}
                    className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#144E42]"
                    aria-label="Close modal"
                >
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>

                {step === "email-sent" && (
                    <div className="space-y-6 py-4">
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="w-8 h-8 text-blue-600"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3"
                                />
                            </svg>
                        </div>

                        <div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2 font-parkinsans">
                                Code Sent to Phone
                            </h3>
                            <p className="text-gray-500">
                                We've sent a verification code to your phone number ending with {phoneNumber.slice(-4)}. Please check your
                                messages.
                            </p>
                        </div>

                        <button
                            onClick={() => onVerifyPhone("")}
                            className="w-full px-6 py-3 bg-[#144E42] text-white font-semibold rounded-lg hover:bg-[#0f3b32] transition-colors shadow-lg"
                        >
                            Continue
                        </button>
                    </div>
                )}

                {step === "phone-verify" && (
                    <div className="space-y-6 py-4">
                        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="w-8 h-8 text-blue-600"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3"
                                />
                            </svg>
                        </div>

                        <div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2 font-parkinsans">
                                Confirm Verification Code
                            </h3>
                            <p className="text-gray-500 mb-6">
                                Kindly input below the 6-digit OTP we just sent to your phone number
                                ending with {phoneNumber.slice(-4)}
                            </p>

                            {renderDigitInputs(6, phoneCode, setPhoneCode, phoneInputRefs)}
                        </div>

                        <div className="space-y-3">
                            <button
                                onClick={handlePhoneVerifySubmit}
                                disabled={phoneCode.length !== 6}
                                className={`bg-[#144E42] w-full px-6 py-3 font-semibold rounded-lg transition-colors shadow-lg ${phoneCode.length === 6
                                        ? "text-white hover:bg-[#0f3b32]"
                                        : "opacity-40 cursor-not-allowed text-white"
                                    }`}
                            >
                                Verify Code
                            </button>
                            <button
                                type="button"
                                onClick={handleClose}
                                className="w-full text-sm font-medium text-gray-500 hover:text-gray-800 transition-colors py-2"
                            >
                                Cancel and exit
                            </button>
                        </div>
                    </div>
                )}

                {step === "enter-pin" && (
                    <div className="space-y-6 py-4">
                        <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="w-8 h-8 text-purple-600"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
                                />
                            </svg>
                        </div>

                        <div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2 font-parkinsans">
                                Create Your PIN
                            </h3>
                            <p className="text-gray-500 mb-6">
                                Set up a 6-digit PIN to secure your wallet
                            </p>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-3 text-left">
                                    Enter PIN
                                </label>
                                {renderDigitInputs(6, pin, setPin, pinInputRefs)}
                            </div>
                        </div>

                        <button
                            onClick={handleEnterPinSubmit}
                            disabled={pin.length !== 6}
                            className={`bg-[#144E42] w-full px-6 py-3 font-semibold rounded-lg transition-colors shadow-lg ${pin.length === 6
                                    ? " text-white hover:bg-[#0f3b32]"
                                    : "opacity-50 cursor-not-allowed"
                                }`}
                        >
                            Continue
                        </button>
                    </div>
                )}

                {step === "confirm-pin" && (
                    <div className="space-y-6 py-4">
                        <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="w-8 h-8 text-purple-600"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                                />
                            </svg>
                        </div>

                        <div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2 font-parkinsans">
                                Confirm Your PIN
                            </h3>
                            <p className="text-gray-500 mb-6">Re-enter your 6-digit PIN to confirm</p>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-3 text-left">
                                    Confirm PIN
                                </label>
                                {renderDigitInputs(
                                    6,
                                    confirmPinValue,
                                    setConfirmPinValue,
                                    confirmPinInputRefs
                                )}
                            </div>
                        </div>

                        <button
                            onClick={handleConfirmPinSubmit}
                            disabled={confirmPinValue.length !== 6}
                            className={`w-full px-6 py-3 font-bold rounded-lg transition-colors shadow-lg ${confirmPinValue.length === 6
                                    ? "bg-[#144E42] text-white hover:bg-[#0f3b32]"
                                    : "bg-gray-300 text-gray-500 cursor-not-allowed"
                                }`}
                        >
                            Create Wallet
                        </button>
                    </div>
                )}

                {step === "success" && (
                    <div className="space-y-6 py-4">
                        <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={2.5}
                                stroke="currentColor"
                                className="w-12 h-12 text-green-600"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M4.5 12.75l6 6 9-13.5"
                                />
                            </svg>
                        </div>

                        <div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-2 font-parkinsans">
                                Wallet Successfully Created!
                            </h3>
                            <p className="text-gray-500">
                                You're all set! Your wallet is all set up and ready to use for
                                transactions
                            </p>
                        </div>

                        <button
                            onClick={onSuccess}
                            className="w-full px-6 py-3 bg-[#B8EE7D] text-[#144E42] font-bold rounded-lg hover:bg-[#a3d96b] transition-colors shadow-lg font-parkinsans"
                        >
                            Proceed to wallet
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
