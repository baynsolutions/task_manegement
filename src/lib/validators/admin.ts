import { z } from "zod";

export const createBranchSchema = z.object({
  name: z.string().trim().min(2, "Branch name is required").max(120),
  location: z.string().trim().min(2, "Location is required").max(160),
});

export type CreateBranchInput = z.infer<typeof createBranchSchema>;

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200),
  // Super Admin creates branch managers and employees only.
  role: z.enum(["ADMIN", "EMPLOYEE"], { message: "Choose a role" }),
  branchId: z.string().min(1, "Select a branch"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;

export const resetPasswordSchema = z.object({
  userId: z.string().min(1),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(200),
});

export const setUserActiveSchema = z.object({
  userId: z.string().min(1),
  isActive: z.enum(["true", "false"]).transform((v) => v === "true"),
});

export const moveUserBranchSchema = z.object({
  userId: z.string().min(1),
  branchId: z.string().min(1, "Select a branch"),
});

export const updateBranchSchema = z.object({
  branchId: z.string().min(1),
  name: z.string().trim().min(2, "Branch name is required").max(120),
  location: z.string().trim().min(2, "Location is required").max(160),
});

const hexColor = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Use a hex color like #E8B923");

export const updateBrandSettingsSchema = z.object({
  brandName: z.string().trim().min(1, "Brand name required").max(40),
  brandTagline: z.string().trim().min(1, "Tagline required").max(60),
  colorInk: hexColor,
  colorInkSoft: hexColor,
  colorBrand: hexColor,
  colorBrandDark: hexColor,
});
