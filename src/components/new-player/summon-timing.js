import { img } from './guide-art.js';

const root = document.querySelector('.summon-timing');
const $ = (id) => root.querySelector('#' + id);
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
