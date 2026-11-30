"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { RoyalSandookComingSoonModal } from "@/components/RoyalSandookComingSoonModal";

const HIGHLIGHTS = [
  "Min 6 Dresses + 6 Jewellery",
  "Dedicated Personal Stylist",
  "No Obligation to Buy",
  "Fee ₹499–₹999 (Adjusted on Purchase)",
];

export function RoyalSandookSection() {
  const [comingSoonOpen, setComingSoonOpen] = useState(false);

  return (
    <section
      id="royal-sandook"
      className="bg-transparent px-3 md:px-8 py-6 sm:py-8 md:py-10"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Header matching Shop by Budget & Just Dropped */}
        <div className="mb-4 sm:mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-[0.66rem] sm:text-[0.72rem] font-semibold uppercase tracking-[0.24em] text-[#9c4049]/70">
              Try-At-Home Concierge
            </p>
            <h3 className="mt-1 font-sans text-2xl sm:text-3xl md:text-5xl font-black uppercase tracking-[-0.05em] text-[#111111]">
              Royal Sandook
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setComingSoonOpen(true)}
            className="shrink-0 rounded-full border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2 text-xs font-semibold text-[#111111] transition-colors duration-300 hover:bg-[#111111] hover:text-white md:px-5 md:py-3 md:text-sm"
          >
            Book Now
          </button>
        </div>

        {/* Showcase Card */}
        <div className="overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#fffaf5] via-white to-[#fdf4ee] shadow-[0_14px_34px_rgba(95,93,62,0.06)] grid lg:grid-cols-12 items-center">
          <Link
            href="/royal-sandook"
            className="block w-full lg:col-span-6 overflow-hidden"
          >
            <Image
              src="/royal-sandook-banner.webp"
              alt="HeyWomaniyaa Royal Sandook Luxury-At-Home Service"
              width={640}
              height={408}
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="w-full h-auto block transition-transform duration-500 hover:scale-[1.03]"
            />
          </Link>

          <div className="p-5 sm:p-8 lg:col-span-6 space-y-4">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#9c4049]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-[#9c4049]">
              By Appointment Only • Up to 75 km
            </span>
            <h4 className="font-[family:var(--font-display)] text-2xl sm:text-3xl text-[#111111] leading-tight">
              A Royal Fashion Experience at Your Doorstep
            </h4>
            <p className="text-sm leading-6 text-[#6d655d]">
              Pick a minimum of 6 dresses &amp; 6 jewellery pieces, schedule a home trial with our
              personal stylist, and pay only for what you love.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {HIGHLIGHTS.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 rounded-xl border border-[#efe7de] bg-[#fcf9f4] px-3 py-2 text-xs font-semibold text-[#3d3834]"
                >
                  <span className="text-[#9c4049]">✓</span>
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setComingSoonOpen(true)}
                className="inline-flex items-center justify-center rounded-xl bg-[#9c4049] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:opacity-90"
              >
                Book Appointment
              </button>
              <Link
                href="/royal-sandook"
                className="inline-flex items-center justify-center rounded-xl border border-[#ddd5cc] bg-white px-5 py-3 text-sm font-semibold text-[#111111] transition hover:bg-[#111111] hover:text-white"
              >
                View Guidelines
              </Link>
            </div>
          </div>
        </div>
      </div>

      <RoyalSandookComingSoonModal
        open={comingSoonOpen}
        onClose={() => setComingSoonOpen(false)}
      />
    </section>
  );
}

