(() => {
  'use strict';
  const root = document.querySelector('.horde-content');
  const $ = (s) => root.querySelector(s);
  const all = (s, parent = root) => Array.from(parent.querySelectorAll(s));
  const { details, primary } = JSON.parse($('#event-data').textContent);
  const search = $('#name-search'),
    role = $('#role-filter'),
    diff = $('#diff'),
    sheet = $('#sheet');
  const tabs = all('[data-view]'),
    charts = all('[data-chart]');
  const norm = (s) =>
    s
      .normalize('NFD')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  const params = new URLSearchParams(location.search);
  let view = charts.find((c) => c.dataset.chart === params.get('view'))?.dataset.chart || primary;
  let chosen = '';
  search.value = (params.get('q') || '').slice(0, 70);
  role.value = Array.from(role.options).find((o) => o.value === params.get('role'))?.value || '';
  if (diff) diff.checked = params.get('diff') === '1';
  function write() {
    const p = new URLSearchParams();
    if (view !== primary) p.set('view', view);
    if (role.value) p.set('role', role.value);
    if (search.value.trim()) p.set('q', search.value.trim());
    if (view === 'compare' && diff?.checked) p.set('diff', '1');
    if (chosen) p.set('hero', chosen);
    const target = location.pathname + (p.size ? '?' + p : '');
    if (location.pathname + location.search !== target)
      try {
        history.replaceState(null, '', target);
      } catch {}
  }
  function render() {
    const q = norm(search.value),
      split = view === 'compare' && diff?.checked;
    const active = !!(search.value || role.value || split);
    function accepts(slug) {
      const h = details[slug];
      return (!role.value || role.value === h.role) && (!q || h.aliases.some((s) => norm(s).includes(q)));
    }
    for (const tab of tabs) {
      if (tab.dataset.view === view) tab.setAttribute('aria-current', 'true');
      else tab.removeAttribute('aria-current');
    }
    let count = 0;
    for (const chart of charts) {
      chart.hidden = chart.dataset.chart !== view;
      if (chart.hidden) continue;
      for (const band of all('[data-band]', chart)) {
        let size = 0;
        for (const button of all('[data-person]', band)) {
          button.hidden = !accepts(button.dataset.person);
          if (!button.hidden) size++;
        }
        band.hidden = !size;
        band.querySelector('small').textContent = String(size);
        band.querySelector('.tiles').dataset.count = String(size);
        count += size;
      }
      for (const row of all('[data-row]', chart)) {
        row.hidden = !accepts(row.dataset.row) || !!(split && row.dataset.split !== 'true');
        if (!row.hidden) count++;
      }
      const table = chart.querySelector('.compare');
      if (table) table.hidden = !count;
      const machines = chart.querySelector('.machines');
      if (machines) machines.hidden = active;
    }
    $('#empty-event').hidden = !!count;
    $('#clear-people').hidden = !active;
    $('#match-total').textContent = count + ' matching ' + (count === 1 ? 'hero' : 'heroes');
    write();
  }
  function reset() {
    search.value = '';
    role.value = '';
    if (diff) diff.checked = false;
    render();
    search.focus();
  }
  function show(slug) {
    const bio = all('[data-bio]').find((t) => t.dataset.bio === slug);
    if (!bio) return;
    chosen = slug;
    $('#person-content').replaceChildren(bio.content.cloneNode(true));
    if (!sheet.open) sheet.showModal();
    sheet.scrollTop = 0;
    write();
  }
  for (const tab of tabs)
    tab.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      view = tab.dataset.view;
      render();
    });
  search.addEventListener('input', render);
  role.addEventListener('change', render);
  diff?.addEventListener('change', render);
  for (const id of ['#clear-people', '#reset-people']) $(id).addEventListener('click', reset);
  root.addEventListener('click', (e) => {
    const pick = e.target.closest('[data-person]');
    if (pick) show(pick.dataset.person);
  });
  $('.dismiss').addEventListener('click', () => sheet.close());
  sheet.addEventListener('close', () => {
    const last = chosen;
    chosen = '';
    write();
    if (document.activeElement === document.body)
      all('[data-person]')
        .find((b) => b.dataset.person === last && b.getClientRects().length)
        ?.focus({ preventScroll: true });
  });
  sheet.addEventListener('click', (e) => {
    if (e.target !== sheet) return;
    const rect = sheet.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
      sheet.close();
  });
  render();
  if (params.has('hero')) show(params.get('hero'));
})();
