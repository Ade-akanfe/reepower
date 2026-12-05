"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useWallet } from "../../../context/WalletContext";
import { useCreateWallet } from "@/hooks/use-wallet";

function getCurrentUserProfile() {
    if (typeof window === "undefined") return null;

    try {
        const raw = localStorage.getItem("user_data");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export default function WalletCreationForm() {
    const { createWallet } = useWallet();
    const createWalletMutation = useCreateWallet();

    const [formError, setFormError] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        email: "",
        phoneNumber: "",
        bvn: "",
        accountName: "",
    });

    useEffect(() => {
        const user = getCurrentUserProfile();
        if (!user) return;

        setFormData((prev) => ({
            ...prev,
            email: user.email || prev.email,
            phoneNumber: user.phone || prev.phoneNumber,
            accountName: prev.accountName || user.name || "",
        }));
    }, []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        if (formError) setFormError(null);
        const { name, value } = e.target;
        if (name === "bvn") {
            const numeric = value.replace(/\D/g, "").slice(0, 11);
            setFormData(prev => ({ ...prev, [name]: numeric }));
            return;
        }
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const isFormValid = Boolean(
        formData.email.trim() &&
        formData.phoneNumber.trim() &&
        formData.bvn.trim().length === 11 &&
        formData.accountName.trim()
    );

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!isFormValid || createWalletMutation.isPending) return;

        setFormError(null);

        const payload = {
            email: formData.email.trim(),
            phone_number: formData.phoneNumber.trim(),
            bvn: formData.bvn.trim(),
            account_name: formData.accountName.trim(),
        };

        createWalletMutation.mutate(payload, {
            onSuccess: () => {
                createWallet({
                    email: payload.email,
                    phoneNumber: payload.phone_number,
                    bvn: payload.bvn,
                    accountName: payload.account_name,
                    bankName: "Access Bank",
                });
            },
            onError: (error) => {
                setFormError(error?.message || "Wallet creation failed. Please try again.");
            },
        });
    };

    return (
        <div className="w-full min-h-screen bg-white">
            <div className="container mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
                    {/* Left Column: Image */}
                    <div className="hidden lg:block sticky top-8">
                        <div className="relative h-[600px] rounded-2xl overflow-hidden shadow-2xl">
                            <Image
                                src="/images/wallet.png"
                                alt="Create Wallet"
                                fill
                                className="object-cover"
                                priority
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-end p-12 text-white">
                                <h2 className="text-4xl font-bold font-parkinsans mb-4">
                                    Create Your Wallet
                                </h2>
                                <p className="text-lg text-gray-200">
                                    Set up your secure wallet to manage transactions and payments seamlessly.
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Form */}
                    <div className="w-full">
                        <div className="mb-8">
                            <h1 className="text-2xl lg:text-3xl font-bold text-black font-parkinsans mb-2">
                                Wallet Setup
                            </h1>
                            <p className="text-gray-600">
                                Fill in your details to create a secure wallet account.
                            </p>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="bg-white border border-gray-200 rounded-xl p-6 md:p-8 shadow-sm"
                        >
                            <div className="space-y-6">
                                {/* Account Name */}
                                <div>
                                    <label htmlFor="accountName" className="block text-sm font-semibold text-gray-700 mb-2">
                                        Account Name
                                    </label>
                                    <input
                                        type="text"
                                        id="accountName"
                                        name="accountName"
                                        value={formData.accountName}
                                        onChange={handleChange}
                                        placeholder="Enter account name"
                                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42] focus:ring-opacity-20 outline-none transition-all text-black font-normal"
                                        required
                                    />
                                </div>

                                {/* Email Address */}
                                <div>
                                    <label htmlFor="email" className="block text-sm font-semibold text-gray-700 mb-2">
                                        Email Address
                                    </label>
                                    <input
                                        type="email"
                                        id="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        placeholder="Enter your email"
                                        readOnly
                                        className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 text-black font-normal cursor-not-allowed"
                                        required
                                    />
                                </div>

                                {/* Phone Number */}
                                <div>
                                    <label htmlFor="phoneNumber" className="block text-sm font-semibold text-gray-700 mb-2">
                                        Phone Number
                                    </label>
                                    <input
                                        type="text"
                                        id="phoneNumber"
                                        name="phoneNumber"
                                        value={formData.phoneNumber}
                                        onChange={handleChange}
                                        placeholder="Enter your phone number"
                                        readOnly
                                        className="w-full px-4 py-3 rounded-lg border border-gray-300 bg-gray-50 text-black font-normal cursor-not-allowed"
                                        required
                                    />
                                </div>

                                {/* BVN */}
                                <div>
                                    <div className="flex justify-between items-center mb-2">
                                        <label htmlFor="bvn" className="block text-sm font-semibold text-gray-700">
                                            BVN (Bank Verification Number)
                                        </label>
                                        <span className="text-xs text-gray-400">{formData.bvn.length}/11 digits</span>
                                    </div>
                                    <input
                                        type="text"
                                        id="bvn"
                                        name="bvn"
                                        inputMode="numeric"
                                        value={formData.bvn}
                                        onChange={handleChange}
                                        placeholder="Enter your 11-digit BVN"
                                        maxLength={11}
                                        className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42] focus:ring-opacity-20 outline-none transition-all text-black font-normal"
                                        required
                                    />
                                    {formData.bvn.length > 0 && formData.bvn.length < 11 && (
                                        <p className="text-xs text-amber-600 mt-1">
                                            BVN must be exactly 11 numeric digits
                                        </p>
                                    )}
                                </div>

                                {/* Form Error Alert */}
                                {formError && (
                                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-start gap-3">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-red-500 shrink-0 mt-0.5" viewBox="0 0 20 20" fill="currentColor">
                                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                        </svg>
                                        <span className="font-medium">{formError}</span>
                                    </div>
                                )}

                                {/* Submit Button */}
                                <div className="pt-2">
                                    <button
                                        type="submit"
                                        disabled={!isFormValid || createWalletMutation.isPending}
                                        className={`w-full px-6 py-4 rounded-lg font-parkinsans font-bold text-lg transition-colors shadow-lg hover:shadow-xl ${isFormValid && !createWalletMutation.isPending
                                            ? "bg-[#144E42] text-white hover:bg-[#0f3b32]"
                                            : "bg-[#B9F17A] text-[#144E42] cursor-not-allowed opacity-50"
                                        }`}
                                    >
                                        {createWalletMutation.isPending ? (
                                            <span className="flex items-center justify-center gap-2">
                                                <svg className="animate-spin w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                                </svg>
                                                Creating Wallet...
                                            </span>
                                        ) : "Create Wallet"}
                                    </button>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}
