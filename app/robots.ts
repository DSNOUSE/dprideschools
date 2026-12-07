import { MetadataRoute } from 'next';
import { canonicalSiteOrigin } from '@/lib/canonical-url';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = canonicalSiteOrigin();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/api/',
          '/admin-signin',
          '/signin',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
