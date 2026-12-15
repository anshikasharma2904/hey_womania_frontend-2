"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import ImageWithFallback from "@/components/ImageWithFallback";

interface SuggestedProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  price: string;
  originalPrice?: string | null;
  image: string;
  gallery: string[];
}

export function CheckoutCategorySuggestions({
  excludeIds = [],
}: {
  excludeIds?: string[];
}) {
  const [products, setProducts] = useState<SuggestedProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

    fetch(`${apiUrl}/api/products?limit=80`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        const rawList = data.data ? data.data : Array.isArray(data) ? data : [];
        const excluded = new Set(excludeIds);

        const valid = rawList.filter(
          (p: any) =>
            p &&
            p.slug &&
            !excluded.has(p.id) &&
            !excluded.has(p.slug) &&
            p.title !== "U.S polo" &&
            p.title !== "T shirt - pcs / Default"
        );

        // Group by top-level category so we pick across different categories
        const byCat = new Map<string, any[]>();
        for (const p of valid) {
          const catKey =
            String(p.category || "Collection")
              .split("/")[0]
              .trim() || "Collection";
          if (!byCat.has(catKey)) byCat.set(catKey, []);
          byCat.get(catKey)!.push(p);
        }

        const picked: any[] = [];
        const pickedIds = new Set<string>();
        const buckets = Array.from(byCat.values());

        // Round-robin across different categories up to 10 products
        let round = 0;
        while (picked.length < 10 && round < 10) {
          let addedInRound = false;
          for (const bucket of buckets) {
            if (picked.length >= 10) break;
            const candidate = bucket[round];
            if (candidate && !pickedIds.has(candidate.id)) {
              picked.push(candidate);
              pickedIds.add(candidate.id);
              addedInRound = true;
            }
          }
          if (!addedInRound) break;
          round += 1;
        }

        const mapped: SuggestedProduct[] = picked.map((p: any) => {
          const gallery = (p.images || [])
            .filter(Boolean)
            .map((img: string) => (img.startsWith("http") ? img : `${apiUrl}${img}`));
          const hasDiscount = p.salePrice && p.price && p.salePrice < p.price;
          const rawCat = String(p.category || "Collection")
            .split("/")[0]
            .replace(/([a-z])([A-Z])/g, "$1 $2")
            .trim();
          return {
            id: p.id || p.slug,
            name: p.title,
            slug: p.slug,
            category: rawCat,
            price: `₹${(p.salePrice || p.price).toLocaleString("en-IN")}`,
            originalPrice: hasDiscount ? `₹${p.price.toLocaleString("en-IN")}` : null,
            image: gallery.length > 0 ? gallery[0] : "/products/product-placeholder.png",
            gallery,
          };
        });

        setProducts(mapped);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [excludeIds.join(",")]);

  if (!loading && products.length === 0) return null;

  return (
    <section className="mx-auto max-w-6xl mt-10">
      <div className="rounded-[1.6rem] border border-[#ece6df] bg-white/95 p-4 sm:p-6 shadow-[0_10px_28px_rgba(95,93,62,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-[#9c4049]/80">
              Complete Your Look
            </p>
            <h2 className="mt-1 text-lg sm:text-xl font-black uppercase tracking-[-0.03em] text-[#111111]">
              Explore Across Categories
            </h2>
          </div>
          <Link
            href="/category/all"
            className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9c4049] underline decoration-[#9c4049]/35 underline-offset-4"
          >
            View All
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-[3/4] rounded-2xl bg-[#f4efe8] motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {products.map((item) => (
              <Link
                key={item.id}
                href={`/product/${item.slug}`}
                className="group rounded-2xl border border-[#f0e7de] bg-[#fffdfa] p-2.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#e1d1c6] hover:shadow-md block"
              >
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#f4efe8]">
                  <ImageWithFallback
                    src={item.image}
                    fallbackSrcs={item.gallery.slice(1)}
                    fallbackSrc="/products/product-placeholder.png"
                    alt={item.name}
                    width={220}
                    height={290}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="mt-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#9c4049] truncate">
                    {item.category}
                  </p>
                  <p className="mt-0.5 line-clamp-2 min-h-[2.2rem] text-xs font-semibold leading-4 text-[#111111]">
                    {item.name}
                  </p>
                  <div className="mt-1.5 flex items-baseline gap-1.5">
                    <span className="text-xs sm:text-sm font-bold text-[#111111]">
                      {item.price}
                    </span>
                    {item.originalPrice && (
                      <span className="text-[11px] text-[#8b837b] line-through">
                        {item.originalPrice}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
