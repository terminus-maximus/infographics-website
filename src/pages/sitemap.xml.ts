import { sitePaths } from '../lib/sitePaths';
export function GET() {
  const paths = sitePaths();
  const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>${escape('https://terminusmaximus.com' + path)}</loc></url>`).join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
