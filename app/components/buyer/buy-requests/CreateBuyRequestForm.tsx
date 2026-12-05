"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import BuyRequestFormFields from "./BuyRequestFormFields";
import BuyRequestSummary from "./BuyRequestSummary";
import BuyRequestSubmissionModal from "./BuyRequestSubmissionModal";
import BuyRequestDeleteModal from "./BuyRequestDeleteModal";
import { useCreateBuyRequest, useEditBuyRequest, useBuyRequest, useDeleteBuyRequest } from "@/hooks/use-buyers";
import { CreateBuyRequestPayload, EditBuyRequestPayload } from "@/lib/api/buyers-api";
import { toast } from "sonner";
import LoadingDots from "../../shared/LoadingDots";

import { useQueryClient } from "@tanstack/react-query";

interface ExistingBuyRequestImage {
  id?: number | string;
  image_url: string;
}

export default function CreateBuyRequestForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const editId = searchParams.get("edit");
  const isEditing = !!editId;

  // API Hooks
  const createMutation = useCreateBuyRequest();
  const editMutation = useEditBuyRequest();
  const deleteMutation = useDeleteBuyRequest();
  const { data: existingRequestData, isLoading: isLoadingRequest } = useBuyRequest(editId);

  const [step, setStep] = useState<"form" | "review">("form");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submissionStep, setSubmissionStep] = useState<"loading" | "success">("loading");

  // Delete Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteStep, setDeleteStep] = useState<"consent" | "loading" | "success">("consent");

  const [formData, setFormData] = useState<any>({
    materialType: "",
    quantity: "",
    preferredQuantity: "",
    priceMin: "",
    priceMax: "",
    location: "",
    description: "",
    images: [] as File[],
    existingImageUrls: [] as string[],
    existingImages: [] as ExistingBuyRequestImage[],
    imagesToDelete: [] as (number | string)[],
  });

  useEffect(() => {
    if (editId && existingRequestData?.data) {
      const request = existingRequestData.data as any;
      const existingImages: ExistingBuyRequestImage[] = Array.isArray(request.images)
        ? request.images.flatMap((image: unknown): ExistingBuyRequestImage[] => {
          if (typeof image === "string") return [{ image_url: image }];
          if (
            image
            && typeof image === "object"
            && "image_url" in image
            && typeof image.image_url === "string"
          ) {
            const id = "id" in image && (typeof image.id === "number" || typeof image.id === "string")
              ? image.id
              : undefined;
            return [{ id, image_url: image.image_url }];
          }
          return [];
        })
        : request.image
          ? [{ image_url: request.image }]
          : [];

      setFormData({
        materialType: request.material_type || request.materialType || "",
        quantity: String(request.qty_needed || request.quantity_needed || request.quantity || ""),
        preferredQuantity: String(request.preferred_quantity || request.preferredQuantity || ""),
        priceMin: String(request.min_price_per_kg || request.priceMin || ""),
        priceMax: String(request.max_price_per_kg || request.priceMax || ""),
        location: request.preferred_location || request.location || "",
        description: request.description || "",
        images: [],
        existingImageUrls: existingImages.map((image) => image.image_url),
        existingImages,
        imagesToDelete: [],
      });
    }
  }, [editId, existingRequestData]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev: any) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files ?? []);
    if (selectedFiles.length > 0) {
      setFormData((prev: any) => ({ ...prev, images: [...prev.images, ...selectedFiles] }));
    }
    e.target.value = "";
  };

  const handleRemoveImage = (kind: "new" | "existing", index: number) => {
    setFormData((prev: any) => {
      const removedImage = kind === "existing" ? prev.existingImages[index] : undefined;
      return {
        ...prev,
        images: kind === "new" ? prev.images.filter((_: File, imageIndex: number) => imageIndex !== index) : prev.images,
        existingImageUrls: kind === "existing"
          ? prev.existingImageUrls.filter((_: string, imageIndex: number) => imageIndex !== index)
          : prev.existingImageUrls,
        existingImages: kind === "existing"
          ? prev.existingImages.filter((_: ExistingBuyRequestImage, imageIndex: number) => imageIndex !== index)
          : prev.existingImages,
        imagesToDelete: removedImage?.id !== undefined
          ? [...prev.imagesToDelete, removedImage.id]
          : prev.imagesToDelete,
      };
    });
  };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    setStep("review");
  };

  const handleSubmit = async () => {
    if (!formData.images.length && !formData.existingImageUrls.length) {
      toast.error("Please upload at least one image for the buy request");
      return;
    }

    setIsModalOpen(true);
    setSubmissionStep("loading");

    const requestFields = {
      material_type: formData.materialType,
      quantity_needed: Number(formData.quantity.replace(/,/g, "")),
      preferred_quantity: Number(formData.preferredQuantity?.replace(/,/g, "") || 0),
      min_price_per_kg: Number(formData.priceMin.replace(/,/g, "")),
      max_price_per_kg: Number(formData.priceMax.replace(/,/g, "")),
      preferred_location: formData.location,
      description: formData.description,
    };

    if (isEditing && editId) {
      const payload: EditBuyRequestPayload = {
        ...requestFields,
        images_to_delete: Array.from(new Set(formData.imagesToDelete.map(String))).join(","),
        images: formData.images,
      };

      editMutation.mutate(
        { id: editId, payload },
        {
          onSuccess: () => {
            setSubmissionStep("success");
            toast.success("Request updated successfully");
            queryClient.invalidateQueries({ queryKey: ['buyRequest', editId] });
            queryClient.invalidateQueries({ queryKey: ['buyRequests'] });
            queryClient.invalidateQueries({ queryKey: ['buyerDashboard'] });
          },
          onError: (error) => {
            setIsModalOpen(false);
            toast.error(error.message || "Failed to update request");
          },
        }
      );
      return;
    }

    let uploadedImages: string[] = [];

    try {
      if (formData.images.length > 0) {
        toast.info("Processing images...");
        uploadedImages = await Promise.all(formData.images.map((file: File) => new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.readAsDataURL(file);
          reader.onload = () => {
            if (typeof reader.result === "string") resolve(reader.result);
            else reject(new Error("Unable to read image file"));
          };
          reader.onerror = () => reject(reader.error ?? new Error("Unable to read image file"));
        })));
      }
    } catch (error) {
      console.error("Image conversion failed:", error);
      setIsModalOpen(false);
      toast.error("Failed to process images");
      return;
    }

    const imageUrls = formData.existingImageUrls.filter((url: string) => url.trim());
    const images = [...imageUrls, ...uploadedImages];
    if (images.length === 0) {
      setIsModalOpen(false);
      toast.error("No valid images found. Please upload at least one image.");
      return;
    }

    const payload: CreateBuyRequestPayload = {
      ...requestFields,
      images,
    };

    createMutation.mutate(payload, {
      onSuccess: () => {
        setSubmissionStep("success");
        toast.success("Request created successfully");
        queryClient.invalidateQueries({ queryKey: ['buyRequests'] });
        queryClient.invalidateQueries({ queryKey: ['buyerDashboard'] });
      },
      onError: (error) => {
        setIsModalOpen(false);
        toast.error(error.message || "Failed to create request");
      },
    });
  };


  const handleDelete = () => {
    if (isEditing && editId) {
      setDeleteStep("consent");
      setIsDeleteModalOpen(true);
    }
  };

  const handleConfirmDelete = async () => {
    if (!editId) return;

    setDeleteStep("loading");

    deleteMutation.mutate(editId, {
      onSuccess: () => {
        setDeleteStep("success");
        queryClient.invalidateQueries({ queryKey: ['buyRequests'] });
        queryClient.invalidateQueries({ queryKey: ['buyerDashboard'] });
      },
      onError: () => {
        setIsDeleteModalOpen(false);
        alert("Failed to delete request");
      }
    });
  };

  const handleDeleteComplete = () => {
    setIsDeleteModalOpen(false);
    router.push("/buyers/buy-requests");
  };

  const handleCreateNew = () => {
    setIsModalOpen(false);
    setStep("form");
    setFormData({
      materialType: "",
      quantity: "",
      preferredQuantity: "",
      priceMin: "",
      priceMax: "",
      location: "",
      description: "",
      images: [],
      existingImageUrls: [],
      existingImages: [],
      imagesToDelete: [],
    });
    router.push("/buyers/buy-requests/create"); // Clear edit param
  };

  return (
    <div className="w-full bg-white min-h-screen flex flex-col">
      <div className="container mx-auto px-4 sm:px-6 lg:px-12 xl:px-16 py-6 md:py-8 flex-1 flex flex-col">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs md:text-sm text-gray-500 mb-6">
          <Link href="/buyers/buy-requests" className="hover:text-[#144E42]">
            My Buy Requests
          </Link>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-3 h-3 md:w-4 md:h-4"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.25 4.5l7.5 7.5-7.5 7.5"
            />
          </svg>
          <span className="text-[#144E42] font-medium">Create New Request</span>
        </div>

        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start flex-1">
          {/* Left Column - Image */}
          <div className="w-full lg:w-1/2 hidden lg:block sticky top-8">
            <div className="relative w-full aspect-4/5 rounded-2xl overflow-hidden">
              <img
                src="/images/create-buy-request.png"
                alt="Create Buy Request"
                className="object-cover w-full h-full"
              />
              <div className="absolute inset-0 bg-linear-to-t from-black/60 to-transparent flex flex-col justify-end p-8 text-white">
                <h2 className="text-3xl font-bold font-parkinsans mb-2">Post a Buy Request</h2>
                <p className="text-lg opacity-90">
                  Connect with verified sellers and source recyclables efficiently.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column - Form or Review */}
          <div className="w-full lg:w-1/2">
            {isEditing && isLoadingRequest ? (
              <div className="flex flex-col items-center justify-center w-full min-h-[50vh]">
                <LoadingDots text="Fetching request details..." />
              </div>
            ) : (
              <>
                <div className="mb-6 md:mb-8">
                  <h1 className="text-2xl md:text-3xl font-bold text-[#144E42] font-parkinsans">
                    {step === "form" ? (isEditing ? "Edit Buy Request" : "Create New Buy Request") : "Request Summary"}
                  </h1>
                  <p className="text-sm md:text-base text-gray-600 mt-2">
                    {step === "form"
                      ? "Fill in the details below to post a new request for recyclable materials."
                      : "Please review your request details below before posting."}
                  </p>
                </div>

                {step === "form" ? (
                  <BuyRequestFormFields
                    formData={formData}
                    handleChange={handleChange}
                    handleImageChange={handleImageChange}
                    handleRemoveImage={handleRemoveImage}
                    onSubmit={handleReview}
                    isEditing={isEditing}
                    onDelete={handleDelete}
                  />
                ) : (
                  <BuyRequestSummary
                    formData={formData}
                    onSubmit={handleSubmit}
                    onEdit={() => setStep("form")}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Submission Modal */}
      <BuyRequestSubmissionModal
        isOpen={isModalOpen}
        step={submissionStep}
        onViewRequests={() => router.push("/buyers/buy-requests")}
        onCreateNew={handleCreateNew}
        isEditing={isEditing}
      />

      {/* Delete Modal */}
      <BuyRequestDeleteModal
        isOpen={isDeleteModalOpen}
        step={deleteStep}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirmDelete={handleConfirmDelete}
        onViewRequests={handleDeleteComplete}
      />
    </div>
  );
}
