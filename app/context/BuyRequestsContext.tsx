"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

export interface BuyRequest {
    id: string;
    materialType: string;
    quantity: string;
    preferredQuantity?: string;
    priceMin: string;
    priceMax: string;
    location: string;
    description: string;
    status: "Active" | "Fulfilled" | "Expired";
    dateCreated: string;
    offers: number;
    images: string[]; // URLs for preview
}

interface BuyRequestsContextType {
    requests: BuyRequest[];
    addRequest: (request: Omit<BuyRequest, "id" | "dateCreated" | "status" | "offers">) => void;
    updateRequest: (id: string, data: Partial<BuyRequest>) => void;
    deleteRequest: (id: string) => void;
    getRequest: (id: string) => BuyRequest | undefined;
}

const BuyRequestsContext = createContext<BuyRequestsContextType | undefined>(undefined);

export function BuyRequestsProvider({ children }: { children: ReactNode }) {
    const [requests, setRequests] = useState<BuyRequest[]>([]);

    const addRequest = (data: Omit<BuyRequest, "id" | "dateCreated" | "status" | "offers">) => {
        const newRequest: BuyRequest = {
            ...data,
            id: `BR-2024-${String(requests.length + 1).padStart(3, "0")}`,
            dateCreated: new Date().toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
            }),
            status: "Active",
            offers: 0,
        };
        setRequests((prev) => [newRequest, ...prev]);
    };

    const updateRequest = (id: string, data: Partial<BuyRequest>) => {
        setRequests((prev) =>
            prev.map((req) => (req.id === id ? { ...req, ...data } : req))
        );
    };

    const deleteRequest = (id: string) => {
        setRequests((prev) => prev.filter((req) => req.id !== id));
    };

    const getRequest = (id: string) => {
        return requests.find((req) => req.id === id);
    };

    return (
        <BuyRequestsContext.Provider
            value={{ requests, addRequest, updateRequest, deleteRequest, getRequest }}
        >
            {children}
        </BuyRequestsContext.Provider>
    );
}

export function useBuyRequests() {
    const context = useContext(BuyRequestsContext);
    if (context === undefined) {
        throw new Error("useBuyRequests must be used within a BuyRequestsProvider");
    }
    return context;
}
