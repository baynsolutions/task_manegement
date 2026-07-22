/** Shared brand/UI settings shape — safe for client components (no Prisma). */

export type BrandSettings = {
  brandName: string;
  brandTagline: string;
  colorInk: string;
  colorInkSoft: string;
  colorBrand: string;
  colorBrandDark: string;
  /** Custom logo image path, or null to use the default monogram. */
  logoUrl: string | null;
};

export const DEFAULT_BRAND: BrandSettings = {
  brandName: "MESSI",
  brandTagline: "Printing Press",
  colorInk: "#0A1628",
  colorInkSoft: "#152238",
  colorBrand: "#E8B923",
  colorBrandDark: "#C99A12",
  logoUrl: null,
};
