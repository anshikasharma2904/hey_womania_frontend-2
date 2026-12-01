"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { detectFabricDetail } from "@/lib/product-fabric";

interface Review {
  id?: string;
  _id?: string;
  name: string;
  rating: number;
  text?: string;
  comment?: string;
  images?: string[];
  date?: string;
  createdAt?: string;
}

interface ProductTabsProps {
  initialReviews: Review[];
  productId?: string;
  productSlug?: string;
  productName?: string;
  description?: string;
  category?: string;
  fabric?: string | null;
}

const faqs = [
  {
    q: "How do I choose my size?",
    a: "Please refer to the standard size guide on the product page. If you are between sizes, we recommend ordering one size up for a comfortable, relaxed fit."
  },
  {
    q: "What is the return and exchange policy?",
    a: "We offer a hassle-free 7-day return and exchange policy on eligible unworn items with original tags and packaging intact."
  },
  {
    q: "How long does delivery take?",
    a: "Standard delivery typically takes 3 to 5 business days across India. Express shipping is also available during checkout."
  },
  {
    q: "How should I care for this garment?",
    a: "We recommend gentle machine wash in cold water or dry cleaning for delicate embellished pieces to maintain fabric luster and longevity."
  }
];

export function ProductReviewsAndFaqTabs({
  initialReviews,
  productId = "",
  productSlug = "",
  productName = "",
  description = "",
  category = "",
  fabric = ""
}: ProductTabsProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"fabric" | "reviews" | "faq">("fabric");
  const [reviews, setReviews] = useState<Review[]>(initialReviews || []);
  const [visibleCount, setVisibleCount] = useState(6);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [reviewerName, setReviewerName] = useState("");
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewImageFiles, setReviewImageFiles] = useState<File[]>([]);
  const [reviewImagePreviews, setReviewImagePreviews] = useState<string[]>([]);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState("");
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxImage]);

  useEffect(() => {
    setReviews(initialReviews || []);
  }, [initialReviews]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && data.user) {
          const fullName =
            `${data.user.firstName || ""} ${data.user.lastName || ""}`.trim() ||
            data.user.name ||
            "";
          if (fullName) setReviewerName((prev) => prev || fullName);
        }
      })
      .catch(() => {});
  }, []);

  const specs = detectFabricDetail(productName, description, category, fabric);

  const handleLoadMore = () => {
    setVisibleCount((prev) => Math.min(prev + 6, reviews.length));
  };

  const compressReviewImage = async (file: File): Promise<File> => {
    try {
      const bitmap = await createImageBitmap(file);
      const maxDim = 1200;
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const targetW = Math.max(1, Math.round(bitmap.width * scale));
      const targetH = Math.max(1, Math.round(bitmap.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        bitmap.close();
        return file;
      }
      ctx.drawImage(bitmap, 0, 0, targetW, targetH);
      bitmap.close();

      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/webp", 0.78)
      );
      if (!blob) return file;

      const baseName = file.name.replace(/\.[^.]+$/, "");
      return new File([blob], `${baseName}.webp`, { type: "image/webp" });
    } catch {
      return file;
    }
  };

  const handleSelectReviewImages = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter(
      (f) => ["image/jpeg", "image/png", "image/webp"].includes(f.type) && f.size <= 10 * 1024 * 1024
    );
    if (validFiles.length < files.length) {
      setReviewError("Only JPG, PNG, or WebP images under 10MB are allowed.");
    }

    const compressed = await Promise.all(validFiles.slice(0, 3).map(compressReviewImage));
    const merged = [...reviewImageFiles, ...compressed].slice(0, 3);
    setReviewImageFiles(merged);
    setReviewImagePreviews(merged.map((f) => URL.createObjectURL(f)));
    e.target.value = "";
  };

  const handleRemoveReviewImage = (idx: number) => {
    const next = reviewImageFiles.filter((_, i) => i !== idx);
    setReviewImageFiles(next);
    setReviewImagePreviews(next.map((f) => URL.createObjectURL(f)));
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError("");
    setReviewSuccess("");

    if (!reviewerName.trim()) {
      setReviewError("Please enter your name.");
      return;
    }
    if (reviewComment.trim().length < 3) {
      setReviewError("Please write at least a few words for your review.");
      return;
    }

    const targetIdOrSlug = productId || productSlug;
    if (!targetIdOrSlug) {
      setReviewError("Unable to identify product.");
      return;
    }

    setIsSubmittingReview(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      const formData = new FormData();
      formData.append("name", reviewerName.trim());
      formData.append("rating", String(reviewRating));
      formData.append("comment", reviewComment.trim());
      reviewImageFiles.forEach((file) => {
        formData.append("images", file);
      });

      const res = await fetch(
        `${baseUrl}/api/products/${encodeURIComponent(targetIdOrSlug)}/reviews`,
        {
          method: "POST",
          credentials: "include",
          body: formData,
        }
      );

      const data = await res.json();
      if (!res.ok || !data.success) {
        setReviewError(data.error || "Could not submit your review. Please try again.");
      } else {
        if (Array.isArray(data.reviews)) {
          setReviews(data.reviews);
        } else if (data.review) {
          setReviews((prev) => [data.review, ...prev]);
        }
        setReviewComment("");
        setReviewRating(5);
        setReviewImageFiles([]);
        setReviewImagePreviews([]);
        setReviewSuccess("Thank you! Your review has been published.");
        router.refresh();
      }
    } catch {
      setReviewError("Network error while submitting review.");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="rounded-[1.8rem] border border-[#ece6df] bg-white p-5 shadow-[0_14px_36px_rgba(95,93,62,0.06)] md:p-8">
      {/* Header Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ece6df] pb-4">
        <div className="flex items-center gap-5 sm:gap-8 text-xs font-bold uppercase tracking-[0.16em]">
          <button
            type="button"
            onClick={() => setActiveTab("fabric")}
            className={`pb-2 transition-colors duration-200 cursor-pointer ${
              activeTab === "fabric"
                ? "border-b-2 border-[#111111] text-[#111111]"
                : "text-[#8b837b] hover:text-[#111111]"
            }`}
          >
            {specs.isJewelleryOrBag ? "Material & Craft" : "Fabric & Details"}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`pb-2 transition-colors duration-200 cursor-pointer ${
              activeTab === "reviews"
                ? "border-b-2 border-[#111111] text-[#111111]"
                : "text-[#8b837b] hover:text-[#111111]"
            }`}
          >
            Rating &amp; Reviews{reviews.length > 0 ? ` (${reviews.length})` : ""}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("faq")}
            className={`pb-2 transition-colors duration-200 cursor-pointer ${
              activeTab === "faq"
                ? "border-b-2 border-[#111111] text-[#111111]"
                : "text-[#8b837b] hover:text-[#111111]"
            }`}
          >
            FAQ
          </button>
        </div>
      </div>

      {/* Fabric & Material Tab Content */}
      {activeTab === "fabric" && (
        <div className="mt-6">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-[#fcfaf7] border border-[#ece6df] p-4 sm:p-5">
            <div>
              <p className="text-[0.68rem] font-bold uppercase tracking-[0.22em] text-[#9c4049]">
                Authentic Specifications
              </p>
              <h3 className="mt-1 text-base sm:text-lg font-bold text-[#111111]">
                {specs.fabric}
              </h3>
              <p className="mt-1 text-xs text-[#736b63]">
                {productName}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 self-start sm:self-auto rounded-full bg-[#f4ece1] px-3.5 py-1.5 text-[0.72rem] font-semibold text-[#8c6b38]">
              <span>✦</span>
              <span>100% Verified Quality Checked</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {/* Box 1: Material */}
            <div className="rounded-2xl border border-[#ece6df] bg-[#fdfbf9] p-4 transition-all hover:bg-white hover:shadow-xs">
              <span className="block text-[0.66rem] font-bold uppercase tracking-[0.16em] text-[#9c4049]">
                {specs.isJewelleryOrBag ? "Base Material" : "Primary Fabric"}
              </span>
              <p className="mt-2 text-sm font-bold text-[#111111] leading-snug">
                {specs.fabric}
              </p>
              <p className="mt-1 text-[0.72rem] text-[#786f65]">
                Breathable, gentle on skin and tailored for all-day comfort.
              </p>
            </div>

            {/* Box 2: Weave / Texture */}
            <div className="rounded-2xl border border-[#ece6df] bg-[#fdfbf9] p-4 transition-all hover:bg-white hover:shadow-xs">
              <span className="block text-[0.66rem] font-bold uppercase tracking-[0.16em] text-[#9c4049]">
                {specs.isJewelleryOrBag ? "Finish & Plating" : "Weave & Feel"}
              </span>
              <p className="mt-2 text-sm font-bold text-[#111111] leading-snug">
                {specs.weaveOrTexture}
              </p>
              <p className="mt-1 text-[0.72rem] text-[#786f65]">
                Smooth handfeel with high shape retention and fine fall.
              </p>
            </div>

            {/* Box 3: Work & Pattern */}
            <div className="rounded-2xl border border-[#ece6df] bg-[#fdfbf9] p-4 transition-all hover:bg-white hover:shadow-xs">
              <span className="block text-[0.66rem] font-bold uppercase tracking-[0.16em] text-[#9c4049]">
                Work & Pattern
              </span>
              <p className="mt-2 text-sm font-bold text-[#111111] leading-snug">
                {specs.pattern}
              </p>
              <p className="mt-1 text-[0.72rem] text-[#786f65]">
                Intricately rendered artisanal finishing on hem and borders.
              </p>
            </div>

            {/* Box 4: Care */}
            <div className="rounded-2xl border border-[#ece6df] bg-[#fdfbf9] p-4 transition-all hover:bg-white hover:shadow-xs">
              <span className="block text-[0.66rem] font-bold uppercase tracking-[0.16em] text-[#9c4049]">
                Care Instructions
              </span>
              <p className="mt-2 text-sm font-bold text-[#111111] leading-snug">
                {specs.care}
              </p>
              <p className="mt-1 text-[0.72rem] text-[#786f65]">
                Recommended method to retain color luster and shape.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Reviews Tab Content */}
      {activeTab === "reviews" && (
        <div className="mt-6 space-y-6">
          {/* Write a Review Form */}
          <form
            onSubmit={handleSubmitReview}
            className="rounded-2xl border border-[#ece6df] bg-[#fcf9f4] p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-[#111111]">
                Write a Review
              </h3>
              <div className="flex items-center gap-1" role="group" aria-label="Star rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    className={`text-xl leading-none transition-transform hover:scale-110 ${
                      star <= reviewRating ? "text-[#ffb000]" : "text-[#d8cfc5]"
                    }`}
                  >
                    ★
                  </button>
                ))}
              </div>
            </div>

            {reviewError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {reviewError}
              </p>
            )}
            {reviewSuccess && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {reviewSuccess}
              </p>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                placeholder="Your Name *"
                className="rounded-xl border border-[#ddd5cc] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#9c4049]"
              />
              <input
                type="text"
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with this product *"
                className="sm:col-span-2 rounded-xl border border-[#ddd5cc] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#9c4049]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#ddd5cc] bg-white px-3.5 py-2 text-xs font-semibold text-[#5f5d3e] transition hover:border-[#9c4049] hover:text-[#9c4049]">
                  <span>📷 Add Photos (Max 3)</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handleSelectReviewImages}
                    className="hidden"
                  />
                </label>

                {reviewImagePreviews.map((src, idx) => (
                  <div key={src} className="relative h-12 w-12 overflow-hidden rounded-lg border border-[#ddd5cc] bg-white">
                    <img src={src} alt={`Review upload ${idx + 1}`} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => handleRemoveReviewImage(idx)}
                      aria-label="Remove image"
                      className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black/70 text-[10px] text-white"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={isSubmittingReview}
                className="rounded-full bg-[#111111] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {isSubmittingReview ? "Submitting..." : "Submit Review"}
              </button>
            </div>
          </form>

          {reviews.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#e6ddd2] bg-[#fcfaf7] px-5 py-8 text-center">
              <p className="text-sm font-medium text-[#6d655d]">
                No reviews yet. Be the first to review this product!
              </p>
            </div>
          ) : (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                {reviews.slice(0, visibleCount).map((review, idx) => {
                  const displayDate = review.createdAt
                    ? `Posted on ${new Date(review.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}`
                    : review.date || "";
                  return (
                    <article
                      key={review.id || review._id || `${review.name}-${idx}`}
                      className="rounded-[1.2rem] border border-[#ece6df] bg-[#fcfaf7] p-4 transition-shadow hover:shadow-sm"
                    >
                      <div className="flex items-center gap-1 text-[#ffb000]">
                        {Array.from({ length: Math.max(1, Math.min(5, Number(review.rating) || 5)) }).map(
                          (_, starIndex) => (
                            <span key={starIndex} className="text-xs">
                              ★
                            </span>
                          )
                        )}
                      </div>
                      <p className="mt-3 text-sm font-semibold text-[#111111]">
                        {review.name}
                      </p>
                      <p className="mt-2 text-sm leading-6 text-[#6d655d]">
                        {review.comment || review.text}
                      </p>
                      {Array.isArray(review.images) && review.images.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {review.images.map((img, imgIdx) => {
                            const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
                            const imgSrc =
                              img.startsWith("http") || img.startsWith("data:")
                                ? img
                                : `${baseUrl}${img}`;
                            return (
                              <button
                                key={`${img}-${imgIdx}`}
                                type="button"
                                onClick={() => setLightboxImage(imgSrc)}
                                aria-label={`View customer photo ${imgIdx + 1}`}
                                className="block h-16 w-16 overflow-hidden rounded-xl border border-[#e6ddd2] bg-white transition hover:scale-105 cursor-pointer"
                              >
                                <img
                                  src={imgSrc}
                                  alt={`Customer photo ${imgIdx + 1}`}
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            );
                          })}
                        </div>
                      )}
                      {displayDate && (
                        <p className="mt-4 text-[11px] uppercase tracking-[0.14em] text-[#9b938b]">
                          {displayDate}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>

              {visibleCount < reviews.length ? (
                <button
                  type="button"
                  onClick={handleLoadMore}
                  className="mx-auto mt-6 block rounded-full border border-[#ddd5cc] px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#111111] transition hover:bg-[#f4efe8] active:scale-95 cursor-pointer"
                >
                  Load More Reviews
                </button>
              ) : (
                <p className="mt-6 text-center text-xs text-[#8b837b]">
                  Showing all {reviews.length} customer {reviews.length === 1 ? "review" : "reviews"}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* FAQ Tab Content */}
      {activeTab === "faq" && (
        <div className="mt-6 divide-y divide-[#ece6df]">
          {faqs.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <div key={index} className="py-4 first:pt-0 last:pb-0">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  className="flex w-full items-center justify-between text-left text-sm font-semibold text-[#111111] transition hover:text-[#8d6d60] cursor-pointer"
                >
                  <span>{faq.q}</span>
                  <span className="ml-4 text-base font-bold text-[#8b837b]">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
                {isOpen && (
                  <p className="mt-3 text-xs leading-6 text-[#6d655d] md:text-sm">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* In-page Review Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-[220] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setLightboxImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Review image preview"
        >
          <div
            className="relative max-h-[88vh] max-w-3xl overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Close image preview"
              className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-sm font-bold text-white shadow-md transition hover:bg-[#9c4049]"
            >
              ✕
            </button>
            <img
              src={lightboxImage}
              alt="Customer review photo"
              className="max-h-[82vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
