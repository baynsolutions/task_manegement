import Image, { type ImageProps } from "next/image";

type UploadImageProps = Omit<ImageProps, "src" | "alt"> & {
  src: string;
  alt?: string;
};

/**
 * Optimized image for files under /uploads/ (brand logos, avatars).
 * Uses next/image for lazy loading, sizing, and WebP/AVIF when sharp is available.
 */
export function UploadImage({
  src,
  alt = "",
  className,
  ...rest
}: UploadImageProps) {
  return (
    <Image
      src={src}
      alt={alt}
      className={className}
      {...rest}
    />
  );
}
