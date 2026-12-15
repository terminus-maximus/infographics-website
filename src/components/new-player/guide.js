import {
  data,
  art,
  icon,
  img,
  ext,
  ask,
  jump,
  row,
  path,
  mirrorPath,
  answers,
  locationInfo,
} from './answers.js';
const $ = (id) => document.getElementById(id);
const cards = [
  ['build', 'Bella', 'roster', '#37507b', 'mirror'],
  ['energy', 'energy', 'item', '#195969', 'map'],
  ['money', 'blackstone', 'item money', '#4d4269', 'space'],
  ['battle', 'certus', 'battle', '#5a3934', 'back'],
  ['rank', 'rank6', 'progress', '#694a28', 'arena'],
  ['mirror', 'spider', 'necron', '#245548', 'map'],
];
$('cards').innerHTML = cards
  .map(
    ([id, pic, cls, color, scene]) =>
      '<button data-answer="' +
      id +
      '" class="question ' +
      cls +
      '" style="--tint:' +
      color +
      ';--scenery:var(--' +
      scene +
      ')"><span class="tag">' +
      answers[id].category +
      '</span><span class="qtitle">' +
      answers[id].title +
      '</span>' +
      icon() +
      (id === 'build'
        ? img('Tiggy') + img('Certus') + img('Bella')
        : id === 'rank'
          ? img('rank3') + img('rank9') + img('rank6')
          : img(pic)) +
      '</button>',
  )
  .join('');
