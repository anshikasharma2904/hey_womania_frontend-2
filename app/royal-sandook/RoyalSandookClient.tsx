"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RoyalSandookComingSoonModal } from "@/components/RoyalSandookComingSoonModal";

interface ProductOption {
  id: string;
  title: string;
  salePrice?: number;
  price: number;
  images?: string[];
  category?: string;
}

const MIN_DRESSES = 6;
const MIN_JEWELLERY = 6;

function classifyProductType(prod: ProductOption): "dress" | "jewellery" {
  const text = `${String(prod.category || "")} ${String(prod.title || "")}`.toLowerCase();
  const isJewellery =
    /jewel|earring|necklace|ring|bracelet|handcuff|bangle|choker|pendant|jhumka|anklet|stud/.test(
      text
    );
  return isJewellery ? "jewellery" : "dress";
}

const TIME_SLOTS = [
  "10:00 AM - 01:00 PM",
  "01:00 PM - 04:00 PM",
  "04:00 PM - 07:00 PM",
];

const OCCASIONS = [
  "Festive / Wedding",
  "Bridal Trousseau",
  "Party / Cocktail",
  "Office / Smart Casual",
  "Everyday Ethnic",
];

const DISTANCE_OPTIONS = [
  { label: "Up to 25 km", km: 25, fee: 499 },
  { label: "26 – 35 km", km: 35, fee: 599 },
  { label: "36 – 45 km", km: 45, fee: 699 },
  { label: "46 – 55 km", km: 55, fee: 799 },
  { label: "56 – 65 km", km: 65, fee: 899 },
  { label: "66 – 75 km", km: 75, fee: 999 },
];

function getTomorrowDateString() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().split("T")[0];
}

function getMaxDateString() {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().split("T")[0];
}

