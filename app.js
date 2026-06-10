const STORAGE_KEY = "devenir-content-os-v2";
const LEGACY_STORAGE_KEY = "devenir-content-os-v1";

const navItems = [
  ["dashboard", "Tableau de bord", "DB"],
  ["quick-capture", "Capture rapide", "+"],
  ["story-bank", "Story Bank", "SB"],
  ["calendar", "Calendrier TikTok", "CA"],
  ["hooks", "Banque de hooks", "HK"],
  ["quotes", "Banque de citations", "QT"],
  ["journal", "Journal quotidien", "JR"],
  ["progress", "Progression", "PR"],
  ["pipeline", "Videos", "VD"],
];

const initialData = {
  ideas: [
    createItem({
      title: "Je ne suis pas perdue, je suis en construction.",
      context: "Phrase pilier pour expliquer le territoire.",
      series: "Se chercher sans se perdre",
      tags: ["identite", "construction"],
      pinned: true,
    }),
  ],
  stories: [
    createItem({
      title: "Le moment ou j'ai compris que le marketing froid ne me passionnait pas.",
      category: "Declic",
      lesson: "Mon vrai sujet, c'est l'humain, l'identite et les emotions.",
      tags: ["marketing humain", "declic"],
      favorite: true,
    }),
  ],
  calendar: [],
  hooks: [
    createItem({ title: "Je pars de zero, mais pas de rien.", tags: ["depart", "ambition"], pinned: true }),
    createItem({ title: "Tu n'es pas en retard. Tu es en construction.", tags: ["confiance"] }),
    createItem({ title: "Je ne veux pas vendre une vie parfaite.", tags: ["authenticite"] }),
  ],
  quotes: [
    createItem({ title: "Devenir son propre exemple.", tags: ["signature"], pinned: true }),
    createItem({ title: "Se chercher sans se perdre.", tags: ["identite"] }),
  ],
  journal: [],
  pipeline: {
    film: [
      createItem({
        title: "Pourquoi je documente ma transformation en temps reel",
        note: "Angle : chemin reel, pas vitrine parfaite.",
        tags: ["storytelling", "transformation"],
      }),
    ],
    edit: [],
    published: [],
  },
  dailyReflection: "",
};

const filters = {
  query: "",
  tag: "",
  sort: "pinned",
  showArchived: false,
};

let state = loadState();

function createItem(data) {
  return {
    id: crypto.randomUUID(),
    title: "",
    tags: [],
    favorite: false,
    pinned: false,
    archived: false,
    createdAt: new Date().toISOString(),
    ...data,
  };
}

function normalizeTags(tags) {
  if (Array.isArray(tags)) return tags.map((tag) => String(tag).trim()).filter(Boolean);
  if (!tags) return [];
  return String(tags)
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

function normalizeItem(item) {
  return {
    tags: [],
    favorite: false,
    pinned: false,
    archived: false,
    createdAt: new Date().toISOString(),
    ...item,
    id: item.id || crypto.randomUUID(),
    tags: normalizeTags(item.tags),
  };
}

function normalizeState(data) {
  const merged = { ...initialData, ...data };
  return {
    ...merged,
    ideas: (merged.ideas || []).map(normalizeItem),
    stories: (merged.stories || []).map(normalizeItem),
    calendar: (merged.calendar || []).map(normalizeItem),
    hooks: (merged.hooks || []).map(normalizeItem),
    quotes: (merged.quotes || []).map(normalizeItem),
    journal: (merged.journal || []).map(normalizeItem),
    pipeline: {
      film: ((merged.pipeline && merged.pipeline.film) || []).map(normalizeItem),
      edit: ((merged.pipeline && merged.pipeline.edit) || []).map(normalizeItem),
      published: ((merged.pipeline && merged.pipeline.published) || []).map(normalizeItem),
    },
  };
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
  if (!saved) return normalizeState(initialData);

  try {
    return normalizeState(JSON.parse(saved));
  } catch {
    return normalizeState(initialData);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value));
}

function initNav() {
  const nav = document.querySelector("#navList");
  nav.innerHTML = navItems
    .map(
      ([id, label, icon]) => `
        <button class="nav-item ${id === "dashboard" ? "active" : ""}" data-open="${id}">
          <span class="nav-icon">${icon}</span>
          <span>${label}</span>
        </button>
      `,
    )
    .join("");
}