$('count').textContent = ' (' + Object.keys(answers).length + ')';
const dialog = $('dialog');
let historyStack = [];
function showPane(library, heading) {
  $('answer').hidden = library;
  $('library').hidden = !library;
  $('dialogTitle').textContent = heading;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function answer(id, push = true) {
  const a = answers[id] || itemAnswer(id);
  if (push) historyStack.push(id);
  $('answer').innerHTML =
    '<h2 id="currentQuestion" tabindex="-1" style="outline:none">' +
    a.title +
    '</h2>' +
    a.content +
    '<div class="heroactions">' +
    a.actions +
    '</div><span class="mini">Related questions</span><div class="tabs">' +
    a.related.map((i) => ask(i, answers[i].title, 'chip')).join('') +
    '</div>';
  if (answers[id]) {
    const permalink = document.createElement('a');
    permalink.className = 'link';
    permalink.href = '#answer-' + id;
    permalink.textContent = 'Link to this answer';
    permalink.addEventListener('click', () => {
      dialog.close();
      $('answer-' + id).open = true;
    });
    $('answer').append(permalink);
  }
  $('dialogTitle').innerHTML = '';
  showPane(false, a.category);
  if (historyStack.length > 1)
    $('dialogTitle').innerHTML = '<button id="prev" class="tag" style="min-height:38px">← Back</button>';
  $('currentQuestion').focus({ preventScroll: true });
}
function normalize(s) {
  return s
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
function itemAnswer(id) {
  const item = data.materials[id];
  const action = item.recipe.length
    ? '<div class="mini">Ingredients for one</div>' +
      item.recipe
        .map(
          (r) =>
            '<button class="result" data-item="' +
            r.id +
            '">' +
            img(r.id) +
            '<span>' +
            r.amount +
            ' × ' +
            data.materials[r.id].name +
            '</span>' +
            icon() +
            '</button>',
        )
        .join('')
    : '';
  const drops = item.drops.length
    ? '<div class="mini">Repeatable battles</div><p class="small">Each attempt has a chance to give you the item. Choose a battle below to open its campaign guide.</p>' +
      item.drops
        .map((d) => {
          const [name, route] = locationInfo(d);
          return ext(route + '?mode=normal&stage=normal%3A' + Number(d[1]) + '#stage-help', name, 'result');
        })
        .join('')
    : '';
  const medal = item.medals.length
    ? '<p><strong>One-time reward</strong> · Indomitus ' +
      item.medals[0][0] +
      ', medal ' +
      item.medals[0][1] +
      '. You can only claim this medal reward once.</p>'
    : '';
  return {
    category: 'Upgrade finder',
    title: item.name,
    content:
      row(
        id,
        item.name,
        item.recipe.length
          ? 'Craft this from the ingredients below.'
          : 'Check the reward preview for this icon before raiding.',
      ) +
      action +
      medal +
      drops,
    actions: jump('upgrades', 'Choose a hero and rank'),
    related: ['blocked', 'energy'],
  };
}
function searchable(a) {
  const title = normalize(a.title),
    tags = normalize(a.tags + ' ' + a.category),
    body = normalize(a.content.replace(/<[^>]*>/g, ' '));
  return { title, tags, body };
}
const index = Object.fromEntries(Object.entries(answers).map(([k, a]) => [k, searchable(a)]));
function search() {
  const terms = normalize($('query').value)
    .split(' ')
    .filter(
      (t) =>
        t &&
        ![
          'the',
          'a',
          'is',
          'do',
          'i',
          'when',
          'my',
          'what',
          'in',
          'of',
          'to',
          'how',
          'can',
          'should',
          'on',
          'for',
          'where',
          'and',
          'are',
          'why',
          'get',
          'an',
          'find',
          'it',
        ].includes(t),
    );
  const hits = Object.entries(index)
    .map(([id, { title, tags, body }]) => {
      const score = terms.reduce(
        (s, t) => s + (title.includes(t) ? 6 : tags.includes(t) ? 4 : body.includes(t) ? 1 : 0),
        0,
      );
      return [id, answers[id], score];
    })
    .filter((h) => !terms.length || h[2] > 0)
    .sort((a, b) => b[2] - a[2]);
  const items =
    terms.length && terms.join('').length >= 3
      ? Object.entries(data.materials)
          .filter(
            ([, m]) =>
              terms
                .filter((t) => !['farm', 'upgrade', 'drop', 'drops'].includes(t))
                .some((t) => t.length >= 2) &&
              terms.every(
                (t) => ['farm', 'upgrade', 'drop', 'drops'].includes(t) || normalize(m.name).includes(t),
              ),
          )
          .sort((a, b) => a[1].name.length - b[1].name.length)
      : [];
  $('hitcount').textContent =
    hits.length +
    ' question' +
    (hits.length === 1 ? '' : 's') +
    (items.length ? ' · ' + items.length + ' item' + (items.length === 1 ? '' : 's') : '');
  const results =
    items
      .map(
        ([id, m]) =>
          '<button class="result" data-item="' +
          id +
          '">' +
          img(id) +
          '<span><span class="mini">Upgrade finder</span>' +
          m.name +
          '</span>' +
          icon() +
          '</button>',
      )
      .join('') +
    hits
      .map(
        ([id, a]) =>
          '<button class="result" data-answer="' +
          id +
          '"><span><span class="mini">' +
          a.category +
          '</span>' +
          a.title +
          '</span>' +
          icon() +
          '</button>',
      )
      .join('');
  $('results').innerHTML =
    results ||
    '<p>Try “energy”, “rank” or a hero’s name.</p><button class="link" data-search>Show all questions</button>';
}
function library(reset = true) {
  if (reset) {
    historyStack = ['search'];
    $('query').value = '';
  }
  showPane(true, 'Find an answer');
  search();
  $('query').focus();
}
$('query').oninput = search;
$('query').onkeydown = (e) => {
  if (e.key === 'Enter') $('results').querySelector('button')?.click();
};
$('close').onclick = () => dialog.close();
dialog.addEventListener('close', () => {
  historyStack = [];
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      dialog.close();
  }
});
$('first-week').addEventListener('click', (e) => {
  const b = e.target.closest('button,a');
  if (!b) return;
  if (b.dataset.answer) answer(b.dataset.answer);
  if (b.dataset.item) answer(b.dataset.item);
  if (b.hasAttribute('data-search')) library();
  if (b.id === 'prev') {
    historyStack.pop();
    const id = historyStack.at(-1);
    if (id === 'search') library(false);
    else answer(id, false);
  }
  if (b.hasAttribute('data-jump')) {
    dialog.close();
    const next = $(b.hash.slice(1));
    next.tabIndex = -1;
    next.focus({ preventScroll: true });
  }
});
let heroIndex = 0,
  rankIndex = 0,
  slotIndex = 4,
  trail = [];

function drawMaterial(focus = false) {
  const item = data.materials[trail.at(-1)];
  let html =
    trail.length > 1
      ? '<button class="crumb" id="parentMat">← ' + data.materials[trail.at(-2)].name + '</button>'
      : '';
  html += '<h3>' + item.name + '</h3>';
  if (trail.length === 1)
    html +=
      '<p><strong>' +
      item.stat +
      ' upgrade</strong> · ' +
      data.ranks[rankIndex] +
      ' → ' +
      data.ranks[rankIndex + 1] +
      '</p>';
  if (item.recipe.length) {
    html +=
      '<p>Craft one with the items below. Choose an ingredient to see where to get it.</p><div class="materials">' +
      item.recipe
        .map(
          (r) =>
            '<button data-ingredient="' +
            r.id +
            '">' +
            img(r.id) +
            r.amount +
            ' × ' +
            data.materials[r.id].name +
            '</button>',
        )
        .join('') +
      '</div>';
  }
  if (item.drops.length) {
    const [battle, url] = locationInfo(item.drops[0]);
    html +=
      '<p><strong>Repeatable drop · ' +
      battle +
      '</strong><br>Win three medals to raid this battle. Each attempt gives you a chance at the item.</p>';
    if (item.drops.length > 1)
      html +=
        '<details><summary>Other battles that drop it (' +
        (item.drops.length - 1) +
        ')</summary>' +
        item.drops
          .slice(1)
          .map((d) => {
            const [name, route] = locationInfo(d);
            return ext(route + '?mode=normal&stage=normal%3A' + Number(d[1]) + '#stage-help', name);
          })
          .join('') +
        '</details>';
    if (item.medals.length)
      html +=
        '<p><strong>One-time reward</strong> · Indomitus ' +
        item.medals[0][0] +
        ', medal ' +
        item.medals[0][1] +
        '. Replaying for that medal won’t pay it twice.</p>';
    html +=
      '<p class="flex" style="flex-wrap:wrap;gap:0 15px">' +
      ext(url + '?mode=normal&stage=normal%3A' + Number(item.drops[0][1]) + '#stage-help', battle + ' plan') +
      ask('locked', 'Campaign locked?') +
      '</p>';
  } else {
    if (item.medals.length)
      html +=
        '<p><strong>One-time reward</strong> · Indomitus ' +
        item.medals[0][0] +
        ', medal ' +
        item.medals[0][1] +
        '.</p>';
    if (!item.recipe.length)
      html +=
        '<p>No repeatable drop found in the eight Normal and Mirror campaigns. Tap the item in game to check other sources.</p>';
  }
  $('material').innerHTML = html;
  if (focus) {
    $('material').tabIndex = -1;
    $('material').focus({ preventScroll: true });
  }
}
function chooseSlot(n) {
  slotIndex = n;
  trail = [data.heroes[heroIndex].slots[rankIndex][n]];
  for (const b of $('slots').children) b.setAttribute('aria-pressed', Number(b.dataset.slot) === n);
  drawMaterial();
}
function drawSlots() {
  const h = data.heroes[heroIndex];
  $('rankPic').src = art['rank' + rankIndex];
  $('heroRank').textContent = h.name;
  $('slots').innerHTML = h.slots[rankIndex]
    .map(
      (id, i) =>
        '<button class="slot" data-slot="' +
        i +
        '" title="' +
        data.materials[id].name +
        '" aria-label="Slot ' +
        (i + 1) +
        ', ' +
        data.materials[id].name +
        '">' +
        img(id) +
        '</button>',
    )
    .join('');
  chooseSlot(slotIndex);
}
function chooseHero(n) {
  heroIndex = n;
  const h = data.heroes[n];
  for (const b of $('team').children) b.setAttribute('aria-pressed', Number(b.dataset.hero) === n);
  $('tip').textContent = h.tip;
  $('links').innerHTML =
    ext('/heroes/' + h.slug + '/', h.name + ' guide') +
    ext((n < 3 ? path : mirrorPath) + '#required-heroes', 'Team targets');
  drawSlots();
}
function changeArmy(n) {
  for (const b of $('army').children) b.setAttribute('aria-pressed', Number(b.dataset.army) === n);
  $('team').innerHTML = data.heroes
    .slice(3 * n, 3 * n + 3)
    .map((h, i) => '<button data-hero="' + (3 * n + i) + '">' + img(h.pic) + h.name + '</button>')
    .join('');
  chooseHero(3 * n);
}
$('rank').innerHTML = data.ranks
  .slice(0, 9)
  .map((name, i) => '<option value="' + i + '">' + name + '</option>')
  .join('');
$('rank').onchange = () => {
  rankIndex = Number($('rank').value);
  drawSlots();
};
$('upgrades').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.army) changeArmy(+d.army);
  if (d.hero) chooseHero(+d.hero);
  if (d.slot) chooseSlot(+d.slot);
  if (d.ingredient) {
    trail.push(d.ingredient);
    drawMaterial(true);
  }
  if (b.id === 'parentMat') {
    trail.pop();
    drawMaterial(true);
  }
});
changeArmy(0);
$('strip').innerHTML = [
  ['locked', 'standard', 'Campaign unlocks'],
  ['blocked', 'upgArmC001', 'Blocked upgrade'],
  ['rank', 'rank6', 'Rank, XP & rarity'],
  ['gear', 'armour', 'Equipment'],
  ['active', 'badges', 'Ability badges'],
  ['shards', 'orb', 'Shards & orbs'],
  ['terms', 'rank9', 'B1, S1 & G1'],
]
  .map(([id, pic, name]) => '<button data-answer="' + id + '">' + img(pic) + name + '</button>')
  .join('');
