const LOCAL_OG_MAP: Record<string, string> = {
  '/images/hero-villa.jpg': '/images/og-hero-villa.jpg',
  '/images/bento-house.jpg': '/images/og-bento-house.jpg',
};

/**
 * Resolves any property cover image to an absolute, WhatsApp-safe OG image URL
 * (1200x630 JPEG, well under WhatsApp's crawler size cap).
 */
export function resolveOgImageUrl(rawImage: string, siteUrl: string): string {
  const cleanSiteUrl = siteUrl.replace(/\/$/, '');
  const trimmed = (rawImage || '/images/hero-villa.jpg').trim();

  if (LOCAL_OG_MAP[trimmed]) {
    return `${cleanSiteUrl}${LOCAL_OG_MAP[trimmed]}`;
  }

  if (trimmed.startsWith('/')) {
    return `${cleanSiteUrl}${trimmed}`;
  }

  if (trimmed.includes('images.unsplash.com')) {
    try {
      const u = new URL(trimmed);
      u.searchParams.set('w', '1200');
      u.searchParams.set('h', '630');
      u.searchParams.set('fit', 'crop');
      u.searchParams.set('fm', 'jpg');
      u.searchParams.set('q', '80');
      return u.toString();
    } catch {
      return trimmed;
    }
  }

  return trimmed;
}
