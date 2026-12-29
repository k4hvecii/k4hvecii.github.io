const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const DATA = "https://raw.githubusercontent.com/k4hvecii/k4hvecii/main/data";
const USER = "k4hvecii";
const DATA_KEY = "k4.v10.data";
const REPO_KEY = "k4.v10.repos";
const DATA_TTL = 5 * 60 * 1000;
const REPO_TTL = 15 * 60 * 1000;

const store = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* storage is optional */ } },
};
function readCache(key, ttl) {
  try {
    const entry = JSON.parse(store.get(key));
    return entry && Date.now() - entry.savedAt <= ttl ? entry.value : null;
  } catch { return null; }
}
const saveCache = (key, value) => store.set(key, JSON.stringify({ savedAt: Date.now(), value }));

let language = store.get("k4.lang") === "en" ? "en" : "tr";
let data = null;
let repos = null;
let failed = { data: false, repos: false };
let selected = null;

const t = (tr, en) => (language === "tr" ? tr : en);
const locale = () => t("tr-TR", "en-US");
const number = (value) => new Intl.NumberFormat(locale()).format(Number(value || 0));
const shortDate = (day) => new Intl.DateTimeFormat(locale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`));
function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function translate() {
  document.documentElement.lang = language;
  $$("[data-tr][data-en]").forEach((node) => {
    const text = node.dataset[language];
    if (node.hasAttribute("data-pixel")) Pixels.setText(node, text, language);
    else node.textContent = text;
  });
  const toggle = $("#lang-toggle");
  toggle.textContent = t("EN", "TR");
  toggle.setAttribute("aria-label", t("Switch to English", "Türkçeye geç"));
}

/* Mug */
function renderMug() {
  const days = (data?.activity.contribution_days || []).slice(-28);
  const pours = days.flatMap((day) => Array(Number(day.count) || 0).fill(day.date));
  const total = pours.length;
  const counts = Object.fromEntries(days.map((day) => [day.date, day.count]));
  const caption = $("#mug-caption");
  const summary = () => {
    if (!data) return failed.data ? t("Katkı verisi alınamadı.", "Couldn't load contributions.") : t("Kupa doluyor…", "Pouring…");
    if (!total) return t("Kupa boş. 28 gündür katkı yok.", "Mug's empty. No contributions in 28 days.");
    if (total >= Pixels.capacity) return t(`Kupa dolu: 28 günde ${total} katkı.`, `Mug's full: ${total} contributions in 28 days.`);
    return t(`28 günde ${total} katkı, her piksel bir tane.`, `${total} contributions in 28 days, one pixel each.`);
  };
  const point = (day) => {
    caption.textContent = day ? t(`${shortDate(day)}: ${counts[day]} katkı`, `${shortDate(day)}: ${counts[day]} contribution${counts[day] === 1 ? "" : "s"}`) : summary();
  };
  $("#mug").replaceChildren(Pixels.mug(pours, point));
  caption.textContent = summary();
}

/* Systems */
function renderSystems() {
  const systems = data?.systems || [];
  if (!systems.length) {
    if (failed.data) $("#inspector-description").textContent = t("Sistem verisi alınamadı. Sayfayı yenileyip tekrar dene.", "Couldn't load the systems. Reload to try again.");
    return;
  }
  if (!systems.some((s) => s.id === selected)) selected = systems[0].id;
  $("#system-list").replaceChildren(...systems.map((system) => {
    const tab = make("button", "system-tab");
    tab.type = "button";
    tab.id = `tab-${system.id}`;
    tab.dataset.id = system.id;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", "system-inspector");
    tab.append(Pixels.icon(system.id), make("span", "", system.name || system.title));
    tab.addEventListener("click", () => select(system.id));
    return tab;
  }));
  select(selected);
}
function select(id) {
  const system = data.systems.find((s) => s.id === id);
  selected = id;
  $("#inspector-icon").replaceChildren(Pixels.icon(id));
  $("#inspector-title").textContent = system.name || system.title;
  $("#inspector-status").textContent = system.status || "";
  $("#inspector-description").textContent = system[`description_${language}`] || system.description;
  $("#inspector-tags").replaceChildren(...(system.stack || []).map((name) => make("li", "", name)));
  $("#system-inspector").setAttribute("aria-labelledby", `tab-${id}`);
  $$(".system-tab").forEach((tab) => {
    const active = tab.dataset.id === id;
    tab.setAttribute("aria-selected", String(active));
    tab.tabIndex = active ? 0 : -1;
  });
}
$("#system-list").addEventListener("keydown", (event) => {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const tabs = $$(".system-tab");
  const next = tabs[(tabs.indexOf(document.activeElement) + step + tabs.length) % tabs.length];
  select(next.dataset.id);
  next.focus();
});

