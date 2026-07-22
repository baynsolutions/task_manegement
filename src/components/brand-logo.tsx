import type { BrandSettings } from "@/lib/brand";
import { DEFAULT_BRAND } from "@/lib/brand";
import { UploadImage } from "@/components/ui/upload-image";

type BrandLogoProps = {
  variant?: "mark" | "full" | "stacked";
  tone?: "ink" | "light";
  className?: string;
  /** When omitted, CSS variables / defaults are used. */
  settings?: Partial<BrandSettings>;
  /** LCP logos (login / home). */
  priority?: boolean;
};

/**
 * MESSI PRINTING PRESS wordmark.
 * Uses a custom uploaded logo when logoUrl is set; otherwise the SVG monogram.
 */
export function BrandLogo({
  variant = "full",
  tone = "ink",
  className = "",
  settings,
  priority = false,
}: BrandLogoProps) {
  const s = { ...DEFAULT_BRAND, ...settings };
  const inkMode = tone === "ink";
  const primary = inkMode ? s.colorInk : "#FFFFFF";
  const gold = s.colorBrand;
  const muted = inkMode
    ? "color-mix(in srgb, var(--ink) 55%, white)"
    : "rgba(255,255,255,0.72)";
  const name = s.brandName;
  const tagline = s.brandTagline;
  const logo = s.logoUrl;

  if (variant === "mark") {
    return (
      <span className={`inline-flex items-center gap-2.5 ${className}`}>
        <LogoMark
          logoUrl={logo}
          gold={gold}
          ink={primary}
          size={36}
          priority={priority}
        />
        <span className="leading-none">
          <span
            className="font-display block text-lg font-semibold tracking-[0.04em]"
            style={{ color: primary }}
          >
            {name}
          </span>
          <span
            className="block text-[9px] font-semibold tracking-[0.28em] uppercase"
            style={{ color: muted }}
          >
            {tagline}
          </span>
        </span>
      </span>
    );
  }

  if (variant === "stacked") {
    return (
      <div className={`flex flex-col items-center text-center ${className}`}>
        <LogoMark
          logoUrl={logo}
          gold={gold}
          ink={inkMode ? primary : s.colorInk}
          size={56}
          priority={priority}
        />
        <p
          className="font-display mt-4 text-4xl font-semibold tracking-[0.08em] sm:text-5xl"
          style={{ color: primary }}
        >
          {name}
        </p>
        <div
          className="animate-messi-draw mt-2 h-px w-24"
          style={{ background: gold }}
        />
        <p
          className="mt-2 text-[11px] font-semibold tracking-[0.42em] uppercase"
          style={{ color: muted }}
        >
          {tagline}
        </p>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <LogoMark
        logoUrl={logo}
        gold={gold}
        ink={primary}
        size={44}
        priority={priority}
      />
      <div>
        <p
          className="font-display text-3xl font-semibold leading-none tracking-[0.06em] sm:text-4xl"
          style={{ color: primary }}
        >
          {name}
        </p>
        <p
          className="mt-1 text-[10px] font-semibold tracking-[0.38em] uppercase"
          style={{ color: muted }}
        >
          {tagline}
        </p>
      </div>
    </div>
  );
}

function LogoMark({
  logoUrl,
  gold,
  ink,
  size = 36,
  priority = false,
}: {
  logoUrl: string | null;
  gold: string;
  ink: string;
  size?: number;
  priority?: boolean;
}) {
  if (logoUrl) {
    return (
      <UploadImage
        src={logoUrl}
        alt=""
        width={size}
        height={size}
        sizes={`${size}px`}
        priority={priority}
        className="shrink-0 rounded-[10px] object-contain"
        style={{
          width: size,
          height: size,
          background: ink === "#FFFFFF" ? "transparent" : undefined,
        }}
      />
    );
  }

  return <Monogram gold={gold} ink={ink} size={size} />;
}

function Monogram({
  gold,
  ink,
  size = 36,
}: {
  gold: string;
  ink: string;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden
      className="shrink-0"
    >
      <rect width="48" height="48" rx="10" fill={ink} />
      <rect
        x="2"
        y="2"
        width="44"
        height="44"
        rx="8"
        stroke={gold}
        strokeWidth="1.5"
      />
      <path
        d="M12 34V16l6.5 12L25 16l6.5 12L38 16v18"
        stroke={gold}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="14" cy="12" r="1.6" fill={gold} />
      <circle cx="34" cy="12" r="1.6" fill={gold} />
    </svg>
  );
}
