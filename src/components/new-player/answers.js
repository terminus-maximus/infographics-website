import data from './upgrades.json';
import art from './guide-art.json';

const icon = (id = 'arrow') => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const img = (key, alt = '') => '<img src="' + art[key] + '" alt="' + alt + '">';
const originSite = '';
const ext = (url, label, cls = 'link') =>
  '<a href="' +
  originSite +
  url +
  '" class="' +
  cls +
  '" target="_blank" rel="noopener">' +
  label +
  ' ' +
  icon('out') +
  '</a>';
const ask = (id, label, cls = 'link') =>
  '<button class="' + cls + '" data-answer="' + id + '">' + label + ' ' + icon() + '</button>';
const jump = (id, label, cls = 'btn primary') =>
  '<a class="' + cls + '" href="#' + id + '" data-jump>' + label + ' ' + icon() + '</a>';
const row = (key, title, body) =>
  '<div class="row">' + img(key) + '<p><strong>' + title + '</strong><br>' + body + '</p></div>';
const para = (body) => '<p>' + body + '</p>';
const path = '/campaigns/indomitus/',
  mirrorPath = '/campaigns/indomitus-mirror/';
// Only curated local guide strings and the versioned upgrade snapshot are used to render answer HTML.
/** @type {Record<string,{category:string,title:string,tags:string,content:string,actions:string,related:string[]}>} */
const answers = {};
function add(id, category, title, tags, content, actions, related = []) {
  answers[id] = { category, title, tags, content, actions, related };
}
add(
  'begin',
  'Start here',
  'What should I aim for this week?',
  'new account beginner tutorial roadmap progress first week 7 days what should I do first start free f2p',
  para(
    'Pick the next Indomitus battle you want to win. There’s no rush to finish the campaign by day seven.',
  ) +
    row(
      'Bella',
      '1. Give Bellator the first upgrades.',
      'His summons can take hits for your team. Keep Varro and Certus alive behind him.',
    ) +
    row(
      'upgArmC001',
      '2. Fix one problem at a time.',
      'If Certus keeps dying, try a safer hex. Still losing him? Look for an Armour upgrade like the Purity Seal.',
    ) +
    row(
      'Aleph',
      '3. Work toward Indomitus Mirror.',
      'Check which of the three required Necrons you’re missing. Look for their shards while you push the next chapter.',
    ),
  jump('upgrades', 'Find your next upgrade') +
    ext('/beginner-guide/#beginner-infographic', 'See the full infographic'),
  ['build', 'mirror', 'after'],
);
add(
  'build',
  'Your roster',
  'Who should I build first?',
  'roster team carry characters investment priority best tier list first legendary starter tigurius varro certus ultramarines',
  para(
    '<strong>Bellator first.</strong> You have to bring him into Indomitus, and his Inceptors give the enemy more targets. An Inceptor taking a hit for Certus can save your third medal.',
  ) +
    row(
      'Bella',
      'Bellator',
      'Raise his rank and his active ability, Death From Above. If your summons barely scratch the enemy, check the ability level.',
    ) +
    row(
      'Certus',
      'Certus',
      'Shoot from the back. A slightly better shot rarely pays for the medal you lose if he dies.',
    ) +
    row(
      'Tiggy',
      'Varro Tigurius',
      'Use Storm of Wrath on a group. Pick the target with other enemies beside it.',
    ) +
    para(
      'Need more shards? In Indomitus, try <strong>18 for Varro, 21 for Certus and 24 for Bellator</strong>. Each battle has a chance to drop that hero’s shard.',
    ),
  jump('upgrades', 'Pick a hero') + ext(path + '#required-heroes', 'See investment targets'),
  ['battle', 'rank', 'rarity'],
);
add(
  'energy',
  'Campaigns',
  'Where should I spend energy?',
  'farm farming campaign focus node materials stuck gear raids drops grind refresh',
  para(
    'Push new battles while you’re winning. When you hit a wall, spend energy on one upgrade that could change the result.',
  ) +
    row(
      'energy',
      'Winning comfortably?',
      'Keep going. You can come back for missed medals when you’re stronger.',
    ) +
    row(
      'upgArmC001',
      'Losing a hero?',
      'Try a safer position, then look for armour. A Purity Seal can drop again on Indomitus 19. The one you earned for a medal on 6 is a one-time reward.',
    ) +
    row(
      'standard',
      'Need more of the same item?',
      'Earn three medals on its battle to raid it. A raid spends energy and a raid ticket. Check the repeatable reward before you spend either.',
    ),
  jump('upgrades', 'Find a battle') + ext('/campaigns/', 'Compare campaigns'),
  ['medals', 'rank', 'money'],
);
add(
  'money',
  'Resources',
  'What’s worth my Blackstone?',
  'blackstone gems currencies pulls shop money buy store gold spending orders F2P cost refill 10x',
  para(
    'I’d save Blackstone for energy when you know exactly what you’ll farm. If you’re short on attempts instead of energy, check the battle limit before buying a refill.',
  ) +
    row(
      'energy',
      'Energy refills',
      'Use any free refill on offer first. Check the price each time. Stop when you’ve reached today’s goal.',
    ) +
    row(
      'scroll',
      'Requisition Orders',
      'Use the scrolls you earn. A standard 10x Requisition guarantees a character, which can be a duplicate. If you already own them, you get shards.',
    ) +
    row(
      'coin',
      'Coins',
      'Keep enough for abilities and upgrades on your campaign team. Buy an item with coins when you can name the hero who’ll use it.',
    ),
  ask('energy', 'Plan your energy', 'btn primary') +
    ext('/beginner-guide/#beginner-infographic', 'Beginner guide'),
  ['shards', 'events', 'guild'],
);
add(
  'mirror',
  'Unlocks',
  'How do I unlock Mirror?',
  'necron necrons aleph null makhotep imospekh shards farm campaign boss unlocks indomitus 15 30 45',
  para(
    'Unlock all three Necrons below. Each has a repeatable chance to drop shards in the original Indomitus campaign.',
  ) +
    row(
      'Makho',
      'Indomitus 15 · Makhotep',
      'Check his shard counter first. Skip this farm if you already have him and only need the unlock.',
    ) +
    row(
      'Imo',
      'Indomitus 30 · Imospekh',
      'Three medals on this battle let you raid for more chances at his shards.',
    ) +
    row(
      'Aleph',
      'Indomitus 45 · Aleph-Null',
      'Start here if the other two are unlocked. Aleph’s Scarabs are a good reason to invest in this team.',
    ) +
    para(
      'The Mirror campaign puts you on the Necron side. You can start with these three. A fourth or fifth Necron can wait.',
    ),
  ext(mirrorPath + '#required-heroes', 'Meet the Mirror team', 'btn primary') +
    ext(path + '#campaign-bosses', 'Beat the bosses'),
  ['shards', 'after', 'energy'],
);
add(
  'rank',
  'Progression',
  'Rank, level or rarity?',
  'stone iron bronze silver gold diamond xp levels books ability orbs star b1 s1 g1 d3 cap ascension promote badge gear',
  para(
    'Look at the symbol beside the requirement. You can level a hero with books and still be missing the upgrade they need.',
  ) +
    row(
      'rank6',
      'Rank · six upgrades',
      'Bronze I is a rank. Fill the six slots with upgrades to improve Health, Damage and Armour and move up a rank.',
    ) +
    row(
      'book',
      'XP level · experience and books',
      'XP means experience points. Level up when an upgrade or ability asks for a higher level. A book won’t fill an empty upgrade slot.',
    ) +
    row(
      'badges',
      'Ability level · badges and coins',
      'Spend the right alliance’s badges on individual abilities. Bellator’s active controls the strength of his Inceptors.',
    ) +
    row(
      'orb',
      'Rarity · shards and orbs',
      'Promotions add stars. Ascension raises rarity and opens higher limits. At Common, level 8 is the XP cap. More books can wait until you ascend.',
    ),
  jump('upgrades', 'Try the six slots') +
    ext('/campaigns/#recommended-investment-heading', 'See rank targets'),
  ['blocked', 'shards', 'terms'],
);
add(
  'battle',
  'Battle tips',
  'Why do I keep losing a hero?',
  'battle tips positioning combat damage high ground terrain strategy certus dying stuck thutmose 60 scarabs heal enemy dangerous hex',
  para(
    'Check which enemy reaches your weakest hero first. Change one move before you invest in a whole new team.',
  ) +
    row(
      'Certus',
      'Make them walk to you.',
      'Check enemy reach. Start Certus farther back. If a better firing position puts him in reach of three enemies, stay put.',
    ) +
    row(
      'Tiggy',
      'Take the high ground.',
      'Attack from a higher hex for a 50% damage bonus. Finish one damaged Necron before it can regenerate. Varro can hit several enemies if they stand together.',
    ) +
    row(
      'scarab',
      'Deal with Scarabs early.',
      'A swarm can multiply. Use an attack with several hits to finish the swarm, or call in Bellator’s Inceptors while they still have room to land.',
    ),
  jump('practice', 'Try Bellator’s summon') + ext(path + '#difficult-normal-stages', 'See tough battles'),
  ['medals', 'gear', 'active'],
);
add(
  'medals',
  'Campaigns',
  'Do I need three medals right now?',
  'three stars star 3 medals raid tickets lightning victory elite play manual repeat replay rewards',
  para(
    'Take the win and move on unless you need to raid that battle. Come back stronger for the third medal.',
  ) +
    row(
      'standard',
      'To earn three medals',
      'Finish with all your deployed heroes alive. Losing a summoned Inceptor is fine. Losing Certus costs you a medal.',
    ) +
    row(
      'energy',
      'To raid',
      'Once you have three medals, spend energy and a raid ticket to collect the repeatable rewards without playing the battle. You won’t earn character XP this way.',
    ) +
    row(
      'Bella',
      'To open Elite',
      'Collect all the medals in that campaign. If the only thing between you and Elite is one tricky map, check the opening moves in a replay.',
    ),
  ext(path + '#campaign-replays', 'Watch Indomitus replays', 'btn primary') +
    ext('/elite-campaigns/', 'Campaign Investments'),
  ['battle', 'energy', 'after'],
);
add(
  'gear',
  'Equipment',
  'What’s the difference between gear and upgrades?',
  'items armour armor weapon pauldron pistol salvage inventory gear forge crit equipment',
  para('You can move equipment between compatible heroes. An upgrade stays with the hero you give it to.') +
    row(
      'armour',
      'Equipment',
      'If Certus keeps dying, check whether another hero has a better defensive item he can equip. Move it over and try the battle again.',
    ) +
    row(
      'upgArmC001',
      'Upgrade',
      'A Purity Seal fills one of the six rank slots and adds Armour. You can’t take it back off for the next fight.',
    ) +
    para(
      'If an upgrade you already own is locked, check the hero’s XP level and rarity before you farm another copy.',
    ),
  jump('upgrades', 'Check an upgrade') + ext('/heroes/certus/#reference', 'Certus reference'),
  ['rank', 'battle'],
);
add(
  'shards',
  'Unlocks',
  'How do shards, stars and orbs work?',
  'character unlock promote ascend common rare orbs shard shards drop counters xenos imperial chaos duplicat necron',
  para(
    'A shard belongs to one character. Open the locked hero to see how many you need. After the unlock, more shards go toward promotions and ascension.',
  ) +
    row(
      'Aleph',
      'Example · 72 / 80 Aleph-Null shards',
      'You need eight more shards to unlock Aleph-Null. Eight battles might not be enough. Indomitus 45 has a chance to drop a shard each time.',
    ) +
    row(
      'star',
      'Promote for stars',
      'Spend that hero’s shards when the promotion is ready. The stars on the character are separate from campaign medals.',
    ) +
    row(
      'orb',
      'Ascend for rarity',
      'At the rarity boundary you’ll also need matching orbs. Check the alliance and rarity on the ascension screen. Event counters can use their own currency.',
    ),
  ask('mirror', 'Find the Necron battles', 'btn primary') + ext('/heroes/aleph-null/', 'Aleph-Null guide'),
  ['onslaught', 'rank', 'events'],
);
add(
  'active',
  'Abilities',
  'Which abilities get my badges?',
  'badges active passive skill xp coins imperial chaos xenos token bellator inceptors summon level ability',
  para(
    'Start with Bellator’s Death From Above if Indomitus is your focus. A stronger summon helps every time you use it.',
  ) +
    row(
      'active',
      'Active ability',
      'You choose when to use it. Upgrading Death From Above improves the Inceptors’ stats. The round and open hexes decide how many arrive.',
    ) +
    row(
      'badges',
      'Passive ability',
      'A passive works when its conditions are met. Read the trigger before spending badges. For Shock Assault, attack with Bellator beside an Inceptor that has a target in reach.',
    ) +
    row(
      'book',
      'If the next level is locked',
      'Check the hero’s XP level first. If that’s capped, look at ascension. Otherwise check the badge type, badge count and coins.',
    ),
  jump('practice', 'Try the summon') + ext('/heroes/bellator/#reference', 'Bellator’s abilities'),
  ['rank', 'onslaught'],
);
add(
  'after',
  'Beyond Indomitus',
  'I beat Indomitus. What next?',
  'week two 2 day 8 campaigns unlocked after progress victory elite mirror cadia saim hann octarius upgrade farm useful priority 75',
  para(
    'Open the upgrade screen for the character you’re working on. A battle that drops a missing item is a good reason to pick one campaign over another.',
  ) +
    row(
      'Aleph',
      'If you have the three Necrons',
      'Try Indomitus Mirror. Mirror battles often give you better chances at the same material. Compare the drop preview and energy cost.',
    ) +
    row(
      'standard',
      'If you’re missing one',
      'Farm their shards in Indomitus. Spend the rest of your energy pushing an open campaign, especially one with a material you need.',
    ) +
    row(
      'rank9',
      'If you have every medal',
      'Try the first Elite battles. Grab the drops you can reach, then switch campaigns when the next win would mean rebuilding the whole team.',
    ),
  ext('/campaigns/', 'Choose a campaign', 'btn primary') + ext('/elite-campaigns/', 'Campaign Investments'),
  ['locked', 'energy', 'medals'],
);
add(
  'onslaught',
  'Game modes',
  'Who should I honour in Onslaught?',
  'honor honour onslaught badges tokens alliance orbs shards rewards waves tyranids',
  para(
    'Pick a hero you’re using whose shards are hard to get elsewhere. A few shards that finish an important ascension can be worth more to you today.',
  ) +
    row(
      'waves',
      'Before the battle',
      'Check the alliance and reward preview. Bring the hero you plan to honour, then fight the waves of Tyranids.',
    ) +
    row(
      'badges',
      'After a win',
      'Choose an eligible hero for shards. Extra rewards can vary with progression. Check the preview before counting on a particular orb or badge.',
    ) +
    para(
      'Bellator already has a repeatable shard battle at Indomitus 24. Check that option before using your honour on him.',
    ),
  ask('shards', 'Understand ascension', 'btn primary') + ext('/heroes/', 'Find a hero'),
  ['active', 'mirror'],
);
add(
  'guild',
  'Game modes',
  'Should I join a guild already?',
  'guild credits shop raid boss team token damage low contribution beginner rewards',
  para(
    'Yes. Find an active guild that welcomes new players. Ask which boss they’re working on and bring a team you’ve already built.',
  ) +
    row(
      'guildboss',
      'Guild Raid',
      'Use a Guild Raid token to attack a boss alongside your guild. Start by keeping your strongest characters attacking for more turns. Ask which shards the guild shop offers for a campaign you’re trying to open.',
    ) +
    row(
      'standard',
      'Campaign raid',
      'This is the fast way to repeat a battle you’ve already beaten with three medals. It uses energy and a raid ticket. There’s no guild boss involved.',
    ) +
    para(
      'When you watch a Guild Raid replay, pick one thing to borrow, like where the team starts. You can learn that without owning all five characters.',
    ),
  ext('/guild-raid/', 'Guild Raid basics', 'btn primary') + ext('/replay-library/', 'Boss replays'),
  ['medals', 'modes'],
);
add(
  'modes',
  'Game modes',
  'Arena or Salvage Run?',
  'salvage run arena pvp tokens coins equipment gear ai opponents guild war challenges daily',
  para(
    'Each has its own tokens. Play the mode that gives you something you need, then use your campaign energy as usual.',
  ) +
    row(
      'treasureBeach',
      'Salvage Run',
      'Use it for coins and equipment. If your next ability is waiting on coins, this is a good stop.',
    ) +
    row(
      'pvp',
      'Arena',
      'You face another player’s team controlled by the game. Check enemy reach before moving forward and play for the next chest.',
    ) +
    row(
      'waves',
      'Onslaught',
      'Fight waves for badges and a chance to earn shards for a hero you bring. Pick that hero before you start.',
    ),
  jump('daily', 'See the daily plan') + ext('/beginner-guide/#beginner-infographic', 'Game mode overview'),
  ['guild', 'ta', 'events'],
);
add(
  'events',
  'Events',
  'Which events are worth my time?',
  'CE HRE LRE event hero legendary release time shards tokens campaign path track roster locked rewards',
  para(
    'Start with a reward your current team can reach. Read the mission before you use your energy. A normal campaign run can sometimes count toward it too.',
  ) +
    row(
      'standard',
      'Campaign Event (CE)',
      'Check which faction you’ll play as before choosing. The path stays locked for this appearance. ' +
        ext('/campaign-event/#guides', 'Compare available teams'),
    ) +
    row(
      'scroll',
      'Hero Release Event (HRE)',
      'Read the event missions and look for overlap with your normal battles. Check the event’s own shard counter. ' +
        ext('/hre/#missions', 'See mission guidance'),
    ) +
    row(
      'rank9',
      'Legendary Release Event (LRE)',
      'Try tracks that fit your roster. Some battles have very specific restrictions. Take the points you can get before building a new team for one condition. ' +
        ext('/lre/', 'See event guides'),
    ),
  jump('daily', 'Back to your plan'),
  ['shards', 'after'],
);
add(
  'terms',
  'Glossary',
  'What do B1, S1 and G1 mean?',
  'abbreviations jargon glossary B1 B2 B3 S1 S2 S3 G1 G2 G3 D1 D2 D3 XP BS F2P GR medals rank iron stone rarity',
  para(
    'The letter names the rank and the number tells you which step. A guide recommending B1 wants Bronze I. It says nothing about that hero’s XP level.',
  ) +
    row(
      'rank3',
      'Iron I · purple ribbon',
      'Look for a purple ribbon and green-edged shield. Silver I has a gold ribbon and three silver feathers on each side.',
    ) +
    row(
      'rank6',
      'B1 · Bronze I',
      'B2 is Bronze II. B3 is Bronze III. Those three come after the Iron ranks.',
    ) +
    row(
      'rank9',
      'S1 · Silver I',
      'Silver I comes after Bronze III. Check whether the rank you’re reading is a recommendation or just what somebody used in a replay.',
    ) +
    row('gold', 'G1 · Gold I', 'Gold follows Silver. D3 is Diamond III. These are longer-term goals.') +
    para(
      '<strong>XP</strong> means experience points. <strong>BS</strong> is Blackstone. <strong>F2P</strong> means free to play. <strong>GR</strong> is Guild Raid.',
    ),
  ask('rank', 'Read the character screen', 'btn primary') +
    ext('/campaigns/#recommended-investment-heading', 'Compare ranks'),
  ['events', 'guild'],
);
add(
  'rarity',
  'Your roster',
  'Should I drop a Common hero for a Legendary?',
  'uncommon rarity tier strongest powerful new pull requisition replacement legendary common hero score',
  para(
    'Keep the hero your campaign needs. Pulling a Legendary won’t free up a required slot, and the new hero may belong to a different faction.',
  ) +
    row(
      'Bella',
      'Bellator starts at Common',
      'His summons still give you extra attacks and bodies on the board. He earns his place in Indomitus before you spend a single orb.',
    ) +
    row(
      'rank6',
      'Compare the investment',
      'Look at the rank and ability levels on both heroes. If the new one can join the battle, try them in an open slot before you spend a week building them.',
    ) +
    para(
      'A high Guild Raid score tells you how a hero performs against bosses. It won’t tell you who keeps Certus alive on your next campaign map.',
    ),
  ext('/heroes/', 'How hero scores work', 'btn primary') + ask('build', 'First campaign team'),
  ['rank', 'gear'],
);
add(
  'ta',
  'Game modes',
  'Why is Tournament Arena so much harder?',
  'TA arena pvp live shiny cap common draft competitive opponent tournament',
  para(
    'In regular Arena the game controls the other team. In Tournament Arena (TA) another player can spot the same exposed hero you can.',
  ) +
    row(
      'pvp',
      'Read this event’s rules first',
      'Check the objective and the rarity cap for this format. A cap limits how strong a hero can be. It can’t give you the other player’s team or their opening move.',
    ) +
    row(
      'Certus',
      'Make the first turn count',
      'Check how far their quickest attacker can move and hit. If only one of your heroes can reach a contested hex, ask who can protect them next turn. Skip a fight if playing it would spoil your evening.',
    ),
  ask('battle', 'Learn the basics', 'btn primary'),
  ['modes', 'active'],
);
add(
  'blocked',
  'Progression',
  'Why can’t I apply an upgrade?',
  'red lock greyed out blocked missing item craft recipe xp rarity stuck ascension max level where to find',
  para('Open the hero and tap the empty slot. Look at the first requirement you haven’t met.') +
    row(
      'upgHpC001',
      'An item is missing',
      'Tap the item to see which battles drop it. If the upgrade is crafted, follow the missing ingredient instead. A medal reward you already claimed won’t drop again.',
    ) +
    row(
      'book',
      'A level is missing',
      'Use an XP book or play manually with that character. If the hero has reached the rarity cap, check the shards and orbs for ascension first.',
    ) +
    row(
      'coin',
      'You have the pieces but can’t apply them',
      'Check the coin cost and whether you need to craft the finished upgrade. Check all six slots before trying to move to the next rank.',
    ),
  jump('upgrades', 'Find the missing piece'),
  ['locked', 'shards', 'rank'],
);
const campaignLabels = ['Indomitus', 'Fall of Cadia', 'Octarius', 'Saim-Hann'];
function teamRow(key) {
  const [name, url] = locationInfo([key, '']);
  return (
    '<div class="teamrow">' +
    ext(url + '#required-heroes', name.trim()) +
    '<p>' +
    data.teams[key].join(' · ') +
    '</p></div>'
  );
}
add(
  'locked',
  'Campaigns',
  'Who unlocks each campaign?',
  'missing hero locked unlock campaign required ' +
    campaignLabels.join(' ') +
    ' ' +
    Object.values(data.teams).flat().join(' '),
  para(
    'Indomitus is your starting campaign. For each of the other seven, check which of the three heroes you’re missing. Open that hero’s shard counter in game to see available sources.',
  ) + Object.keys(data.teams).map(teamRow).join(''),
  ext('/campaigns/', 'Compare the eight teams', 'btn primary'),
  ['mirror', 'shards', 'after'],
);
function locationInfo([key, num]) {
  const name = campaignLabels[Number(key.slice(-1)) - 1] + (key.startsWith('mirror') ? ' Mirror' : '');
  return [name + ' ' + num, '/campaigns/' + name.toLowerCase().replaceAll(' ', '-') + '/'];
}

export { data, art, icon, img, ext, ask, jump, row, para, path, mirrorPath, answers, locationInfo };
