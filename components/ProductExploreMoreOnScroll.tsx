"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RelatedProductCard } from "@/components/RelatedProductCard";

interface ExploreProductItem {
  name: string;
  slug: string;
  price: string;
  originalPrice?: string | null;
  image: string;
  gallery?: string[];
}

export function ProductExploreMoreOnScroll({ excludeSlug }: { excludeSlug: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hasTriggered, setHasTriggered] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<ExploreProductItem[]>([]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || hasTriggered) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasTriggered(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px 0px" }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasTriggered]);

  useEffect(() => {
    if (!hasTriggered) return;

    let cancelled = false;
    setLoading(true);

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    fetch(`${apiUrl}/api/products?limit=120`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const rawList = data.data ? data.data : Array.isArray(data) ? data : [];
        const filtered = rawList.filter(
          (p: any) =>
            p &&
            p.slug !== excludeSlug &&
            p.title !== "U.S polo" &&
            p.title !== "T shirt - pcs / Default"
        );

        // Fisher-Yates shuffle so random products appear on each visit
        for (let i = filtered.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [filtered[i], filtered[j]] = [filtered[j], filtered[i]];
        }

        const mapped: ExploreProductItem[] = filtered
          .slice(0, 24)
          .map((p: any) => {
            const gallery = (p.images || [])
              .filter(Boolean)
              .map((img: string) => (img.startsWith("http") ? img : `${apiUrl}${img}`));
            const hasDiscount = p.salePrice && p.price && p.salePrice < p.price;
            return {
              name: p.title,
              slug: p.slug,
              price: `₹${p.salePrice || p.price}`,
              originalPrice: hasDiscount ? `₹${p.price}` : null,
              image: gallery.length > 0 ? gallery[0] : "/products/product-placeholder.png",
              gallery,
            };
          });
        setItems(mapped);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [hasTriggered, excludeSlug]);

  return (
    <div ref={containerRef} className="mt-12 w-full">
      <div className="rounded-[1.8rem] border border-[#ece6df] bg-white p-5 shadow-[0_14px_36px_rgba(95,93,62,0.06)] md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[0.66rem] font-semibold uppercase tracking-[0.22em] text-[#9c4049]/80">
              Curated For You
            </p>
            <h2 className="mt-1 text-[1.35rem] font-black uppercase tracking-[-0.04em] text-[#111111]">
              Explore More Styles
            </h2>
          </div>
          <Link
            href="/category/all"
            className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9c4049] underline decoration-[#9c4049]/35 underline-offset-4"
          >
            View All Products
          </Link>
        </div>

        {loading || !hasTriggered ? (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[3/4] rounded-[1.1rem] bg-[#f4efe8] motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="mt-6 text-sm text-[#6d655d]">No additional products found.</p>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {items.map((item) => (
              <RelatedProductCard key={item.slug} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