function openView(id) {
  document.querySelectorAll(".view").forEach((view) => view.classList.toggle("active", view.dataset.view === id));
  document.querySelectorAll("[data-open]").forEach((button) => button.classList.toggle("active", button.dataset.open === id));
  const item = navItems.find(([itemId]) => itemId === id);
  document.querySelector("#sectionTitle").textContent = item ? item[1] : "Tableau de bord";
  document.body.classList.remove("menu-open");
  if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
  render();
}

function handleForm(form) {
  const type = form.dataset.form;
  const data = Object.fromEntries(new FormData(form).entries());
  const item = createItem({ ...data, tags: normalizeTags(data.tags) });

  if (type === "ideas") state.ideas.unshift(item);
  if (type === "stories") state.stories.unshift(item);
  if (type === "calendar") state.calendar.push(item);
  if (type === "hooks") state.hooks.unshift(item);
  if (type === "quotes") state.quotes.unshift(item);
  if (type === "journal") state.journal.unshift(item);

  saveState();
  form.reset();
  setDefaultDates();
  render();
}

function archiveItem(type, id) {
  const item = state[type].find((entry) => entry.id === id);
  if (!item) return;
  item.archived = !item.archived;
  saveState();
  render();
}

function toggleFlag(type, id, flag) {
  const item = state[type].find((entry) => entry.id === id);
  if (!item) return;
  item[flag] = !item[flag];
  saveState();
  render();
}

function deleteItem(type, id) {
  state[type] = state[type].filter((item) => item.id !== id);
  saveState();
  render();
}

