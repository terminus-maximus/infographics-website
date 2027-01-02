import { createModel } from '../../lib/onslaught.mjs';
import { compareHealing } from '../../lib/onslaught-healing-trial.mjs';
const root = document.querySelector('.matchups');
const $ = (id) => root.querySelector('#' + id);
const D = JSON.parse($('study').textContent),
  E = createModel(D),
  heroes = D.heroes,
  targets = E.targets,
  enemies = D.enemies;
const fmt = (n, places = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: places });
// Keep the pre-rendered rows and the reader's selected combat hero intact.
const healingTable = $('healing').querySelector('.role-ranks tbody');
const healingElements = new Map([...healingTable.rows].map((row) => [row.dataset.healingRank, row]));
const deathWaves = $('adjacentDeathWaves');
function updateHealing() {
  const { rows, finalThreats } = compareHealing(D, D.adjustments, {
    attacksSurvived: Number($('survivedAttacks').value),
    adjacentDeathWaves: deathWaves ? Number(deathWaves.value) : 0,
    finalThreats: Number($('finalThreats').value),
  });
  $('baldrTotal').textContent = finalThreats;
  for (const result of rows) {
    const row = healingElements.get(result.hero.slug);
    row.querySelector('.rank-number').textContent = result.rank;
    for (const el of row.querySelectorAll('[data-factor]'))
      el.textContent = result.factors[el.dataset.factor].toFixed(2);
    row.querySelector('.recovered-hp').textContent = fmt(result.restored) + ' HP';
    const expected = row.querySelector('.expected-revives');
    if (expected) expected.textContent = fmt(result.revive.expected, 2) + ' / run';
    row.querySelector('.role-total strong').textContent = result.score.toFixed(3);
    healingTable.append(row);
    if (result.hero.abilities[1].id === 'MedicusMinistorum')
      $('passiveTotal').textContent = fmt(result.passive) + ' HP';
    if (deathWaves && result.hero.abilities[1].id === 'SanguinaryPriest')
      $('chaliceTotal').textContent = fmt(result.relicHealing) + ' HP';
  }
}
$('survivedAttacks').onchange = updateHealing;
$('finalThreats').onchange = updateHealing;
if (deathWaves) deathWaves.onchange = updateHealing;
const pct = (n) => (n > 0 && n < 0.1 ? '<0.1%' : fmt(n, 1) + '%');
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const art = (obj, cl = 'portrait') =>
  `<img loading="lazy" width="56" height="56" alt="" class="${cl}" src="${esc(obj.portrait || obj.icon)}">`;
const weaponText = (w) =>
  `${w.hits} × ${w.type.replace('DirectDamage', 'Direct')} · ${w.pierce}% pierce${w.kind === 'ranged' ? ' · R' + w.range : ''}`;
const actions = (e) =>
  e.weapons
    .map(
      (w) =>
        `<div>${w.hits} × ${fmt(e.damage)} ${w.type} <small>${w.pierce}% pierce${w.kind === 'ranged' ? ' · R' + w.range : ''}</small></div>`,
    )
    .join('') || 'Explosion only';
const roundProb = (e, r) =>
  D.waves.filter((w) => w.round === +r && w.enemies.includes(e.code)).reduce((s, w) => s + w.weight, 0) /
  D.sums[r];
const countByRound = (e, r) =>
  D.waves
    .filter((w) => w.round === +r)
    .reduce((s, w) => s + w.weight * w.enemies.filter((c) => c === e.code).length, 0) / D.sums[r];
const typeName = ['Infantry', 'Shield down', 'Moving outside Synapse'];
const stat = (label, value) => `<div><small>${label}</small><b>${value}</b></div>`;
const stats = (e) =>
  `<div class="stats">${stat('Health', fmt(e.health))}${stat('Armour', fmt(e.armor))}${stat('Per run', fmt(e.expected, 2))}</div>`;

$('trio').innerHTML = targets
  .map(
    (e, i) =>
      `<article class="box enemy"><div class="introTarget">${art(e, 'portrait large')}<div><small class="eyebrow">A1 · ${typeName[i]}</small><h3>${e.name}</h3></div></div>${stats(e)}<div class="attacks">${actions(e)}</div><button class="link" data-enemy="${e.code}">Abilities & waves ›</button></article>`,
  )
  .join('');
$('why').innerHTML =
  `<b>Why these three?</b> They account for ${pct(100 * targets.reduce((s, e) => s + e.share, 0))} of expected spawns and give three clear health benchmarks. The Guard can appear in rounds 3 and 8. Its chance of appearing in the final wave is ${pct(100 * roundProb(targets[2], 8))}. The Tyranid Warrior also has a rarer D3 variant at 7,710 HP.`;
