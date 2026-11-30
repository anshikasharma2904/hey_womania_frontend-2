import express from "express";
import multer from "multer";
import path from "path";
import {
  getBestSellerProducts,
  getProducts,
  getProductBySlug,
  getRelatedProducts,
  checkStock,
  submitFeedback,
  getProductReviews,
  createProductReview
} from "../controllers/productController";
import { cacheMiddleware } from "../middlewares/cacheMiddleware";
import { optionalAuth } from "../middlewares/authMiddleware";

const router = express.Router();

const reviewStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, "uploads/"),
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "review-" + uniqueSuffix + path.extname(file.originalname));
  }
});

const reviewUpload = multer({
  storage: reviewStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, PNG, and WebP images are allowed for reviews."));
    }
  }
});

// Public route to fetch products from the DB with 60-second caching
router.get("/", cacheMiddleware(60), getProducts);
router.get("/best-sellers", cacheMiddleware(60), getBestSellerProducts);
router.get("/related", cacheMiddleware(60), getRelatedProducts);
router.post("/check-stock", checkStock);
router.post("/feedback", optionalAuth, submitFeedback);
router.get("/:idOrSlug/reviews", getProductReviews);
router.post(
  "/:idOrSlug/reviews",
  optionalAuth,
  (req, res, next) => {
    if (req.is("multipart/form-data")) {
      reviewUpload.array("images", 3)(req, res, (err: any) => {
        if (err) {
          return res.status(400).json({ error: err.message || "Invalid image upload." });
        }
        next();
      });
    } else {
      next();
    }
  },
  createProductReview
);
router.get("/:slug", cacheMiddleware(60), getProductBySlug);

export default router;
