/** Formatting helpers. All tolerate null. 日本語専用のためロケールは ja-JP 固定。 */

const DASH = "—";
const LOCALE = "ja-JP";
export function setLocale(_l: string) {
  // 日本語専用のため固定（呼び出し側との互換のため残す）
}

export function int(n: number | null | undefined): string {
  if (n == null) return DASH;
  return n.toLocaleString(LOCALE);
}

/** Compact USD（日本語表記）: 1.46兆米ドル など。 */
export function usd(n: number | null | undefined): string {
  if (n == null) return DASH;
  return new Intl.NumberFormat(LOCALE, { notation: "compact", maximumFractionDigits: 2 }).format(n) + "米ドル";
}

/** Plain USD with separators: $45,934. */
export function usdPlain(n: number | null | undefined): string {
  if (n == null) return DASH;
  return `$${n.toLocaleString(LOCALE)}`;
}

/** Fraction (0..1) -> localized percentage string. */
export function percent(frac: number | null | undefined, digits = 2): string {
  if (frac == null) return DASH;
  return `${(frac * 100).toLocaleString(LOCALE, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}%`;
}

export function area(n: number | null | undefined): string {
  if (n == null) return DASH;
  return `${n.toLocaleString(LOCALE)} km²`;
}

export function decimal(n: number | null | undefined, digits = 1): string {
  if (n == null) return DASH;
  return n.toLocaleString(LOCALE, { minimumFractionDigits: 0, maximumFractionDigits: digits });
}

export function plain(n: number | null | undefined): string {
  return n == null ? DASH : String(n);
}

/** GPI 2024 number, localized (lower = safer). */
export function peaceValue(gpi: number | null | undefined): string {
  return gpi == null ? DASH : gpi.toLocaleString(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** GPI band key for translation, or null. */
export function peaceBandKey(gpi: number | null | undefined): "very" | "peaceful" | "medium" | "less" | null {
  if (gpi == null) return null;
  if (gpi < 1.5) return "very";
  if (gpi < 2.0) return "peaceful";
  if (gpi < 2.5) return "medium";
  return "less";
}
