// Homepage-only instrumentation. All identifiers are page-scoped or public content IDs.
const installed = new WeakSet();
export function installHomepageMeasurement(root, win = window, doc = document) {
  if (!root || installed.has(root)) return;
  installed.add(root);
  const features = [...root.querySelectorAll('[data-home-feature]')];
  // A directory tile has its own exposure. It never occupies a promotional slot.
  const firstWeek = root.querySelector('[data-home-directory="first_week"]');
  const targets = firstWeek ? [...features, firstWeek] : features;
  const viewed = new Set();
  const timers = new Map();
  const viewId = win.crypto?.randomUUID?.() || `home-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const common = {
    home_view_id: viewId,
    home_layout: root.dataset.homeLayout,
    feature_set_id: root.dataset.homeFeatureSet,
    feature_count: features.length,
    home_measurement_version: 1,
  };
  let layoutSent = false;
  let stopped = false;
  const emit = (name, params) => {
    if (typeof win.gtag !== 'function') return false;
    try { win.gtag('event', name, { ...common, ...params }); return true; }
    catch { return false; } // Measurement must never prevent navigation.
  };
  const sendLayout = () => {
    if (!layoutSent && doc.visibilityState === 'visible') {
      layoutSent = emit('home_layout_view', {
        feature_ids: features.map(el => el.dataset.homeFeature).join('|'),
        impression_supported: typeof win.IntersectionObserver === 'function' ? 1 : 0,
      });
    }
  };
  const featureParams = el => ({
    feature_id: el.dataset.homeFeature,
    feature_position: features.indexOf(el) + 1,
    destination: new URL(el.querySelector('a[data-home-feature-link="heading"]').href, win.location.href).pathname,
  });
  const visibleEnough = el => {
    const r = el.getBoundingClientRect();
    const area = r.width * r.height;
    const visibleArea = Math.max(0, Math.min(r.right, win.innerWidth) - Math.max(r.left, 0)) *
      Math.max(0, Math.min(r.bottom, win.innerHeight) - Math.max(r.top, 0));
    return area > 0 && visibleArea / area >= 0.5;
  };
  const cancel = el => {
    if (timers.has(el)) win.clearTimeout(timers.get(el));
    timers.delete(el);
  };
  const observeVisibility = (el, eligible) => {
    if (stopped || viewed.has(el)) return;
    if (!eligible || doc.visibilityState !== 'visible') { cancel(el); return; }
    if (timers.has(el)) return;
    timers.set(el, win.setTimeout(() => {
      timers.delete(el);
      if (stopped || doc.visibilityState !== 'visible' || !visibleEnough(el)) return;
      sendLayout();
      const directory = el === firstWeek;
      const params = directory
        ? { directory_id: 'first_week', destination: new URL(el.querySelector('a[href]').href, win.location.href).pathname }
        : featureParams(el);
      if (layoutSent && emit(directory ? 'home_directory_view' : 'home_feature_view', {
        ...params, visible_fraction: 0.5, visible_msec: 1000,
      })) { viewed.add(el); observer?.unobserve(el); }
    }, 1000));
  };
  const observer = typeof win.IntersectionObserver === 'function' ? new win.IntersectionObserver(entries => {
    for (const entry of entries) observeVisibility(entry.target, entry.isIntersecting && entry.intersectionRatio >= 0.5);
  }, { threshold: [0, 0.5] }) : null;
  const click = event => {
    const link = event.target?.closest?.('a[href]');
    if (!link || !root.contains(link) || link.hasAttribute?.('data-ga4-infographic-open')) return;
    const feature = link.closest('[data-home-feature]');
    if (feature && !link.dataset.homeFeatureLink) return; // Breadcrumbs also sit inside the cover.
    const directory = link.closest('[data-home-directory]');
    if (!feature && !directory) return; // Header and News retain their existing listener.
    // Never add a second nav event if an existing global navigation container owns it.
    if (link.closest('[data-ga4-nav-location]')) return;
    const url = new URL(link.href, win.location.href);
    if (url.origin !== win.location.origin) return;
    sendLayout();
    emit('nav_click', {
      nav_location: feature ? 'home_features' : 'home_directory',
      nav_section: feature ? 'featured' : directory.dataset.homeDirectory,
      destination: url.pathname,
      link_text: link.textContent.trim().replace(/\s+/g, ' ') || link.getAttribute?.('aria-label')?.trim() ||
        feature?.querySelector('h2')?.textContent.trim() || '',
      ...(directory && directory === firstWeek ? {
        directory_id: 'first_week',
        directory_viewed: viewed.has(directory) ? 1 : 0,
      } : {}),
      ...(feature ? {
        ...featureParams(feature),
        link_area: link.dataset.homeFeatureLink || 'other',
        feature_viewed: viewed.has(feature) ? 1 : 0,
      } : {}),
    });
  };
  const visibility = () => {
    sendLayout();
    for (const el of targets) {
      if (observer) observeVisibility(el, doc.visibilityState === 'visible' && visibleEnough(el));
    }
  };
  const pageHide = () => { for (const el of targets) cancel(el); };
  sendLayout();
  targets.forEach(el => observer?.observe(el));
  root.addEventListener('click', click);
  doc.addEventListener('visibilitychange', visibility);
  win.addEventListener('pagehide', pageHide);
  // BFCache restores the same document: retain its ID and once-per-document exposures.
  win.addEventListener('pageshow', visibility);
  return () => {
    stopped = true;
    pageHide();
    observer?.disconnect();
    root.removeEventListener('click', click);
    doc.removeEventListener('visibilitychange', visibility);
    win.removeEventListener('pagehide', pageHide);
    win.removeEventListener('pageshow', visibility);
  };
}
