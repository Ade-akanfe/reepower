"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useCurrentUser } from "@/hooks/use-auth";
import { logout } from "@/lib/auth";
import NotificationBell from "@/app/components/shared/NotificationBell";

interface HeaderUser {
    name?: string;
    username?: string;
    email?: string;
    lga?: string;
    state?: string;
    address?: string;
}

function readStoredUser(): HeaderUser | null {
    try {
        const userData = window.localStorage.getItem("user_data");
        const user: unknown = userData ? JSON.parse(userData) : null;
        return user && typeof user === "object" ? user as HeaderUser : null;
    } catch {
        return null;
    }
}

function getNameInitials(name?: string, username?: string): string {
    const words = (name || username || "").trim().split(/\s+/).filter(Boolean);
    if (words.length > 1) {
        return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
    }
    return words[0]?.slice(0, 2).toUpperCase() || "SE";
}

export default function SellerHeader() {
    const [searchQuery, setSearchQuery] = useState("");
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const pathname = usePathname();
    const router = useRouter();
    const { data: userData } = useCurrentUser();
    const storedUser = useMemo(() => readStoredUser(), []);
    const currentUser = userData?.user ?? storedUser;
    const locationLabel = (() => {
        const lga = currentUser?.lga?.trim();
        const state = currentUser?.state?.trim();
        const address = currentUser?.address?.trim();
        return lga && state ? `${lga}, ${state}` : state || address || "Your location";
    })();

    useEffect(() => {
        if (!isProfileMenuOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setIsProfileMenuOpen(false);
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isProfileMenuOpen]);

    const navItems = [
        {
            name: "Dashboard",
            path: "/sellers/dashboard",
            icon: (
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-5 h-5"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"
                    />
                </svg>
            ),
        },
        {
            name: "Marketplace",
            path: "/marketplace",
            icon: (
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-5 h-5"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z"
                    />
                </svg>
            ),
        },
        {
            name: "My Inventory",
            path: "/sellers/inventory",
            icon: (
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-5 h-5"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 7.5h18l-1.5 13.5h-15L3 7.5zm3 0L8 3h8l2 4.5M9 11v5m6-5v5"
                    />
                </svg>
            ),
        },
        {
            name: "My Offers",
            path: "/sellers/offers",
            icon: (
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-5 h-5"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"
                    />
                </svg>
            ),
        },
        {
            name: "My Orders",
            path: "/sellers/orders",
            icon: (
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-5 h-5"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                    />
                </svg>
            ),
        },
        {
            name: "Wallet",
            path: "/sellers/wallet",
            icon: (
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className="w-5 h-5"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21 12a2.25 2.25 0 00-2.25-2.25H15a3 3 0 11-6 0H5.25A2.25 2.25 0 003 12m18 0v6a2.25 2.25 0 01-2.25 2.25H5.25A2.25 2.25 0 013 18v-6m18 0V9M3 12V9m18 0a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 9m18 0V6a2.25 2.25 0 00-2.25-2.25H5.25A2.25 2.25 0 003 6v3"
                    />
                </svg>
            ),
        },
    ];

    return (
        <>
            <header className="w-full bg-[#F5F5F5] shadow-sm">
                <nav className="container mx-auto px-4 sm:px-6 lg:px-12 xl:px-16">
                    <div className="flex items-center justify-between gap-4 py-2 lg:py-3">
                        {/* Mobile Menu Button */}
                        <button
                            onClick={() => setIsSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-lg hover:bg-gray-200 transition-colors"
                            aria-label="Open menu"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={2}
                                stroke="currentColor"
                                className="w-6 h-6 text-[#144E42]"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                                />
                            </svg>
                        </button>

                        {/* Logo */}
                        <Link href="/" className="flex items-center gap-2 shrink-0">
                            <div className="w-10 h-10 rounded flex items-center justify-center">
                                <Image
                                    src="/images/logo.png"
                                    alt="Arecyl"
                                    width={40}
                                    height={80}
                                    className="object-contain w-full h-full"
                                />
                            </div>
                            <span className="text-xl xl:text-2xl font-bold font-parkinsans text-[#144E42]">
                                Arecyl
                            </span>
                        </Link>

                        {/* Search Bar - Hidden on mobile */}
                        <div className="hidden md:flex flex-1 max-w-2xl mx-4">
                            <div className="relative bg-[#FFFFFF] py-2 flex overflow-hidden rounded-xl shadow-sm flex-row-reverse w-full">
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search for products..."
                                    className="w-full px-4 py-2.5 pl-4 pr-12 rounded-lg focus:border-none outline-none transition-all font-parkinsans text-black"
                                />
                                <button className="pl-3 text-gray-500 hover:text-[#144E42] transition-colors">
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        strokeWidth={2}
                                        stroke="currentColor"
                                        className="w-5 h-5"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                                        />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        {/* Right Section - Location, Messages, User */}
                        <div className="flex items-center gap-2 md:gap-4">
                            {/* Location - Hidden on small screens */}
                            <button
                                type="button"
                                className="hidden lg:flex items-center gap-2 pl-3 pr-4 py-[18px] rounded-xl bg-[#FFFFFF] transition-colors"
                                aria-label="Current location"
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    viewBox="0 0 24 24"
                                    className="w-6 h-6"
                                >
                                    <path
                                        fill="#144E42"
                                        d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
                                    />
                                    <circle cx="12" cy="9" r="2.5" fill="white" />
                                </svg>
                                <span className="text-sm font-parkinsans font-semibold text-[#282828] max-w-[180px] truncate">
                                    {locationLabel}
                                </span>
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    strokeWidth={1.5}
                                    stroke="currentColor"
                                    className="w-4 h-4 text-[#144E42]"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                                    />
                                </svg>
                            </button>

                            <NotificationBell role="seller" />

                            {/* User Profile */}
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setIsProfileMenuOpen((open) => !open)}
                                    aria-expanded={isProfileMenuOpen}
                                    aria-label="Open profile menu"
                                    className="flex items-center gap-2 rounded-xl bg-[#FFFFFF] py-[15px] pl-3 pr-4 transition-colors hover:shadow-md md:gap-4 md:px-5"
                                >
                                    <div className="w-7 h-7 md:w-9 md:h-9 rounded-full bg-[#144E42] flex items-center justify-center text-white font-bold text-[10px] md:text-sm">
                                        {currentUser ? getNameInitials(currentUser.name, currentUser.username) : "SE"}
                                    </div>
                                    <svg
                                        xmlns="http://www.w3.org/2000/svg"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        strokeWidth={1.5}
                                        stroke="currentColor"
                                        className={`hidden md:block w-4 h-4 text-[#144E42] transition-transform ${isProfileMenuOpen ? "rotate-180" : ""}`}
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                                    </svg>
                                </button>

                                {isProfileMenuOpen && (
                                    <div className="absolute right-0 mt-2 w-56 rounded-xl border border-gray-100 bg-white py-2 shadow-lg z-50">
                                        <div className="border-b border-gray-100 px-4 py-3">
                                            <p className="text-sm text-gray-500">Active User</p>
                                            <p className="truncate text-sm font-bold text-[#144E42]">
                                                {currentUser?.name || currentUser?.username || "Seller"}
                                            </p>
                                            <p className="truncate text-xs text-gray-400">{currentUser?.email || ""}</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsProfileMenuOpen(false);
                                                router.push("/sellers/profile");
                                            }}
                                            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-[#144E42] transition-colors hover:bg-[#F1F8EB]"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.25a7.5 7.5 0 0115 0" />
                                            </svg>
                                            <span className="font-medium">Profile</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setIsProfileMenuOpen(false);
                                                setIsSidebarOpen(false);
                                                localStorage.setItem("user_type", "buyer");
                                                router.push("/buyers/dashboard");
                                            }}
                                            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-[#144E42] transition-colors hover:bg-[#F1F8EB]"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 7.5h11.25m0 0L15 3.75m3.75 3.75L15 11.25M16.5 16.5H5.25m0 0L9 12.75M5.25 16.5L9 20.25" />
                                            </svg>
                                            <span className="font-medium">Switch to Buyer Account</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={logout}
                                            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-red-600 transition-colors hover:bg-red-50"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-4 w-4">
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                                            </svg>
                                            <span className="font-medium">Sign Out</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Mobile Search Bar */}
                    <div className="md:hidden pb-3">
                        <div className="relative bg-[#FFFFFF] py-2 flex overflow-hidden rounded-xl shadow-sm flex-row-reverse">
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search for products..."
                                className="w-full px-4 py-2.5 pl-4 pr-12 rounded-lg focus:border-none outline-none transition-all font-parkinsans text-black"
                            />
                            <button className="pl-3 text-gray-500 hover:text-[#144E42] transition-colors">
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    strokeWidth={2}
                                    stroke="currentColor"
                                    className="w-5 h-5"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                                    />
                                </svg>
                            </button>
                        </div>
                    </div>
                </nav>
            </header>

            {/* Mobile Sidebar Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}

            {/* Mobile Sidebar */}
            <div
                className={`fixed top-0 left-0 h-full w-80 bg-[#144E26] shadow-xl z-50 transform transition-transform duration-300 ease-in-out lg:hidden ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"
                    }`}
            >
                <div className="flex flex-col h-full">
                    {/* Sidebar Header */}
                    <div className="flex items-center justify-between p-6 border-b border-[#1a5c32]">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded flex items-center justify-center bg-white">
                                <Image
                                    src="/images/logo.png"
                                    alt="Arecyl"
                                    width={40}
                                    height={40}
                                    className="object-contain"
                                />
                            </div>
                            <span className="text-xl font-bold font-parkinsans text-white">
                                Arecyl
                            </span>
                        </div>
                        <button
                            onClick={() => setIsSidebarOpen(false)}
                            className="p-2 rounded-lg hover:bg-[#1a5c32] transition-colors"
                            aria-label="Close menu"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={2}
                                stroke="currentColor"
                                className="w-6 h-6 text-white"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M6 18L18 6M6 6l12 12"
                                />
                            </svg>
                        </button>
                    </div>

                    {/* Seller Mode Badge */}
                    <div className="p-6 border-b border-[#1a5c32]">
                        <div className="flex items-center justify-center gap-2 px-4 py-3 bg-white rounded-xl">
                            <div className="w-3 h-3 rounded-full bg-[#A8E959] animate-pulse border border-black"></div>
                            <span className="text-sm font-parkinsans font-medium text-black">
                                Seller Mode
                            </span>
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="w-4 h-4 text-[#144E42]"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                                />
                            </svg>
                        </div>
                    </div>

                    {/* Navigation Items */}
                    <nav className="flex-1 overflow-y-auto p-4">
                        <div className="space-y-2">
                            {navItems.map((item) => {
                                const isActive = pathname === item.path || pathname.startsWith(`${item.path}/`);
                                return (
                                    <Link
                                        key={item.path}
                                        href={item.path}
                                        onClick={() => setIsSidebarOpen(false)}
                                        className={`flex items-center gap-3 px-4 py-3 rounded-lg font-parkinsans font-semibold transition-colors ${isActive
                                            ? "bg-[#A8E959] text-[#144E42]"
                                            : "text-white hover:bg-[#1a5c32]"
                                            }`}
                                    >
                                        {item.icon}
                                        <span className="text-sm">{item.name}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    </nav>

                    {/* Sidebar Footer */}
                    <div className="p-6 border-t border-[#1a5c32]">
                        <button
                            onClick={() => {
                                logout();
                            }}
                            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-parkinsans font-semibold transition-colors"
                        >
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                                strokeWidth={1.5}
                                stroke="currentColor"
                                className="w-5 h-5"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
                                />
                            </svg>
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
