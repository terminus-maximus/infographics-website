export const SITE_URL = 'https://terminusmaximus.com';
export function canonicalPath(value = '/') {
  const path = new URL(value, SITE_URL).pathname.replace(/\/{2,}/g, '/');
  return path === '/' || /\.[^/]+$/.test(path) ? path : `${path.replace(/\/+$/, '')}/`;
}
export function canonicalUrl(value) { return new URL(canonicalPath(value), SITE_URL).href; }
export function searchTitle(title, path) {
  if (canonicalPath(path) === '/') return 'Tacticus Guides, Hero Rankings & Replays | Terminus Maximus';
  return /tacticus/i.test(title) || ['/about/', '/feedback/', '/404/'].includes(canonicalPath(path)) ? title : `Tacticus ${title}`;
}
export const author = { '@type': 'Person', '@id': `${SITE_URL}/about/#author`, name: 'Terminus Maximus', url: `${SITE_URL}/about/` };
export function structuredPage({ path, title, description, image, article }) {
  const url = canonicalUrl(path);
  const graph = [{ '@type': article ? 'Article' : 'WebPage', '@id': `${url}#page`, url, name: title, description,
    ...(article ? { headline: title, author, image, datePublished: article.published } : {}) }];
  if (canonicalPath(path) === '/') graph.push({ '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'Terminus Maximus', alternateName: 'Terminus Maximus Tacticus Guides', url: SITE_URL });
  if (canonicalPath(path) === '/about/') graph.push(author);
  return { '@context': 'https://schema.org', '@graph': graph };
}
