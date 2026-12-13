import art from './guide-art.json';
import { enemies, maps, readMap, round, summon } from './summon-map.js';

const challenge = document.querySelector('.summon-challenge');
const board = document.getElementById('summon-map');
const choices = challenge.querySelectorAll('.summon-choices button');
const slots = challenge.querySelectorAll('.summon-total img');
const result = document.getElementById('summon-result');
const reason = document.getElementById('summon-reason');
const promptTitle = result.textContent;
const promptBody = reason.textContent;
const units = {
  '.': 'open',
  '#': 'rock',
  '@': 'Bellator',
  v: 'Varro',
  c: 'Certus',
};
const portraits = { '@': art.Bella, v: art.Tiggy, c: art.Certus, '+': art.summon };
let index = 0;
let cells;

function startMap(next) {
  index = next;
  cells = readMap(maps[index]);
  document.getElementById('summon-index').textContent = index + 1;
  document.getElementById('summon-ally').hidden = !cells.some(({ unit }) => unit === 'c' || unit === 'v');
  board.replaceChildren();
  for (const { q, r, unit } of cells) {
    const enemy = enemies[unit];
    const tile = document.createElement(enemy ? 'button' : 'div');
    tile.style.gridColumn = (q * 2 + r + 1) + ' / span 2';
    tile.style.gridRow = (r * 3 + 1) + ' / span 4';
    if (enemy) {
      tile.type = 'button';
      tile.dataset.enemy = unit;
      tile.setAttribute('aria-label', unit + ' · ' + enemy.name);
      // Describe the starting position without giving away the count.
      const { adjacent } = summon(cells, unit);
      const neighbors = adjacent.map((cell) => units[cell.unit] || enemies[cell.unit].name);
      tile.setAttribute('aria-description', 'Starting hexes beside this enemy, row by row. ' + neighbors.join(', '));
      tile.innerHTML = '<img alt="" src="' + art[enemy.art] + '"><span class="summon-letter">' + unit + '</span>';
    } else {
      tile.setAttribute('aria-hidden', 'true');
      if (unit === '#') tile.innerHTML = '<svg><use href="#summon-rock"/></svg>';
    }
    board.append(tile);
  }
  for (const button of choices) button.querySelector('.summon-score').textContent = '';
  showChoice();
}

function showChoice(letter) {
  const move = letter && summon(cells, letter);
  const count = move?.landings.length ?? 0;
  // Keep the target buttons in place so keyboard focus survives each comparison.
  cells.forEach((cell, i) => {
    const tile = board.children[i];
    tile.classList.toggle('adjacent', !!move?.adjacent.includes(cell));
    if (enemies[cell.unit]) return;
    let unit = cell.unit;
    if (move) {
      if (unit === '@') unit = '.';
      if (move.bellator === cell) unit = '@';
      if (move.landings.includes(cell)) unit = '+';
    }
    if (tile.dataset.unit === unit) return;
    tile.dataset.unit = unit;
    if (unit !== '#') tile.innerHTML = portraits[unit] ? '<img alt="" src="' + portraits[unit] + '">' : '';
  });
  for (const button of challenge.querySelectorAll('[data-enemy]')) {
    const selected = button.dataset.enemy === letter;
    button.setAttribute('aria-pressed', selected);
    const score = button.querySelector('.summon-score');
    if (selected && score) score.textContent = count + ' / ' + round;
  }
  slots.forEach((img, i) => img.classList.toggle('landed', i < count));
  if (!move) {
    result.textContent = promptTitle;
    reason.textContent = promptBody;
    return;
  }
  result.textContent = count === round
    ? 'All ' + round + ' land!'
    : count + (count === 1 ? ' Inceptor lands' : ' Inceptors land');
  const target = letter === 'A' ? 'the Scarab Swarm' : enemies[letter].name;
  const space = 'Bellator takes one of the ' + move.open.length + ' open hexes beside ' + target + '. ';
  reason.textContent = space + (count === round
    ? 'All three Inceptors attack right away.'
    : 'Try another enemy for more summons.');
}

challenge.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.enemy) showChoice(button.dataset.enemy);
  if (button.id === 'summon-reset') startMap(index);
  if (button.id === 'summon-next') startMap((index + 1) % maps.length);
});
startMap(0);
