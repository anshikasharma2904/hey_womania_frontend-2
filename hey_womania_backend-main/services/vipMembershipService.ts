import { Order } from "../models/Order";
import { User } from "../models/User";

export const VIP_THRESHOLD_AMOUNT = 9999;
export const VIP_DISCOUNT_RATE = 0.10;
export const VIP_DURATION_YEARS = 3;

export function parseOrderAmount(totalStr: unknown): number {
  if (typeof totalStr === "number") return Number.isFinite(totalStr) ? totalStr : 0;
  return parseFloat(String(totalStr || "0").replace(/[^0-9.]/g, "")) || 0;
}

export function isVipMembershipActive(user: any, now: Date = new Date()): boolean {
  const vip = user?.vipMembership;
  if (!vip || !vip.isActive || !vip.expiresAt) return false;
  const expiresAt = new Date(vip.expiresAt);
  return !Number.isNaN(expiresAt.getTime()) && expiresAt.getTime() > now.getTime();
}

export function buildUserOrderFilters(user: any): any[] {
  const filters: any[] = [];
  if (user?.id) {
    filters.push({ userId: user.id });
  }
  if (user?.phone) {
    const rawDigits = String(user.phone).trim().replace(/[^0-9]/g, "");
    const last10 = rawDigits.length >= 10 ? rawDigits.slice(-10) : rawDigits;
    if (last10 && last10.length >= 10) {
      filters.push({ "address.phone": last10 });
      filters.push({ "address.phone": `+91${last10}` });
      filters.push({ "address.phone": `91${last10}` });
      filters.push({ "address.phone": user.phone });
    }
  }
  return filters;
}

export async function computeUserQualifyingSpend(user: any, session?: any): Promise<{
  totalSpent: number;
  qualifyingOrderId?: string;
}> {
  const userFilters = buildUserOrderFilters(user);
  if (userFilters.length === 0) {
    return { totalSpent: 0 };
  }

  const query = Order.find({
    $or: userFilters,
    $and: [
      {
        $or: [
          { status: "Delivered" },
          {
            paymentStatus: "Paid",
            status: { $nin: ["Cancelled", "Returned", "Refunded"] },
          },
        ],
      },
    ],
  })
    .select("id total createdAt")
    .sort({ createdAt: 1 });

  if (session) query.session(session);
  const orders = await query.lean();

  let totalSpent = 0;
  let qualifyingOrderId: string | undefined;

  for (const order of orders as any[]) {
    totalSpent += parseOrderAmount(order.total);
    if (!qualifyingOrderId && totalSpent >= VIP_THRESHOLD_AMOUNT) {
      qualifyingOrderId = order.id;
    }
  }

  return { totalSpent, qualifyingOrderId };
}

export async function findUserByIdOrPhone(
  userId?: string,
  phone?: string,
  session?: any
): Promise<any | null> {
  if (userId && userId !== "guest-user") {
    const q = User.findOne({ id: userId });
    if (session) q.session(session);
    const byId = await q;
    if (byId) return byId;
  }

  const rawDigits = String(phone || "").trim().replace(/[^0-9]/g, "");
  const normalizedPhone = rawDigits.length > 10 ? rawDigits.slice(-10) : rawDigits;
  if (normalizedPhone.length >= 10) {
    const q = User.findOne({
      $or: [
        { phone: normalizedPhone },
        { phone: `+91${normalizedPhone}` },
        { phone: `91${normalizedPhone}` },
      ],
    });
    if (session) q.session(session);
    return await q;
  }

  return null;
}

export async function syncUserVipMembership(
  userOrId: any,
  options?: { session?: any; triggerOrderId?: string; now?: Date; forceReconcile?: boolean }
): Promise<{
  isActive: boolean;
  vipMembership: any;
  totalSpent: number;
  threshold: number;
  remainingAmount: number;
}> {
  const now = options?.now || new Date();
  const session = options?.session;

  let userDoc: any = null;
  if (typeof userOrId === "string") {
    if (!userOrId || userOrId === "guest-user") {
      return {
        isActive: false,
        vipMembership: null,
        totalSpent: 0,
        threshold: VIP_THRESHOLD_AMOUNT,
        remainingAmount: VIP_THRESHOLD_AMOUNT,
      };
    }
    const q = User.findOne({ id: userOrId });
    if (session) q.session(session);
    userDoc = await q;
  } else {
    userDoc = userOrId;
  }

  if (!userDoc) {
    return {
      isActive: false,
      vipMembership: null,
      totalSpent: 0,
      threshold: VIP_THRESHOLD_AMOUNT,
      remainingAmount: VIP_THRESHOLD_AMOUNT,
    };
  }

  const { totalSpent, qualifyingOrderId } = await computeUserQualifyingSpend(userDoc, session);

  if (isVipMembershipActive(userDoc, now)) {
    if (options?.forceReconcile && totalSpent < VIP_THRESHOLD_AMOUNT) {
      const revokedVip = {
        ...(userDoc.vipMembership || {}),
        isActive: false,
        revokedAt: now.toISOString(),
      };
      await User.findOneAndUpdate(
        { id: userDoc.id },
        { $set: { vipMembership: revokedVip } },
        session ? { session } : undefined
      );
      if (typeof userDoc === "object") {
        userDoc.vipMembership = revokedVip;
      }
      return {
        isActive: false,
        vipMembership: revokedVip,
        totalSpent,
        threshold: VIP_THRESHOLD_AMOUNT,
        remainingAmount: Math.max(0, Math.round(VIP_THRESHOLD_AMOUNT - totalSpent)),
      };
    }

    return {
      isActive: true,
      vipMembership: userDoc.vipMembership,
      totalSpent,
      threshold: VIP_THRESHOLD_AMOUNT,
      remainingAmount: 0,
    };
  }

  if (totalSpent >= VIP_THRESHOLD_AMOUNT) {
    const activatedAt = now.toISOString();
    const expiresDate = new Date(now);
    expiresDate.setFullYear(expiresDate.getFullYear() + VIP_DURATION_YEARS);
    const expiresAt = expiresDate.toISOString();

    const vipMembership = {
      isActive: true,
      activatedAt,
      expiresAt,
      qualifyingOrderId: options?.triggerOrderId || qualifyingOrderId || "",
      totalSpentAtActivation: Math.round(totalSpent),
    };

    await User.findOneAndUpdate(
      { id: userDoc.id },
      { $set: { vipMembership } },
      session ? { session } : undefined
    );

    if (typeof userDoc === "object") {
      userDoc.vipMembership = vipMembership;
    }

    return {
      isActive: true,
      vipMembership,
      totalSpent,
      threshold: VIP_THRESHOLD_AMOUNT,
      remainingAmount: 0,
    };
  }

  return {
    isActive: false,
    vipMembership: userDoc.vipMembership || { isActive: false },
    totalSpent,
    threshold: VIP_THRESHOLD_AMOUNT,
    remainingAmount: Math.max(0, Math.round(VIP_THRESHOLD_AMOUNT - totalSpent)),
  };
}

