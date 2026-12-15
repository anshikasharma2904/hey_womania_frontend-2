import { getStorefrontSettings } from "@/lib/server/storefront-settings";
import Image from "next/image";
import Link from "next/link";
import { BestSellersCoverflow } from "@/components/BestSellersCoverflow";
import { ShopByCategory } from "@/components/ShopByCategory";
import { HeroImageCarousel } from "@/components/HeroImageCarousel";

import { NewArrivalsCarousel } from "@/components/NewArrivalsCarousel";
import { ShopByCategorySection } from "@/components/ShopByCategorySection";
import { ShopByBudget } from "@/components/ShopByBudget";
import { RoyalSandookSection } from "@/components/RoyalSandookSection";
import { StoreFooter } from "@/components/StoreFooter";
import { slugifyProductName } from "@/app/category/category-data";
import { MODEL_ASSETS } from "@/lib/fashion-assets";
import { categoryQuickLinks } from "@/app/category/category-data";

export const revalidate = 300;

const testimonials = [
  {
    name: "Sarah M.",
    tag: "Verified Buyer",
    image: MODEL_ASSETS.western,
    quote:
      "Loved the fit and fabric quality. The western edit looked even better in person and arrived beautifully packed."
  },
  {
    name: "Aisha K.",
    tag: "Traditional Edit",
    image: MODEL_ASSETS.traditional,
    quote:
      "The festive pieces felt premium, light to wear, and easy to style. Delivery and size guidance were both smooth."
  },
  {
    name: "Meera D.",
    tag: "Occasion Wear",
    image: MODEL_ASSETS.couture,
    quote:
      "The detailing and finish stood out immediately. It finally feels like a fashion store with real statement pieces."
  }
];

const trustPoints = [
  {
    title: "Easy Exchanges",
    text: "Flexible returns and assisted sizing support."
  },
  {
    title: "Fresh Drops",
    text: "New western, traditional, and plus-size edits every week."
  },
  {
    title: "Secure Checkout",
    text: "Fast bag flow with trusted payment and delivery updates."
  }
];

type Product = {
  id: string;
  title: string;
  slug: string;
  price: number;
  salePrice: number;
  category: string;
  images: string[];
  variants: any[];
};

type BestSellerProduct = {
  id: string;
  title: string;
  slug: string;
  category: string;
  description?: string;
  images?: string[];
  variants?: any[];
  soldCount?: number;
};

const arrivalImages: string[] = [
  MODEL_ASSETS.western,
  MODEL_ASSETS.traditional,
  MODEL_ASSETS.couture,
  MODEL_ASSETS.editorial,
  MODEL_ASSETS.minimal,
  MODEL_ASSETS.formal
];

const categoryIcons = ["checkroom", "styler", "diamond", "shopping_bag", "palette", "local_mall"];

function formatPrice(value: unknown) {
  const price = Number(value || 0);
  return `₹${Number.isFinite(price) ? Math.round(price).toLocaleString("en-IN") : "0"}`;
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
}

function formatCategoryLabel(value: string) {
  const label = value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
    
  if (label.toLowerCase() === "co ords") {
    return "Co-Ords";
  }
  
  return label;
}

function getCategoryPathParts(value: string) {
  return value
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);
}

function getDisplayCategoryLabel(value: string) {
  const parts = getCategoryPathParts(value);
  if (parts.length === 0) return formatCategoryLabel(value);

  return formatCategoryLabel(parts[parts.length - 1] || parts[0]);
}

async function fetchProducts(): Promise<Product[]> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    const res = await fetch(`${apiUrl}/api/products?limit=500`, {
      next: { revalidate: 300, tags: ["products"] }
    });
    if (!res.ok) return [];
    const result = await res.json();
    let list = result.data ? result.data : Array.isArray(result) ? result : [];
    return list.filter((p: any) => p.title !== "U.S polo" && p.title !== "T shirt - pcs / Default");
  } catch {
    return [];
  }
}

async function fetchBestSellers(): Promise<BestSellerProduct[]> {
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
    const res = await fetch(`${apiUrl}/api/products/best-sellers?limit=7`, {
      next: { revalidate: 300, tags: ["best-sellers"] }
    });
    if (!res.ok) return [];
    const result = await res.json();
    let list = result.data ? result.data : Array.isArray(result) ? result : [];
    return list.filter((p: any) => p.title !== "U.S polo" && p.title !== "T shirt - pcs / Default");
  } catch {
    return [];
  }
}