function getSearchableText(item) {
  return [
    item.title,
    item.context,
    item.series,
    item.category,
    item.lesson,
    item.format,
    item.mood,
    item.note,
    ...(item.tags || []),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function filterAndSortItems(items) {
  const query = filters.query.trim().toLowerCase();
  const tag = filters.tag.trim().toLowerCase();

  return [...items]
    .filter((item) => filters.showArchived || !item.archived)
    .filter((item) => !query || getSearchableText(item).includes(query))
    .filter((item) => !tag || (item.tags || []).some((itemTag) => itemTag.toLowerCase().includes(tag)))
    .sort((a, b) => {
      if (filters.sort === "pinned") {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        if (a.favorite !== b.favorite) return a.favorite ? -1 : 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      if (filters.sort === "oldest") return new Date(a.createdAt) - new Date(b.createdAt);
      if (filters.sort === "az") return String(a.title).localeCompare(String(b.title), "fr");
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
}

function renderList(type, template) {
  const element = document.querySelector(`[data-list="${type}"]`);
  if (!element) return;

  let items = filterAndSortItems(state[type]);
  if (type === "calendar" && filters.sort === "pinned") {
    items = items.sort((a, b) => new Date(a.date || a.createdAt) - new Date(b.date || b.createdAt));
  }

  element.innerHTML = items.length
    ? items.map((item) => template(item)).join("")
    : `<div class="empty-state">Rien ici pour le moment. Ajoute une premiere entree ou ajuste les filtres.</div>`;
}

function itemCard(item, type, meta, text = "") {
  const status = item.archived ? "Archive" : item.pinned ? "Epingle" : item.favorite ? "Favori" : "Actif";
  const tags = (item.tags || []).map((tag) => `<button class="tag-pill" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`).join("");

  return `
    <article class="item-card ${item.archived ? "is-archived" : ""}">
      <div class="item-title-row">
        <h4>${escapeHtml(item.title)}</h4>
        <span class="status-dot">${status}</span>
      </div>
      ${text ? `<p>${escapeHtml(text)}</p>` : ""}
      <div class="tag-row">${tags}</div>
      <div class="item-meta">
        <span class="pill">${escapeHtml(meta)}</span>
        <span class="created-date">${formatDate(item.createdAt)}</span>
      </div>
      <div class="card-actions">
        <button class="mini-button" data-flag="${type}:pinned:${item.id}">${item.pinned ? "Desepingler" : "Epingler"}</button>
        <button class="mini-button" data-flag="${type}:favorite:${item.id}">${item.favorite ? "Retirer favori" : "Favori"}</button>
        <button class="mini-button" data-archive="${type}:${item.id}">${item.archived ? "Restaurer" : "Archiver"}</button>
        ${item.archived ? `<button class="mini-button danger" data-delete="${type}" data-id="${item.id}">Supprimer</button>` : ""}
      </div>
    </article>
  `;
}

function activeItems(items) {
  return items.filter((item) => !item.archived);
}

function renderStats() {
  const stats = [
    ["Idees actives", activeItems(state.ideas).length],
    ["Histoires", activeItems(state.stories).length],
    ["Videos a filmer", activeItems(state.pipeline.film).length],
    ["Favoris", countFlags("favorite")],
  ];

  document.querySelector("#statsGrid").innerHTML = stats
    .map(([label, value]) => `<div class="stat-card"><strong>${value}</strong><span>${label}</span></div>`)
    .join("");
}

function countFlags(flag) {
  const collections = [state.ideas, state.stories, state.calendar, state.hooks, state.quotes, state.journal];
  const pipelineItems = [...state.pipeline.film, ...state.pipeline.edit, ...state.pipeline.published];
  return [...collections.flat(), ...pipelineItems].filter((item) => item[flag] && !item.archived).length;
}

function renderDashboard() {
  const nextVideo = filterAndSortItems(state.pipeline.film)[0];
  document.querySelector("#nextVideo").innerHTML = nextVideo
    ? `<strong>${escapeHtml(nextVideo.title)}</strong><p>${escapeHtml(nextVideo.note || "A filmer des que possible.")}</p>`
    : "Ajoute une video dans la colonne a filmer pour garder une prochaine action claire.";
  document.querySelector("#dailyReflection").value = state.dailyReflection || "";
}

function renderProgress() {
  const totalVideos =
    state.pipeline.film.length + state.pipeline.edit.length + state.pipeline.published.length;
  const goals = [
    ["Idees actives", activeItems(state.ideas).length, 30],
    ["Stories actives", activeItems(state.stories).length, 50],
    ["Publications planifiees", activeItems(state.calendar).length, 20],
    ["Videos publiees", activeItems(state.pipeline.published).length, 30],
  ];

  if (totalVideos > 0) {
    goals.push(["Avancement pipeline", state.pipeline.published.length, totalVideos]);
  }

  document.querySelector("#progressGrid").innerHTML = goals
    .map(([label, value, goal]) => {
      const percentage = Math.min(100, Math.round((value / goal) * 100));
      return `
        <article class="progress-card">
          <span>${label}</span>
          <strong>${value}/${goal}</strong>
          <div class="meter"><div style="width:${percentage}%"></div></div>
        </article>
      `;
    })
    .join("");
}

function renderPipeline() {
  const columns = [
    ["film", "A filmer"],
    ["edit", "A monter"],
    ["published", "Publiees"],
  ];

  document.querySelector("#pipelineBoard").innerHTML = columns
    .map(
      ([key, title]) => {
        const items = filterAndSortItems(state.pipeline[key]);
        return `
          <section class="kanban-column">
            <h3>${title}</h3>
            ${
              key === "film"
                ? `<form class="kanban-form" data-pipeline-form>
                    <input name="title" required placeholder="Nouvelle video a filmer" />
                    <input name="note" placeholder="Angle, hook ou serie" />
                    <input name="tags" placeholder="Tags" />
                    <button class="primary-button" type="submit">Ajouter</button>
                  </form>`
                : ""
            }
            <div class="item-list">
              ${
                items.length
                  ? items.map((item) => pipelineCard(item, key)).join("")
                  : `<div class="empty-state">Aucune video.</div>`
              }
            </div>
          </section>
        `;
      },
    )
    .join("");
}

function pipelineCard(item, key) {
  const next = key === "film" ? "edit" : key === "edit" ? "published" : "";
  const previous = key === "published" ? "edit" : key === "edit" ? "film" : "";
  const tags = (item.tags || []).map((tag) => `<button class="tag-pill" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`).join("");

  return `
    <article class="item-card ${item.archived ? "is-archived" : ""}">
      <div class="item-title-row">
        <h4>${escapeHtml(item.title)}</h4>
        <span class="status-dot">${item.archived ? "Archive" : item.pinned ? "Epingle" : "Video"}</span>
      </div>
      <p>${escapeHtml(item.note || "Sans note.")}</p>
      <div class="tag-row">${tags}</div>
      <div class="item-meta">
        <span class="pill">${formatDate(item.createdAt)}</span>
      </div>
      <div class="card-actions">
        ${previous ? `<button class="mini-button" data-move="${key}:${previous}:${item.id}">Retour</button>` : ""}
        ${next ? `<button class="mini-button" data-move="${key}:${next}:${item.id}">Avancer</button>` : ""}
        <button class="mini-button" data-pipeline-flag="${key}:pinned:${item.id}">${item.pinned ? "Desepingler" : "Epingler"}</button>
        <button class="mini-button" data-pipeline-archive="${key}:${item.id}">${item.archived ? "Restaurer" : "Archiver"}</button>
      </div>
    </article>
  `;
}

function moveVideo(from, to, id) {
  const item = state.pipeline[from].find((video) => video.id === id);
  if (!item) return;
  state.pipeline[from] = state.pipeline[from].filter((video) => video.id !== id);
  state.pipeline[to].unshift(item);
  saveState();
  render();
}

function togglePipelineFlag(column, id, flag) {
  const item = state.pipeline[column].find((video) => video.id === id);
  if (!item) return;
  item[flag] = !item[flag];
  saveState();
  render();
}

function archiveVideo(column, id) {
  const item = state.pipeline[column].find((video) => video.id === id);
  if (!item) return;
  item.archived = !item.archived;
  saveState();
  render();
}

function render() {
  renderStats();
  renderDashboard();
  renderProgress();
  renderPipeline();
  renderList("ideas", (item) => itemCard(item, "ideas", item.series, item.context));
  renderList("stories", (item) => itemCard(item, "stories", item.category, item.lesson));
  renderList("calendar", (item) => itemCard(item, "calendar", `${formatDate(item.date)} - ${item.format}`));
  renderList("hooks", (item) => itemCard(item, "hooks", "Hook"));
  renderList("quotes", (item) => itemCard(item, "quotes", "Citation"));
  renderList("journal", (item) => itemCard(item, "journal", `${formatDate(item.date)} - ${item.mood || "Journal"}`));
}

function setDefaultDates() {
  const today = new Date().toISOString().slice(0, 10);
  document.querySelectorAll('input[type="date"]').forEach((input) => {
    if (!input.value) input.value = today;
  });
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `creator-os-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

document.addEventListener("click", (event) => {
  const openButton = event.target.closest("[data-open]");
  if (openButton) openView(openButton.dataset.open);

  const tagButton = event.target.closest("[data-tag]");
  if (tagButton) {
    document.querySelector("#tagFilter").value = tagButton.dataset.tag;
    filters.tag = tagButton.dataset.tag;
    render();
  }

  const archiveButton = event.target.closest("[data-archive]");
  if (archiveButton) {
    const [type, id] = archiveButton.dataset.archive.split(":");
    archiveItem(type, id);
  }

  const flagButton = event.target.closest("[data-flag]");
  if (flagButton) {
    const [type, flag, id] = flagButton.dataset.flag.split(":");
    toggleFlag(type, id, flag);
  }

  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton) deleteItem(deleteButton.dataset.delete, deleteButton.dataset.id);

  const moveButton = event.target.closest("[data-move]");
  if (moveButton) {
    const [from, to, id] = moveButton.dataset.move.split(":");
    moveVideo(from, to, id);
  }

  const pipelineFlag = event.target.closest("[data-pipeline-flag]");
  if (pipelineFlag) {
    const [column, flag, id] = pipelineFlag.dataset.pipelineFlag.split(":");
    togglePipelineFlag(column, id, flag);
  }

  const pipelineArchive = event.target.closest("[data-pipeline-archive]");
  if (pipelineArchive) {
    const [column, id] = pipelineArchive.dataset.pipelineArchive.split(":");
    archiveVideo(column, id);
  }
});

document.addEventListener("submit", (event) => {
  const form = event.target;
  if (form.matches("[data-form]")) {
    event.preventDefault();
    handleForm(form);
  }

  if (form.matches("[data-pipeline-form]")) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    state.pipeline.film.unshift(createItem({ ...data, tags: normalizeTags(data.tags) }));
    saveState();
    form.reset();
    render();
  }
});

document.querySelector("#mobileMenu").addEventListener("click", () => {
  document.body.classList.toggle("menu-open");
});

document.querySelector("#exportButton").addEventListener("click", exportData);

document.querySelector("#saveDailyReflection").addEventListener("click", () => {
  state.dailyReflection = document.querySelector("#dailyReflection").value;
  saveState();
  render();
});

document.querySelector("#globalSearch").addEventListener("input", (event) => {
  filters.query = event.target.value;
  render();
});

document.querySelector("#tagFilter").addEventListener("input", (event) => {
  filters.tag = event.target.value;
  render();
});

document.querySelector("#sortMode").addEventListener("change", (event) => {
  filters.sort = event.target.value;
  render();
});

document.querySelector("#showArchived").addEventListener("change", (event) => {
  filters.showArchived = event.target.checked;
  render();
});

document.querySelector("#currentDate").textContent = new Intl.DateTimeFormat("fr-FR", {
  weekday: "long",
  day: "numeric",
  month: "long",
}).format(new Date());

initNav();
setDefaultDates();
registerServiceWorker();
openView(location.hash ? location.hash.slice(1) : "dashboard");
render();
