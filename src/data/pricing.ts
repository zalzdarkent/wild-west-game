export const STARTER_PACK_STARS = 6;
export const STARTER_PACK_PRICE_IDR = 10_000;
export const MIN_CUSTOM_STARS = 6;
export const MAX_CUSTOM_STARS = 999;

export const GACHA_GAME_COST = 5;
export const GACHA_SKIN_COST = 3;
export const GACHA_DUPLICATE_REFUND = 1;

/**
 * Strict Top-Up Star Pricing Formula:
 * Harga (Rp) = Math.ceil((Jumlah_Bintang * (10000 / 6)) / 100) * 100
 * Examples:
 *  - 6★  -> Rp 10.000
 *  - 10★ -> Rp 16.700
 *  - 12★ -> Rp 20.000
 *  - 18★ -> Rp 30.000
 *  - 30★ -> Rp 50.000
 */
export function calculateStarPriceIDR(stars: number): number {
  const safeStars = Math.max(MIN_CUSTOM_STARS, Math.floor(Number.isFinite(stars) ? stars : MIN_CUSTOM_STARS));
  return Math.ceil((safeStars * (STARTER_PACK_PRICE_IDR / STARTER_PACK_STARS)) / 100) * 100;
}

export function formatIDR(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}
