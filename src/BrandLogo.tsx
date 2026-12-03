import { BRAND_ASSETS } from "./brand";

type BrandLogoProps = {
  layout?: "horizontal" | "vertical" | "symbol";
  surface?: "light" | "dark";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  decorative?: boolean;
};

export function BrandLogo({
  layout = "horizontal",
  surface = "light",
  size = "md",
  className = "",
  decorative = false,
}: BrandLogoProps) {
  const symbol = surface === "dark" ? BRAND_ASSETS.symbol.light : BRAND_ASSETS.symbol.gradient;
  const wordmark = surface === "dark" ? BRAND_ASSETS.wordmark.light : BRAND_ASSETS.wordmark.dark;
  const label = decorative ? undefined : "rukunin";

  if (layout === "symbol") {
    return (
      <span
        className={`brand-logo brand-logo-symbol brand-logo-${size} ${className}`}
        aria-hidden={decorative || undefined}
      >
        <img src={symbol} alt={label || ""} />
      </span>
    );
  }

  return (
    <span
      className={`brand-logo brand-logo-${layout} brand-logo-${size} ${className}`}
      aria-label={label}
      aria-hidden={decorative || undefined}
      role={decorative ? undefined : "img"}
    >
      <img className="brand-logo-mark" src={symbol} alt="" />
      <img className="brand-logo-wordmark" src={wordmark} alt="" />
    </span>
  );
}