export default function RoyalSandookClient() {
  const [wizardOpen, setWizardOpen] = useState(false);
  const [comingSoonOpen, setComingSoonOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);

  const [catalogProducts, setCatalogProducts] = useState<ProductOption[]>([]);
  const [productQuery, setProductQuery] = useState("");
  const [productTab, setProductTab] = useState<"all" | "dress" | "jewellery">("all");
  const [selectedProducts, setSelectedProducts] = useState<ProductOption[]>([]);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [streetAddress, setStreetAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pincode, setPincode] = useState("");
  const [occasion, setOccasion] = useState(OCCASIONS[0]);
  const [preferredDate, setPreferredDate] = useState(getTomorrowDateString());
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[1]);
  const [distanceKm, setDistanceKm] = useState<number>(25);
  const [stylistNotes, setStylistNotes] = useState("");
  const [guidelinesAccepted, setGuidelinesAccepted] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const selectedSlab =
    DISTANCE_OPTIONS.find((d) => d.km === distanceKm) || DISTANCE_OPTIONS[0];

  const loadMyBookings = () => {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    fetch(`${baseUrl}/api/sandook/my-bookings`, { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.data) setMyBookings(data.data);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadMyBookings();
    fetch("/api/auth/me")
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok && data.user) {
          const u = data.user;
          const fullName = `${u.firstName || ""} ${u.lastName || ""}`.trim() || u.name || "";
          const cleanPhone = u.phone ? String(u.phone).replace(/^\+91/, "").replace(/^91/, "") : "";
          const defaultAddr =
            u.addresses?.find((a: any) => a.isDefault) || u.addresses?.[0] || u.address;

          if (fullName) setName((prev) => prev || fullName);
          if (cleanPhone) setPhone((prev) => prev || cleanPhone);
          if (u.email) setEmail((prev) => prev || u.email);
          if (defaultAddr) {
            if (defaultAddr.streetAddress) setStreetAddress((prev) => prev || defaultAddr.streetAddress);
            if (defaultAddr.city) setCity((prev) => prev || defaultAddr.city);
            if (defaultAddr.state) setStateName((prev) => prev || defaultAddr.state);
            if (defaultAddr.pincode) setPincode((prev) => prev || defaultAddr.pincode);
          }
        }
      })
      .catch(() => {});

    const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    fetch(`${baseUrl}/api/products?limit=100`)
      .then((res) => res.json())
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.data || data?.products || [];
        setCatalogProducts(list);
      })
      .catch(() => {});
  }, []);

  const selectedDressCount = selectedProducts.filter(
    (p) => classifyProductType(p) === "dress"
  ).length;
  const selectedJewelleryCount = selectedProducts.filter(
    (p) => classifyProductType(p) === "jewellery"
  ).length;
  const hasMinSelection =
    selectedDressCount >= MIN_DRESSES && selectedJewelleryCount >= MIN_JEWELLERY;

  const toggleProduct = (prod: ProductOption) => {
    setErrorMsg("");
    setSelectedProducts((prev) => {
      const exists = prev.some((p) => p.id === prod.id);
      if (exists) return prev.filter((p) => p.id !== prod.id);
      if (prev.length >= 24) return prev;
      return [...prev, prod];
    });
  };

  const filteredProducts = catalogProducts.filter((p) => {
    if (productTab !== "all" && classifyProductType(p) !== productTab) return false;
    if (!productQuery.trim()) return true;
    const q = productQuery.toLowerCase();
    return (
      p.title?.toLowerCase().includes(q) ||
      String(p.category || "").toLowerCase().includes(q)
    );
  });

  const handleProceedToAddress = () => {
    setErrorMsg("");
    if (!hasMinSelection) {
      setErrorMsg(
        `Please select at least ${MIN_DRESSES} dresses and ${MIN_JEWELLERY} jewellery items to continue.`
      );
      return;
    }
    setStep(2);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!hasMinSelection) {
      setStep(1);
      return setErrorMsg(
        `Please select at least ${MIN_DRESSES} dresses and ${MIN_JEWELLERY} jewellery items first.`
      );
    }

    const cleanPhone = phone.replace(/[^0-9]/g, "");
    const cleanPin = pincode.replace(/[^0-9]/g, "");

    if (!name.trim()) return setErrorMsg("Please enter your full name.");
    if (cleanPhone.length !== 10) return setErrorMsg("Please enter a valid 10-digit phone number.");
    if (!streetAddress.trim() || !city.trim() || cleanPin.length !== 6) {
      return setErrorMsg("Please enter a complete address with a 6-digit pincode.");
    }
    if (!guidelinesAccepted) {
      return setErrorMsg("Please accept the Royal Sandook Customer Guidelines.");
    }

    setIsSubmitting(true);
    try {
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
      const res = await fetch(`${baseUrl}/api/sandook/book`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: name.trim(),
          phone: cleanPhone,
          email: email.trim(),
          address: {
            streetAddress: streetAddress.trim(),
            city: city.trim(),
            state: stateName.trim(),
            pincode: cleanPin,
          },
          occasion,
          preferredDate,
          timeSlot,
          distanceKm,
          guidelinesAccepted,
          selectedProducts: selectedProducts.map((p) => ({
            productId: p.id,
            title: p.title,
            price: p.salePrice && p.salePrice > 0 ? p.salePrice : p.price,
            image: p.images?.[0] || "",
            productType: classifyProductType(p),
          })),
          stylistNotes: stylistNotes.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || "Unable to submit booking. Please try again.");
      } else {
        setConfirmedBooking(data.booking);
        loadMyBookings();
      }
    } catch {
      setErrorMsg("Network error while booking. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (confirmedBooking) {
    return (
      <div className="rounded-[2rem] border border-emerald-200 bg-white p-8 text-center shadow-[0_18px_40px_rgba(91,77,57,0.06)]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl">
          ✨
        </div>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">
          Royal Sandook Appointment Requested
        </p>
        <h3 className="mt-2 font-[family:var(--font-display)] text-3xl text-[#111111]">
          Booking #{confirmedBooking.bookingNumber}
        </h3>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-[#6d655d]">
          Our dedicated HeyWomaniyaa stylist will contact you on{" "}
          <strong>+91 {confirmedBooking.phone}</strong> to confirm your appointment for{" "}
          <strong>{confirmedBooking.preferredDate}</strong> ({confirmedBooking.timeSlot}) with{" "}
          <strong>{confirmedBooking.selectedProducts?.length || MIN_DRESSES + MIN_JEWELLERY} selected products</strong>.
        </p>
        <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900">
          Doorstep Service Fee: ₹{Number(confirmedBooking.serviceFee || 499).toLocaleString("en-IN")} (
          {confirmedBooking.distanceKm} km slab — adjusted against purchase)
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setConfirmedBooking(null);
              setSelectedProducts([]);
              setStylistNotes("");
              setGuidelinesAccepted(false);
              setStep(1);
            }}
            className="rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-5 py-3 text-sm font-semibold text-[#111111] transition hover:bg-[#111111] hover:text-white"
          >
            Book Another Appointment
          </button>
          <Link
            href="/category/all"
            className="rounded-xl bg-[#9c4049] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-[2rem] border border-[#ece6df] bg-white p-6 shadow-[0_18px_40px_rgba(91,77,57,0.05)] md:p-10">
        {!wizardOpen ? (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9c4049]">
                Appointment Booking
              </p>
              <h2 className="mt-1 font-[family:var(--font-display)] text-3xl text-[#111111]">
                Ready for Your Royal Home Trial?
              </h2>
              <p className="mt-1.5 text-sm text-[#6d655d]">
                Step 1: Select minimum 6 dresses &amp; 6 jewellery · Step 2: Enter address &amp;
                view distance service charge (₹499–₹999).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setComingSoonOpen(true)}
              className="shrink-0 rounded-xl bg-[#9c4049] px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:opacity-90"
            >
              Book Appointment
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Step Indicator */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#f0eae2] pb-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                <span
                  className={`rounded-full px-3 py-1 ${
                    step === 1 ? "bg-[#9c4049] text-white" : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  1. Select 6 Dresses + 6 Jewellery
                </span>
                <span className="text-[#a39a92]">→</span>
                <span
                  className={`rounded-full px-3 py-1 ${
                    step === 2 ? "bg-[#9c4049] text-white" : "bg-[#f3eee7] text-[#6d655d]"
                  }`}
                >
                  2. Address &amp; Service Charge
                </span>
              </div>
              <span className="text-xs font-bold text-[#5f5d3e]">
                Dresses: {selectedDressCount}/{MIN_DRESSES} · Jewellery: {selectedJewelleryCount}/
                {MIN_JEWELLERY}
              </span>
            </div>

            {errorMsg && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {errorMsg}
              </div>
            )}

            {step === 1 ? (
              <div className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-[family:var(--font-display)] text-2xl text-[#111111]">
                      Select Min {MIN_DRESSES} Dresses &amp; {MIN_JEWELLERY} Jewellery
                    </h2>
                    <p className="text-xs text-[#6d655d] mt-0.5">
                      Pick at least {MIN_DRESSES} dresses and {MIN_JEWELLERY} jewellery pieces for
                      your Royal Sandook box.
                    </p>
                  </div>
                  <input
                    type="text"
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Search dresses or jewellery..."
                    className="w-full sm:w-64 rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-3.5 py-2 text-sm outline-none focus:border-[#9c4049]"
                  />
                </div>

                {/* Filter Tabs */}
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: "all", label: "All Items" },
                    {
                      key: "dress",
                      label: `Dresses (${selectedDressCount}/${MIN_DRESSES} min)`,
                    },
                    {
                      key: "jewellery",
                      label: `Jewellery (${selectedJewelleryCount}/${MIN_JEWELLERY} min)`,
                    },
                  ].map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setProductTab(tab.key as "all" | "dress" | "jewellery")}
                      className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                        productTab === tab.key
                          ? "bg-[#111111] text-white"
                          : "border border-[#ddd5cc] bg-[#fcf9f4] text-[#5f5d3e] hover:border-[#111111]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div className="grid max-h-[420px] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredProducts.map((prod) => {
                    const isSelected = selectedProducts.some((p) => p.id === prod.id);
                    const price = prod.salePrice && prod.salePrice > 0 ? prod.salePrice : prod.price;
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => toggleProduct(prod)}
                        className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${
                          isSelected
                            ? "border-[#9c4049] bg-[#fff5f6] shadow-sm"
                            : "border-[#ece6df] bg-[#fcf9f4] hover:border-[#d5c8ba]"
                        }`}
                      >
                        {prod.images?.[0] ? (
                          <img
                            src={prod.images[0]}
                            alt={prod.title}
                            className="h-14 w-14 shrink-0 rounded-xl object-cover bg-white"
                          />
                        ) : (
                          <div className="h-14 w-14 shrink-0 rounded-xl bg-[#efe7de]" />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-[#111111]">{prod.title}</p>
                          <p className="text-[11px] text-[#6d655d]">
                            ₹{Number(price || 0).toLocaleString("en-IN")}
                          </p>
                          <span
                            className={`mt-1 inline-block text-[10px] font-bold uppercase tracking-wider ${
                              isSelected ? "text-[#9c4049]" : "text-[#5f5d3e]"
                            }`}
                          >
                            {isSelected ? "✓ Selected" : "+ Select"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#f0eae2] pt-4">
                  <p className="text-xs font-semibold text-[#6d655d]">
                    {hasMinSelection
                      ? `✓ ${selectedDressCount} dresses + ${selectedJewelleryCount} jewellery selected — ready for address & service fee!`
                      : `Need ${Math.max(0, MIN_DRESSES - selectedDressCount)} more dress(es) and ${Math.max(0, MIN_JEWELLERY - selectedJewelleryCount)} more jewellery item(s).`}
                  </p>
                  <button
                    type="button"
                    onClick={handleProceedToAddress}
                    className={`rounded-xl px-6 py-3 text-sm font-bold text-white transition ${
                      hasMinSelection
                        ? "bg-[#9c4049] hover:opacity-90"
                        : "bg-[#c8b9b2] cursor-not-allowed"
                    }`}
                  >
                    Next: Address &amp; Service Charge →
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="font-[family:var(--font-display)] text-2xl text-[#111111]">
                    Delivery Address &amp; Distance Service Charge
                  </h2>
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-xs font-semibold text-[#9c4049] underline"
                  >
                    ← Edit Products ({selectedProducts.length})
                  </button>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                      Phone Number (10-digit) *
                    </label>
                    <input
                      type="tel"
                      required
                      maxLength={10}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ""))}
                      placeholder="9876543210"
                      className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                      Email (Optional)
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                      Occasion
                    </label>
                    <select
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                    >
                      {OCCASIONS.map((occ) => (
                        <option key={occ} value={occ}>
                          {occ}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                      Street Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={streetAddress}
                      onChange={(e) => setStreetAddress(e.target.value)}
                      placeholder="House no., building, street, landmark"
                      className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                        State
                      </label>
                      <input
                        type="text"
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="State"
                        className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                        Pincode *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={6}
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/[^0-9]/g, ""))}
                        placeholder="110001"
                        className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                      />
                    </div>
                  </div>
                </div>

                {/* Distance-Based Service Charge Selector */}
                <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#9c4049]">
                        Distance &amp; Doorstep Service Charge *
                      </p>
                      <p className="text-xs text-[#6d655d]">
                        Select your distance slab (adjusted against purchase if you buy during the visit).
                      </p>
                    </div>
                    <span className="rounded-full bg-[#9c4049] px-3.5 py-1 text-sm font-black text-white">
                      Fee: ₹{selectedSlab.fee}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                    {DISTANCE_OPTIONS.map((opt) => (
                      <button
                        key={opt.km}
                        type="button"
                        onClick={() => setDistanceKm(opt.km)}
                        className={`rounded-xl border px-3 py-2 text-center transition ${
                          distanceKm === opt.km
                            ? "border-[#9c4049] bg-[#9c4049] text-white"
                            : "border-[#e6ddd2] bg-white text-[#1c1c19] hover:border-[#9c4049]/50"
                        }`}
                      >
                        <div className="text-[11px] font-semibold">{opt.label}</div>
                        <div className="text-sm font-black">₹{opt.fee}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                      Preferred Trial Date *
                    </label>
                    <input
                      type="date"
                      required
                      min={getTomorrowDateString()}
                      max={getMaxDateString()}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                      Preferred Time Slot *
                    </label>
                    <select
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#5f5d3e] mb-1.5">
                    Size &amp; Styling Notes
                  </label>
                  <textarea
                    rows={2}
                    value={stylistNotes}
                    onChange={(e) => setStylistNotes(e.target.value)}
                    placeholder="E.g. Size M, preferred fit or styling notes..."
                    className="w-full rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-4 py-2.5 text-sm outline-none focus:border-[#9c4049]"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-[#4a423d] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={guidelinesAccepted}
                    onChange={(e) => setGuidelinesAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#9c4049] rounded"
                  />
                  <span>
                    I have read and agree to the{" "}
                    <strong>HeyWomaniyaa Royal Sandook Customer Guidelines</strong>, including the ₹
                    {selectedSlab.fee} doorstep service fee ({selectedSlab.label}), which will be
                    adjusted against any purchase made during the visit.
                  </span>
                </label>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-6 py-3.5 text-sm font-semibold text-[#111111]"
                  >
                    ← Back
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 rounded-xl bg-[#9c4049] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
                  >
                    {isSubmitting
                      ? "Confirming Appointment..."
                      : `Confirm Appointment (Service Fee: ₹${selectedSlab.fee})`}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {myBookings.length > 0 && (
        <div className="mt-8 rounded-[2rem] border border-[#ece6df] bg-white p-6 shadow-[0_18px_40px_rgba(91,77,57,0.04)] md:p-8">
          <h3 className="font-[family:var(--font-display)] text-2xl text-[#111111]">
            My Royal Sandook Bookings
          </h3>
          <div className="mt-4 space-y-3">
            {myBookings.map((b) => {
              const canCancel = ["Requested", "Stylist Assigned"].includes(b.status);
              return (
                <div
                  key={b.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#ece6df] bg-[#fcf9f4] p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#111111]">#{b.bookingNumber}</span>
                      <span className="rounded-full bg-[#9c4049]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#9c4049]">
                        {b.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#6d655d]">
                      {b.preferredDate} • {b.timeSlot} • {b.selectedProducts?.length || 0} products •
                      Service Fee: ₹{Number(b.serviceFee || 499).toLocaleString("en-IN")}
                    </p>
                  </div>
                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === b.id}
                      onClick={async () => {
                        setCancellingId(b.id);
                        try {
                          const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
                          const res = await fetch(`${baseUrl}/api/sandook/my-bookings/${b.id}/cancel`, {
                            method: "PATCH",
                            credentials: "include",
                          });
                          if (res.ok) loadMyBookings();
                        } finally {
                          setCancellingId(null);
                        }
                      }}
                      className="rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                    >
                      {cancellingId === b.id ? "Cancelling..." : "Cancel Booking"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
      <RoyalSandookComingSoonModal
        open={comingSoonOpen}
        onClose={() => setComingSoonOpen(false)}
      />
    </>
  );
}
