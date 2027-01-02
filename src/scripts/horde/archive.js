(() => {
  'use strict';
  const root = document.querySelector('.horde-content');
  const $ = (s) => root.querySelector(s);
  const guides = JSON.parse($('#archive-data').textContent);
  const input = $('#lookup'),
    year = $('#year'),
    clear = $('#clear-archive'),
    items = Array.from(root.querySelectorAll('[data-archive]'));
  const norm = (s) =>
    String(s)
      .normalize('NFD')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  const node = (tag, text, cls = '') => {
    const x = document.createElement(tag);
    x.className = cls;
    x.textContent = text;
    return x;
  };
  const match = (h, slug, q) => [h.name, slug, ...h.alias].some((s) => norm(s).includes(q));
  const url = new URL(location.href);
  input.value = (url.searchParams.get('q') || '').slice(0, 70);
  year.value = Array.from(year.options).some((o) => o.value === url.searchParams.get('year'))
    ? url.searchParams.get('year')
    : '';
  function draw() {
    const query = input.value.trim(),
      q = norm(query);
    let count = 0;
    guides.forEach((guide, i) => {
      const card = items[i],
        field = card.querySelector('.hits'),
        link = card.querySelector('.event-link');
      const label = guide.text.some((x) => norm(x).includes(q));
      let related = q ? Object.entries(guide.items).filter(([slug, h]) => match(h, slug, q)) : [];
      const exact = related.filter(([slug, h]) => [slug, h.name].some((x) => norm(x) === q));
      if (exact.length) related = exact;
      const show = (!year.value || guide.year === year.value) && (label || related.length);
      card.hidden = !show;
      if (!show) return;
      count++;
      const filtered = !!q && related.length > 0 && (!label || exact.length > 0);
      field.replaceChildren();
      field.hidden = !filtered;
      card.querySelector('.top-row').hidden = filtered;
      const note = card.querySelector('.directory-copy');
      if (note) note.hidden = !!q;
      const path = link.getAttribute('href').split('?')[0];
      const pick = filtered && related.length === 1 ? related[0][0] : '';
      const target = path + (pick ? '?hero=' + encodeURIComponent(pick) : '');
      link.setAttribute('href', target);
      card
        .querySelector('.compare-link')
        ?.setAttribute('href', path + '?view=compare' + (pick ? '&hero=' + encodeURIComponent(pick) : ''));
      if (!filtered) return;
      for (const [slug, h] of related.slice(0, 3)) {
        const row = node('div', '', 'result-row'),
          im = document.createElement('img');
        im.src = h.portrait;
        im.alt = '';
        im.width = 36;
        im.height = 36;
        const label = node('span', '');
        label.append(node('strong', h.name));
        if (slug === guide.feature) label.append(node('span', 'Featured hero'));
        const votes = h.results.filter((r) => slug !== guide.feature || r.author !== 'Terminus Maximus');
        for (const r of votes)
          label.append(
            node(
              'span',
              (guide.event === 'actus' ? r.author + ' · ' : '') +
                r.label +
                ('SABC'.includes(r.label) ? ' tier' : ''),
            ),
          );
        row.append(im, label);
        field.append(row);
      }
      if (related.length > 3) field.append(node('small', '+' + (related.length - 3) + ' more'));
    });
    $('#event-count').textContent =
      count + ' event' + (count === 1 ? '' : 's') + (count > 1 ? ' · Newest first' : '');
    clear.hidden = !query && !year.value;
    $('#no-events').hidden = !!count;
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (year.value) params.set('year', year.value);
    const address = location.pathname + (params.size ? '?' + params : '');
    if (location.pathname + location.search !== address)
      try {
        history.replaceState(null, '', address);
      } catch {}
  }
  function reset() {
    input.value = '';
    year.value = '';
    draw();
    input.focus();
  }
  input.addEventListener('input', draw);
  year.addEventListener('change', draw);
  clear.onclick = reset;
  $('#show-all').onclick = reset;
  window.addEventListener('pageshow', draw);
  draw();
})();