function mapProductsToArrivals(products: Product[]) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
  
  // Group products into distinct aesthetic categories (2 from each)
  const getCategoryBucket = (catStr: string): string => {
    const lower = (catStr || "").toLowerCase();
    if (lower.includes("co-ord")) return "Co-Ords";
    if (lower.includes("desi") || lower.includes("kurta") || lower.includes("suit") || lower.includes("ethnic") || lower.includes("anarkali")) return "Desi Collections";
    if (lower.includes("shirt")) return "Shirts Stories";
    if (lower.includes("brand")) return "Brands Studio";
    if (lower.includes("bag")) return "Bag Affairs";
    if (lower.includes("earring")) return "Earrings";
    if (lower.includes("necklace") || lower.includes("jewel-set")) return "Necklaces";
    if (lower.includes("bracelet") || lower.includes("handcuff")) return "Bracelets";
    if (lower.includes("ring")) return "Rings";
    return "Curated Fashion";
  };

  const categoryGroups: Record<string, Product[]> = {};
  products.forEach((p) => {
    const bucket = getCategoryBucket(String(p.category || ""));
    if (!categoryGroups[bucket]) {
      categoryGroups[bucket] = [];
    }
    categoryGroups[bucket].push(p);
  });

  // Shuffle products within each group for freshness
  Object.keys(categoryGroups).forEach((k) => {
    categoryGroups[k] = categoryGroups[k].sort(() => Math.random() - 0.5);
  });

  // Interleaved order: 2 from each major category (Apparel + Bags + Jewellery)
  const categoryOrder = [
    "Co-Ords",
    "Desi Collections",
    "Shirts Stories",
    "Bag Affairs",
    "Brands Studio",
    "Earrings",
    "Necklaces",
    "Bracelets",
    "Rings"
  ];

  const result: Product[] = [];
  const usedIds = new Set<string>();

  // Pass 1: pick first product from each category (so every category gets 1)
  for (const cat of categoryOrder) {
    const items = categoryGroups[cat] || [];
    const chosen = items.find(it => !usedIds.has(it.id));
    if (chosen) {
      result.push(chosen);
      usedIds.add(chosen.id);
    }
  }

  // Pass 2: pick second product from each category (so each category gets 2)
  for (const cat of categoryOrder) {
    const items = categoryGroups[cat] || [];
    const chosen = items.find(it => !usedIds.has(it.id));
    if (chosen) {
      result.push(chosen);
      usedIds.add(chosen.id);
    }
  }

  // If still fewer than 16, add remaining products
  if (result.length < 16) {
    for (const p of products.sort(() => Math.random() - 0.5)) {
      if (result.length >= 16) break;
      if (!usedIds.has(p.id)) {
        result.push(p);
        usedIds.add(p.id);
      }
    }
  }

  const finalProducts = result;

  return finalProducts.map((product, index) => {
    const price = product.salePrice || product.price || 0;
      const hasDiscount = product.price > product.salePrice;
      const compareAt = hasDiscount ? product.price : price * 1.2;
      
      let discountPercentage = 0;
      if (hasDiscount) {
        discountPercentage = Math.round(((product.price - product.salePrice) / product.price) * 100);
      } else {
        // Category-based discount: jewellery = 20%, clothes = 15%
        const catLower = String(product.category || "").toLowerCase();
        const isJewellery = catLower.includes("jewel") || catLower.includes("earring") || catLower.includes("necklace") || catLower.includes("ring") || catLower.includes("bracelet");
        discountPercentage = isJewellery ? 20 : 15;
      }
      
      const totalStock = product.variants?.reduce((sum, v) => sum + (v.availableStock || 0), 0) || 0;

      let imageUrl = arrivalImages[index % arrivalImages.length];
      
      let defaultImg = null;
      if (Array.isArray(product.variants)) {
        const vWithImg = product.variants.find((v: any) => v.images && v.images.length > 0 && v.images[0]);
        if (vWithImg) {
          defaultImg = vWithImg.images[0];
        }
      }
      if (!defaultImg && product.images && product.images.length > 0) {
        defaultImg = product.images[0];
      }
      
      if (defaultImg) {
          imageUrl = defaultImg.startsWith('http') ? defaultImg : `${apiUrl}${defaultImg}`;
      }

      return {
        title: product.title,
        subtitle: product.category,
        price: formatPrice(price),
        compareAt: formatPrice(compareAt),
        discountPercentage: discountPercentage,
        reviews: `${totalStock} in stock`,
        image: imageUrl,
        imageClass: "h-[112%] right-[-4%] bottom-[-10%]",
        href: `/product/${product.slug}`
      };
    });
  }