function drawEnemies() {
  const sort = $('enemySort').value;
  $('roster').innerHTML =
    `<p class="swipe-note">Scroll sideways for attacks and spawn chances →</p><div class="scroll" tabindex="0" role="region" aria-label="A3 enemy profiles"><table class="enemyTable"><thead><tr><th>Enemy</th><th>Rank</th><th>HP</th><th>Armour</th><th>Attacks</th><th>Per run</th><th>Spawn share</th></tr></thead><tbody>${[
      ...enemies,
    ]
      .sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : b[sort] - a[sort]))
      .map(
        (e) =>
          `<tr class="${targets.includes(e) ? 'focusRow' : ''}"><td><button class="rowLink" data-enemy="${e.code}">${art(e)}<span>${esc(e.name)} <small>#${e.variant}</small></span></button></td><td>${e.rank_label}</td><td>${fmt(e.health)}</td><td>${fmt(e.armor)}</td><td class="attacks">${actions(e)}</td><td>${fmt(e.expected, 2)}</td><td>${pct(100 * e.share)}</td></tr>`,
      )
      .join('')}</tbody></table></div>`;
}
$('enemySort').onchange = drawEnemies;
drawEnemies();
$('round').innerHTML = Object.keys(D.sums)
  .map((r) => `<option>${r}</option>`)
  .join('');
$('spawnNote').textContent =
  `There are 40 possible waves across six rounds. Weight each wave within its own round, then count every enemy slot. The weights in round 8 total 101. The mean is ${fmt(D.mean, 2)} enemies per run. These figures come from the configuration and assume every round occurs.`;
function waves() {
  const round = $('round').value;
  $('waveOptions').innerHTML = D.waves
    .filter((w) => w.round === +round)
    .map(
      (w) =>
        `<p class="wave"><b>${pct((100 * w.weight) / D.sums[round])}</b><span>${Array.from(new Set(w.enemies))
          .map((k) => {
            const e = enemies.find((x) => x.code === k);
            return `${w.enemies.filter((c) => c === k).length} × ${e.name} #${e.variant}`;
          })
          .join(' · ')}</span></p>`,
    )
    .join('');
}
$('round').onchange = waves;
waves();
function showEnemy(e) {
  $('enemyDetails').innerHTML =
    `<div class="introTarget">${art(e, 'portrait large')}<div><small class="eyebrow">${e.rank_label} &nbsp; · &nbsp; Variant ${e.variant}</small><h2 id="enemyTitle">${e.name}</h2></div></div>${stats(e)}<div class="attacks">${actions(e)}</div>
 <p>${e.traits.map((s) => s.replace(/[a-z][A-Z]/g, (p) => p[0] + ' ' + p[1])).join(' · ')}</p>
 ${e.stat_row.BlockChance ? `<p>Normal block chance ${e.stat_row.BlockChance}% for ${fmt(e.stat_row.BlockDamage)} damage.</p>` : ''}
 ${e.abilities.map((a) => `<h3>${esc(a.name)} <small>${a.kind} · Lv ${a.level}</small></h3><p>${esc(a.description)}</p>`).join('')}
 <h3>Chance of at least one</h3>${e.rounds.map((r) => `<div class="wave"><b>Round ${r}</b><span>${pct(100 * roundProb(e, r))} &nbsp; · &nbsp; ${fmt(countByRound(e, r), 2)} expected spawns</span></div>`).join('')}<p class="caption">${esc(e.code)} &nbsp; · &nbsp; Stat row ${e.row_index + 1}</p>`;
  $('enemyDialog').showModal();
}
root.addEventListener('click', (event) => {
  const b = event.target.closest('[data-enemy]');
  if (b) showEnemy(enemies.find((e) => e.code === b.dataset.enemy));
  if (event.target === $('enemyDialog')) $('enemyDialog').close();
});

const profiles = Object.fromEntries(heroes.map((h) => [h.id, h]));

const nick = (h) => (h.id === 'orksWarboss' ? 'Boss Gulgortz' : h.name);
const hash = () => location.hash.slice(1).split('/');
const byKey = (value) => heroes.find((h) => h.slug === value || h.id === value);
const options = (pairs, active) =>
  pairs
    .map(
      ([key, name]) =>
        `<option value="${esc(key)}" ${key === active ? 'selected' : ''}>${esc(name)}</option>`,
    )
    .join('');
let selected = byKey(hash()[1]) || profiles.orksWarboss;
const state = { ...E.settings, past: {} };
const pages = [...$('nav').querySelectorAll('a')].map((link) => {
  const id = link.hash.slice(1);
  return { id, link, section: $(id) };
});
function selectHero(h, redirect = false) {
  if (!h) return;
  selected = h;
  $('choose').value = h.id;
  if (redirect) location.hash = 'a3/' + h.slug;
  else history.replaceState(null, '', '#a3/' + h.slug);
  updateNav();
  renderTest();
}
$('choose').onchange = () => selectHero(profiles[$('choose').value]);
root.addEventListener('click', (e) => {
  const p = e.target.closest('[data-pick]');
  if (p) selectHero(profiles[p.dataset.pick], true);
});
function detailParts(v) {
  return (
    v.parts
      .map(
        (x) =>
          `<p><b>${esc(x.label)}</b> · ${x.hits} × ${fmt(x.damage, 1)} ${x.type} at ${x.pierce}% pierce against ${fmt(x.armour, 1)} armour${x.factor !== 1 ? ' × ' + fmt(x.factor, 4) : ''}. <br>${x.hits} × ${fmt(x.per, 2)} = <b>${fmt(x.total, 2)}</b></p>`,
      )
      .join('') + v.notes.map((n) => `<p>${esc(n)}</p>`).join('')
  );
}
function targetCard(h, t, i, v) {
  const n = v.normal,
    a = v.active,
    d = v.defence;
  const left = n.remainingShots;
  const low = E.test(h, t, { ...state, mode: n.kind, roll: 0 });
  const high = E.test(h, t, { ...state, mode: n.kind, roll: 1 });
  const rangeNote = (x, y, label) =>
    x && y && x.kill !== y.kill
      ? `<p class="rangeNote">${label} depends on the roll · ${fmt(x.total)}–${fmt(y.total)} damage</p>`
      : '';
  const activeLabel = v.recharging ? 'After recharge' : 'Active ready';
  const summary = n.kill
    ? `${esc(n.lethal)} finishes it on hit ${n.fatalHit}. ${left ? left + ' unused hit' + (left === 1 ? '' : 's') + ' can redirect.' : ''}`
    : `${fmt(n.hp)} HP left after one normal turn.${a?.kill ? ' The active can kill a fresh target when ready.' : ''}`;
  return `<article class="box"><button class="link targetBtn" data-enemy="${t.code}">${art(t)}<span>${t.name}<small style="display:block">${fmt(t.health)} HP · ${fmt(t.armor)} armour</small></span></button>
 <div class="metric"><div><small>Normal turn · ${n.kind}</small><strong class="${n.kill ? 'kill' : ''}">${n.kill ? 'One turn' : pct(n.pct)}</strong></div><em>${fmt(n.total)} potential</em></div>
 <div class="track"><i class="${n.kill ? 'kill' : ''}" style="width:${Math.min(n.pct, 100)}%"></i></div><div class="brief">${summary}${rangeNote(low.normal, high.normal, 'Kill')}</div>
 ${a ? `<div class="result"><span>${activeLabel}</span><b class="${a.kill ? 'kill' : ''}">${a.kill ? 'One turn' : pct(a.pct)} <em>· ${fmt(a.total)}</em></b></div>${rangeNote(low.active, high.active, 'Active kill')}` : ''}
 <div class="result"><span>Hero HP lost <small>One ${d.kind} attack</small></span><b>${pct(d.pct)} <em>· ${fmt(d.total)} HP</em></b></div>
 <details class="detail" id="break${i}"><summary>Show the maths</summary>
 <p>${fmt(v.weapon.total, 2)} weapon${v.delta.trait ? ' + ' + fmt(v.delta.trait, 2) + ' traits' : ''} + ${fmt(v.delta.passive, 2)} passive${v.delta.priorActive ? ' + ' + fmt(v.delta.priorActive, 2) + ' ' + esc(h.abilities[0].name) : ''} + ${fmt(v.delta.relic, 2)} relic.</p>
 ${detailParts(n)}
 <p><b>${pct(n.pct)}</b> of target HP in potential damage. ${fmt(Math.min(t.health, n.total), 1)} HP removed.</p>
 ${a ? `<p class="divider gold">${esc(h.abilities[0].name)} · ${activeLabel}</p>${detailParts(a)}<p>${pct(a.pct)} of target HP.</p>` : ''}
 <p class="divider"><b>Incoming</b> · ${weaponText(t.weapons.find((w) => w.kind === d.kind))}, ${fmt(t.damage)} damage per hit. ${d.notes.length ? 'Includes ' + esc(d.notes.join(', ')) + '.' : ''} ${fmt(d.total, 2)} of ${fmt(d.health)} HP lost.</p></details></article>`;
}
function packNote(b, h) {
  const { pack } = b;
  const effect = [
    pack.useActive ? h.abilities[0].name + ' ready' : '',
    pack.useActive && pack.method === h.abilities[0].name ? '' : pack.method,
  ]
    .filter(Boolean)
    .join(' · ');
  return `<b>Single turn against infantry · ${pct(b.results[0].attack)} of group HP</b> · ${fmt(pack.total)} of ${fmt(targets[0].health * 3)} HP removed.${effect ? ' ' + esc(effect) + '.' : ''}`;
}
const cleanText = (s) => esc(s.replace(/^\[i2p_Plural\]/, '').split('[i2p_One]')[0]);
const relText = (h, r, s) => {
  if (!r) return 'No compatible relic in this game version.';
  if (!s.relic) return 'Relic turned off for this test.';
  const n = s.past[h.id] || 0;
  switch (r.ability) {
    case 'TalonOfHorus':
      return 'The relic hits both neighbours in the infantry test. It adds no damage to the main target.';
    case 'HeadwoppasKillchoppa':
      return `+${fmt(n * r.values.extraDmg)} per melee hit from ${n} prior kill${n === 1 ? '' : 's'}. The projectile hits stay unchanged.`;
    case 'Dw02AdvancedBurstCannon':
      return `+${n * r.values.extraPierceRatio} percentage points of pierce before this attack.`;
    case 'DaemonfleshPlate':
      return `+${n * r.values.extraArmor} armour before the incoming attack.`;
    case 'RelicBoltPistol':
      return 'All three targets are Xenos. Melee gains 20 percentage points of pierce, capped at 100%.';
    case 'MonsterSlayerOfCaliban':
      return 'The bonus applies to the Warrior and Guard because both are Big Targets.';
    case 'ParagonSpear':
      return 'The target starts in range. The opening spear attack counts once per turn.';
    case 'BladeOfTheLaer':
      return 'Only the Guard has the Hero trait. It triggers the extra attack without a taunt.';
    case 'BladeOfTheAncestors':
      return 'The crit bonus can help recharge Ancestral Fortune. No automatic crit is assumed.';
    case 'DawnBlade':
      return `+${fmt(n * r.values.extraDmg)} per melee hit from nearby ranged attacks.`;
    case 'TheUnwillingOrb':
      return `+${fmt(n * r.values.extraDmg)} per hit from the chosen adjacent units.`;
    case 'Fidelity':
      return n === 2 ? 'Storm of Fire adds three hits.' : 'The extra hits require Storm of Fire.';
    default:
      return 'Its trigger or benefit lies outside this single-target damage test.';
  }
};
// The matrix always describes the fixed setup. Only the three examples read
// the editable counter, so toggling it never changes the ranking.
function baselineSetup(h) {
  const a = h.abilities[0];
  const count = E.counter(h)?.[2];
  switch (a.id) {
    case 'Drachnyen':
      return [
        `${a.name} used on turn one`,
        `Each normal melee attack triggers a second attack with ${a.constants.nrOfHits} Piercing hits. It can target a surviving neighbour.`,
      ];
    case 'DeathwatchTactics':
      return [
        `Hormagaunt marked on turn one · ${count} prior attacks`,
        `All ${count} attacks hit Hormagaunts, including the opening attack. Deathwatch Tactics adds ${fmt(count * a.values.extraDmg)} Damage and ${fmt(count * a.values.extraArmor)} Armour. Hits that carry over to a neighbour gain another ${fmt(a.values.extraDmg)} Damage.`,
      ];
    case 'DoomSiren':
      return [
        `${a.name} · ${count} earlier Overkill`,
        'Adamatar used Doom Siren on a wounded Hormagaunt. The Overkill adds one hit to each normal attack, including against fresh targets.',
      ];
    case 'BlackRage':
      return [
        `${a.name} · charging in melee`,
        `Lucien acts automatically. His charge adds ${fmt(a.values.extraDmg)} Damage per melee hit. His Bolter follow-up stays the same. We test at full health, so he gets no low-health pierce bonus.`,
      ];
    case 'UnbreakableDuty':
      return [
        `Starting team · no earlier losses`,
        `Thoread starts without a permanent bonus. Try two Imperial deaths before Unbreakable Duty to add ${fmt(a.values.extraHp)} HP and ${fmt(a.values.extraDmg)} Damage as a reinforcement.`,
      ];
  }
}
function renderTest() {
  const h = selected,
    [a, p] = h.abilities,
    r = E.gear(h),
    c = E.counter(h, state.relic),
    i = E.activeInfo(h, state.relic),
    stacks = state.past[h.id] ?? c?.[2] ?? 0;
  const rows = targets.map((t) => E.test(h, t, state));
  const { health, armour } = rows[0].defence;
  const damage =
    a.id === 'DeathwatchTactics' || a.id === 'UnbreakableDuty' ? rows[0].normal.parts[0].damage : h.damage;
  $('face').innerHTML = art(h, 'portrait large');
  $('heroStats').textContent =
    `${h.alliance} · ${fmt(health)} HP · ${fmt(armour)} armour · ${fmt(damage)} damage`;
  const b = points.find((p) => p.h === h);
  const placement = h.placement;
  const rankLink = placement
    ? `<a class="hero-rank" href="#${placement.tab}/${h.slug}">${h.grade} tier · ${esc(h.role)} #${placement.roleRank} of ${placement.roleCount} →</a>`
    : '<small>Onslaught role pending</small>';
  $('heroBaseline').innerHTML =
    rankLink +
    `<b class="gold">Combat ${b.score.toFixed(1)}/10</b><small>Attack ${pct(b.attack)} · Toughness ${pct(b.toughness)}</small>`;
  $('stacklabel').hidden = !c?.[1];
  $('utharLabel').hidden = a.id !== 'AncestralFortune';
  $('wraskLabel').hidden = a.id !== 'BloodyFury';
  if (a.id === 'BloodyFury') {
    const cap = Number(a.constants.maxNrOfHits);
    $('attacksTaken').innerHTML = options(
      Array.from({ length: cap }, (_, n) => [n, n]),
      state.attacksTaken,
    );
  }
  if (c?.[1]) {
    $('counterLabel').textContent = c[0];
    const items =
      c[1] === 1
        ? [
            [0, 'No'],
            [1, 'Yes'],
          ]
        : Array.from({ length: c[1] + 1 }, (_, i) => [i, i]);
    if (a.id === 'AncestralFortune') items.unshift([-1, 'Unused']);
    $('stacks').innerHTML = options(
      items,
      a.id === 'AncestralFortune' && state.past[h.id] === undefined ? -1 : stacks,
    );
  }
  let message = '';
  if (a.id === 'DeathwatchTactics')
    message = stacks
      ? `Hormagaunt marked. The opening attack counts toward +${fmt(stacks * a.values.extraDmg)} Damage and +${fmt(stacks * a.values.extraArmor)} Armour.`
      : 'Before marking a Hormagaunt. No bonuses yet.';
  if (a.id === 'DoomSiren')
    message = `${stacks * Number(a.constants.extraHit)} extra hit${stacks === 1 ? '' : 's'} on each normal attack.`;
  if (a.id === 'BlackRage' && stacks)
    message =
      state.stationary || state.mode === 'ranged'
        ? 'The charge bonus requires moving into melee.'
        : `Charging adds ${fmt(a.values.extraDmg)} Damage to each normal melee hit.`;
  if (a.id === 'UnbreakableDuty')
    message =
      stacks >= 2
        ? `+${fmt(a.values.extraHp)} HP and +${fmt(a.values.extraDmg)} Damage for the rest of the battle.`
        : 'The lasting bonuses require two fallen Imperial characters.';
  if (p.id === 'LegacyOfCombat')
    message = `Martial Inspiration and Legacy of Combat gain +${stacks * a.values.extraDmgPct}% damage together on the active turn.`;
  if (a.id === 'AncestralFortune')
    message =
      state.past[h.id] === undefined
        ? 'Ancestral Fortune starts ready. Use the counter to test its recharge after use.'
        : stacks >= c[1]
          ? `${c[1]} / ${c[1]} qualifying attacks. Ancestral Fortune is ready again.`
          : `${stacks} / ${c[1]} qualifying attacks. ${c[1] - stacks} more needed. Active values show the next ready turn.`;
  if (p.id === 'LightImUp') message = relText(h, r, state);
  if (a.id === 'BloodyFury' && state.relic)
    message =
      'Attacks Wrask takes add hits to Bloody Fury. Attacks he makes build armour until the relic resets.';
  if (p.id === 'SereneUnifier') message = ['Sense of Stone', 'Zephyr’s Grace', 'Storm of Fire'][stacks];
  if (p.id === 'FleshmetalGuns') message = ['Focused Malice', 'Ruinous Salvo', 'Warp Hail'][stacks];
  $('special').textContent = message;
  $('special').hidden = !message;
  const opened = targets.map((_, k) => $('break' + k)?.open);
  $('matchups').innerHTML = targets.map((t, k) => targetCard(h, t, k, rows[k])).join('');
  opened.forEach((yes, k) => {
    if (yes) $('break' + k).open = true;
  });
  const pass = rows.some((x) => x.delta.passive > 0);
  const setup = baselineSetup(h);
  const note = setup
    ? `<b>Baseline · ${esc(setup[0])}.</b> ${esc(setup[1])}`
    : p.id === 'LightImUp'
      ? `<b>Light ’im up!</b> follows every normal attack. Its three Projectile hits each use ${fmt(p.values.minDmg + (p.values.maxDmg - p.values.minDmg) * state.roll)} damage before armour. Leftover shots can hit other enemies.`
      : `<b>${esc(p.name)}</b> ${pass ? 'contributes to this hero’s single-target output.' : 'has no extra direct damage in these normal turns.'} ${esc(h.note || 'This hero is waiting for a research grade.')}`;
  $('evidence').innerHTML = `<p>${packNote(b, h)}</p><p>${note}</p>`;
  $('heroKit').innerHTML =
    `<div><h4>Passive · 60</h4><h3>${esc(p.name)}</h3><p>${cleanText(p.description)}</p></div>
 <div><h4>Relic ${r ? '· 10' : ''}</h4>${r ? art(r, 'icon') : ''}<h3>${esc(r?.name || 'None available')}</h3><p>${r ? esc(r.description) : ''}</p><p class="minor gold">${esc(relText(h, r, state))}</p></div>
 <div><h4>Active · 60 · ${i.group || 'Once per battle'}</h4><h3>${esc(a.name)}</h3>
 ${i.rule ? `<p class="gold">${esc(i.rule)}</p>` : ''}
 <p>${cleanText(a.description)}</p></div>`;

  $('before').innerHTML = !placement
    ? 'This hero is waiting for an Onslaught role.'
    : `<strong>${esc(nick(h))}</strong> is in <strong>${h.grade} tier</strong> for ${esc(h.role)}. <a href="#${placement.tab}/${h.slug}">Role rank #${placement.roleRank} of ${placement.roleCount} · ${placement.roleScore.toFixed(3)} / 10 →</a>`;
  $('boardLink').href = '/horde/onslaught/#hero=' + h.slug;
  $('profileLink').href = '/heroes/' + h.slug + '/';
  $('compareLink').href = '#matrix/' + h.slug;
}
const testControl = (key) => $(key === 'summons' ? 'allowSummons' : key);
const controlNames = [
  'mode',
  'roll',
  'relic',
  'stationary',
  'first',
  'summons',
  'returnFire',
  'utharStance',
  'attacksTaken',
];
for (const key of controlNames) {
  const node = testControl(key);
  node.onchange = () => {
    state[key] =
      node.type === 'checkbox'
        ? node.checked
        : typeof E.settings[key] === 'number'
          ? +node.value
          : node.value;
    renderTest();
  };
}
$('stacks').onchange = () => {
  const n = +$('stacks').value;
  if (n < 0) delete state.past[selected.id];
  else state.past[selected.id] = n;
  renderTest();
};
$('resetTest').onclick = () => {
  Object.assign(state, E.settings, { past: {} });
  for (const key of controlNames) {
    const node = testControl(key);
    if (node.type === 'checkbox') node.checked = state[key];
    else node.value = state[key];
  }
  renderTest();
};
$('heroPanel').hidden = $('evidence').hidden = $('heroKit').hidden = false;
let sortBy = 'score',
  descending = true,
  analysisHero = selected;