/* Activity */
function squares(filled, total) {
  const bar = make("span", "squares");
  bar.setAttribute("aria-hidden", "true");
  for (let i = 0; i < total; i++) bar.append(make("i", i < filled ? "on" : ""));
  return bar;
}
function bar(label, value, share) {
  const row = make("div", "bar");
  row.append(make("span", "", label), squares(share > 0 ? Math.max(1, Math.round(share * 20)) : 0, 20), make("span", "bar-value", value));
  return row;
}
function figure(value, label) {
  const wrap = make("div");
  const strong = make("dd");
  Pixels.setText(strong, value, language);
  wrap.append(make("dt", "", label), strong);
  return wrap;
}
function renderActivity() {
  if (!data) {
    if (failed.data) $("#activity-updated").textContent = t("Aktivite verisi alınamadı. Sayfayı yenileyip tekrar dene.", "Couldn't load activity. Reload to try again.");
    return;
  }
  const { summary, contribution_days: days = [], weekday_counts: weekdays = [], languages = [] } = data.activity;
  $("#activity-figures").replaceChildren(
    figure(number(summary.contributions), t("son 365 günde katkı", "contributions in 365 days")),
    figure(`${summary.weekend_percentage || 0}%`, t("hafta sonu yapılan", "made on weekends")),
    figure(String(summary.longest_streak || 0), t("gün, en uzun seri", "days, longest streak")),
    figure(String(summary.velocity?.recent_28d || 0), t(`son 28 günde (önceki: ${summary.velocity?.previous_28d || 0})`, `in 28 days (previous: ${summary.velocity?.previous_28d || 0})`)),
  );

  const peak = Math.max(1, ...days.map((day) => day.count));
  const heatmap = $("#activity-heatmap");
  heatmap.replaceChildren(...days.map((day, i) => {
    const cell = make("i");
    if (i === 0) cell.style.gridRowStart = day.weekday + 1;
    cell.dataset.level = day.count ? Math.min(4, 1 + Math.floor((3.999 * day.count) / peak)) : 0;
    cell.title = t(`${shortDate(day.date)}: ${day.count} katkı`, `${shortDate(day.date)}: ${day.count} contributions`);
    return cell;
  }));
  const scroller = $("#heatmap-scroll");
  scroller.setAttribute("aria-label", t(`Katkı haritası: son 365 günde ${summary.contributions} katkı`, `Contribution map: ${summary.contributions} contributions in 365 days`));
  scroller.scrollLeft = scroller.scrollWidth;

  const busiest = Math.max(1, ...weekdays.map((day) => day.count));
  // 2023-01-01 was a Sunday, matching the order of the data.
  const dayName = (i) => new Intl.DateTimeFormat(locale(), { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2023, 0, 1 + i)));
  const week = weekdays.map((day, i) => bar(dayName(i), number(day.count), day.count / busiest));
  $("#activity-weekdays").replaceChildren(...week.slice(1), ...week.slice(0, 1));
  $("#activity-languages").replaceChildren(...languages.map((item) => bar(item.name, `${Math.round(item.percentage)}%`, item.percentage / 100)));
}

/* Stack */
function renderStack() {
  if (!data) return;
  $("#stack-board").replaceChildren(...Object.entries(data.stack).map(([group, tools]) => {
    const row = make("div");
    row.append(make("dt", "", group), make("dd", "", tools.join(", ")));
    return row;
  }));
}

/* Repositories */
function decodeReadme(content) {
  const binary = atob(String(content || "").replace(/\s/g, ""));
  return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}
