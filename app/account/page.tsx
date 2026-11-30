import { MdArrowForwardIos } from "react-icons/md";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { FaBoxOpen, FaShippingFast, FaCheckCircle, FaUserCircle } from "react-icons/fa";
import BecomePartnerModal from "./BecomePartnerModal";
import AccountInfoSection from "@/components/AccountInfoSection";




async function fetchUser() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("hey_womania_session");
  
  if (!sessionToken) return null;

  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/users/me`, {
      headers: {
        "Cookie": `hey_womania_session=${sessionToken.value}`
      },
      cache: "no-store"
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

// Fetch orders from Express API
async function fetchOrders() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get("hey_womania_session");
  
  if (!sessionToken) return null;

  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/orders`, {
      headers: {
        "Cookie": `hey_womania_session=${sessionToken.value}`
      },
      cache: "no-store"
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.data ? data.data : Array.isArray(data) ? data : [];
  } catch {
    return null;
  }
}

import CopyInviteButton from "@/components/CopyInviteButton";

export default async function AccountPage() {
  const user = await fetchUser();
  if (!user || !["member", "partner"].includes(user.role)) {
    redirect("/login");
  }

  const recentOrders = await fetchOrders() || [];
 // Take top 3

  const vip = user.vipMembership;
  const vipStatus = user.vipStatus;
  const isVipActive = Boolean(
    vipStatus?.isActive ||
    (vip?.isActive && vip?.expiresAt && new Date(vip.expiresAt) > new Date())
  );
  const vipThreshold = vipStatus?.threshold || 9999;
  const vipTotalSpent = Math.round(vipStatus?.totalSpent || 0);
  const vipRemaining = Math.max(0, vipThreshold - vipTotalSpent);
  const vipProgressPct = Math.min(100, Math.round((vipTotalSpent / vipThreshold) * 100));
  const vipExpiryStr = (vip?.expiresAt || vipStatus?.vipMembership?.expiresAt)
    ? new Date(vip?.expiresAt || vipStatus?.vipMembership?.expiresAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "";

  return (
    <section className="flex flex-col gap-6">
      {/* VIP Membership Card */}
      <div className={`rounded-[2rem] border p-6 shadow-[0_18px_40px_rgba(91,77,57,0.06)] md:p-8 ${
        isVipActive
          ? "border-amber-300/80 bg-gradient-to-br from-[#fffbeb] via-[#fef3c7]/60 to-white"
          : "border-[#cac7b9]/50 bg-white/70"
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl" aria-hidden="true">👑</span>
              <span className={`rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-[0.18em] ${
                isVipActive
                  ? "bg-amber-600 text-white"
                  : "bg-[#f3eee7] text-[#6d655d]"
              }`}>
                {isVipActive ? "VIP Active • 3 Years" : "VIP Membership"}
              </span>
            </div>
            <h2 className="mt-2 font-[family:var(--font-display)] text-2xl text-[#1c1c19]">
              {isVipActive ? "10% Off on All Orders" : "Unlock 10% Off for 3 Years"}
            </h2>
            <p className="mt-1.5 text-sm text-[#6d655d]">
              {isVipActive
                ? `Your VIP Membership is active${vipExpiryStr ? ` until ${vipExpiryStr}` : ""}. 10% product discount is applied automatically at checkout.`
                : `Shop ₹${vipThreshold.toLocaleString("en-IN")} to unlock 3-year VIP Membership with 10% off on every order.`}
            </p>
            <Link
              href="/vip-membership"
              className="mt-2 inline-block text-xs font-semibold text-[#9c4049] underline decoration-[#9c4049]/30 underline-offset-4"
            >
              View VIP Rules &amp; Benefits
            </Link>
          </div>
          {!isVipActive && (
            <Link
              href="/category/all"
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#9c4049] px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Shop Now
            </Link>
          )}
        </div>

        {!isVipActive && (
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-semibold text-[#5f5d3e] mb-1.5">
              <span>₹{vipTotalSpent.toLocaleString("en-IN")} / ₹{vipThreshold.toLocaleString("en-IN")}</span>
              <span>₹{vipRemaining.toLocaleString("en-IN")} more to unlock</span>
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

      {/* Referral Section */}
      <div className="rounded-[2rem] border border-[#cac7b9]/50 bg-white/70 p-6 shadow-[0_18px_40px_rgba(91,77,57,0.06)] md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-[family:var(--font-display)] text-2xl">
            Earning Room
          </h2>
          <p className="mt-2 text-sm text-[#6d655d]">
            {user.role === "partner" 
              ? "Track your team sales, point pools, and network income."
              : "Become a partner to earn through our powerful referral network."}
          </p>
        </div>
        <div>
          {user.role === "partner" ? (
            <Link 
              href="/earnings" 
              className="inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold text-white transition hover:opacity-90 bg-[#5f5d3e]"
            >
              Enter Dashboard
            </Link>
          ) : (
            <BecomePartnerModal user={user} />
          )}
        </div>
      </div>

      {/* Account Info: Personal, KYC & Bank Details */}
      <AccountInfoSection user={user} renderAsCard={true} />

      {/* Orders Overview */}
      <div className="rounded-[2rem] border border-[#cac7b9]/50 bg-white/70 p-6 shadow-[0_18px_40px_rgba(91,77,57,0.06)] md:p-8">
        <div className="flex items-center justify-between">
          <p className="text-xs uppercase tracking-[0.22em] text-[#5f5d3e]">
            Order Details
          </p>
          <Link href="/account/orders" className="text-xs font-semibold text-[#9c4049] underline decoration-[#9c4049]/30 underline-offset-4">
            View All Orders
          </Link>
        </div>
        <h2 className="mt-3 font-[family:var(--font-display)] text-3xl">
          Recent Orders
        </h2>

        <div className="mt-6 flex flex-col gap-4">
          {recentOrders.length === 0 ? (
            <p className="text-sm text-[#6d655d]">No recent orders found.</p>
          ) : (
            recentOrders.map((order: any) => {
              // Map dynamic status to icons and colors
              const isDelivered = order.status === "Delivered";
              const isOngoing = order.status === "Ongoing";
              const StatusIcon = isDelivered ? FaCheckCircle : isOngoing ? FaShippingFast : FaBoxOpen;
              const colorClass = isDelivered ? "text-[#367743]" : isOngoing ? "text-[#3b82f6]" : "text-[#d97706]";
              const bgClass = isDelivered ? "bg-[#edf7ef]" : isOngoing ? "bg-[#eff6ff]" : "bg-[#fffbeb]";
              const productTitle = order.items.length > 0 ? order.items[0].name : "Multiple Items";

              return (
                <Link
                  href={`/account/orders/${order.orderNumber.replace('#', '')}`}
                  key={order.id}
                  className="group flex flex-col justify-between gap-4 rounded-[1.2rem] border border-[#e8e2d9] bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-[#cfae9d] hover:shadow-md sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-bold text-[#1c1c19] transition-colors group-hover:text-[#9c4049]">{productTitle}</p>
                    <p className="mt-1 text-xs text-[#6d655d]">
                      Order {order.orderNumber} • {order.date}
                    </p>
                  </div>
                  
                  <div className="flex items-center justify-between gap-6 sm:justify-end">
                    <div className="flex flex-col items-end">
                      <p className="font-[family:var(--font-display)] text-xl text-[#1c1c19]">
                        {order.total}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.14em] ${bgClass} ${colorClass}`}
                      >
                        <StatusIcon className="text-[0.8rem]" />
                        {order.status}
                      </div>
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fcf9f4] text-[#8b837b] transition-colors group-hover:bg-[#fff0f1] group-hover:text-[#9c4049]">
                        <MdArrowForwardIos aria-hidden="true" className="inline-block shrink-0 align-middle text-sm" />
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
