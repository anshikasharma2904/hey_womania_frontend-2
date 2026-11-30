import Link from "next/link";
import { cookies } from "next/headers";
import { StoreFooter } from "@/components/StoreFooter";

export const dynamic = "force-dynamic";

async function fetchCurrentUser() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("hey_womania_session");
  if (!sessionToken) return null;

  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"}/api/users/me`,
      {
        headers: {
          Cookie: `hey_womania_session=${sessionToken.value}`,
        },
        cache: "no-store",
      }
    );
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Shop Worth ₹9,999",
    description:
      "Place a single order of ₹9,999+ or shop across multiple valid orders until your cumulative spend reaches ₹9,999.",
  },
  {
    step: "02",
    title: "Auto-Unlock for 3 Years",
    description:
      "Once your paid or delivered orders hit ₹9,999, VIP Membership activates automatically for 3 full years — no manual form needed.",
  },
  {
    step: "03",
    title: "Flat 10% Off Every Order",
    description:
      "Enjoy an automatic 10% product discount on all future orders at checkout, whether logged in or ordering with your registered phone.",
  },
];

const VIP_RULES = [
  {
    title: "Who Can Join",
    detail:
      "All Hey Womaniyaa customers (members) and partners are eligible. There is no separate membership fee.",
  },
  {
    title: "₹9,999 Qualifying Spend",
    detail:
      "Both a single order of ₹9,999+ and cumulative shopping across multiple valid orders totaling ₹9,999+ qualify for VIP Membership.",
  },
  {
    title: "When VIP Activates",
    detail:
      "For online prepaid orders (Razorpay), VIP activates immediately after payment verification. For Cash on Delivery (COD) orders, VIP activates once the order is delivered.",
  },
  {
    title: "3-Year Validity & 10% Discount",
    detail:
      "Once unlocked, you receive a flat 10% product discount on the product subtotal of every order for 3 years from the activation date.",
  },
  {
    title: "Cancellations, Returns & Refunds",
    detail:
      "Cancelled, returned, or refunded orders are excluded from the ₹9,999 total. If a qualifying order is cancelled or returned and your valid spend drops below ₹9,999, VIP status is automatically revoked.",
  },
  {
    title: "Discount Caps & Stacking",
    detail:
      "The 10% VIP discount applies automatically at checkout on the product subtotal (excluding delivery fees). Total product discounts are capped at the order subtotal.",
  },
  {
    title: "Works Even Without Login at Checkout",
    detail:
      "If you are a VIP member and check out as a guest using your VIP-registered 10-digit phone number, your 10% VIP discount is automatically detected and applied.",
  },
];

