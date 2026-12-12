const menu = document.querySelector<HTMLDetailsElement>('.tm-menu');
const finder = document.querySelector<HTMLDialogElement>('.tm-finder');
const openSearch = document.querySelector<HTMLButtonElement>('[data-open-search]');
if (menu && finder && openSearch) {
  const field = finder.querySelector('input')!;
  const results = finder.querySelector<HTMLElement>('.tm-results')!;
  const status = finder.querySelector<HTMLElement>('.tm-search-status')!;
  type Entry = [string, string, string];
  let entries: Entry[] = [];
  const plain = (s: string) =>
    s
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '');
  function render() {
    if (!entries.length) return;
    const q = plain(field.value);
    const rows = entries.filter(
      ([name, path, tags]) => !q || plain(name + ' ' + path + ' ' + tags).includes(q),
    );
    if (q) rows.sort((a, b) => Number(plain(b[0]).startsWith(q)) - Number(plain(a[0]).startsWith(q)));
    status.textContent = !rows.length
      ? 'No matches. Try another name.'
      : q
        ? rows.length + ' matching ' + (rows.length === 1 ? 'page' : 'pages')
        : 'Browse guides';
    results.replaceChildren();
    for (const [name, path] of rows) {
      const link = document.createElement('a');
      link.textContent = name;
      link.href = path;
      link.dataset.ga4NavSection = 'search';
      const arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '→';
      link.append(arrow);
      results.append(link);
    }
    results.scrollTop = 0;
  }
  async function show() {
    if (!menu || !finder) return;
    menu.open = false;
    field.value = '';
    finder.showModal();
    field.focus();
    if (!entries.length) {
      status.textContent = 'Loading guides…';
      try {
        const response = await fetch('/guide-index.json');
        if (!response.ok) throw Error('Index unavailable');
        entries = await response.json();
      } catch {
        status.textContent = 'Search is unavailable. Close this window and use the menu to browse guides.';
        return;
      }
    }
    render();
  }
  field.oninput = render;
  field.onkeydown = (e) => {
    if (e.key === 'Enter' && !e.isComposing) results.querySelector('a')?.click();
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      results.querySelector('a')?.focus();
    }
  };
  openSearch.hidden = !finder.showModal;
  openSearch.onclick = show;
  finder.querySelector<HTMLButtonElement>('[data-close]')!.onclick = () => finder.close();
  finder.onclick = (e) => {
    const r = finder.getBoundingClientRect();
    if (
      e.target === finder &&
      (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
    )
      finder.close();
  };
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
    if (
      e.key === '/' &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      !e.defaultPrevented &&
      !document.querySelector('dialog[open]') &&
      e.target instanceof Element &&
      !e.target.closest('input,textarea,select,[contenteditable]')
    ) {
      e.preventDefault();
      show();
    }
  });
  document.addEventListener('click', (e) => {
    if (e.target instanceof Element && (!menu.contains(e.target) || e.target.closest('a'))) menu.open = false;
  });
  menu.addEventListener('focusout', () => {
    requestAnimationFrame(() => {
      if (!menu.contains(document.activeElement)) menu.open = false;
    });
  });
}
export {};
