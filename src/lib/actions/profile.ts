"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { updateProfileSchema } from "@/lib/validators/profile";
import { removePublicUpload, savePublicUpload } from "@/lib/uploads";

export type ProfileActionResult = {
  ok: boolean;
  error?: string;
  avatarUrl?: string | null;
};

export async function updateProfileAction(
  _prev: ProfileActionResult,
  formData: FormData,
): Promise<ProfileActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "Not authenticated" };
  }

  const parsed = updateProfileSchema.safeParse({
    name: formData.get("name"),
    phone: formData.get("phone") ?? "",
    jobTitle: formData.get("jobTitle") ?? "",
    bio: formData.get("bio") ?? "",
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid input",
    };
  }

  await prisma.user.update({
    where: { id: session.user.id },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone,
      jobTitle: parsed.data.jobTitle,
      bio: parsed.data.bio,
    },
  });

  revalidatePath("/dashboard/profile");
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function uploadAvatarAction(
  _prev: ProfileActionResult,
  formData: FormData,
): Promise<ProfileActionResult> {
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "Not authenticated" };
  }

  const file = formData.get("avatar");
  if (!(file instanceof File)) {
    return { ok: false, error: "Choose a photo" };
  }

  const saved = await savePublicUpload(file, "avatars");
  if (!saved.ok) return saved;

  const existing = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { avatarUrl: true },
  });

  await prisma.user.update({
    where: { id: session.user.id },
    data: { avatarUrl: saved.url },
  });

  await removePublicUpload(existing?.avatarUrl);

  revalidatePath("/dashboard/profile");
  revalidatePath("/", "layout");
  return { ok: true, avatarUrl: saved.url };
}

export async function clearAvatarAction(
  prev: ProfileActionResult,
  formData: FormData,
): Promise<ProfileActionResult> {
  void prev;
  void formData;
  const session = await auth();
  if (!session?.user?.id) {
    return { ok: false, error: "Not authenticated" };
  }

  const existing = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { avatarUrl: true },
  });

  await prisma.user.update({
    where: { id: session.user.id },
    data: { avatarUrl: null },
  });

  await removePublicUpload(existing?.avatarUrl);

  revalidatePath("/dashboard/profile");
  revalidatePath("/", "layout");
  return { ok: true, avatarUrl: null };
}