function mapProductsToCategories(products: Product[]) {
  const seen = new Set<string>();
  const categories = products
    .map((p) => p.category)
    .filter((category): category is string => Boolean(category && category.trim()))
    .filter((category) => {
      const key = category.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8)
    .map((category, index) => {
      const slug = slugify(category);
      return {
        slug,
        href: `/category/${slug}`,
        label: getDisplayCategoryLabel(category),
        icon: categoryIcons[index % categoryIcons.length]
      };
    });

  return categories.length > 0 ? categories : categoryQuickLinks;
}

function mapProductsToBestSellers(products: BestSellerProduct[]) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

  return products.map((product, index) => {
    const parts = getCategoryPathParts(product.category || "");
    const categoryLabel = formatCategoryLabel(parts[1] || parts[0] || "Collection");

    let imageUrl = arrivalImages[index % arrivalImages.length];
    
    let defaultImg = null;
    if (Array.isArray(product.variants)) {
      const vWithImg = product.variants.find((v: any) => v.images && v.images.length > 0 && v.images[0]);
      if (vWithImg) {
        defaultImg = vWithImg.images[0];
      }
    }
    if (!defaultImg && product.images && product.images.length > 0) {
      defaultImg = product.images[0];
    }
    
    if (defaultImg) {
      imageUrl = defaultImg.startsWith("http")
        ? defaultImg
        : `${apiUrl}${defaultImg}`;
    }

    return {
      id: String(index + 1).padStart(2, "0"),
      title: product.title,
      subtitle: `${categoryLabel}${product.soldCount ? ` • ${product.soldCount} sold` : ""}`,
      image: imageUrl,
      href: `/product/${product.slug || slugifyProductName(product.title)}`
    };
  });
}

function mapProductsToTestimonials(products: Product[]) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
  const validProducts = products.filter(p => p.images && p.images.length > 0);

  const fallbackReviews = [
    {
      name: "Sarah M.",
      tag: "Verified Buyer",
      quote: "Loved the fit and fabric quality. The suit set looked even better in person and arrived beautifully packed."
    },
    {
      name: "Aisha K.",
      tag: "Verified Buyer",
      quote: "The festive embroidery felt premium, light to wear, and easy to style. Delivery and size guidance were both smooth."
    },
    {
      name: "Meera D.",
      tag: "Verified Buyer",
      quote: "The detailing and finish stood out immediately. It finally feels like a fashion store with real statement pieces."
    }
  ];

  return fallbackReviews.map((review, index) => {
    const prod = validProducts[index % Math.max(1, validProducts.length)];
    let imageUrl = arrivalImages[index % arrivalImages.length];

    if (prod) {
      let defaultImg = null;
      if (Array.isArray(prod.variants)) {
        const vWithImg = prod.variants.find((v: any) => v.images && v.images.length > 0 && v.images[0]);
        if (vWithImg) {
          defaultImg = vWithImg.images[0];
        }
      }
      if (!defaultImg && prod.images && prod.images.length > 0) {
        defaultImg = prod.images[0];
      }
      
      if (defaultImg) {
        imageUrl = defaultImg.startsWith("http")
          ? defaultImg
          : `${apiUrl}${defaultImg}`;
      }
    }

    return {
      name: review.name,
      tag: review.tag,
      productTitle: prod ? prod.title : "Exclusive Collection",
      href: prod ? `/product/${prod.slug || slugifyProductName(prod.title)}` : "#",
      image: imageUrl,
      quote: prod
        ? `Loved the fit and finish of ${prod.title}. The fabric quality looked even better in person!`
        : review.quote
    };
  });
}

