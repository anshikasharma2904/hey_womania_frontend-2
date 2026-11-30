import { Request, Response } from "express";
import crypto from "crypto";
import { SandookBooking } from "../models/SandookBooking";
import { findUserByIdOrPhone } from "../services/vipMembershipService";

const ALLOWED_STATUSES = [
  "Requested",
  "Stylist Assigned",
  "Dispatched",
  "Trial Completed",
  "Converted",
  "Cancelled",
];

const ALLOWED_TIME_SLOTS = [
  "10:00 AM - 01:00 PM",
  "01:00 PM - 04:00 PM",
  "04:00 PM - 07:00 PM",
];

const ACTIVE_BOOKING_STATUSES = ["Requested", "Stylist Assigned", "Dispatched"];
const MIN_SANDOOK_DRESSES = 6;
const MIN_SANDOOK_JEWELLERY = 6;

function classifySandookProduct(p: any): "dress" | "jewellery" {
  if (p?.productType === "jewellery") return "jewellery";
  if (p?.productType === "dress") return "dress";
  const text = `${String(p?.category || "")} ${String(p?.title || "")}`.toLowerCase();
  const isJewellery =
    /jewel|earring|necklace|ring|bracelet|handcuff|bangle|choker|pendant|jhumka|anklet|stud/.test(
      text
    );
  return isJewellery ? "jewellery" : "dress";
}

export function calculateSandookServiceFee(distanceKm: number): number | null {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0 || distanceKm > 75) {
    return null;
  }
  if (distanceKm <= 25) return 499;
  if (distanceKm <= 35) return 599;
  if (distanceKm <= 45) return 699;
  if (distanceKm <= 55) return 799;
  if (distanceKm <= 65) return 899;
  return 999;
}

export const createSandookBooking = async (req: Request, res: Response) => {
  try {
    // @ts-ignore
    const authUserId = req.user?.id;
    const {
      name,
      phone,
      email,
      address,
      occasion,
      preferredDate,
      timeSlot,
      selectedProducts,
      stylistNotes,
      distanceKm,
      guidelinesAccepted,
    } = req.body;

    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const digitsPhone = String(phone || "").replace(/[^0-9]/g, "");
    const normalizedPhone = digitsPhone.length > 10 ? digitsPhone.slice(-10) : digitsPhone;
    const cleanPincode = String(address?.pincode || "").replace(/[^0-9]/g, "");

    if (!cleanName) {
      return res.status(400).json({ error: "Full name is required." });
    }
    if (normalizedPhone.length !== 10) {
      return res.status(400).json({ error: "Valid 10-digit phone number is required." });
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }
    if (!address?.streetAddress?.trim() || !address?.city?.trim() || cleanPincode.length !== 6) {
      return res.status(400).json({ error: "Complete address with 6-digit pincode is required." });
    }
    if (!preferredDate || !timeSlot) {
      return res.status(400).json({ error: "Preferred trial date and time slot are required." });
    }
    if (!ALLOWED_TIME_SLOTS.includes(String(timeSlot).trim())) {
      return res.status(400).json({ error: "Please select a valid time slot." });
    }

    const parsedDate = new Date(`${String(preferredDate).trim()}T00:00:00`);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const maxDate = new Date(todayStart);
    maxDate.setDate(maxDate.getDate() + 30);

    if (Number.isNaN(parsedDate.getTime()) || parsedDate <= todayStart) {
      return res.status(400).json({ error: "Trial date must be at least 1 day in advance." });
    }
    if (parsedDate > maxDate) {
      return res.status(400).json({ error: "Trial date can be scheduled up to 30 days in advance." });
    }

    const existingActive = await SandookBooking.findOne({
      phone: normalizedPhone,
      status: { $in: ACTIVE_BOOKING_STATUSES },
    }).lean();

    if (existingActive) {
      return res.status(409).json({
        error: `You already have an active Royal Sandook booking (#${existingActive.bookingNumber}) scheduled for ${existingActive.preferredDate}.`,
      });
    }

    const matchedUser = await findUserByIdOrPhone(authUserId, normalizedPhone);
    const resolvedUserId = matchedUser?.id || authUserId || "guest-user";

    const now = new Date().toISOString();
    const bookingNumber = `RS-${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 90)}`;

    const sanitizedProducts = Array.isArray(selectedProducts)
      ? selectedProducts.slice(0, 24).map((p: any) => ({
          productId: String(p.productId || ""),
          title: String(p.title || "").trim(),
          price: Number(p.price) || 0,
          image: String(p.image || ""),
          size: String(p.size || ""),
          productType: classifySandookProduct(p),
        }))
      : [];

    const dressCount = sanitizedProducts.filter((p) => p.productType === "dress").length;
    const jewelleryCount = sanitizedProducts.filter((p) => p.productType === "jewellery").length;

    if (dressCount < MIN_SANDOOK_DRESSES || jewelleryCount < MIN_SANDOOK_JEWELLERY) {
      return res.status(400).json({
        error: `Please select at least ${MIN_SANDOOK_DRESSES} dresses and ${MIN_SANDOOK_JEWELLERY} jewellery items for your Royal Sandook appointment.`,
      });
    }

    const parsedDistanceKm = Number(distanceKm);
    const serviceFee = calculateSandookServiceFee(parsedDistanceKm);
    if (serviceFee === null) {
      return res.status(400).json({
        error: "Royal Sandook doorstep service is available within 75 km only. Please select a valid distance slab.",
      });
    }

    if (!guidelinesAccepted) {
      return res.status(400).json({
        error: "Please accept the Royal Sandook Customer Guidelines to proceed.",
      });
    }

    const booking = new SandookBooking({
      id: crypto.randomUUID(),
      bookingNumber,
      userId: resolvedUserId,
      name: cleanName,
      phone: normalizedPhone,
      email: cleanEmail,
      address: {
        streetAddress: String(address.streetAddress).trim(),
        city: String(address.city).trim(),
        state: String(address.state || "").trim(),
        pincode: cleanPincode,
      },
      occasion: String(occasion || "Festive / Wedding").trim(),
      preferredDate: String(preferredDate).trim(),
      timeSlot: String(timeSlot).trim(),
      curationMode: "selected_items",
      selectedProducts: sanitizedProducts,
      stylistNotes: String(stylistNotes || "").trim(),
      distanceKm: parsedDistanceKm,
      serviceFee,
      guidelinesAccepted: true,
      status: "Requested",
      createdAt: now,
      updatedAt: now,
    });

    await booking.save();

    return res.status(201).json({
      success: true,
      booking,
    });
  } catch (error) {
    console.error("Error creating Royal Sandook booking:", error);
    return res.status(500).json({ error: "Failed to create Royal Sandook booking." });
  }
};