const normalize = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’ –-]/g, '');
const match = (h, s) =>
  normalize(nick(h) + ' ' + h.full + ' ' + h.faction + ' ' + h.aliases.join(' ')).includes(normalize(s));
const profileButton = (h) =>
  `<button class="rowLink" data-pick="${h.id}">${art(h)}<span>${esc(nick(h))}</span></button>`;
// Use the same fresh, unfiltered comparison for every list and individual test.
const points = heroes.map((h) => {
  const turn = E.baseline(h);
  const [attack, toughness] = h.combat ?? [turn.attack / 10, turn.toughness / 10];
  return {
    h,
    name: nick(h),
    role: h.role,
    old: h.score,
    ...turn,
    turn,
    attack: attack * 10,
    toughness: toughness * 10,
    score: (attack + toughness) / 2,
  };
});
const median = (key) => {
  const sorted = points.map((p) => p[key]).sort((a, b) => a - b);
  return (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.floor(sorted.length / 2)]) / 2;
};
const medianAttack = median('attack'),
  medianToughness = median('toughness');
const columns = [
  ['name', 'Hero'],
  ['score', 'Combat'],
  ['attack', 'Attack'],
  ['toughness', 'Toughness'],
  ['role', 'Job'],
  ['old', 'Guide'],
];
function renderTable(rows) {
  const visible = rows.filter((r) => match(r.h, $('mSearch').value));
  visible.sort((a, b) => {
    const v = a[sortBy],
      w = b[sortBy];
    if (v == null && w != null) return 1;
    if (w == null && v != null) return -1;
    return (
      (typeof v === 'string' ? v.localeCompare(w) : v - w) * (descending ? -1 : 1) ||
      a.name.localeCompare(b.name)
    );
  });
  const short = { score: 'Avg', attack: 'Atk', toughness: 'Tough' };
  const head = columns
    .map(
      ([k, label]) =>
        `<th scope="col" ${sortBy === k ? 'aria-sort="' + (descending ? 'descending' : 'ascending') + '"' : ''}><button data-sort="${k}" aria-label="${label}" class="sort ${k === sortBy ? 'gold' : ''}">${short[k] ? `<span class="wide-heading">${label}</span><span class="compact-heading">${short[k]}</span>` : label} ${k === sortBy ? (descending ? '↓' : '↑') : '↕'}</button></th>`,
    )
    .join('');
  $('tableTitle').textContent = `${visible.length} hero${visible.length === 1 ? '' : 'es'}`;
  $('mTable').innerHTML = visible.length
    ? `<p class="swipe-note">Scroll sideways for roles and December ratings →</p><div class="scroll list" tabindex="0" role="region" aria-label="Hero matrix results"><table><thead><tr>${head}</tr></thead><tbody>${visible.map((p) => `<tr data-row="${p.h.id}" class="${p.h === analysisHero ? 'focusRow' : ''}"><td>${profileButton(p.h)}</td><td class="gold"><b>${p.score.toFixed(1)}</b></td><td>${pct(p.attack)}</td><td>${pct(p.toughness)}</td><td>${esc(p.role || 'Pending')}</td><td>${p.old?.toFixed(1) ?? '—'}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="note">No heroes match these filters.</p>';
}
function filtered() {
  return points.filter(
    ({ h }) =>
      (!$('ma').value || $('ma').value === h.alliance) && (!$('mr').value || $('mr').value === h.role),
  );
}
function renderMatrix() {
  const rows = filtered();
  drawChart(rows);
  renderTable(rows);
}
$('mTable').onclick = (e) => {
  const b = e.target.closest('[data-sort]');
  if (!b) return;
  const k = b.dataset.sort;
  descending = k === sortBy ? !descending : !['name', 'role'].includes(k);
  sortBy = k;
  const previous = $('mTable').querySelector('.scroll').scrollLeft;
  renderTable(filtered());
  $('mTable').querySelector('.scroll').scrollLeft = previous;
  $('mTable').querySelector(`[data-sort="${k}"]`).focus({ preventScroll: true });
};
for (const id of ['ma', 'mr']) $(id).onchange = renderMatrix;
$('mSearch').oninput = () => renderTable(filtered());
function updateNav() {
  for (const { id, link } of pages) {
    if (id === 'matrix' || id === 'a3') link.href = '#' + id + '/' + selected.slug;
  }
  $('profilesLink').href = '#a3/' + selected.slug + '/enemies';
  $('targetsLink').href = '#a3/' + selected.slug;
}
function route(event) {
  if (event && ['#main', '#tm-content'].includes(location.hash)) return;
  // Both former tabs still work as entry points for saved links.
  const [id, key, part] = hash();
  const showProfiles = id === 'enemies' || (id === 'a3' && part === 'enemies');
  const request = id === 'tiers' ? 'matrix' : id === 'test' || id === 'enemies' ? 'a3' : id;
  const chosen = pages.find((p) => p.id === request)?.id ?? pages[0].id;
  const match = byKey(key);
  if (match) selected = match;
  if (id === 'test' || id === 'enemies')
    history.replaceState(null, '', '#a3/' + selected.slug + (showProfiles ? '/enemies' : ''));
  updateNav();
  for (const tab of pages) {
    const current = chosen === tab.id;
    tab.section.hidden = !current;
    tab.link.classList.toggle('current', current);
    if (current) tab.link.setAttribute('aria-current', 'page');
    else tab.link.removeAttribute('aria-current');
  }
  $('combatRules').hidden = chosen !== 'matrix' && chosen !== 'a3';
  if (chosen === 'a3') {
    $('choose').value = selected.id;
    renderTest();
  }
  if (chosen === 'matrix') {
    if (!filtered().some((r) => r.h === selected)) {
      $('ma').value = '';
      $('mr').value = '';
    }
    analysisHero = selected;
    renderMatrix();
  }
  const scoreRow = match?.placement?.tab === chosen ? $('score-' + match.slug) : null;
  root.querySelector('tr.role-focus')?.classList.remove('role-focus');
  if (scoreRow) {
    scoreRow.classList.add('role-focus');
    scoreRow.scrollIntoView({ block: 'center' });
    scoreRow.querySelector('a')?.focus({ preventScroll: true });
  } else if (id === 'tiers') {
    $('tiers').open = true;
    $('tiers').scrollIntoView({ block: 'start' });
    $('tiers').querySelector('summary').focus({ preventScroll: true });
  } else if (showProfiles) $('enemies').scrollIntoView({ block: 'start' });
  else if (chosen === 'healing' && ['turns', 'revives'].includes(key))
    $(key).scrollIntoView({ block: 'start' });
  else if (event) $('nav').scrollIntoView({ block: 'start' });
}
window.addEventListener('hashchange', route);
route();
function drawChart(points) {
  const area = $('graph'),
    side = $('chartSide');
  if (!points.length) {
    area.innerHTML = '<p class="note">No heroes match these filters.</p>';
    side.textContent = 'Try a different job or alliance.';
    $('guideLines').textContent = '';
    return;
  }
  const w = Math.max(266, area.clientWidth),
    height = w < 520 ? 308 : 330;
  const L = 43,
    R = w - 16,
    top = 33,
    bottom = height - 52;
  // Keep both axes fixed when filtering. Higher values always go up and right.
  const x = (v) => L + (v / 100) * (R - L),
    y = (v) => bottom - (v / 100) * (bottom - top);
  const palette = {
    'Wave clear': '#e8ba64',
    Summons: '#bba7fa',
    'Heal & repair': '#8ed4a7',
    Support: '#8cbaea',
    '': '#bbb',
  };
  const title = (p) => `${nick(p.h)} · Attack ${pct(p.attack)} · Toughness ${pct(p.toughness)}`;
  const line = (a, b, c, d, major = false) =>
    `<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${major ? '#d1b873' : '#3f403a'}" stroke-width="${major ? 1.35 : 1}" ${major ? 'stroke-dasharray="5 4"' : ''}/>`;
  const label = (a, b, s, anchor = 'middle', colour = '#bebdb5') =>
    `<text x="${a}" y="${b}" text-anchor="${anchor}" font-size="12" fill="${colour}">${esc(s)}</text>`;
  let g = `<rect x="${L}" y="${top}" width="${R - L}" height="${bottom - top}" fill="#171815"/><rect x="${x(medianAttack)}" y="${top}" width="${R - x(medianAttack)}" height="${y(medianToughness) - top}" fill="#263629"/>`;
  for (let tick = 0; tick <= 100; tick += 25) {
    g +=
      line(x(tick), top, x(tick), bottom) +
      label(x(tick), bottom + 20, tick + '%', tick === 100 ? 'end' : 'middle');
    g += line(L, y(tick), R, y(tick)) + label(L - 8, y(tick) + 4, tick + '%', 'end');
  }
  g +=
    line(x(medianAttack), top, x(medianAttack), bottom, true) +
    line(L, y(medianToughness), R, y(medianToughness), true);
  g +=
    label(L, 15, 'Toughness ↑   ·   HP kept', 'start', '#ede6d3') +
    label((L + R) / 2, height - 4, 'Attack →   ·   Enemy HP removed', 'middle', '#ede6d3');
  g += points
    .map(
      (p) =>
        `<circle cx="${x(p.attack)}" cy="${y(p.toughness)}" r="${w < 500 ? 3.5 : 4.6}" fill="${palette[p.h.role]}" fill-opacity=".84" stroke="#151612" stroke-width=".9" data-point="${p.h.id}"><title>${esc(title(p))}</title></circle>`,
    )
    .join('');
  g += '<g id="pin" pointer-events="none"></g>';
  area.innerHTML = `<svg viewBox="0 0 ${w} ${height}" role="img" aria-label="Attack and toughness across the three Onslaught enemies. Exact values in the sortable table below.">${g}</svg><div class="legend">${Object.entries(
    palette,
  )
    .filter(([role]) => points.some((p) => p.h.role === role))
    .map(([role, c]) => `<span><i style="background:${c}"></i>${esc(role || 'Pending')}</span>`)
    .join('')}</div>`;
  $('guideLines').textContent =
    `Dashed lines show the full roster’s medians. Heroes in the top right meet or beat both · ${pct(medianAttack)} Attack and ${pct(medianToughness)} Toughness.`;
  const pick = points.find((p) => p.h === analysisHero) || points[0];
  if (pick.h !== analysisHero) {
    analysisHero = selected = pick.h;
    updateNav();
    history.replaceState(null, '', '#matrix/' + pick.h.slug);
  }
  side.innerHTML = `<label for="inspectHero" class="eyebrow">Inspect a hero</label><select id="inspectHero">${options(
    [...points].sort((a, b) => a.h.name.localeCompare(b.h.name)).map((p) => [p.h.id, nick(p.h)]),
    pick.h.id,
  )}</select><div id="pointData"></div>`;
  function highlight(p) {
    const h = p.h,
      c = palette[h.role],
      cx = x(p.attack),
      cy = y(p.toughness);
    const textWidth = nick(h).length * 7.4 + 17;
    const xx = Math.max(L, Math.min(R - textWidth, cx + 14 + textWidth > R ? cx - 14 - textWidth : cx + 14));
    const yy = Math.max(top + 1, Math.min(bottom - 25, cy - 13));
    $('pin').innerHTML =
      `<circle cx="${cx}" cy="${cy}" r="8.5" fill="#10110f" stroke="#fff" stroke-width="1.6"/><circle cx="${cx}" cy="${cy}" r="4.8" fill="${c}"/><rect x="${xx}" y="${yy}" width="${textWidth}" height="24" fill="#131511" stroke="${c}" rx="5"/>${label(xx + textWidth / 2, yy + 16, nick(h), 'middle', c)}`;
    $('pointData').innerHTML =
      `<div class="introTarget">${art(h, 'portrait large')}<div><h3>${esc(nick(h))}</h3><small>${esc(h.role || 'Pending')}</small></div><b class="gold">${p.score.toFixed(1)}/10</b></div>
   <table class="breakdown"><thead><tr><th>Enemy</th><th>Attack</th><th>Toughness</th></tr></thead>
    <tbody>${p.results.map((v, i) => `<tr><th scope="row">${i === 0 ? 'Gaunts' : targets[i].name.replace('Tyranid ', '')}</th><td>${pct(v.attack)}${v.useActive ? '*' : ''}</td><td>${pct(v.toughness)}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">One turn</th><td>${pct(p.turn.attack)}</td><td>${pct(p.turn.toughness)}</td></tr>
    ${h.placement ? `<tr><th scope="row"><a href="#${h.placement.tab}/${h.slug}">Scored →</a></th><td>${pct(p.attack)}</td><td>${pct(p.toughness)}</td></tr>` : ''}</tfoot></table>
    ${p.results.some((r) => r.useActive) ? `<small>* ${esc(h.abilities[0].name)} ready</small>` : ''}
    ${p.priorActive ? `<small>${esc(baselineSetup(h)[0])}</small>` : ''}
    <button class="link" data-pick="${h.id}">See the three tests →</button>`;
    $('inspectHero').value = h.id;
  }
  function pin(p) {
    analysisHero = selected = p.h;
    history.replaceState(null, '', '#matrix/' + p.h.slug);
    updateNav();
    $('mTable').querySelector('.focusRow')?.classList.remove('focusRow');
    $('mTable').querySelector(`[data-row="${p.h.id}"]`)?.classList.add('focusRow');
    highlight(p);
  }
  $('inspectHero').onchange = () => pin(points.find((p) => p.h.id === $('inspectHero').value));
  const svg = area.querySelector('svg');
  const find = (el) => points.find((p) => p.h.id === el.dataset.point);
  svg.onpointerover = (e) => {
    if (e.target.dataset.point && e.pointerType === 'mouse') highlight(find(e.target));
  };
  svg.onclick = (e) => {
    if (e.target.dataset.point) pin(find(e.target));
  };
  svg.onpointerleave = () => highlight(points.find((p) => p.h === analysisHero) || pick);
  highlight(pick);
}
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  if (!$('matrix').hidden) resizeTimer = setTimeout(() => drawChart(filtered()), 120);
});
