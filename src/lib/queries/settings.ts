import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { BRAND_CACHE_TAG } from "@/lib/cache-tags";
import {
  DEFAULT_BRAND,
  type BrandSettings,
} from "@/lib/brand";

export type { BrandSettings } from "@/lib/brand";
export { DEFAULT_BRAND } from "@/lib/brand";

async function loadBrandSettings(): Promise<BrandSettings> {
  try {
    const row = await prisma.appSettings.findUnique({
      where: { id: "default" },
      select: {
        brandName: true,
        brandTagline: true,
        colorInk: true,
        colorInkSoft: true,
        colorBrand: true,
        colorBrandDark: true,
        logoUrl: true,
      },
    });
    if (!row) return DEFAULT_BRAND;
    return {
      brandName: row.brandName,
      brandTagline: row.brandTagline,
      colorInk: row.colorInk,
      colorInkSoft: row.colorInkSoft,
      colorBrand: row.colorBrand,
      colorBrandDark: row.colorBrandDark,
      logoUrl: row.logoUrl ?? null,
    };
  } catch {
    return DEFAULT_BRAND;
  }
}

const getCachedBrandSettings = unstable_cache(
  loadBrandSettings,
  [BRAND_CACHE_TAG],
  { tags: [BRAND_CACHE_TAG] },
);

/** Cached brand row — deduped per request, invalidated on Super Admin saves. */
export const getBrandSettings = cache(getCachedBrandSettings);
