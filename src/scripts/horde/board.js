(() => {
  'use strict';
  const root = document.querySelector('main.tm-horde');
  const $ = (s) => root.querySelector(s);
  const all = (s) => Array.from(root.querySelectorAll(s));
  const { heroes, examples, levels, initialMode, scoringUrl } = JSON.parse($('#data').textContent);
  const modeNames = { survival: 'Survival', lre: 'LRE', onslaught: 'Onslaught', horde: 'Horde' };
  const eventHref = '/news/machine-spirit-resurgent/';
  const phone = matchMedia('(max-width: 920px)');
  const normalize = (s) =>
    String(s)
      .normalize('NFD')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  const people = new Map(heroes.map((h) => [h.slug, h]));
  const matches = (h, q) =>
    [h.name, h.slug, h.faction, ...h.aliases].some((label) => normalize(label).includes(q));
  const escape = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  const badge = (h) =>
    h.status === 'provisional'
      ? '<i title="Provisional">?</i>'
      : h.status === 'provisional_preview'
        ? '<i title="Preview estimate">P</i>'
        : '';
  const mode = initialMode;
  const roleSelect = $('#role');
  const roleButtons = all('[data-role]');
  const roles = roleSelect
    ? Array.from(roleSelect.options, (option) => option.value)
    : roleButtons.map((b) => b.dataset.role);
  let alliance = 'All',
    role = 'All',
    selected = '',
    filtered = [],
    sort = initialMode,
    ascending = false;
  const nice = (s) => escape(s).replaceAll("'", '’');
  const face = (h, size = 68) =>
    '<img src="' + h.face + '" width="' + size + '" height="' + size + '" alt="">';
  const grade = (h) => h[mode] || '–';
  const valueOf = (h, k) => (k === 'horde' ? h.horde : h.scores?.[k]);
  const score = (h, k) => valueOf(h, k)?.toFixed(1) || '–';
  const unitLink = (h) => '/heroes/' + h.slug + '/';
  const statusCopy = (h) =>
    h.status === 'provisional' ? 'Provisional' : h.status === 'provisional_preview' ? 'Preview estimate' : '';
  const gradeTag = (g) => '<span class="letter" data-tier="' + g + '">' + g + '</span>';
  if (mode === 'survival') {
    $('#bands').innerHTML = levels
      .slice(0, 4)
      .map(([g, label, n]) => '<div>' + gradeTag(g) + '<span>' + label + '</span><b>' + n + '</b></div>')
      .join('');
  }
  function info(h) {
    const isSurvival = mode === 'survival';
    const evidence = isSurvival ? h.sBasis : h.oBasis;
    const p = isSurvival ? null : h.placement;
    const head =
      '<div class="who">' +
      face(h, 78) +
      '<div><small>' +
      escape(h.alliance) +
      ' · ' +
      escape(h.faction) +
      '</small><h2>' +
      nice(h.name) +
      '</h2></div></div>';
    const foot =
      (isSurvival
        ? '<a class="find-events" href="/horde/survival/?q=' +
          encodeURIComponent(h.slug) +
          '">Find in Survival events →</a>'
        : '<a class="find-events matchup-link" href="' +
          scoringUrl +
          '#a3/' +
          encodeURIComponent(h.slug) +
          '">Test ' +
          nice(h.short) +
          ' against the three enemies →</a>') +
      '<a class="full" href="' +
      unitLink(h) +
      '">Open Hero Guide <span>→</span></a>';
    if (isSurvival ? !h.scores : !p)
      return (
        head +
        '<div class="advice"><h3>Pending</h3><p>We haven’t rated this hero in the three modes yet. You can still check their abilities in the Hero Guide.</p>' +
        foot +
        '</div>'
      );
    const context =
      isSurvival && h.event
        ? '<div class="event"><div class="event-label"><span>Machine Spirit Resurgent</span><strong>' +
          (h.event.tier === 'Featured' ? 'Featured' : h.event.tier + ' tier') +
          '</strong></div><p>' +
          escape(h.event.note) +
          '</p><a href="' +
          eventHref +
          (h.event.tier === 'Featured' ? '#featured-hero' : '#pick-' + h.slug) +
          '">See the event guide →</a></div>'
        : '';
    const numbers =
      '<div class="numbers"><h3>December Hero Guide scores</h3><div class="metrics">' +
      Object.keys(modeNames)
        .map(
          (k) =>
            '<div class="' +
            (mode === k ? 'current' : '') +
            '"><span>' +
            modeNames[k] +
            '</span><b>' +
            score(h, k) +
            '</b></div>',
        )
        .join('') +
      '</div></div>';
    const update =
      !isSurvival && h.followup
        ? '<p class="check"><b>January review</b> · ' +
          escape(h.followup.note) +
          '</p>' +
          '<a href="' +
          escape(h.followup.link) +
          '">Separate player report · ' +
          escape(h.followup.date) +
          ' ↗</a>'
        : '';
    const sources =
      !isSurvival || !evidence
        ? ''
        : '<details class="refs"><summary>Original score · ' +
          escape(evidence.label) +
          '</summary><p>' +
          escape(
            {
              'Kit inference':
                'This mode rating comes from the hero’s abilities or a similar role in another mode.',
              'Guide or discussion':
                'These guides and discussions informed the original review. The ratings are our own.',
              'Preview estimate':
                'This is the November preview projection. It still needs a review of live play.',
              'Player reports':
                'These players discussed Onslaught teams. Their examples depend on investment and teammates.',
              'Older reports':
                'The examples cited for this score predate the 2026 Onslaught changes. Treat the team ideas as historical.',
              'Broader discussion':
                'The discussion covers several wave modes together. The Survival rating also relies on the hero’s abilities.',
              'Community discussion':
                'The original review drew on player discussion in the official Tacticus Discord.',
              'Event guide + review':
                'The December event guide informed a later review of the general Survival score.',
              'Source to check':
                'The original discussion needs a closer check. Treat this recommendation as a kit estimate.',
              'Editorial call':
                'An editorial review in December changed the original assessment for this mode.',
            }[evidence.label],
          ) +
          '</p>' +
          evidence.links
            .map((l) => '<a href="' + escape(l.href) + '">' + escape(l.title) + ' ↗</a>')
            .join('') +
          update +
          '</details>';
    return (
      head +
      '<div class="advice"><div class="role">' +
      gradeTag(grade(h)) +
      '<b>' +
      modeNames[mode] +
      '</b><span>·</span>' +
      escape(h.role) +
      '</div>' +
      (p
        ? '<a class="preview-rating" href="/horde/?hero=' +
          encodeURIComponent(h.slug) +
          '#scores">Onslaught score · ' +
          h.previewRating.toFixed(3) +
          ' / 10 <small>January Horde preview →</small></a>' +
          '<a class="role-score" href="' +
          scoringUrl +
          '#' +
          p.tab +
          '/' +
          encodeURIComponent(h.slug) +
          '">Role rank #' +
          p.roleRank +
          ' of ' +
          p.roleCount +
          ' · ' +
          p.roleScore.toFixed(3) +
          ' / 10 →</a>'
        : '') +
      '<p>' +
      escape(isSurvival ? h.sText : h.oText) +
      '</p>' +
      (isSurvival && h.relics.length
        ? '<p class="relic">Relic considered · ' + nice(h.relics.join(', ')) + '</p>'
        : '') +
      (isSurvival && statusCopy(h)
        ? '<p class="caution">' + statusCopy(h) + ' · original Horde rating</p>'
        : '') +
      (isSurvival ? numbers + '<button class="other-mode" data-other>See Onslaught verdict →</button>' : '') +
      context +
      (isSurvival ? sources : '') +
      foot +
      '</div>'
    );
  }
  function writeState() {
    const params = new URLSearchParams();
    if (alliance !== 'All') params.set('alliance', alliance);
    if (role !== 'All') params.set('role', role);
    if ($('#search').value.trim()) params.set('q', $('#search').value.trim());
    if (selected && (!phone.matches || $('#sheet').open)) params.set('hero', selected);
    const fragment = params.size ? '#' + params : '';
    if (location.hash === fragment) return;
    try {
      history.replaceState(null, '', location.pathname + location.search + fragment);
    } catch {
      /* A local file viewer may sandbox history. */
    }
  }
  function inspect(slug, show = true) {
    selected = slug;
    const h = people.get(slug);
    for (const btn of all('[data-hero]')) {
      btn.setAttribute('aria-pressed', String(btn.dataset.hero === slug && (!phone.matches || show)));
    }
    $('#inspect').innerHTML = h && !phone.matches ? info(h) : '';
    $('#inspect').scrollTop = 0;
    if (phone.matches && show && h) {
      $('#sheet-info').innerHTML = info(h);
      if (!$('#sheet').open) $('#sheet').showModal();
      $('#sheet').scrollTop = 0;
    }
    writeState();
  }
  function showExample(visible) {
    const sample = examples[alliance],
      section = $('#example');
    section.hidden = !sample || !visible;
    if (section.hidden) {
      section.open = false;
      return;
    }
    const members = sample.slugs.map((slug) => people.get(slug));
    $('#example-title').textContent = 'Example ' + alliance + ' team';
    $('.mini').innerHTML = members.map((h) => face(h, 28)).join('') + '<b>+ 1</b>';
    $('#example-copy').innerHTML =
      '<div class="four">' +
      members
        .map((h) => '<button data-example="' + h.slug + '">' + face(h, 48) + nice(h.short) + '</button>')
        .join('') +
      '<span><b>+ 1</b>Honour pick</span></div><div><p>' +
      escape(sample.note) +
      '</p>' +
      '<a href="' +
      escape(sample.link) +
      '">Player example · ' +
      escape(sample.date) +
      ' ↗</a></div>';
  }
  function render() {
    const q = normalize($('#search').value);
    if (roleSelect) roleSelect.value = role;
    for (const b of roleButtons) b.setAttribute('aria-pressed', String(b.dataset.role === role));
    const survival = mode === 'survival';
    for (const b of all('[data-track]')) b.setAttribute('aria-pressed', String(b.dataset.track === alliance));
    showExample(!survival && !q && role === 'All');
    filtered = heroes.filter(
      (h) =>
        (alliance === 'All' || h.alliance === alliance) &&
        (role === 'All' || h.role === role) &&
        (!q || matches(h, q)),
    );
    const pending = filtered.filter((h) => !h[mode]).length;
    const rated = filtered.length - pending;
    $('#result').textContent = filtered.length
      ? rated + ' rated' + (pending ? ' · ' + pending + ' pending' : '')
      : 'No matching heroes';
    $('#reset').hidden = !$('#search').value && alliance === 'All' && role === 'All';
    $('#roster').classList.toggle('empty', !filtered.length);
    const visible = new Set(filtered.map((h) => h.slug));
    let first = '';
    for (const lane of all('#board .lane')) {
      let count = 0;
      for (const tile of lane.querySelectorAll('[data-hero]')) {
        tile.hidden = !visible.has(tile.dataset.hero);
        if (tile.hidden) continue;
        if (!first) first = tile.dataset.hero;
        count++;
      }
      lane.hidden = !count;
      lane.querySelector('small').textContent = String(count);
      lane.querySelector('.tiles').dataset.count = String(count);
    }
    $('#no-heroes').hidden = !!filtered.length;
    inspect(visible.has(selected) ? selected : first, false);
  }
  function orderScores() {
    const sign = ascending ? 1 : -1;
    const items = [...filtered].sort((a, b) => {
      const byName = normalize(a.short).localeCompare(normalize(b.short), 'en');
      if (sort === 'name') return sign * byName;
      if (a.scores && !b.scores) return -1;
      if (!a.scores && b.scores) return 1;
      if (a.scores && b.scores && valueOf(a, sort) !== valueOf(b, sort))
        return sign * (valueOf(a, sort) - valueOf(b, sort));
      return byName;
    });
    const pending = items.filter((h) => !h.scores).length;
    $('#score-info').textContent = items.length
      ? items.length -
        pending +
        ' rated' +
        (pending ? ' · ' + pending + ' pending (–)' : '') +
        '. December scores out of 10. Select a heading to sort or a name for notes.'
      : 'Clear filters on the board to compare all heroes.';
    for (const btn of all('[data-sort]')) {
      const active = btn.dataset.sort === sort;
      btn.closest('th').setAttribute('aria-sort', active ? (ascending ? 'ascending' : 'descending') : 'none');
    }
    $('#original tbody').innerHTML = items
      .map(
        (h) =>
          '<tr><th scope="row"><button data-pick="' +
          h.slug +
          '">' +
          face(h, 32) +
          '<span>' +
          nice(h.short) +
          '</span>' +
          badge(h) +
          '</button></th>' +
          Object.keys(modeNames)
            .map((k) => '<td class="' + (k === sort ? 'active' : '') + '">' + score(h, k) + '</td>')
            .join('') +
          '</tr>',
      )
      .join('');
    $('.scrolltable').scrollTop = 0;
  }
  function clearAll() {
    alliance = 'All';
    role = 'All';
    $('#search').value = '';
    selected = '';
    render();
    $('#search').focus();
  }
  function readState() {
    const params = new URLSearchParams(location.hash.slice(1));
    alliance =
      all('[data-track]').find((b) => b.dataset.track === params.get('alliance'))?.dataset.track || 'All';
    role = roles.find((value) => value === params.get('role')) || 'All';
    $('#search').value = (params.get('q') || '').slice(0, 70);
    const linked = people.has(params.get('hero')) ? params.get('hero') : '';
    selected = linked;
    render();
    if (phone.matches && linked && linked === selected) reveal(linked);
    else if ($('#sheet').open) $('#sheet').close();
  }
  function reveal(slug) {
    const btn = all('[data-hero]').find((b) => b.dataset.hero === slug);
    if (!btn) return;
    btn.focus({ preventScroll: true });
    btn.scrollIntoView({ block: 'center' });
    inspect(slug);
  }
  $('#search').addEventListener('input', render);
  roleSelect?.addEventListener('change', () => {
    role = roleSelect.value;
    render();
  });
  for (const b of roleButtons)
    b.onclick = () => {
      role = b.dataset.role;
      render();
    };
  $('#reset').addEventListener('click', clearAll);
  for (const panel of [$('#inspect'), $('#sheet-info')])
    panel.addEventListener('click', (e) => {
      if (!e.target.closest('[data-other]')) return;
      const target = mode === 'survival' ? '/horde/onslaught/' : '/horde/survival/tiers/';
      location.assign(target + location.hash);
    });
  $('#sheet').addEventListener('close', () => {
    if (!phone.matches) return;
    all('[data-hero][aria-pressed=true]').forEach((btn) => btn.setAttribute('aria-pressed', 'false'));
    const tile = all('[data-hero]').find((b) => b.dataset.hero === selected);
    if (tile) tile.focus({ preventScroll: true });
    writeState();
  });
  for (const b of all('[data-track]'))
    b.onclick = () => {
      alliance = b.dataset.track;
      render();
    };
  $('#example-copy').onclick = (e) => {
    const pick = e.target.closest('[data-example]');
    if (pick) reveal(pick.dataset.example);
  };
  $('#board').onclick = (e) => {
    if (e.target.closest('[data-clear]')) return clearAll();
    const b = e.target.closest('[data-hero]');
    if (b) inspect(b.dataset.hero);
  };
  for (const b of all('[data-show]'))
    b.onclick = () => {
      const dialog = document.getElementById(b.dataset.show);
      if (dialog.id === 'scores') {
        sort = mode;
        ascending = false;
        orderScores();
      }
      dialog.showModal();
      dialog.scrollTop = 0;
    };
  for (const b of all('[data-sort]'))
    b.onclick = () => {
      ascending = sort === b.dataset.sort ? !ascending : b.dataset.sort === 'name';
      sort = b.dataset.sort;
      orderScores();
    };
  $('#original tbody').onclick = (e) => {
    const b = e.target.closest('[data-pick]');
    if (b) {
      $('#scores').close();
      reveal(b.dataset.pick);
    }
  };
  for (const dialog of all('.horde-content dialog')) {
    dialog.querySelector('.dismiss').onclick = () => dialog.close();
    dialog.addEventListener('click', (e) => {
      if (e.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
        dialog.close();
    });
  }
  phone.addEventListener('change', () => {
    if ($('#sheet').open) $('#sheet').close();
    inspect(selected, false);
  });
  function loadPage() {
    const compare = new URLSearchParams(location.hash.slice(1)).get('compare') === '1';
    readState();
    if (compare) {
      orderScores();
      $('#scores').showModal();
    }
  }
  window.addEventListener('hashchange', () => {
    if (!['#board', '#main', '#tm-content'].includes(location.hash)) loadPage();
  });
  loadPage();
})();
