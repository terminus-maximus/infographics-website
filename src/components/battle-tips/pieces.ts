// Existing site portraits identify heroes. Other units use small diagram symbols.
type Token = { name: string; src?: string; symbol?: string; side?: string };
const heroes: Record<string, string> = {
  Abrax: 'Abraxas',
  Yaz: 'Yazaghor',
  Toth: 'Toth',
  Eldy: 'Eldryon',
  Calandis: 'Calandis',
  Aethana: 'Aethana',
  Kut: 'Kut',
  Thad: 'Thaddeus',
  Sibyll: 'Sibyll',
  Angrax: 'Angrax',
  Archi: 'Archimatos',
  Tiggy: 'Varro',
  Bella: 'Bellator',
  Certus: 'Certus',
  Makho: 'Makhotep',
  Aleph: 'Aleph-Null',
  Imo: 'Imospekh',
  Snappa: 'Snappa',
  Gibba: 'Gibbascrapz',
  Boss: 'Boss Gulgortz',
  Burchard: 'Burchard',
  Godswyl: 'Godswyl',
};
const tokens: Record<string, Token> = {
  ...Object.fromEntries(
    Object.entries(heroes).map(([key, name]) => [key, { name, src: '/images/heroes/' + key + '.webp' }]),
  ),
  rock: { name: 'Blocked', symbol: 'rock', side: 'rock' },
  open: { name: 'Open', symbol: 'open', side: 'open' },
  scarab: { name: 'Scarab Swarm', src: '/design/first-week/scarab-81b533279d.webp' },
  inceptor: { name: 'Inceptor', src: '/design/first-week/summon-ae8ce8d60f.webp' },
  pink: { name: 'Pink Horror', symbol: 'horror', side: 'pink' },
  blue: { name: 'Blue Horror', symbol: 'horror', side: 'blue' },
  screamer: { name: 'Screamer', symbol: 'screamer', side: 'blue' },
  bloodletter: { name: 'Bloodletter', symbol: 'horns', side: 'red' },
  boy: { name: 'Ork Boy', symbol: 'ork', side: 'boy' },
  enemy: { name: 'Enemy', symbol: 'enemy', side: 'enemy' },
  warrior: { name: 'Warrior', symbol: 'warrior', side: 'enemy' },
  rubric: { name: 'Rubric Marine', symbol: 'rubric', side: 'enemy' },
  guard: { name: 'Guardsman', symbol: 'guard', side: 'enemy' },
  ork: { name: 'Ork', symbol: 'ork', side: 'enemy' },
  havoc: { name: 'Havoc', symbol: 'havoc', side: 'enemy' },
};
export function token(key: string) {
  const t = tokens[key];
  if (!t) throw new Error('Unknown battle diagram token ' + key);
  return t;
}
export function portrait(key: string) {
  const t = token(key);
  const span = document.createElement('span');
  span.className = 'bt-piece';
  span.dataset.side = t.side || 'ally';
  span.setAttribute('aria-hidden', 'true');
  span.title = t.name;
  if (t.src) {
    const img = document.createElement('img');
    img.loading = 'lazy';
    img.src = t.src;
    img.alt = '';
    span.append(img);
  } else {
    const ns = 'http://www.w3.org/2000/svg';
    const glyph = document.createElementNS(ns, 'svg');
    glyph.setAttribute('viewBox', '0 0 48 48');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#bt-' + t.symbol);
    glyph.append(use);
    span.append(glyph);
  }
  return span;
}
