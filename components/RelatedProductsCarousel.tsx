"use client";

import React, { useRef, useState } from "react";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { RelatedProductCard } from "@/components/RelatedProductCard";

interface RelatedItem {
  name: string;
  slug: string;
  price: string;
  originalPrice?: string | null;
  image: string;
  gallery?: string[];
}

export function RelatedProductsCarousel({ items }: { items: RelatedItem[] }) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(items.length > 4);

  const updateScrollButtons = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  const scrollByDirection = (direction: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.85, 280);
    el.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  };

  return (
    <div className="rounded-[1.8rem] border border-[#ece6df] bg-white p-5 shadow-[0_14px_36px_rgba(95,93,62,0.06)] md:p-8">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[1.35rem] font-black uppercase tracking-[-0.04em] text-[#111111]">
          You Might Also Like
        </h2>

        {items.length > 2 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scrollByDirection("left")}
              disabled={!canScrollLeft}
              aria-label="Previous recommended products"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ddd5cc] bg-[#fcf9f4] text-[#111111] transition hover:bg-[#111111] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <FaChevronLeft className="text-xs" />
            </button>
            <button
              type="button"
              onClick={() => scrollByDirection("right")}
              disabled={!canScrollRight}
              aria-label="Next recommended products"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[#ddd5cc] bg-[#fcf9f4] text-[#111111] transition hover:bg-[#111111] hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <FaChevronRight className="text-xs" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={scrollRef}
        onScroll={updateScrollButtons}
        className="mt-6 flex gap-4 overflow-x-auto scroll-smooth pb-2 no-scrollbar snap-x snap-mandatory"
      >
        {items.map((item) => (
          <div
            key={item.slug}
            className="w-[calc((100%-1rem)/2)] min-w-[calc((100%-1rem)/2)] snap-start sm:w-[calc((100%-2rem)/3)] sm:min-w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)] lg:min-w-[calc((100%-3rem)/4)]"
          >
            <RelatedProductCard item={item} />
          </div>
        ))}
      </div>
    </div>
  );
}
