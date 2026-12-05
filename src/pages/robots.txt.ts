export const prerender = true;

const SITE_URL = (import.meta.env.SITE_URL || 'https://aiandbusiness.com').replace(/\/+$/, '');

export function GET() {
  return new Response(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      `Sitemap: ${SITE_URL}/sitemap-index.xml`,
      '',
    ].join('\n'),
    {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    }
  );
}
