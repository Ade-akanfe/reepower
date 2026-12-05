"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useCreateInventoryListing } from "@/hooks/use-sellers";
import { ApiError } from "@/lib/api-client";
import LoadingDots from "../../shared/LoadingDots";

interface InventoryFormData {
    materialType: string;
    quantityAvailable: string;
    priceMin: string;
    priceMax: string;
    location: string;
    description: string;
    images: File[];
}

const emptyFormData: InventoryFormData = {
    materialType: "",
    quantityAvailable: "",
    priceMin: "",
    priceMax: "",
    location: "",
    description: "",
    images: [],
};

function readImageAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") resolve(reader.result);
            else reject(new Error(`Unable to read ${file.name}`));
        };
        reader.onerror = () => reject(reader.error ?? new Error(`Unable to read ${file.name}`));
        reader.readAsDataURL(file);
    });
}

function getErrorMessage(error: unknown): string {
    if (error instanceof ApiError) return error.getFullMessage();
    return error instanceof Error ? error.message : "Unable to create inventory listing.";
}

export default function CreateInventoryForm() {
    const router = useRouter();
    const createListing = useCreateInventoryListing();
    const [formData, setFormData] = useState<InventoryFormData>(emptyFormData);
    const [step, setStep] = useState<"form" | "review">("form");
    const [submissionStatus, setSubmissionStatus] = useState<"idle" | "loading" | "success">("idle");
    const [successMessage, setSuccessMessage] = useState("");

    const imagePreviews = useMemo(
        () => formData.images.map((image) => URL.createObjectURL(image)),
        [formData.images],
    );

    useEffect(() => {
        return () => imagePreviews.forEach((url) => URL.revokeObjectURL(url));
    }, [imagePreviews]);

    const handleChange = (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
    ) => {
        const { name, value } = event.target;
        setFormData((previous) => ({ ...previous, [name]: value }));
    };

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedImages = Array.from(event.target.files ?? []);
        if (selectedImages.length) {
            setFormData((previous) => ({ ...previous, images: [...previous.images, ...selectedImages] }));
        }
        event.target.value = "";
    };

    const handleReview = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (Number(formData.priceMax) < Number(formData.priceMin)) {
            toast.error("Maximum price must be greater than or equal to minimum price.");
            return;
        }
        setStep("review");
    };

    const handleSubmit = async () => {
        setSubmissionStatus("loading");

        try {
            const images = await Promise.all(formData.images.map(readImageAsDataUrl));
            const response = await createListing.mutateAsync({
                material_type: formData.materialType,
                quantity_available: Number(formData.quantityAvailable),
                min_price_per_kg: Number(formData.priceMin),
                max_price_per_kg: Number(formData.priceMax),
                location: formData.location,
                description: formData.description,
                images,
            });

            if (!response.success) {
                throw new Error(response.message || "Unable to create inventory listing.");
            }

            setSuccessMessage(response.message || "Your product has been added to your inventory.");
            setSubmissionStatus("success");
            toast.success(response.message || "Inventory listing created successfully.");
        } catch (error) {
            setSubmissionStatus("idle");
            toast.error(getErrorMessage(error));
        }
    };

    const handleCreateAnother = () => {
        setFormData(emptyFormData);
        setStep("form");
        setSubmissionStatus("idle");
    };

    return (
        <main className="min-h-screen bg-white">
            <div className="container mx-auto px-4 py-6 sm:px-6 lg:px-12 xl:px-16">
                <Link
                    href="/marketplace"
                    className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-[#144E42]"
                >
                    <span aria-hidden="true">←</span>
                    Marketplace
                </Link>

                <div className="mx-auto max-w-3xl">
                    <div className="mb-6">
                        <h1 className="text-2xl font-bold text-[#144E42] font-parkinsans md:text-3xl">
                            {step === "form" ? "Add Product to Inventory" : "Review Inventory Listing"}
                        </h1>
                        <p className="mt-2 text-sm text-gray-600 md:text-base">
                            {step === "form"
                                ? "Enter the material, quantity, pricing, and location details for your listing."
                                : "Check your listing details before adding it to your inventory."}
                        </p>
                    </div>

                    {step === "form" ? (
                        <form onSubmit={handleReview} className="space-y-5 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:p-8">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="materialType" className="mb-2 block text-sm font-semibold text-gray-700">
                                        Material Type *
                                    </label>
                                    <select
                                        id="materialType"
                                        name="materialType"
                                        value={formData.materialType}
                                        onChange={handleChange}
                                        required
                                        className="select-chevron w-full appearance-none rounded-lg border border-gray-300 bg-white py-3 pl-4 pr-10 text-sm text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                    >
                                        <option value="">Select a material type</option>
                                        <option value="PET Bottles">PET Bottles</option>
                                        <option value="Aluminum Cans">Aluminum Cans</option>
                                        <option value="HDPE Plastic">HDPE Plastic</option>
                                        <option value="LDPE Plastic">LDPE Plastic</option>
                                        <option value="Glass">Glass</option>
                                        <option value="Paper/Cardboard">Paper/Cardboard</option>
                                        <option value="Metals">Metals</option>
                                        <option value="E-Waste">E-Waste</option>
                                        <option value="Mixed Recyclables">Mixed Recyclables</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="quantityAvailable" className="mb-2 block text-sm font-semibold text-gray-700">
                                        Quantity Available (kg) *
                                    </label>
                                    <input
                                        id="quantityAvailable"
                                        name="quantityAvailable"
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={formData.quantityAvailable}
                                        onChange={handleChange}
                                        placeholder="e.g. 500"
                                        required
                                        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="priceMin" className="mb-2 block text-sm font-semibold text-gray-700">
                                        Min Price per kg (₦) *
                                    </label>
                                    <input
                                        id="priceMin"
                                        name="priceMin"
                                        type="number"
                                        min="0"
                                        step="any"
                                        value={formData.priceMin}
                                        onChange={handleChange}
                                        placeholder="e.g. 800"
                                        required
                                        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                    />
                                </div>
                                <div>
                                    <label htmlFor="priceMax" className="mb-2 block text-sm font-semibold text-gray-700">
                                        Max Price per kg (₦) *
                                    </label>
                                    <input
                                        id="priceMax"
                                        name="priceMax"
                                        type="number"
                                        min={formData.priceMin || "0"}
                                        step="any"
                                        value={formData.priceMax}
                                        onChange={handleChange}
                                        placeholder="e.g. 1000"
                                        required
                                        className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                    />
                                </div>
                            </div>

                            <div>
                                <label htmlFor="location" className="mb-2 block text-sm font-semibold text-gray-700">
                                    Location *
                                </label>
                                <input
                                    id="location"
                                    name="location"
                                    type="text"
                                    value={formData.location}
                                    onChange={handleChange}
                                    placeholder="e.g. Lagos, Ikeja"
                                    required
                                    className="w-full rounded-lg border border-gray-300 px-4 py-3 text-sm text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                />
                            </div>

                            <div>
                                <label htmlFor="description" className="mb-2 block text-sm font-semibold text-gray-700">
                                    Description
                                </label>
                                <textarea
                                    id="description"
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    rows={4}
                                    placeholder="Add any useful details about this material."
                                    className="w-full resize-y rounded-lg border border-gray-300 px-4 py-3 text-sm text-black outline-none focus:border-[#144E42] focus:ring-2 focus:ring-[#144E42]/20"
                                />
                            </div>

                            <div>
                                <label htmlFor="images" className="mb-2 block text-sm font-semibold text-gray-700">
                                    Images
                                </label>
                                <input
                                    id="images"
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleImageChange}
                                    className="block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-[#F1F8EB] file:px-4 file:py-2 file:font-semibold file:text-[#144E42]"
                                />
                                {imagePreviews.length > 0 && (
                                    <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                                        {imagePreviews.map((src, index) => (
                                            <div key={`${formData.images[index].name}-${formData.images[index].lastModified}`} className="relative aspect-square overflow-hidden rounded-lg border border-gray-200">
                                                <Image src={src} alt={`Inventory image ${index + 1}`} fill unoptimized className="object-cover" sizes="120px" />
                                                <button
                                                    type="button"
                                                    onClick={() => setFormData((previous) => ({
                                                        ...previous,
                                                        images: previous.images.filter((_, imageIndex) => imageIndex !== index),
                                                    }))}
                                                    aria-label={`Remove image ${index + 1}`}
                                                    className="absolute right-1 top-1 rounded-full bg-white px-2 py-1 text-xs font-semibold text-red-600 shadow"
                                                >
                                                    Remove
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <button
                                type="submit"
                                className="w-full rounded-lg bg-[#144E42] px-6 py-3 font-parkinsans text-base font-bold text-white transition-colors hover:bg-[#0f3b32] md:py-4"
                            >
                                Review Listing
                            </button>
                        </form>
                    ) : (
                        <section className="space-y-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm md:p-8">
                            <div className="flex flex-col justify-between gap-2 rounded-lg bg-[#E8F5E9] p-4 sm:flex-row sm:items-center">
                                <span className="text-lg font-bold text-[#144E42]">{formData.materialType}</span>
                                <span className="font-bold text-[#144E42]">
                                    ₦{Number(formData.priceMin).toLocaleString()} - ₦{Number(formData.priceMax).toLocaleString()} / kg
                                </span>
                            </div>
                            <dl className="space-y-3">
                                <div className="flex justify-between gap-4 border-b border-gray-100 pb-2">
                                    <dt className="font-medium text-gray-600">Quantity Available</dt>
                                    <dd className="text-right font-semibold text-gray-900">{Number(formData.quantityAvailable).toLocaleString()} kg</dd>
                                </div>
                                <div className="flex justify-between gap-4 border-b border-gray-100 pb-2">
                                    <dt className="font-medium text-gray-600">Location</dt>
                                    <dd className="text-right font-semibold text-gray-900">{formData.location}</dd>
                                </div>
                                <div className="flex justify-between gap-4 border-b border-gray-100 pb-2">
                                    <dt className="font-medium text-gray-600">Description</dt>
                                    <dd className="max-w-[60%] text-right font-semibold text-gray-900">{formData.description || "No description provided"}</dd>
                                </div>
                            </dl>
                            {imagePreviews.length > 0 && (
                                <div>
                                    <p className="mb-3 font-medium text-gray-600">Listing Images</p>
                                    <div className="flex gap-3 overflow-x-auto pb-2">
                                        {imagePreviews.map((src, index) => (
                                            <div key={`${formData.images[index].name}-${formData.images[index].lastModified}`} className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-gray-200">
                                                <Image src={src} alt={`Inventory image ${index + 1}`} fill unoptimized className="object-cover" sizes="80px" />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                            <div className="space-y-3 pt-2">
                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={submissionStatus === "loading"}
                                    className="w-full rounded-lg bg-[#84D35E] px-6 py-3 font-parkinsans text-base font-bold text-[#144E42] transition-colors hover:bg-[#76c052] disabled:cursor-not-allowed disabled:opacity-60 md:py-4"
                                >
                                    Add to Product Inventory
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setStep("form")}
                                    className="w-full rounded-lg border border-gray-300 px-6 py-3 font-parkinsans font-bold text-gray-700 transition-colors hover:bg-gray-50"
                                >
                                    Edit Listing
                                </button>
                            </div>
                        </section>
                    )}
                </div>
            </div>

            {submissionStatus !== "idle" && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true">
                    <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                        {submissionStatus === "loading" ? (
                            <div className="py-12">
                                <LoadingDots text="Adding product to inventory..." />
                            </div>
                        ) : (
                            <div className="flex flex-col items-center py-6 text-center">
                                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600" aria-hidden="true">
                                    ✓
                                </div>
                                <h2 className="mb-2 text-2xl font-bold text-[#144E42]">Inventory Listing Created</h2>
                                <p className="mb-8 text-gray-600">{successMessage}</p>
                                <div className="w-full max-w-xs space-y-3">
                                    <button
                                        type="button"
                                        onClick={() => router.push("/sellers/dashboard")}
                                        className="w-full rounded-lg bg-[#144E42] py-3 font-bold text-white transition-colors hover:bg-[#0f3b32]"
                                    >
                                        View Inventory
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleCreateAnother}
                                        className="w-full rounded-lg border border-gray-200 py-3 font-medium text-gray-600 transition-colors hover:bg-gray-50"
                                    >
                                        Add Another Product
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </main>
    );
}
