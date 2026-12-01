import { Request, Response } from "express";
import crypto from "crypto";
import { Product } from "../models/Product";
import { ProductFeedback } from "../models/ProductFeedback";
import { ProductReview } from "../models/ProductReview";
import { User } from "../models/User";
import { Setting } from "../models/Setting";
import { Order } from "../models/Order";
import { invalidateBackendCache } from "../middlewares/cacheMiddleware";
import {
  processProductImagesForCloudflare,
  uploadImageToCloudflare,
} from "../services/cloudflareImageService";

// Calculate sell points helper: Selling Price / 5 = Sell Points
const calculateSellPoints = (salePrice: number) => {
  const price = Number(salePrice) || 0;
  return Number((price / 5).toFixed(2));
};

export const getProducts = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const skip = (page - 1) * limit;

    const filter: any = {};

    // Filter by category if provided
    if (req.query.category && String(req.query.category).trim() !== "" && String(req.query.category).toLowerCase() !== "all") {
      const categoryQuery = String(req.query.category).trim();
      // Allow flexible matching across spaces, hyphens, and slashes
      const pattern = categoryQuery
        .replace(/[-\s_]+/g, "[-\\s_]*")
        .replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
      filter.category = new RegExp(pattern, "i");
    }

    // Filter by status (isLive / isActive) if provided
    if (req.query.isLive !== undefined && req.query.isLive !== "" && req.query.isLive !== "all") {
      const isLiveBool = String(req.query.isLive) === "true";
      filter.$or = [
        { isLive: isLiveBool },
        { isActive: isLiveBool }
      ];
    }

    // Filter by search text (product title, SKU, variant SKU, category, or description)
    if (req.query.search && String(req.query.search).trim() !== "") {
      const searchStr = String(req.query.search).trim();
      const escapedSearch = searchStr.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
      const searchRegex = new RegExp(escapedSearch, "i");

      const searchConditions = [
        { title: searchRegex },
        { sku: searchRegex },
        { "variants.sku": searchRegex },
        { category: searchRegex },
        { description: searchRegex }
      ];

      if (filter.$or) {
        filter.$and = [
          { $or: filter.$or },
          { $or: searchConditions }
        ];
        delete filter.$or;
      } else {
        filter.$or = searchConditions;
      }
    }

    const totalItems = await Product.countDocuments(filter);
    const products = await Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit);
    
    res.json({
      data: products,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages: Math.ceil(totalItems / limit)
      }
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getProductBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const cleanSlug = decodeURIComponent(slug || "").trim();

    if (!cleanSlug) {
      return res.status(404).json({ error: "Product not found" });
    }

    // 1. Try exact slug match
    let product = await Product.findOne({ slug: cleanSlug });

    // 2. Try id, zohoGroupId, or zohoItemId match
    if (!product) {
      product = await Product.findOne({
        $or: [
          { id: cleanSlug },
          { zohoGroupId: cleanSlug },
          { zohoItemId: cleanSlug }
        ]
      });
    }

    // 3. Try case-insensitive slug or title regex match
    if (!product) {
      const sanitized = cleanSlug.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
      const normalizedWords = cleanSlug.split(/[-_\s]+/).filter((w) => w.length > 2);
      
      const regexConditions: any[] = [
        { slug: new RegExp(`^${sanitized}$`, "i") },
        { title: new RegExp(`^${sanitized.replace(/\\-/g, "[\\s\\-]")}`, "i") }
      ];

      if (normalizedWords.length > 0) {
        const firstTwoWords = normalizedWords.slice(0, 2).join(".*");
        regexConditions.push({ title: new RegExp(firstTwoWords, "i") });
        regexConditions.push({ slug: new RegExp(firstTwoWords, "i") });
      }

      product = await Product.findOne({ $or: regexConditions });
    }

    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }

    res.json(product);
  } catch (error) {
    console.error("Error fetching product by slug:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getRelatedProducts = async (req: Request, res: Response) => {
  try {
    const category = String(req.query.category || "").trim();
    const excludeSlug = String(req.query.excludeSlug || "").trim();
    const limit = Math.max(1, Math.min(parseInt(String(req.query.limit || "4"), 10) || 4, 12));

    if (!category) {
      return res.status(400).json({ error: "category is required" });
    }

    const normalizedCategory = category.toLowerCase();
    const normalizedCategoryNoSpaces = normalizedCategory.replace(/\s+/g, "");
    const normalizedCategorySlug = normalizedCategory.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");

    const products = await Product.find({
      slug: excludeSlug ? { $ne: excludeSlug } : { $exists: true },
      isActive: { $ne: false }
    }).sort({ createdAt: -1 });

    // 1. Direct subcategory / category match
    const categoryMatches = products.filter((product) => {
      const rawCategory = String(product.category || "");
      const parts = rawCategory
        .split("/")
        .map((part) => part.trim())
        .filter(Boolean);

      const normalizedParts = parts.map((part) => part.toLowerCase());
      const normalizedPartSlugs = normalizedParts.map((part) =>
        part.replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "")
      );
      const normalizedPartNoSpaces = normalizedParts.map((part) => part.replace(/\s+/g, ""));

      return (
        normalizedParts.includes(normalizedCategory) ||
        normalizedPartNoSpaces.includes(normalizedCategoryNoSpaces) ||
        normalizedPartSlugs.includes(normalizedCategorySlug)
      );
    });

    const matchedIds = new Set(categoryMatches.map((p: any) => p.id || String(p._id)));
    let finalRelated = [...categoryMatches];

    // 2. If fewer than limit, fill remaining slots with real active products from other categories
    if (finalRelated.length < limit) {
      for (const p of products) {
        const pid = p.id || String(p._id);
        if (!matchedIds.has(pid)) {
          finalRelated.push(p);
          matchedIds.add(pid);
          if (finalRelated.length >= limit) break;
        }
      }
    }

    finalRelated = finalRelated.slice(0, limit);

    return res.json({
      data: finalRelated,
      meta: {
        category,
        excludeSlug,
        total: finalRelated.length
      }
    });
  } catch (error) {
    console.error("Error fetching related products:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getBestSellerProducts = async (req: Request, res: Response) => {
  try {
    const limit = Math.max(1, Math.min(parseInt(String(req.query.limit || "7"), 10) || 7, 20));

    const blockedStatuses = ["Cancelled", "Returned", "Refunded"];
    const orders = await Order.find({
      status: { $nin: blockedStatuses }
    }).sort({ createdAt: -1 });

    const quantityByProductId = new Map<string, number>();

    for (const order of orders) {
      const items = Array.isArray(order.items) ? order.items : [];
      for (const item of items) {
        const productId = String(item?.productId || "").trim();
        const qty = Number(item?.qty || 0) || 0;

        if (!productId || qty <= 0) continue;

        quantityByProductId.set(productId, (quantityByProductId.get(productId) || 0) + qty);
      }
    }

    const rankedProductIds = Array.from(quantityByProductId.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([productId]) => productId);

    const products = await Product.find({
      isActive: { $ne: false }
    });

    const rankedProducts = products.filter((product) =>
      rankedProductIds.includes(String(product.id))
    );

    const productMap = new Map(rankedProducts.map((product) => [String(product.id), product]));

    const bestSellers = rankedProductIds
      .map((productId) => {
        const product = productMap.get(productId);
        if (!product) return null;

        return {
          ...product.toObject(),
          soldCount: quantityByProductId.get(productId) || 0
        };
      })
      .filter(Boolean);

    const remainingSlots = Math.max(0, limit - bestSellers.length);

    if (remainingSlots > 0) {
      const selectedIds = new Set(bestSellers.map((product: any) => String(product.id)));
      const randomPool = products.filter((product) => !selectedIds.has(String(product.id)));

      const shuffledPool = [...randomPool].sort(() => Math.random() - 0.5);
      const fillerProducts = shuffledPool.slice(0, remainingSlots).map((product) => ({
        ...product.toObject(),
        soldCount: 0
      }));

      return res.json({
        data: [...bestSellers, ...fillerProducts],
        meta: {
          limit,
          source: bestSellers.length > 0 ? "orders+random" : "random",
          rankedCount: bestSellers.length,
          fillerCount: fillerProducts.length
        }
      });
    }

    return res.json({
      data: bestSellers.slice(0, limit),
      meta: {
        limit,
        source: "orders",
        rankedCount: bestSellers.length,
        fillerCount: 0
      }
    });
  } catch (error) {
    console.error("Error fetching best seller products:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const createProduct = async (req: Request, res: Response) => {
  try {
    const data = req.body;
    
    // Create slug
    const slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    const existing = await Product.findOne({ slug });
    if (existing) {
      return res.status(400).json({ error: "A product with this title already exists" });
    }

    // Dynamic Sell Points calculation: Selling Price / 5 = Sell Points
    const sellPoints = calculateSellPoints(data.salePrice);

    // Process images for Cloudflare
    const { images, cloudflareImageIds } = await processProductImagesForCloudflare(data.images || [], data.title);

    const now = new Date().toISOString();
    const newProduct = new Product({
      id: crypto.randomUUID(),
      ...data,
      images,
      cloudflareImageIds,
      slug,
      sellPoints,
      createdAt: now,
      updatedAt: now
    });

    await newProduct.save();
    invalidateBackendCache("/api/products");
    res.status(201).json({ success: true, product: newProduct });
  } catch (error) {
    console.error("Error creating product:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;
    updates.updatedAt = new Date().toISOString();

    if (updates.title) {
      updates.slug = updates.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
    }

    // Recalculate sell points if sale price updated: Selling Price / 5 = Sell Points
    if (updates.salePrice !== undefined) {
      updates.sellPoints = calculateSellPoints(updates.salePrice);
    }

    // Process images for Cloudflare if updated
    if (Array.isArray(updates.images)) {
      const { images, cloudflareImageIds } = await processProductImagesForCloudflare(updates.images, updates.title || id);
      updates.images = images;
      updates.cloudflareImageIds = cloudflareImageIds;
    }

    const query = {
      $or: [
        { id },
        ...(id.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: id }] : [])
      ]
    };
    const product = await Product.findOneAndUpdate(query, updates, { new: true });
    
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    
    invalidateBackendCache("/api/products");
    res.json({ success: true, product });
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteProduct = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const product = await Product.findOneAndDelete({ id });
    
    if (!product) {
      return res.status(404).json({ error: "Product not found" });
    }
    
    invalidateBackendCache("/api/products");
    res.json({ success: true, message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const checkStock = async (req: Request, res: Response) => {
  try {
    const { skus } = req.body;
    if (!skus || !Array.isArray(skus) || skus.length === 0) {
      return res.json({ success: true, stockMap: {} });
    }

    const products = await Product.find({ "variants.sku": { $in: skus } });
    
    const stockMap: Record<string, number> = {};
    
    for (const product of products) {
      if (product.variants && Array.isArray(product.variants)) {
        for (const variant of product.variants) {
          if (skus.includes(variant.sku)) {
            stockMap[variant.sku] = variant.availableStock || 0;
          }
        }
      }
    }
    
    res.json({ success: true, stockMap });
  } catch (error) {
    console.error("Error checking stock:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const submitFeedback = async (req: Request, res: Response) => {
  try {
    const { sku, rating, productTitle, productId } = req.body;
    if (!sku || !rating) {
      return res.status(400).json({ error: "SKU and rating are required" });
    }

    const validRatings = ["thumbs_up", "thumbs_down", "heart", "fire", "star", "smile"];
    if (!validRatings.includes(rating)) {
      return res.status(400).json({ error: "Invalid rating" });
    }

    const product = await Product.findOne({ "variants.sku": sku });
    const field = `feedback.${rating}`;

    let actualProductId = productId || sku;
    let actualProductTitle = productTitle || "";

    if (!product) {
      // Try finding by id if sku fails (in case sku passed is actually product id)
      const productById = await Product.findOne({ id: sku });
      if (!productById) {
        return res.status(404).json({ error: "Product not found" });
      }
      actualProductId = productById.id;
      actualProductTitle = productTitle || productById.title;
      await Product.updateOne({ id: sku }, { $inc: { [field]: 1 } });
    } else {
      actualProductId = product.id;
      actualProductTitle = productTitle || product.title;
      await Product.updateOne({ "variants.sku": sku }, { $inc: { [field]: 1 } });
    }

    // @ts-ignore
    const userId = req.user?.id;
    let userName = "";
    let userEmail = "";

    if (userId) {
      const user = await User.findOne({ id: userId });
      if (user) {
        userName = user.firstName ? `${user.firstName} ${user.lastName || ""}`.trim() : (user.name || "");
        userEmail = user.email || "";
      }
    }

    await ProductFeedback.create({
      productSku: sku,
      productId: actualProductId,
      productTitle: actualProductTitle,
      userId: userId || null,
      userName: userName,
      userEmail: userEmail,
      rating: rating
    });

    res.json({ success: true });
  } catch (error) {
    console.error("Error submitting feedback:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getFeedbacks = async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const skip = (page - 1) * limit;

    const feedbacks = await ProductFeedback.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await ProductFeedback.countDocuments();

    res.json({
      success: true,
      data: feedbacks,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error("Error fetching feedbacks:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getProductReviews = async (req: Request, res: Response) => {
  try {
    const rawIdOrSlug = decodeURIComponent(String(req.params.idOrSlug || "")).trim();
    if (!rawIdOrSlug) {
      return res.status(400).json({ error: "Product identifier is required." });
    }

    const product = await Product.findOne({
      $or: [{ id: rawIdOrSlug }, { slug: rawIdOrSlug }]
    })
      .select("id slug")
      .lean();

    const matchFilters: any[] = [{ productId: rawIdOrSlug }, { productSlug: rawIdOrSlug }];
    if (product?.id) matchFilters.push({ productId: product.id });
    if (product?.slug) matchFilters.push({ productSlug: product.slug });

    const reviews = await ProductReview.find({ $or: matchFilters })
      .sort({ createdAt: -1 })
      .lean();

    const totalReviews = reviews.length;
    const sum = reviews.reduce((acc: number, r: any) => acc + (Number(r.rating) || 0), 0);
    const averageRating = totalReviews > 0 ? Number((sum / totalReviews).toFixed(1)) : 0;

    return res.json({
      reviews,
      totalReviews,
      averageRating
    });
  } catch (error) {
    console.error("Error fetching product reviews:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const createProductReview = async (req: Request, res: Response) => {
  try {
    const rawIdOrSlug = decodeURIComponent(String(req.params.idOrSlug || "")).trim();
    // @ts-ignore
    const userId = req.user?.id || "guest-user";
    const { name, rating, comment } = req.body;

    if (!rawIdOrSlug) {
      return res.status(400).json({ error: "Product identifier is required." });
    }

    const numericRating = Math.round(Number(rating));
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ error: "Please select a rating between 1 and 5 stars." });
    }

    let reviewerName = String(name || "").trim();
    if (!reviewerName && userId !== "guest-user") {
      const user = await User.findOne({ id: userId }).select("firstName lastName name").lean();
      if (user) {
        reviewerName = `${user.firstName || ""} ${user.lastName || ""}`.trim() || user.name || "";
      }
    }
    if (!reviewerName) {
      return res.status(400).json({ error: "Please enter your name." });
    }

    const cleanComment = String(comment || "").trim();
    if (cleanComment.length < 3) {
      return res.status(400).json({ error: "Please write a review (at least 3 characters)." });
    }

    const product = await Product.findOne({
      $or: [{ id: rawIdOrSlug }, { slug: rawIdOrSlug }]
    })
      .select("id slug title")
      .lean();

    const canonicalProductId = product?.id || rawIdOrSlug;
    const canonicalSlug = product?.slug || rawIdOrSlug;

    const uploadedFiles = Array.isArray((req as any).files) ? (req as any).files : [];
    const uploadedUrls: string[] = [];

    for (const file of uploadedFiles.slice(0, 3)) {
      if (!file?.buffer) continue;
      try {
        const cleanSlugForId = String(canonicalSlug || "product")
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, "-")
          .slice(0, 40);
        let cfResult = null;
        try {
          cfResult = await uploadImageToCloudflare(
            file.buffer,
            file.originalname || `review-${Date.now()}.webp`,
            `product-review-${canonicalSlug}`,
            {
              customId: `review-images/${cleanSlugForId}-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
              folder: "review-images"
            }
          );
        } catch (customIdErr) {
          console.warn("Cloudflare customId upload failed, retrying with auto ID:", customIdErr);
          cfResult = await uploadImageToCloudflare(
            file.buffer,
            file.originalname || `review-${Date.now()}.webp`,
            `product-review-${canonicalSlug}`,
            { folder: "review-images" }
          );
        }
        if (cfResult?.url) {
          uploadedUrls.push(cfResult.url);
          continue;
        }
      } catch (cfErr) {
        console.error("Cloudflare review image upload failed:", cfErr);
      }

      // Fallback only if Cloudflare is not configured in local dev
      if (file.buffer.length <= 800 * 1024) {
        const mime = file.mimetype || "image/webp";
        uploadedUrls.push(`data:${mime};base64,${file.buffer.toString("base64")}`);
      }
    }

    const bodyImages = Array.isArray(req.body?.images)
      ? req.body.images.map((u: any) => String(u || "").trim()).filter(Boolean)
      : [];
    const reviewImages = [...uploadedUrls, ...bodyImages].slice(0, 3);

    const review = new ProductReview({
      id: crypto.randomUUID(),
      productId: canonicalProductId,
      productSlug: canonicalSlug,
      productTitle: product?.title || "",
      userId,
      name: reviewerName,
      rating: numericRating,
      comment: cleanComment,
      images: reviewImages,
      createdAt: new Date().toISOString()
    });

    await review.save();
    invalidateBackendCache("/api/products");

    const allReviews = await ProductReview.find({
      $or: [{ productId: canonicalProductId }, { productSlug: canonicalSlug }]
    })
      .sort({ createdAt: -1 })
      .lean();

    const totalReviews = allReviews.length;
    const sum = allReviews.reduce((acc: number, r: any) => acc + (Number(r.rating) || 0), 0);
    const averageRating = totalReviews > 0 ? Number((sum / totalReviews).toFixed(1)) : 0;

    return res.status(201).json({
      success: true,
      review,
      reviews: allReviews,
      totalReviews,
      averageRating
    });
  } catch (error) {
    console.error("Error creating product review:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
