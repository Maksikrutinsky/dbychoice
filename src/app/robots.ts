import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/admin', '/portfolio/admin', '/blog/admin'],
    },
    sitemap: 'https://designbychoice.com/sitemap.xml',
  };
}
