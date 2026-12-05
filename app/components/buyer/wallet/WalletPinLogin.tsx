"use client";

import React, { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { useWallet } from "../../../context/WalletContext";

export default function WalletPinLogin() {
    const { storedPhone, loadWalletByPhone, signOut } = useWallet();
    const [pin, setPin] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Focus first input on mount
    useEffect(() => {
        setTimeout(() => pinRefs.current[0]?.focus(), 100);
    }, []);

    const maskedPhone = storedPhone
        ? storedPhone.replace(/(\d{4})(\d+)(\d{3})/, (_, a, b, c) => `${a}${"*".repeat(b.length)}${c}`)
        : "";

    const handleDigitInput = (value: string, index: number) => {
        if (!/^\d?$/.test(value)) return;
        const newPin = pin.split("");
        newPin[index] = value;
        const joined = newPin.join("").slice(0, 6);
        setPin(joined);
        setError(null);

        if (value && index < 5) {
            pinRefs.current[index + 1]?.focus();
        }
    };

    const handleBackspace = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === "Backspace" && !e.currentTarget.value && index > 0) {
            pinRefs.current[index - 1]?.focus();
        }
    };

    const handleSubmit = async () => {
        if (pin.length !== 6 || isLoading || !storedPhone) return;
        setIsLoading(true);
        setError(null);

        const result = await loadWalletByPhone(storedPhone);

        if (result.status !== "active") {
            setError(
                result.status === "error"
                    ? result.message
                    : "Unable to load your wallet. Please check your PIN or try again.",
            );
            setPin("");
            pinRefs.current[0]?.focus();
        }

        setIsLoading(false);
    };

    // Auto-submit when 6 digits entered
    useEffect(() => {
        if (pin.length === 6) {
            handleSubmit();
        }
    }, [pin]);

    return (
        <div className="w-full min-h-screen bg-white flex items-center justify-center">
            <div className="container mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                    {/* Left Column: Image */}
                    <div className="hidden lg:block">
                        <div className="relative h-[600px] rounded-2xl overflow-hidden shadow-2xl">
                            <Image
                                src="/images/wallet.png"
                                alt="Wallet"
                                fill
                                className="object-cover"
                                priority
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-12 text-white">
                                <h2 className="text-4xl font-bold font-parkinsans mb-4">Welcome Back</h2>
                                <p className="text-lg text-gray-200">
                                    Enter your wallet PIN to access your account securely.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: PIN Entry */}
                    <div className="w-full max-w-md mx-auto">
                        {/* Icon */}
                        <div className="w-20 h-20 bg-[#144E42]/10 rounded-full flex items-center justify-center mx-auto mb-6">
                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-10 h-10 text-[#144E42]">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3" />
                            </svg>
                        </div>

                        <div className="text-center mb-8">
                            <h1 className="text-2xl lg:text-3xl font-bold text-black font-parkinsans mb-2">
                                Enter Wallet PIN
                            </h1>
                            <p className="text-gray-500">
                                Enter your 6-digit PIN to access your wallet
                            </p>
                            {maskedPhone && (
                                <p className="text-sm text-[#144E42] font-semibold mt-1">
                                    {maskedPhone}
                                </p>
                            )}
                        </div>

                        {/* PIN Inputs */}
                        <div className="flex gap-4 justify-center mb-6">
                            {[...Array(6)].map((_, index) => (
                                <input
                                    key={index}
                                    ref={el => { pinRefs.current[index] = el; }}
                                    type="password"
                                    inputMode="numeric"
                                    maxLength={1}
                                    value={pin[index] || ""}
                                    onChange={e => handleDigitInput(e.target.value, index)}
                                    onKeyDown={e => handleBackspace(e, index)}
                                    disabled={isLoading}
                                    className="w-16 h-16 text-center text-black text-2xl font-bold rounded-xl border-2 border-gray-300 focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42] focus:ring-opacity-20 outline-none transition-all disabled:opacity-50"
                                />
                            ))}
                        </div>

                        {/* Error */}
                        {error && (
                            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-start gap-3">
                                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-red-500 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                </svg>
                                <span>{error}</span>
                            </div>
                        )}

                        {/* Loading indicator */}
                        {isLoading && (
                            <div className="flex items-center justify-center gap-2 text-[#144E42] text-sm font-semibold mb-4">
                                <svg className="animate-spin w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                </svg>
                                Verifying...
                            </div>
                        )}

                        {/* Use different account */}
                        <div className="text-center mt-6">
                            <button
                                onClick={signOut}
                                className="text-sm text-gray-500 hover:text-[#144E42] transition-colors font-medium"
                            >
                                Not you? Create a new wallet
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