export default async function VipMembershipPage() {
  const user = await fetchCurrentUser();

  const vip = user?.vipMembership;
  const vipStatus = user?.vipStatus;
  const isVipActive = Boolean(
    vipStatus?.isActive ||
      (vip?.isActive && vip?.expiresAt && new Date(vip.expiresAt) > new Date())
  );
  const vipThreshold = vipStatus?.threshold || 9999;
  const vipTotalSpent = Math.round(vipStatus?.totalSpent || 0);
  const vipRemaining = Math.max(0, vipThreshold - vipTotalSpent);
  const vipProgressPct = Math.min(100, Math.round((vipTotalSpent / vipThreshold) * 100));
  const expiryRaw = vip?.expiresAt || vipStatus?.vipMembership?.expiresAt;
  const vipExpiryStr = expiryRaw
    ? new Date(expiryRaw).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

  return (
    <div className="min-h-screen bg-[#fcf9f4] text-[#1c1c19]">
      <main className="px-4 pb-16 pt-6 md:px-10 md:pt-10 lg:px-16">
        {/* Hero */}
        <section className="mx-auto max-w-5xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-4 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-amber-800">
            <span aria-hidden="true">👑</span> Hey Womaniyaa VIP Club
          </span>
          <h1 className="mt-4 font-[family:var(--font-display)] text-4xl leading-[0.98] tracking-[-0.04em] text-[#111111] md:text-6xl">
            Shop ₹9,999. Enjoy 10% Off for 3 Years.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#6d655d] md:text-base">
            Every customer and partner who shops worth ₹9,999 automatically unlocks Hey Womaniyaa
            VIP Membership — giving you an instant 10% product discount on every order for 3 full
            years.
          </p>
        </section>

        {/* Live Membership Status Card */}
        <section className="mx-auto mt-10 max-w-4xl">
          {!user ? (
            <div className="rounded-[2rem] border border-[#e6ddd2] bg-white p-6 shadow-[0_18px_40px_rgba(91,77,57,0.06)] md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9c4049]">
                  Check Your Status
                </p>
                <h2 className="mt-2 font-[family:var(--font-display)] text-2xl md:text-3xl text-[#111111]">
                  Login to see if your VIP Membership is active
                </h2>
                <p className="mt-2 text-sm text-[#6d655d]">
                  Sign in with your account to view your VIP validity date or track how close you are
                  to unlocking the ₹9,999 milestone.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center rounded-xl bg-[#9c4049] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                >
                  Login to Check Status
                </Link>
                <Link
                  href="/category/all"
                  className="inline-flex items-center justify-center rounded-xl border border-[#ddd5cc] bg-[#fcf9f4] px-5 py-3 text-sm font-semibold text-[#111111] transition hover:bg-[#111111] hover:text-white"
                >
                  Explore Collection
                </Link>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-[2rem] border p-6 shadow-[0_18px_40px_rgba(91,77,57,0.06)] md:p-8 ${
                isVipActive
                  ? "border-amber-300/80 bg-gradient-to-br from-[#fffbeb] via-[#fef3c7]/60 to-white"
                  : "border-[#e6ddd2] bg-white"
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl" aria-hidden="true">
                      👑
                    </span>
                    <span
                      className={`rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em] ${
                        isVipActive
                          ? "bg-amber-600 text-white"
                          : "bg-[#f3eee7] text-[#6d655d]"
                      }`}
                    >
                      {isVipActive ? "VIP Active • 3 Years" : "VIP Not Active Yet"}
                    </span>
                  </div>
                  <h2 className="mt-2 font-[family:var(--font-display)] text-2xl md:text-3xl text-[#111111]">
                    {isVipActive
                      ? "Your 10% VIP Product Discount is Active"
                      : `Shop ₹${vipRemaining.toLocaleString("en-IN")} more to unlock VIP`}
                  </h2>
                  <p className="mt-1.5 text-sm text-[#6d655d]">
                    {isVipActive
                      ? `Active${vipExpiryStr ? ` until ${vipExpiryStr}` : ""}. Your 10% product discount is applied automatically on every order at checkout.`
                      : `You have completed ₹${vipTotalSpent.toLocaleString("en-IN")} of ₹${vipThreshold.toLocaleString("en-IN")} qualifying shopping.`}
                  </p>
                </div>
                <Link
                  href="/category/all"
                  className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#9c4049] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                >
                  {isVipActive ? "Shop with 10% Off" : "Shop Now"}
                </Link>
              </div>

              {!isVipActive && (
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-[#5f5d3e] mb-1.5">
                    <span>
                      ₹{vipTotalSpent.toLocaleString("en-IN")} / ₹
                      {vipThreshold.toLocaleString("en-IN")}
                    </span>
                    <span>₹{vipRemaining.toLocaleString("en-IN")} remaining</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#ece6df]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#9c4049] to-amber-500 transition-all duration-500"
                      style={{ width: `${vipProgressPct}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* How It Works */}
        <section className="mx-auto mt-12 max-w-5xl">
          <div className="text-center mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9c4049]/80">
              Simple &amp; Automatic
            </p>
            <h2 className="mt-2 font-[family:var(--font-display)] text-3xl text-[#111111]">
              How VIP Membership Works
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="rounded-[1.75rem] border border-[#ece6df] bg-white p-6 shadow-[0_12px_28px_rgba(91,77,57,0.04)]"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#9c4049]/10 text-xs font-bold text-[#9c4049]">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-[#111111]">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#6d655d]">{item.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Official Rules & Terms */}
        <section className="mx-auto mt-14 max-w-4xl rounded-[2rem] border border-[#ece6df] bg-white p-6 shadow-[0_18px_40px_rgba(91,77,57,0.05)] md:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9c4049]/80">
            Program Guidelines
          </p>
          <h2 className="mt-2 font-[family:var(--font-display)] text-3xl text-[#111111]">
            VIP Membership Rules &amp; Terms
          </h2>
          <p className="mt-2 text-sm text-[#6d655d]">
            Everything you need to know about qualifying, validity, and how the 10% discount is
            applied.
          </p>

          <div className="mt-6 divide-y divide-[#f0eae2]">
            {VIP_RULES.map((rule) => (
              <div key={rule.title} className="py-4 first:pt-0 last:pb-0">
                <h3 className="text-sm font-bold text-[#111111] md:text-base">{rule.title}</h3>
                <p className="mt-1 text-sm leading-6 text-[#6d655d]">{rule.detail}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <StoreFooter />
    </div>
  );
}

