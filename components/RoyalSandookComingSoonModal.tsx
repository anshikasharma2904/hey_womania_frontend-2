"use client";

import { useEffect } from "react";

type RoyalSandookComingSoonModalProps = {
  open: boolean;
  onClose: () => void;
};

export function RoyalSandookComingSoonModal({
  open,
  onClose,
}: RoyalSandookComingSoonModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center bg-[#1c1410]/60 p-4 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="royal-sandook-coming-soon-title"
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-[2rem] border border-[#ead9d1] bg-gradient-to-br from-[#fffaf5] via-white to-[#fdf2ec] p-6 sm:p-8 text-center shadow-2xl text-[#1c1c19]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#ead9d1] bg-white text-sm font-bold text-[#6d655d] transition hover:bg-[#9c4049] hover:text-white"
        >
          ✕
        </button>

        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#9c4049]/15 to-amber-200/40 text-3xl shadow-inner">
          👑
        </div>

        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#9c4049]/10 px-4 py-1 text-[11px] font-bold uppercase tracking-[0.22em] text-[#9c4049]">
          Launching Soon
        </span>

        <h3
          id="royal-sandook-coming-soon-title"
          className="mt-3 font-[family:var(--font-display)] text-3xl sm:text-4xl text-[#111111] leading-tight"
        >
          Royal Sandook Appointments Coming Soon!
        </h3>

        <p className="mt-3 text-sm leading-6 text-[#6d655d]">
          We&apos;re preparing your bespoke Try-At-Home boutique experience. Very soon, you&apos;ll
          be able to select 6+ curated outfits and try them at home with a dedicated HeyWomaniyaa
          stylist.
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2 text-[11px] font-semibold text-[#3d3834]">
          <div className="rounded-xl bg-[#fcf9f4] px-2.5 py-2.5 border border-[#f0e7de]">
            ✨ 6 Dresses + 6 Jewellery
          </div>
          <div className="rounded-xl bg-[#fcf9f4] px-2.5 py-2.5 border border-[#f0e7de]">
            👗 Personal Stylist
          </div>
          <div className="rounded-xl bg-[#fcf9f4] px-2.5 py-2.5 border border-[#f0e7de]">
            🛍️ Zero Obligation
          </div>
        </div>
      </div>
    </div>
  );
}

