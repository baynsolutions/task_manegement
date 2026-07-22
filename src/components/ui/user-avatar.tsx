import { UploadImage } from "@/components/ui/upload-image";

type UserAvatarProps = {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
  /** Set on header / above-the-fold avatars. */
  priority?: boolean;
};

function initials(name: string): string {
  return name.trim().slice(0, 1).toUpperCase() || "?";
}

/**
 * Avatar with optimized static uploads; blob/data URLs use a plain img (client previews only).
 */
export function UserAvatar({
  name,
  src,
  size = 28,
  className = "",
  priority = false,
}: UserAvatarProps) {
  const box = `shrink-0 overflow-hidden bg-ink text-white flex items-center justify-center font-semibold rounded-md ${className}`;

  if (src?.startsWith("blob:") || src?.startsWith("data:")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- ephemeral client preview
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        className={`${box} object-cover`}
        style={{ width: size, height: size }}
      />
    );
  }

  if (src) {
    return (
      <UploadImage
        src={src}
        alt=""
        width={size}
        height={size}
        sizes={`${size}px`}
        priority={priority}
        className={`${box} object-cover`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className={box}
      style={{ width: size, height: size, fontSize: Math.max(10, size * 0.38) }}
      aria-hidden
    >
      {initials(name)}
    </span>
  );
}
