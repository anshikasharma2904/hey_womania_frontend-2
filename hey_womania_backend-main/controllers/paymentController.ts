import { Request, Response } from "express";
import crypto from "crypto";
import { createOrder } from "./orderController";
import { Product } from "../models/Product";
import { User } from "../models/User";
import { findUserByIdOrPhone, syncUserVipMembership, VIP_DISCOUNT_RATE } from "../services/vipMembershipService";

const RAZORPAY_API_URL = "https://api.razorpay.com/v1/orders";

function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    return null;
  }

  return { keyId, keySecret };
}

export const createRazorpayOrder = async (req: Request, res: Response) => {
  try {
    const credentials = getRazorpayCredentials();

    if (!credentials) {
      return res.status(500).json({ error: "Razorpay is not configured" });
    }

    const { items, useWallet, useNetworkWallet } = req.body;
    // @ts-ignore
    const userId = req.user?.id || "guest-user";

    let subtotal = 0;
    if (items && Array.isArray(items)) {
      for (const item of items) {
        const product = await Product.findOne({ id: item.productId });
        if (product) {
          const actualPrice = product.salePrice > 0 ? product.salePrice : product.price;
          const qty = item.qty || item.quantity || 1;
          subtotal += actualPrice * qty;
        }
      }
    } else if (req.body.amount) {
      subtotal = Number(req.body.amount);
    }

    let deliveryFee = subtotal >= 999 ? 0 : 99;
    if (typeof req.body.deliveryFee === "number") {
      deliveryFee = req.body.deliveryFee;
    }

    let walletDiscount = 0;
    let networkWalletDiscount = 0;
    let vipDiscount = 0;

    const checkoutPhone = String(req.body.address?.phone || req.body.phone || "").trim();
    const vipTargetUser = await findUserByIdOrPhone(userId, checkoutPhone);
    if (vipTargetUser) {
      const vipStatus = await syncUserVipMembership(vipTargetUser);
      if (vipStatus.isActive) {
        vipDiscount = Math.min(Math.round(subtotal * VIP_DISCOUNT_RATE), subtotal);
      }
    }

    if (userId !== "guest-user") {
      const user = await User.findOne({ id: userId });
      if (user && user.partnerProfile) {

        if (useWallet && user.partnerProfile.walletBalance > 0) {
          const { Order } = await import("../models/Order");
          const pastOrderCount = await Order.countDocuments({ userId: userId });

          if (pastOrderCount === 0) {
            const maxDiscount = subtotal * 0.05;
            walletDiscount = Math.floor(Math.min(user.partnerProfile.walletBalance, maxDiscount));
          }
        }

        if (useNetworkWallet && user.partnerProfile.networkWalletBalance > 0) {
          const remainingTotal = Math.max(0, subtotal + deliveryFee - vipDiscount - walletDiscount);
          networkWalletDiscount = Math.floor(Math.min(user.partnerProfile.networkWalletBalance, remainingTotal));
        }
      }
    }

    let couponDiscount = 0;
    const rawCouponCode = String(req.body.couponCode || "").trim().toUpperCase();
    const cleanCouponPayment = rawCouponCode.replace(/[^A-Z0-9]/g, "");

    if (cleanCouponPayment === "WELCOME100") {
      let isFirstTime = true;
      const recipientPhone = String(req.body.address?.phone || req.body.phone || "").trim().replace(/[^0-9]/g, "");
      const normalizedPhone = recipientPhone.length > 10 ? recipientPhone.slice(-10) : recipientPhone;

      const pastOrderFilters: any[] = [];
      if (userId && userId !== "guest-user") {
        pastOrderFilters.push({ userId });
      }
      if (normalizedPhone && normalizedPhone.length >= 10) {
        pastOrderFilters.push({ "address.phone": normalizedPhone });
        pastOrderFilters.push({ "address.phone": `+91${normalizedPhone}` });
        pastOrderFilters.push({ "address.phone": `91${normalizedPhone}` });

        const existingUserWithPhone = await User.findOne({
          $or: [
            { phone: normalizedPhone },
            { phone: `+91${normalizedPhone}` },
            { phone: `91${normalizedPhone}` }
          ]
        });

        if (existingUserWithPhone) {
          pastOrderFilters.push({ userId: existingUserWithPhone.id });
        }
      }

      if (pastOrderFilters.length > 0) {
        const { Order } = await import("../models/Order");
        const pastOrderCount = await Order.countDocuments({
          $or: pastOrderFilters,
          status: { $ne: "Cancelled" }
        });
        isFirstTime = pastOrderCount === 0;
      }

      if (isFirstTime) {
        couponDiscount = Math.min(100, subtotal);
      }
    } else if (cleanCouponPayment === "DIWALI10") {
      const recipientPhone = String(req.body.address?.phone || req.body.phone || "").trim().replace(/[^0-9]/g, "");
      const normalizedPhone = recipientPhone.length > 10 ? recipientPhone.slice(-10) : recipientPhone;

      const pastOrderFilters: any[] = [];
      if (userId && userId !== "guest-user") {
        pastOrderFilters.push({ userId });
      }
      if (normalizedPhone && normalizedPhone.length >= 10) {
        pastOrderFilters.push({ "address.phone": normalizedPhone });
        pastOrderFilters.push({ "address.phone": `+91${normalizedPhone}` });
        pastOrderFilters.push({ "address.phone": `91${normalizedPhone}` });

        const existingUserWithPhone = await User.findOne({
          $or: [
            { phone: normalizedPhone },
            { phone: `+91${normalizedPhone}` },
            { phone: `91${normalizedPhone}` }
          ]
        });

        if (existingUserWithPhone) {
          pastOrderFilters.push({ userId: existingUserWithPhone.id });
        }
      }

      if (pastOrderFilters.length > 0) {
        const { Order } = await import("../models/Order");
        const completedOrders = await Order.find({
          $or: pastOrderFilters,
          status: { $ne: "Cancelled" }
        }).sort({ createdAt: 1 }).lean();

        if (completedOrders.length > 0) {
          const alreadyUsed = completedOrders.some((o: any) =>
            String(o.couponCode || "").replace(/[^A-Z0-9]/g, "").toUpperCase() === "DIWALI10"
          );

          if (!alreadyUsed) {
            const firstOrder = completedOrders[0];
            const firstOrderTotal = parseFloat(String(firstOrder.total || "0").replace(/[^0-9.]/g, "")) || 0;
            const diwaliDeduction = Math.max(1, Math.round(firstOrderTotal * 0.10));
            couponDiscount = Math.min(diwaliDeduction, subtotal);
          }
        }
      }
    } else if (cleanCouponPayment === "SHE10") {
      couponDiscount = Math.min(Math.round(subtotal * 0.10), subtotal);
    }

    const totalProductDiscounts = Math.min(subtotal, vipDiscount + couponDiscount);
    let amount = Math.max(0, subtotal + deliveryFee - walletDiscount - networkWalletDiscount - totalProductDiscounts);

    if (!Number.isFinite(amount) || amount <= 0) {
      return res.status(400).json({ error: "Invalid payment amount calculated" });
    }

    const razorpayResponse = await fetch(RAZORPAY_API_URL, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${credentials.keyId}:${credentials.keySecret}`).toString("base64")}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        amount: Math.round(amount * 100),
        currency: "INR",
        receipt: `hey_womania_${Date.now()}`
      })
    });

    const data = await razorpayResponse.json();

    if (!razorpayResponse.ok) {
      return res.status(razorpayResponse.status).json({
        error: data?.error?.description || "Unable to create Razorpay order"
      });
    }

    return res.json({
      key: credentials.keyId,
      orderId: data.id,
      amount: data.amount,
      currency: data.currency
    });
  } catch (error) {
    console.error("Error creating Razorpay order:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const verifyRazorpayPayment = async (req: Request, res: Response) => {
  try {
    const credentials = getRazorpayCredentials();

    if (!credentials) {
      return res.status(500).json({ error: "Razorpay is not configured" });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderPayload
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !orderPayload) {
      return res.status(400).json({ error: "Missing payment verification details" });
    }

    const expectedSignature = crypto
      .createHmac("sha256", credentials.keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature);
    const receivedBuffer = Buffer.from(String(razorpay_signature));

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({ error: "Payment verification failed" });
    }

    req.body = {
      ...orderPayload,
      paymentMethod: String(orderPayload.paymentMethod || "").toLowerCase() === "cod" ? "COD" : "Razorpay",
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id
    };

    res.locals.isVerifiedRazorpay = true;

    return createOrder(req, res);
  } catch (error) {
    console.error("Error verifying Razorpay payment:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
