import mongoose from "mongoose";

const productReviewSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    productId: { type: String, required: true, index: true },
    productSlug: { type: String, default: "", index: true },
    productTitle: { type: String, default: "" },
    userId: { type: String, default: "guest-user" },
    name: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
    images: { type: [String], default: [] },
    createdAt: { type: String, required: true },
  },
  { collection: "product_reviews" }
);

export const ProductReview = mongoose.model("ProductReview", productReviewSchema);