function summarizeReadme(markdown) {
  const blocks = markdown.replace(/\r/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/```[\s\S]*?```/g, "").split(/\n\s*\n/);
  for (const block of blocks) {
    if (/^\s*(#|\||>|[-*+]\s|\d+\.\s|[-*_]{3,}\s*$)/.test(block)) continue;
    const text = block.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/<[^>]+>/g, "").replace(/[*_~`]/g, "").replace(/\s+/g, " ").trim();
    if (text.length >= 24) return text.length > 210 ? `${text.slice(0, 207).trim()}…` : text;
  }
  return "";
}
async function describe(repo) {
  if (repo.description) return repo;
  try {
    const response = await fetch(`https://api.github.com/repos/${USER}/${encodeURIComponent(repo.name)}/readme`);
    if (response.ok) return { ...repo, description: summarizeReadme(decodeReadme((await response.json()).content)) };
  } catch { /* a missing summary is fine */ }
  return repo;
}
function renderRepos() {
  if (!repos) {
    if (!failed.repos) return;
    const link = make("a", "", "github.com/k4hvecii");
    link.href = `https://github.com/${USER}`;
    const note = make("p", "note", t("Repolar şu an alınamadı: ", "Couldn't load repositories right now: "));
    note.append(link);
    $("#repo-list").replaceChildren(note);
    return;
  }
  $("#repo-list").replaceChildren(...repos.map((repo) => {
    const card = make("a", "repo box");
    card.href = `https://github.com/${USER}/${encodeURIComponent(repo.name)}`;
    card.target = "_blank";
    card.rel = "noopener noreferrer";
    const body = make("div");
    body.append(make("h3", "", repo.name));
    if (repo.description) body.append(make("p", "", repo.description));
    const meta = [repo.language, repo.stars ? t(`${repo.stars} yıldız`, `${repo.stars} star${repo.stars === 1 ? "" : "s"}`) : ""].filter(Boolean);
    if (meta.length) body.append(make("p", "meta", meta.join(", ")));
    card.append(Pixels.icon(repo.name), body);
    return card;
  }));
}

/* Loading */
function renderData() {
  renderMug();
  renderSystems();
  renderActivity();
  renderStack();
  const contact = data?.profile.contact;
  if (contact) {
    $("#contact-mail").href = `mailto:${contact}`;
    $("#contact-mail").textContent = contact;
  }
}
async function loadData() {
  data = readCache(DATA_KEY, DATA_TTL);
  if (!data) {
    try {
      const version = Math.floor(Date.now() / DATA_TTL);
      const [profile, systems, stack, activity] = await Promise.all(["profile", "systems", "stack", "github-stats"].map(async (name) => {
        const response = await fetch(`${DATA}/${name}.json?v=${version}`);
        if (!response.ok) throw new Error(name);
        return response.json();
      }));
      data = { profile, systems, stack, activity };
      saveCache(DATA_KEY, data);
    } catch { failed.data = true; }
  }
  renderData();
}
async function loadRepos() {
  repos = readCache(REPO_KEY, REPO_TTL);
  if (!repos) {
    try {
      const response = await fetch(`https://api.github.com/users/${USER}/repos?sort=updated&per_page=20`);
      if (!response.ok) throw new Error("repos");
      const own = (await response.json()).filter((repo) => !repo.fork && !repo.archived).slice(0, 6);
      repos = await Promise.all(own.map((repo) => describe({ name: repo.name, description: repo.description, language: repo.language, stars: repo.stargazers_count })));
      saveCache(REPO_KEY, repos);
    } catch { failed.repos = true; }
  }
  renderRepos();
}

$("#lang-toggle").addEventListener("click", () => {
  language = language === "tr" ? "en" : "tr";
  store.set("k4.lang", language);
  translate();
  renderData();
  renderRepos();
});

$("#year").textContent = new Date().getFullYear();
Pixels.setText($(".wordmark"), "K4HVE.CI", "en");
translate();
renderMug();
loadData();
loadRepos();
if ("serviceWorker" in navigator) addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js").catch(() => {}));
