import { getBrandSettings } from "@/lib/queries/settings";

/**
 * Injects live brand CSS variables so logo + UI colors follow Super Admin settings.
 */
export async function BrandTheme() {
  const s = await getBrandSettings();

  const css = `:root{
  --ink:${s.colorInk};
  --ink-soft:${s.colorInkSoft};
  --brand:${s.colorBrand};
  --brand-dark:${s.colorBrandDark};
  --brand-soft:color-mix(in srgb, ${s.colorBrand} 18%, white);
  --brand-border:color-mix(in srgb, ${s.colorBrand} 45%, white);
  --foreground:${s.colorInk};
}`;

  return (
    <style
      id="messi-brand-theme"
      dangerouslySetInnerHTML={{ __html: css }}
    />
  );
}
