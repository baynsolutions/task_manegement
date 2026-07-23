"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { hash } from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { canManageOrg } from "@/lib/authz";
import { BRAND_CACHE_TAG } from "@/lib/cache-tags";
import {
  createBranchSchema,
  createUserSchema,
  resetPasswordSchema,
  setUserActiveSchema,
  moveUserBranchSchema,
  updateBranchSchema,
  updateBrandSettingsSchema,
} from "@/lib/validators/admin";

export type AdminActionResult = {
  ok: boolean;
  error?: string;
};

/** Returns the acting Super Admin's id, or null if the caller isn't one. */
async function orgManagerId(): Promise<string | null> {
  const session = await auth();
  if (!session?.user?.id || !session.user.role) return null;
  const isManager = canManageOrg({
    id: session.user.id,
    role: session.user.role,
    branchId: session.user.branchId ?? null,
  });
  return isManager ? session.user.id : null;
}

async function requireOrgManager(): Promise<boolean> {
  return (await orgManagerId()) !== null;
}

export async function createBranchAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  if (!(await requireOrgManager())) {
    return { ok: false, error: "Only the Super Admin can add branches" };
  }

  const parsed = createBranchSchema.safeParse({
    name: formData.get("name"),
    location: formData.get("location"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await prisma.branch.create({ data: parsed.data });

  revalidatePath("/dashboard/super-admin");
  return { ok: true };
}

export async function createUserAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  if (!(await requireOrgManager())) {
    return { ok: false, error: "Only the Super Admin can add users" };
  }

  const parsed = createUserSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
    branchId: formData.get("branchId"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { name, email, password, role, branchId } = parsed.data;

  const branch = await prisma.branch.findUnique({
    where: { id: branchId },
    select: { id: true },
  });
  if (!branch) {
    return { ok: false, error: "Selected branch does not exist" };
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    return { ok: false, error: "A user with that email already exists" };
  }

  const passwordHash = await hash(password, 10);

  await prisma.user.create({
    data: { name, email, passwordHash, role, branchId, isActive: true },
  });

  revalidatePath("/dashboard/super-admin");
  return { ok: true };
}

/** Super Admin sets a new password for any user. */
export async function resetUserPasswordAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  if (!(await requireOrgManager())) {
    return { ok: false, error: "Only the Super Admin can reset passwords" };
  }

  const parsed = resetPasswordSchema.safeParse({
    userId: formData.get("userId"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const user = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true },
  });
  if (!user) return { ok: false, error: "User not found" };

  const passwordHash = await hash(parsed.data.password, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash },
  });

  revalidatePath("/dashboard/super-admin");
  return { ok: true };
}

/** Super Admin activates or deactivates (drops) a user. */
export async function setUserActiveAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  const managerId = await orgManagerId();
  if (!managerId) {
    return { ok: false, error: "Only the Super Admin can change accounts" };
  }

  const parsed = setUserActiveSchema.safeParse({
    userId: formData.get("userId"),
    isActive: formData.get("isActive"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Invalid request" };
  }

  if (parsed.data.userId === managerId && !parsed.data.isActive) {
    return { ok: false, error: "You can't deactivate your own account" };
  }

  const user = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true },
  });
  if (!user) return { ok: false, error: "User not found" };

  await prisma.user.update({
    where: { id: user.id },
    data: { isActive: parsed.data.isActive },
  });

  revalidatePath("/dashboard/super-admin");
  return { ok: true };
}