let round = 3,
  blocked = new Set([0, 1, 4]);
const coords = [
  [33, 20],
  [67, 20],
  [84, 50],
  [67, 80],
  [33, 80],
];
$('hive').innerHTML =
  '<div class="hex" style="left:50%;top:50%">' +
  img('scarab', 'Scarab Swarm target') +
  '</div>' +
  coords
    .map(
      ([x, y], i) =>
        '<button class="hex" style="left:' + x + '%;top:' + y + '%" data-pos="' + i + '"></button>',
    )
    .join('');
$('hive').insertAdjacentHTML(
  'beforeend',
  '<div class="hex fixed" style="left:16%;top:50%;background:var(--gold)">' +
    img('Bella', 'Bellator in a red helmet, beside the target') +
    '</div>',
);
$('rounds').innerHTML = [1, 2, 3, 4, 5]
  .map((i) => '<button aria-label="Round ' + i + '" data-round="' + i + '">' + i + '</button>')
  .join('');
function board() {
  const free = 5 - blocked.size,
    total = Math.min(round, free);
  for (const b of $('rounds').children) b.setAttribute('aria-pressed', Number(b.dataset.round) === round);
  let used = 0;
  for (const b of $('hive').querySelectorAll('button')) {
    const i = Number(b.dataset.pos),
      busy = blocked.has(i),
      lands = !busy && used++ < round;
    b.setAttribute('aria-pressed', busy);
    b.setAttribute(
      'aria-label',
      'Hex ' +
        (i + 1) +
        (busy
          ? ' blocked. Free this space'
          : lands
            ? ' Inceptor landing. Block this space'
            : ' free. Block this space'),
    );
    b.innerHTML = busy ? '<span>Blocked</span>' : lands ? img('summon') : '<span>Free</span>';
  }
  $('outcome').textContent =
    total + ' Inceptor' + (total === 1 ? '' : 's') + (total === 1 ? ' lands' : ' land');
  $('why').textContent =
    'Round ' +
    round +
    ' · ' +
    free +
    ' open ' +
    (free === 1 ? 'hex' : 'hexes') +
    '. ' +
    (!free
      ? 'There’s nowhere to land. Pick another target or clear a space.'
      : free < round
        ? 'The target is boxed in. Free up ' +
          (round - free) +
          ' more ' +
          (round - free === 1 ? 'hex' : 'hexes') +
          ' to summon the full squad.'
        : round < free
          ? 'You have room for another Inceptor next round if the hexes stay free. Can your team wait?'
          : 'Every free space gets an Inceptor. Waiting alone won’t add another.');
}
$('rounds').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    round = +b.dataset.round;
    board();
  }
};
$('hive').onclick = (e) => {
  const b = e.target.closest('button');
  if (b) {
    const i = +b.dataset.pos;
    if (blocked.has(i)) blocked.delete(i);
    else blocked.add(i);
    board();
  }
};
$('clear').onclick = () => {
  round = 3;
  blocked = new Set([0, 1, 4]);
  board();
};
board();
const plan = [
  [
    'energy',
    'Spend campaign energy',
    'Push a new battle or farm the upgrade you picked. Check today’s missions for overlap.',
  ],
  ['guildboss', 'Join in with your guild', 'Ask which boss to hit and use a Guild Raid token when you can.'],
  ['waves', 'Choose your Onslaught hero', 'Bring someone who needs shards and check the honour rewards.'],
  [
    'treasureBeach',
    'Run Salvage for coins and gear',
    'Check your items before the next tough campaign fight.',
  ],
  ['pvp', 'Try an Arena battle', 'Look for a team you can beat and work toward the next chest.'],
];
$('checklist').innerHTML = plan
  .map(
    ([pic, name, desc]) =>
      '<label><input type="checkbox">' +
      img(pic) +
      '<span><strong>' +
      name +
      '</strong><span class="small">' +
      desc +
      '</span></span></label>',
  )
  .join('');
