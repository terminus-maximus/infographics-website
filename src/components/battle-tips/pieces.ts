// Existing site portraits identify heroes. Other units use small diagram symbols.
import type { Lesson } from './position.ts';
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
  kell: { name:'Kell', symbol:'guard', side:'ally' },
  cadian: { name:'Cadian Guardsman', symbol:'guard', side:'ally' },
  drone: { name:'Command-Link Drone', symbol:'open', side:'ally' },
  hybrid: { name:'Neophyte Hybrid', symbol:'open', side:'ally' },
  decoy: { name:'Decoy', symbol:'open', side:'open' },
  open: { name: 'Open', symbol: 'open', side: 'open' },
  scarab: { name: 'Scarab Swarm', src: '/design/first-week/scarab-81b533279d.webp' },
  inceptor: { name: 'Inceptor', src: '/design/first-week/summon-ae8ce8d60f.webp' },
  pink: { name: 'Pink Horror', symbol: 'horror', side: 'pink' },
  blue: { name: 'Blue Horror', symbol: 'horror', side: 'blue' },
  screamer: { name: 'Screamer', symbol: 'screamer', side: 'blue' },
  bloodletter: { name: 'Bloodletter', symbol: 'horns', side: 'red' },
  boy: { name: 'Ork Boy', symbol: 'ork', side: 'boy' },
  warning: { name:'Strike marker', symbol:'open', side:'enemy' },
  objective: { name:'Objective', symbol:'open', side:'ally' },
  gun: { name:'Gun crew', symbol:'havoc', side:'enemy' },
  deathmark: { name:'Deathmark', symbol:'enemy', side:'enemy' },
  vanguard: { name:'Skitarii Vanguard', symbol:'guard', side:'ally' },
  ripper: { name:'Ripper Swarm', symbol:'enemy', side:'enemy' },
  tunnel: { name:'Tunnel exit', symbol:'open', side:'enemy' },
  foeSwarm: { name:'Enemy Scarabs', symbol:'enemy', side:'enemy' },
  raider: { name:'Raid target', symbol:'enemy', side:'enemy' },
  enemy: { name: 'Enemy', symbol: 'enemy', side: 'enemy' },
  warrior: { name: 'Warrior', symbol: 'warrior', side: 'enemy' },
  rubric: { name: 'Rubric Marine', symbol: 'rubric', side: 'enemy' },
  guard: { name: 'Guardsman', symbol: 'guard', side: 'enemy' },
  ork: { name: 'Ork', symbol: 'ork', side: 'enemy' },
  havoc: { name: 'Havoc', symbol: 'havoc', side: 'enemy' },
};
export function token(key: string, portraits?: Lesson['portraits']): Token {
  const t = portraits && Object.hasOwn(portraits, key) ? portraits[key] : Object.hasOwn(tokens, key) ? tokens[key] : undefined;
  if (!t) throw new Error('Unknown battle diagram token ' + key);
  return t;
}
export function portrait(key: string, portraits?: Lesson['portraits']) {
  const t = token(key, portraits);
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
