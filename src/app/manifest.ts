import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kanso Architectural Real Estate & CRM',
    short_name: 'Kanso',
    description:
      'Architectural real estate showcase, tracked WhatsApp property sharing, and live lead engagement CRM.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FBF9F6',
    theme_color: '#141311',
    icons: [
      {
        src: '/favicon.ico',
        sizes: 'any',
        type: 'image/x-icon',
      },
    ],
  };
}
