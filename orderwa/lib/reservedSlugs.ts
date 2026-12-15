export const RESERVED_SLUGS = new Set([
  'login', 'signup', 'register', 'dashboard', 'checkout', 'api',
  'privacy', 'terms', 'pricing', 'about', 'contact', 'admin',
  'store', 'settings', 'help', 'support', 'www', 'reset-password',
  'test', 'app', 'odalink',
]);

export const isReservedSlug = (slug: string) =>
  RESERVED_SLUGS.has(slug.toLowerCase());