const boxes = [...$('checklist').querySelectorAll('input')],
  key = 'tm.newplayer.daily.v1';
let day = '',
  saved = true;
function progress() {
  const n = boxes.filter((b) => b.checked).length;
  $('meter').value = n;
  $('progress').textContent = n + ' / ' + boxes.length;
  $('storage').textContent = saved
    ? 'Saved in this browser. Starts fresh at local midnight.'
    : 'Saved only while this page stays open. Resets at local midnight.';
}
function syncDay() {
  const now = new Date().toDateString();
  if (now === day) return;
  day = now;
  let old;
  try {
    old = JSON.parse(localStorage.getItem(key));
  } catch {
    saved = false;
  }
  boxes.forEach((b, i) => (b.checked = old?.day === day && old?.list?.[i] === true));
  progress();
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify({ day, list: boxes.map((b) => b.checked) }));
    saved = true;
  } catch {
    saved = false;
  }
  progress();
}
syncDay();
$('checklist').onchange = (e) => {
  const next = e.target.checked;
  syncDay();
  e.target.checked = next;
  save();
};
$('reset').onclick = () => {
  syncDay();
  boxes.forEach((b) => (b.checked = false));
  save();
};
document.addEventListener('visibilitychange', syncDay);
setInterval(syncDay, 30000);
$('more').innerHTML += ['guild', 'onslaught', 'modes', 'ta', 'events', 'after']
  .map((id) => ask(id, answers[id].title, ''))
  .join('');
$('first-week').classList.add('is-ready');

// A shared answer URL also works as a plain, expandable section without JavaScript.
function openLinkedQuestion() {
  const link = document.getElementById(location.hash.slice(1));
  if (link instanceof HTMLDetailsElement && link.closest('.week-questions')) link.open = true;
}
openLinkedQuestion();
window.addEventListener('hashchange', openLinkedQuestion);