/** Super Admin moves a manager/employee to a different branch. */
export async function moveUserBranchAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  if (!(await requireOrgManager())) {
    return { ok: false, error: "Only the Super Admin can move people" };
  }

  const parsed = moveUserBranchSchema.safeParse({
    userId: formData.get("userId"),
    branchId: formData.get("branchId"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const user = await prisma.user.findUnique({
    where: { id: parsed.data.userId },
    select: { id: true, role: true, branchId: true },
  });
  if (!user) return { ok: false, error: "User not found" };
  if (user.role === "SUPER_ADMIN") {
    return { ok: false, error: "The Super Admin is not assigned to a branch" };
  }
  if (user.branchId === parsed.data.branchId) {
    return { ok: false, error: "Already at that branch" };
  }

  const branch = await prisma.branch.findUnique({
    where: { id: parsed.data.branchId },
    select: { id: true },
  });
  if (!branch) return { ok: false, error: "Branch not found" };

  await prisma.user.update({
    where: { id: user.id },
    data: { branchId: branch.id },
  });

  revalidatePath("/dashboard/super-admin");
  return { ok: true };
}

/** Super Admin renames / relocates a branch. */
export async function updateBranchAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  if (!(await requireOrgManager())) {
    return { ok: false, error: "Only the Super Admin can edit branches" };
  }

  const parsed = updateBranchSchema.safeParse({
    branchId: formData.get("branchId"),
    name: formData.get("name"),
    location: formData.get("location"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const branch = await prisma.branch.findUnique({
    where: { id: parsed.data.branchId },
    select: { id: true },
  });
  if (!branch) return { ok: false, error: "Branch not found" };

  await prisma.branch.update({
    where: { id: branch.id },
    data: {
      name: parsed.data.name,
      location: parsed.data.location,
    },
  });

  revalidatePath("/dashboard/super-admin");
  revalidatePath("/dashboard/super-admin/settings");
  return { ok: true };
}

/** Super Admin updates logo colors + brand text (live UI theme). */
export async function updateBrandSettingsAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  if (!(await requireOrgManager())) {
    return { ok: false, error: "Only the Super Admin can edit the brand" };
  }

  const parsed = updateBrandSettingsSchema.safeParse({
    brandName: formData.get("brandName"),
    brandTagline: formData.get("brandTagline"),
    colorInk: formData.get("colorInk"),
    colorInkSoft: formData.get("colorInkSoft"),
    colorBrand: formData.get("colorBrand"),
    colorBrandDark: formData.get("colorBrandDark"),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  await prisma.appSettings.upsert({
    where: { id: "default" },
    create: { id: "default", ...parsed.data },
    update: parsed.data,
  });

  revalidateTag(BRAND_CACHE_TAG, "max");
  revalidatePath("/", "layout");
  revalidatePath("/dashboard/super-admin");
  revalidatePath("/dashboard/super-admin/settings");
  revalidatePath("/login");
  return { ok: true };
}

/** Super Admin uploads a custom logo image used across the app. */
export async function uploadBrandLogoAction(
  _prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  if (!(await requireOrgManager())) {
    return { ok: false, error: "Only the Super Admin can edit the logo" };
  }

  const file = formData.get("logo");
  if (!(file instanceof File)) {
    return { ok: false, error: "Choose a logo image" };
  }

  const { savePublicUpload, removePublicUpload } = await import(
    "@/lib/uploads"
  );
  const saved = await savePublicUpload(file, "brand");
  if (!saved.ok) return saved;

  const existing = await prisma.appSettings.findUnique({
    where: { id: "default" },
    select: { logoUrl: true },
  });

  await prisma.appSettings.upsert({
    where: { id: "default" },
    create: { id: "default", logoUrl: saved.url },
    update: { logoUrl: saved.url },
  });

  await removePublicUpload(existing?.logoUrl);

  revalidateTag(BRAND_CACHE_TAG, "max");
  revalidatePath("/", "layout");
  revalidatePath("/dashboard/super-admin/settings");
  revalidatePath("/login");
  return { ok: true };
}

/** Super Admin clears the custom logo (back to monogram). */
export async function clearBrandLogoAction(
  prev: AdminActionResult,
  formData: FormData,
): Promise<AdminActionResult> {
  void prev;
  void formData;
  if (!(await requireOrgManager())) {
    return { ok: false, error: "Only the Super Admin can edit the logo" };
  }

  const existing = await prisma.appSettings.findUnique({
    where: { id: "default" },
    select: { logoUrl: true },
  });

  await prisma.appSettings.upsert({
    where: { id: "default" },
    create: { id: "default", logoUrl: null },
    update: { logoUrl: null },
  });

  const { removePublicUpload } = await import("@/lib/uploads");
  await removePublicUpload(existing?.logoUrl);

  revalidateTag(BRAND_CACHE_TAG, "max");
  revalidatePath("/", "layout");
  revalidatePath("/dashboard/super-admin/settings");
  revalidatePath("/login");
  return { ok: true };
}
