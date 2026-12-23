export function isShopOpen(shop, now = Date.now()) {
  if (!shop) return false;
  if (shop.is_active === false) return false;
  if (shop.expires_at) {
    const expiresAt = new Date(shop.expires_at).getTime();
    if (Number.isFinite(expiresAt) && expiresAt <= now) return false;
  }
  return true;
}

export function isShopClosed(shop, now = Date.now()) {
  return !isShopOpen(shop, now);
}
