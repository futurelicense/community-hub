/** Oya Buy supermarket prices are in naira. */
export function formatNaira(amount: number) {
  return `₦${amount.toLocaleString("en-NG", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

/** Oya Eat prices from API are already in naira — display as-is (no /100). */
export function formatOyaEatAmount(amount: number) {
  return formatNaira(amount);
}

/** @deprecated Oya Eat uses formatOyaEatAmount — kept for any legacy kobo callers. */
export function formatKobo(kobo: number) {
  return `₦${(kobo / 100).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** @deprecated */
export function koboToNaira(kobo: number) {
  return kobo / 100;
}