export default async function Home() {
  const [products, bestSellerProducts, settings] = await Promise.all([
    fetchProducts(),
    fetchBestSellers(),
    getStorefrontSettings()
  ]);
  const arrivalCards = mapProductsToArrivals(products);
  const categories = mapProductsToCategories(products);
  const bestSellerItems = mapProductsToBestSellers(bestSellerProducts);
  const testimonials = mapProductsToTestimonials(products);

  return (
    <main id="top" className="bg-[#fcf9f4] pb-20 text-[#1c1c19] md:pb-0">
      <link rel="preload" as="image" href="/headerImages/image1mobile.webp" media="(max-width: 767px), (max-width: 1023px) and (orientation: portrait)" fetchPriority="high" />
      <link rel="preload" as="image" href="/headerImages/image1desktop.webp" media="(min-width: 1024px), (min-width: 768px) and (orientation: landscape)" fetchPriority="high" />
      <HeroImageCarousel />

      <section className="relative overflow-hidden bg-[#fcf9f4] pb-4 pt-2 md:py-10">
        <div className="relative z-10 mx-auto flex max-w-7xl flex-col items-center justify-center px-4 text-center">
          <h2 className="mt-2 md:mt-0 text-3xl lg:text-[4.0rem] leading-[0.9] tracking-[-0.02em] text-[#111111] text-center">
            <span className="normal-case font-normal pr-2" style={{ fontFamily: 'var(--font-cursive), cursive', fontSize: '0.8em', verticalAlign: 'middle' }}>Every Day</span>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#9c4049] to-[#5f5d3e] pr-2 normal-case font-normal" style={{ fontFamily: 'var(--font-cursive), cursive', fontSize: '0.8em', verticalAlign: 'middle', paddingLeft: '0.2em' }}>A Fashion Day</span>
          </h2>

          {/* Also Available On: Amazon, Flipkart & Myntra */}
          <div className="mt-5 w-full max-w-4xl rounded-full border border-[#eadfd5] bg-gradient-to-r from-[#fffaf4] via-white to-[#fff4f6] px-4 py-2.5 shadow-[0_10px_28px_rgba(156,64,73,0.07)] sm:px-6 sm:py-3">
            <div className="flex flex-col items-center justify-between gap-2.5 sm:flex-row">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#9c4049] opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#9c4049]" />
                </span>
                <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#5f5d3e] sm:text-xs">
                  Also Available On
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f5d08a] bg-[#fff8e6] px-4 py-1.5 text-xs font-extrabold tracking-wide text-[#232f3e] shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:text-sm">
                  <span className="text-[#ff9900]">●</span> amazon
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#bdd9ff] bg-[#eef5ff] px-4 py-1.5 text-xs font-extrabold tracking-wide text-[#2874f0] shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:text-sm">
                  <span className="text-[#f7c948]">●</span> Flipkart
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f8bbd0] bg-[#fff0f5] px-4 py-1.5 text-xs font-extrabold tracking-wide text-[#e72744] shadow-xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md sm:text-sm">
                  <span className="text-[#ff3f6c]">●</span> Myntra
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>



      <ShopByCategorySection />
      <ShopByBudget />

      <RoyalSandookSection />

      <NewArrivalsCarousel cards={arrivalCards} />

      <BestSellersCoverflow items={bestSellerItems} viewAllHref="/category/all" />

      <section
        id="customer-voices"
        className="bg-[#fcf9f4] px-5 pb-10 pt-4 md:px-16 md:pb-20 md:pt-6"
      >
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-[0.72rem] font-semibold uppercase tracking-[0.26em] text-[#9c4049]/75">
              Our Happy Customers
            </p>
            <h2 className="mt-3 text-3xl font-black uppercase tracking-[-0.05em] text-[#111111] md:text-5xl">
              Loved across every edit
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-[#6d655d] md:text-base">
              Real feedback from shoppers moving between western tailoring,
              traditional occasion wear, and everyday wardrobe staples.
            </p>
          </div>

          <div className="mt-8 grid gap-4 lg:mt-10 lg:grid-cols-3">
            {testimonials.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="group block rounded-[1.6rem] border border-[#ece6df] bg-white p-5 shadow-[0_18px_40px_rgba(95,93,62,0.06)] transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="flex items-start gap-4">
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-[1rem] bg-[#f4efe8] p-1 flex items-center justify-center">
                    <Image
                      src={item.image}
                      alt={item.productTitle}
                      fill
                      className="object-contain transition-transform duration-300 group-hover:scale-105"
                      sizes="80px"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1 text-[#ffb000]">
                        {Array.from({ length: 5 }).map((_, starIndex) => (
                          <span key={starIndex} className="text-xs">
                            ★
                          </span>
                        ))}
                      </div>
                      <span className="text-[0.62rem] font-semibold uppercase tracking-[0.16em] text-[#ef6f63]">
                        {item.tag}
                      </span>
                    </div>

                    <p className="mt-2 line-clamp-1 text-xs font-semibold uppercase tracking-wider text-[#9c4049]">
                      {item.productTitle}
                    </p>

                    <p className="mt-2 text-xs leading-5 text-[#554f49] sm:text-sm">
                      "{item.quote}"
                    </p>

                    <div className="mt-3 border-t border-[#f4efe8] pt-2">
                      <p className="text-xs font-bold text-[#111111]">
                        {item.name}
                      </p>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-6 grid gap-3 md:mt-8 md:grid-cols-3">
            {trustPoints.map((item) => (
              <div
                key={item.title}
                className="rounded-[1.25rem] border border-[#ece6df] bg-[#f8f4ee] px-5 py-4"
              >
                <p className="text-sm font-bold uppercase tracking-[0.08em] text-[#111111]">
                  {item.title}
                </p>
                <p className="mt-2 text-sm leading-6 text-[#6d655d]">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <StoreFooter />
    </main>
  );
}
