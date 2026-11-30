import express from "express";
import {
  createSandookBooking,
  getMySandookBookings,
  cancelMySandookBooking,
  getAllSandookBookings,
  updateSandookBookingStatus,
} from "../controllers/sandookController";
import { optionalAuth, requireAuth, requireAdmin } from "../middlewares/authMiddleware";

const router = express.Router();

router.post("/book", optionalAuth, createSandookBooking);
router.get("/my-bookings", requireAuth, getMySandookBookings);
router.patch("/my-bookings/:id/cancel", requireAuth, cancelMySandookBooking);
router.get("/admin", requireAdmin, getAllSandookBookings);
router.patch("/admin/:id", requireAdmin, updateSandookBookingStatus);

export default router;

