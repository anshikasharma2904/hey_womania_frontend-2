"use client";

import React, { useState, useEffect } from "react";
import ImageWithFallback from "@/components/ImageWithFallback";
import { ProductImageGallery } from "./ProductImageGallery";
import { ProductOptionsClient } from "./ProductOptionsClient";
import { formatCoOrd, isSizeValue } from "@/lib/format-utils";

interface Variant {
  sku?: string;
  size?: string;
  color?: string;
  availableStock?: number;
  images?: string[];
}

interface ProductDetailInteractiveProps {
  product: {
    id?: string;
    name: string;
    price: string;
    categoryTitle?: string;
    subtitle?: string;
    gallery: string[];
    originalPrice?: string;
    discountPercent?: string;
    variants?: Variant[];
  };
  customerReferralCode?: string;
}

export function ProductDetailInteractive({ product, customerReferralCode }: ProductDetailInteractiveProps) {
  const getInitialGallery = () => {
    const variants = product.variants || [];
    // If variants have colors, find the first color's images
    const firstColorVariant = variants.find(
      (v) =>
        v.color &&
        !["DEFAULT", "QTY", "BOX", "PCS"].includes(v.color.toUpperCase()) &&
        !isSizeValue(v.color) &&
        v.images &&
        v.images.length > 0
    );
    if (firstColorVariant?.color) {
      const colorImages = Array.from(
        new Set(
          variants
            .filter((v) => v.color?.toLowerCase().trim() === firstColorVariant.color?.toLowerCase().trim())
            .flatMap((v) => v.images || [])
            .filter(Boolean)
        )
      );
      if (colorImages.length > 0) return colorImages;
    }

    const firstVariantWithImages = variants.find((v) => v.images && v.images.length > 0);
    if (firstVariantWithImages && firstVariantWithImages.images!.length > 0) {
      return firstVariantWithImages.images!;
    }
    return product.gallery && product.gallery.length > 0
      ? product.gallery
      : ["/products/product-placeholder.png"];
  };

  const [currentGallery, setCurrentGallery] = useState<string[]>(getInitialGallery);

  const warmImages = React.useMemo(() => {
    const out: { src: string; main: boolean }[] = [];
    const seen = new Set<string>(currentGallery);
    (product.variants || []).forEach((v) => {
      (v.images || []).filter(Boolean).forEach((src, i) => {
        if (seen.has(src)) return;
        seen.add(src);
        out.push({ src, main: i === 0 });
      });
    });
    return out.slice(0, 24);
  }, [product.variants, currentGallery]);

  const handleColorSelect = (selectedColorName: string, customImages?: string[]) => {
    if (customImages && customImages.length > 0) {
      setCurrentGallery(customImages);
      return;
    }

    const variants = product.variants || [];
    // Collect all unique images from all variants of this color
    const colorImages = Array.from(
      new Set(
        variants
          .filter((v) => v.color?.toLowerCase().trim() === selectedColorName.toLowerCase().trim())
          .flatMap((v) => v.images || [])
          .filter(Boolean)
      )
    );

    if (colorImages.length > 0) {
      setCurrentGallery(colorImages);
    } else if (product.gallery && product.gallery.length > 0) {
      setCurrentGallery(product.gallery);
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.02fr_0.98fr] w-full max-w-full min-w-0">
      <div className="min-w-0">
        <div aria-hidden="true" className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0">
          {warmImages.map(({ src, main }) => (
            <div key={src} className="relative h-[100px] w-[100px]">
              <ImageWithFallback src={src} alt="" fill sizes="(min-width: 1024px) 108px, 88px" loading="eager" />
              {main && (
                <ImageWithFallback src={src} alt="" fill sizes="(max-width: 767px) calc(100vw - 32px), (max-width: 1023px) calc(100vw - 80px), 560px" loading="eager" />
              )}
            </div>
          ))}
        </div>
        {/* Product Image Gallery (updates when color changes) */}
        <ProductImageGallery name={product.name} images={currentGallery} />
      </div>

      {/* Product Right Options Section */}
      <section className="rounded-[1.8rem] border border-[#ece6df] bg-white p-5 shadow-[0_14px_36px_rgba(95,93,62,0.06)] md:p-8">
        <p className="text-[0.7rem] uppercase tracking-[0.18em] text-[#8f8279]">
          {formatCoOrd(product.categoryTitle || "All")}
        </p>
        <h1 className="mt-3 text-3xl font-black uppercase leading-[0.96] tracking-[-0.05em] text-[#111111] md:text-5xl">
          {formatCoOrd(product.name)}
        </h1>

        {(product as any).totalReviews > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
            <div className="flex items-center gap-1 text-[#ffb000]">
              {Array.from({ length: 5 }).map((_, starIndex) => (
                <span
                  key={starIndex}
                  className={`text-sm ${
                    starIndex < Math.round((product as any).averageRating || 0)
                      ? "text-[#ffb000]"
                      : "text-[#ddd5cc]"
                  }`}
                >
                  ★
                </span>
              ))}
            </div>
            <span className="text-sm font-medium text-[#6d655d]">
              {Number((product as any).averageRating || 0).toFixed(1)} Rating
            </span>
            <span className="text-sm text-[#6d655d]">
              {(product as any).totalReviews}{" "}
              {(product as any).totalReviews === 1 ? "Review" : "Reviews"}
            </span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-end gap-3">
          {product.originalPrice ? (
            <>
              <span className="text-2xl text-[#a7a09a] line-through font-medium">
                {product.originalPrice}
              </span>
              <span className="text-3xl font-bold text-[#111111] md:text-4xl">
                {product.price}
              </span>
              <span className="text-sm font-bold uppercase tracking-[0.1em] text-[#ef6f63]">
                {product.discountPercent}
              </span>
            </>
          ) : (
            <span className="text-3xl font-bold text-[#111111] md:text-4xl">
              {product.price}
            </span>
          )}
        </div>

        <p className="mt-5 max-w-2xl text-sm leading-7 text-[#6d655d] md:text-base">
          {product.subtitle || product.name} with clean finishing, premium fabric direction,
          and a women’s fashion fit built for elevated everyday wear and
          occasion styling.
        </p>


        {/* Options Client Component */}
        <ProductOptionsClient
          product={product as any}
          customerReferralCode={customerReferralCode}
          onColorChange={handleColorSelect}
        />
      </section>
    </div>
  );
}
