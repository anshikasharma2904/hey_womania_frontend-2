import mongoose from "mongoose";

const sandookBookingSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    bookingNumber: { type: String, required: true, unique: true },
    userId: { type: String, default: "guest-user" },
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: "" },
    address: {
      streetAddress: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, default: "" },
      pincode: { type: String, required: true },
    },
    occasion: { type: String, default: "Festive / Wedding" },
    preferredDate: { type: String, required: true },
    timeSlot: { type: String, required: true },
    curationMode: {
      type: String,
      enum: ["curate_for_me", "selected_items"],
      default: "curate_for_me",
    },
    selectedProducts: [
      {
        productId: String,
        title: String,
        price: Number,
        image: String,
        size: String,
        productType: {
          type: String,
          enum: ["dress", "jewellery"],
          default: "dress",
        },
      },
    ],
    stylistNotes: { type: String, default: "" },
    distanceKm: { type: Number, required: true },
    serviceFee: { type: Number, required: true },
    guidelinesAccepted: { type: Boolean, default: true },
    status: {
      type: String,
      enum: [
        "Requested",
        "Stylist Assigned",
        "Dispatched",
        "Trial Completed",
        "Converted",
        "Cancelled",
      ],
      default: "Requested",
    },
    adminNotes: { type: String, default: "" },
    createdAt: String,
    updatedAt: String,
  },
  { collection: "sandook_bookings" }
);

export const SandookBooking = mongoose.model("SandookBooking", sandookBookingSchema);