export const getMySandookBookings = async (req: Request, res: Response) => {
  try {
    // @ts-ignore
    const userId = req.user?.id;
    const user = await findUserByIdOrPhone(userId);
    const filters: any[] = [{ userId }];
    if (user?.phone) {
      const digits = String(user.phone).replace(/[^0-9]/g, "");
      const last10 = digits.length > 10 ? digits.slice(-10) : digits;
      if (last10.length === 10) {
        filters.push({ phone: last10 });
      }
    }

    const bookings = await SandookBooking.find({ $or: filters })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({ data: bookings });
  } catch (error) {
    console.error("Error fetching Royal Sandook bookings:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getAllSandookBookings = async (req: Request, res: Response) => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page || "1"), 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(String(req.query.limit || "25"), 10) || 25));
    const skip = (page - 1) * limit;

    const statusFilter = req.query.status ? { status: String(req.query.status) } : {};
    const [totalItems, bookings] = await Promise.all([
      SandookBooking.countDocuments(statusFilter),
      SandookBooking.find(statusFilter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ]);

    return res.json({
      data: bookings,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit),
      },
    });
  } catch (error) {
    console.error("Error listing Royal Sandook bookings:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const updateSandookBookingStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, adminNotes } = req.body;

    const booking = await SandookBooking.findOne({
      $or: [{ id }, { bookingNumber: id }],
    });

    if (!booking) {
      return res.status(404).json({ error: "Booking not found." });
    }

    if (status) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return res.status(400).json({ error: "Invalid booking status." });
      }
      booking.status = status;
    }

    if (adminNotes !== undefined) {
      booking.adminNotes = String(adminNotes).trim();
    }

    booking.updatedAt = new Date().toISOString();
    await booking.save();

    return res.json({ success: true, booking });
  } catch (error) {
    console.error("Error updating Royal Sandook booking:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const cancelMySandookBooking = async (req: Request, res: Response) => {
  try {
    // @ts-ignore
    const userId = req.user?.id;
    const { id } = req.params;
    const user = await findUserByIdOrPhone(userId);

    const ownerFilters: any[] = [{ userId }];
    if (user?.phone) {
      const digits = String(user.phone).replace(/[^0-9]/g, "");
      const last10 = digits.length > 10 ? digits.slice(-10) : digits;
      if (last10.length === 10) ownerFilters.push({ phone: last10 });
    }

    const booking = await SandookBooking.findOne({
      $or: [{ id }, { bookingNumber: id }],
      $and: [{ $or: ownerFilters }],
    });

    if (!booking) {
      return res.status(404).json({ error: "Booking not found." });
    }

    if (!["Requested", "Stylist Assigned"].includes(booking.status)) {
      return res.status(400).json({
        error: "Booking cannot be cancelled once dispatched or completed.",
      });
    }

    booking.status = "Cancelled";
    booking.updatedAt = new Date().toISOString();
    await booking.save();

    return res.json({ success: true, booking });
  } catch (error) {
    console.error("Error cancelling Royal Sandook booking:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

