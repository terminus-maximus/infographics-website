const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");
const aliases: Record<string, string> = {
  "Hive Tyrant": "tyranid tyrant",
  Szarekh: "silent king",
  Lion: "the lion",
  Dorn: "rogal dorn tank",
  Screamer: "screamer killer",
  Avatar: "aok khaine",
  Mortarion: "morty",
  Ghaz: "ghazghkull thraka",
  Riptide: "tau riptide",
};

export function initGuildRaidArchive(root: HTMLElement) {
  const element = (selector: string) => root.querySelector<HTMLElement>(selector)!;
  const search = root.querySelector<HTMLInputElement>("#query")!;
  const picker = element("#picker");
  const browse = element("#open-picker");
  const clear = element("#erase");
  const reset = element("#reset");
  const count = element("#count");
  const tiers = [...root.querySelectorAll<HTMLButtonElement>("[data-filter]")];
  const choices = [...picker.querySelectorAll<HTMLButtonElement>("[data-choice]")];
  const names = Object.fromEntries(
    choices.map((button) => {
      const key = button.dataset.choice!;
      return [key, [key, button.title, button.textContent || "", aliases[key] || ""].map(normalize)];
    }),
  );
  const rows = [...root.querySelectorAll<HTMLElement>(".season")].map((row) => ({
    row,
    season: row.dataset.season!,
    slots: [...row.querySelectorAll<HTMLAnchorElement>(".slot")],
  }));
  const numbers = rows.map(({ season }) => Number(season));
  const divider = root.querySelector<HTMLElement>("#previous-seasons");
  let tier = "all";

  function openPicker(show = false) {
    picker.hidden = !show;
    browse.setAttribute("aria-expanded", String(show));
  }

  function apply(save = true) {
    const query = normalize(search.value);
    const number = /^(?:s|season)?0?(\d+)$/.exec(query);
    const rank = /^[ml][1-5]$/.test(query);
    let seasons = 0,
      encounters = 0,
      past = 0;
    root.dataset.tier = tier;
    for (const b of tiers) b.setAttribute("aria-pressed", String(tier === b.dataset.filter));
    for (const b of choices) b.setAttribute("aria-pressed", String(query === normalize(b.dataset.choice!)));
    for (const { row, season, slots } of rows) {
      let matches = 0;
      for (const link of slots) {
        const position = link.dataset.tier!;
        const matchesSearch =
          !query ||
          (number
            ? season.startsWith(number[1])
            : rank
              ? position.toLowerCase() === query
              : names[link.dataset.boss!].some((name) => name.includes(query)));
        const hit = matchesSearch && (tier === "all" || tier === position[0]);
        link.classList.toggle("match", Boolean(hit && query && !number));
        link.classList.toggle("other", Boolean(!hit && query && !number));
        if (hit) matches++;
      }
      row.hidden = !matches;
      if (matches) {
        seasons++;
        encounters += matches;
        if (row.classList.contains("past")) past++;
      }
    }
    if (divider) divider.hidden = !past || past === seasons;
    count.textContent = seasons + (seasons === 1 ? " season" : " seasons");
    count.setAttribute(
      "aria-label",
      count.textContent + (query ? ` · ${encounters} matching encounters` : ""),
    );
    clear.hidden = !search.value;
    reset.hidden = !search.value && tier === "all";
    element(".empty").hidden = seasons > 0;
    element(".head").hidden = !seasons;
    element("#help").textContent =
      tier !== "all"
        ? "Try both tiers or choose another boss."
        : `Try a boss name or a season from ${Math.min(...numbers)} to ${Math.max(...numbers)}.`;
    if (save) {
      // Restore the exact search on Back without changing the URL or sending typed text to analytics.
      try {
        history.replaceState({ ...history.state, raidArchive: { tier, query: search.value } }, "");
      } catch {
        /* Filtering still works with browser history disabled. */
      }
      if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: "start" });
    }
  }

  function restore() {
    const state = history.state?.raidArchive;
    const params = new URLSearchParams(location.search);
    const requested = params.get("tier");
    tier = state?.tier ?? (requested === "mythic" ? "M" : requested === "legendary" ? "L" : "all");
    search.value = state?.query ?? params.get("q") ?? "";
    openPicker();
    apply(false);
  }

  function resetAll() {
    search.value = "";
    tier = "all";
    openPicker();
    apply();
    search.focus({ preventScroll: true });
  }
  search.addEventListener("input", () => {
    openPicker();
    apply();
  });
  search.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      search.blur();
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      openPicker(true);
      choices[0].focus();
    }
  });
  browse.addEventListener("click", () => openPicker(Boolean(picker.hidden)));
  for (const button of choices)
    button.addEventListener("click", () => {
      search.value = button.dataset.choice!;
      openPicker();
      apply();
      browse.focus({ preventScroll: true });
    });
  for (const button of tiers)
    button.addEventListener("click", () => {
      tier = button.dataset.filter!;
      openPicker();
      apply();
    });
  clear.addEventListener("click", () => {
    search.value = "";
    openPicker();
    apply();
    search.focus({ preventScroll: true });
  });
  reset.addEventListener("click", resetAll);
  element("#all").addEventListener("click", resetAll);
  function dismiss(event: Event) {
    if (event.target instanceof Node && !picker.contains(event.target) && !browse.contains(event.target))
      openPicker();
  }
  document.addEventListener("click", dismiss);
  document.addEventListener("focusin", dismiss);
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !picker.hidden) {
      event.preventDefault();
      openPicker();
      browse.focus({ preventScroll: true });
    }
  });
  root.addEventListener("focusin", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches(":is(.season-link,.slot,#all):focus-visible"))
      return;
    const tools = element(".tools");
    const top = target.getBoundingClientRect().top;
    if (getComputedStyle(tools).position === "sticky" && top < tools.offsetHeight + 7) {
      window.scrollBy(0, top - tools.offsetHeight - 14);
    }
  });
  window.addEventListener("pageshow", restore);
  window.addEventListener("popstate", restore);
  restore();
  element(".toolbar").hidden = false;
}
