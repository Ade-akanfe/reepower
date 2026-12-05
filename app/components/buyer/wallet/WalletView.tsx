"use client";

import { useWallet } from "../../../context/WalletContext";
import WalletDashboard from "./WalletDashboard";
import WalletCreationForm from "./WalletCreationForm";
import WalletPinLogin from "./WalletPinLogin";

export default function WalletView() {
    const { walletState, walletError, retryWalletLoad } = useWallet();

    if (walletState === "loading") {
        return (
            <div className="w-full min-h-screen bg-white flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <svg className="animate-spin w-10 h-10 text-[#144E42]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    <p className="text-[#144E42] font-semibold font-parkinsans">Loading your wallet...</p>
                </div>
            </div>
        );
    }

    if (walletState === "error") {
        return (
            <div className="flex min-h-screen w-full items-center justify-center bg-white px-4">
                <div className="w-full max-w-md rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                    <h1 className="text-xl font-bold text-red-800">Could not check your wallet</h1>
                    <p className="mt-2 text-sm text-red-700" role="alert">
                        {walletError || "Please try again before continuing."}
                    </p>
                    <button
                        type="button"
                        onClick={() => void retryWalletLoad()}
                        className="mt-5 rounded-lg bg-[#144E42] px-5 py-3 font-semibold text-white hover:bg-[#0f3b32]"
                    >
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    if (walletState === "pin-login") return <WalletPinLogin />;
    if (walletState === "active") return <WalletDashboard />;
    return <WalletCreationForm />;
}
