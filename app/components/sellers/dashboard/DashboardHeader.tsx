import React from "react";
import { useCurrentUser } from "@/hooks/use-auth";

export default function DashboardHeader() {
    const { data: userData } = useCurrentUser();
    const fullName = userData?.user?.name || userData?.user?.username || "Seller";
    const firstName = fullName.trim().split(/\s+/)[0] || "Seller";
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

    return (
        <div className="mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold text-black font-parkinsans">
                Hi {firstName}, {greeting} 👋
            </h1>
        </div>
    );
}
