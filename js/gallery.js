/**
 * Gallery page controller (index.html)
 * Hydrates Swiss Grid / Index List views, filtering, URL state, and video cover previews.
 */

import { initTheme } from "./theme.js";
import {
  loadCatalog,
  extractFacets,
  filterProjects,
  formatDate,
  escapeHtml,
  sanitizeRelativePath,
  isSafeExternalUrl,
} from "./data.js";

const VIEW_STORAGE_KEY = "disc-source-view";

const state = {
  catalog: null,
  status: "all",
  category: "all",
  query: "",
  view: "grid",
};

function readInitialFilters() {
  const params = new URLSearchParams(window.location.search);
  const status = params.get("status");
  const category = params.get("category");
  const query = params.get("q");
  const view = params.get("view");

  if (status) state.status = status;
  if (category) state.category = category;
  if (query) state.query = query;

  if (view === "grid" || view === "list") {
    state.view = view;
  } else {
    try {
      const saved = localStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === "grid" || saved === "list") state.view = saved;
    } catch {
      // Ignore storage access errors
    }
  }
}

function syncUrl() {
  const params = new URLSearchParams();
  if (state.status !== "all") params.set("status", state.status);
  if (state.category !== "all") params.set("category", state.category);
  if (state.query.trim()) params.set("q", state.query.trim());
  if (state.view !== "grid") params.set("view", state.view);

  const qs = params.toString();
  const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
  window.history.replaceState(null, "", nextUrl);
}

function renderStatusBadge(status) {
  const safe = escapeHtml(status || "prototype");
  return `<span class="status-badge status-badge--${safe}"><span class="status-badge__dot" aria-hidden="true"></span>${safe}</span>`;
}

function renderMetaChips(project, compact = false) {
  const chips = [];
  if (project.category) {
    chips.push(`<span class="vibe-chip vibe-chip--model">${escapeHtml(project.category)}</span>`);
  }
  if (!compact && project.releaseTag) {
    chips.push(`<span class="vibe-chip vibe-chip--time">${escapeHtml(project.releaseTag)}</span>`);
  }
  const stack = project.stack || [];
  for (const tech of stack.slice(0, compact ? 2 : 3)) {
    chips.push(`<span class="vibe-chip">${escapeHtml(tech)}</span>`);
  }
  return chips.join("");
}

function renderCoverMedia(project) {
  const src = sanitizeRelativePath(project.media.cover);
  const alt = escapeHtml(project.media.coverAlt || project.title);
  const fitClass = project.media.fit === "contain" ? " project-card__media--contain" : "";
  const isVideo = /\.(mp4|webm|mov)$/i.test(src);

  if (isVideo) {
    return `<video class="project-card__media${fitClass}" src="${escapeHtml(src)}" muted loop playsinline preload="metadata" aria-label="${alt}"></video>`;
  }
  return `<img class="project-card__media${fitClass}" src="${escapeHtml(src)}" alt="${alt}" loading="lazy">`;
}

function renderCard(project, index) {
  const number = escapeHtml(project.number || String(index + 1).padStart(2, "0"));
  const href = `./project.html?slug=${encodeURIComponent(project.slug)}`;
  const links = [];

  if (isSafeExternalUrl(project.links?.live)) {
    links.push(
      `<a href="${escapeHtml(project.links.live)}" target="_blank" rel="noopener noreferrer">Live ↗</a>`
    );
  }
  if (isSafeExternalUrl(project.links?.download)) {
    links.push(
      `<a href="${escapeHtml(project.links.download)}" target="_blank" rel="noopener noreferrer">Release ↓</a>`
    );
  }
  if (isSafeExternalUrl(project.links?.repo)) {
    links.push(
      `<a href="${escapeHtml(project.links.repo)}" target="_blank" rel="noopener noreferrer">Repo ↗</a>`
    );
  }

  return `
    <article class="project-card" data-slug="${escapeHtml(project.slug)}">
      <div class="project-card__top">
        <span class="project-card__num">NO. ${number}</span>
        ${renderStatusBadge(project.status)}
      </div>
      <a href="${href}" class="project-card__media-link" aria-label="View ${escapeHtml(project.title)}">
        ${renderCoverMedia(project)}
      </a>
      <div class="project-card__body">
        <h2 class="project-card__title">
          <a href="${href}">${escapeHtml(project.title)}</a>
        </h2>
        <p class="project-card__tagline">${escapeHtml(project.tagline)}</p>
        <div class="vibe-strip" aria-label="Project metadata">
          ${renderMetaChips(project)}
        </div>
      </div>
      <div class="project-card__footer">
        <a href="${href}" class="project-card__inspect">Details →</a>
        <div class="project-card__ext">${links.join("")}</div>
      </div>
    </article>
  `;
}

function renderListRow(project, index) {
  const number = escapeHtml(project.number || String(index + 1).padStart(2, "0"));
  const href = `./project.html?slug=${encodeURIComponent(project.slug)}`;

  return `
    <article class="list-row">
      <span class="project-card__num">${number}</span>
      <a href="${href}" class="list-row__title">${escapeHtml(project.title)}</a>
      <span class="list-row__tagline">${escapeHtml(project.tagline)}</span>
      <div class="list-row__vibe">${renderMetaChips(project, true)}</div>
      <div class="list-row__status">${renderStatusBadge(project.status)}</div>
      <div class="list-row__action">
        <a href="${href}" class="project-card__inspect">Details →</a>
      </div>
    </article>
  `;
}

function bindCardVideoHover(container) {
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  for (const card of container.querySelectorAll(".project-card")) {
    const video = card.querySelector("video.project-card__media");
    if (!video) continue;
    card.addEventListener("mouseenter", () => {
      video.play().catch(() => {});
    });
    card.addEventListener("mouseleave", () => {
      video.pause();
    });
  }
}

function renderCatalog() {
  const root = document.getElementById("catalog-root");
  if (!root || !state.catalog) return;

  const filtered = filterProjects(state.catalog.projects, {
    status: state.status,
    category: state.category,
    query: state.query,
  });

  if (filtered.length === 0) {
    root.innerHTML = `
      <div class="state-panel">
        <h2 class="state-panel__title">No matching repositories</h2>
        <p class="state-panel__text">Try clearing an active filter or searching for a different project name, category, or technology.</p>
        <button type="button" class="btn" id="reset-filters-btn">Reset Filters</button>
      </div>
    `;
    const resetBtn = document.getElementById("reset-filters-btn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        state.status = "all";
        state.category = "all";
        state.query = "";
        syncControlsFromState();
        syncUrl();
        renderCatalog();
      });
    }
    return;
  }

  if (state.view === "list") {
    root.innerHTML = `
      <div class="gallery-list" role="region" aria-label="Project list">
        <div class="list-row list-row--header" aria-hidden="true">
          <span>No.</span>
          <span>Project</span>
          <span>Summary</span>
          <span>Category &amp; Stack</span>
          <span>Status</span>
          <span style="text-align:right;">Details</span>
        </div>
        ${filtered.map((p, i) => renderListRow(p, i)).join("")}
      </div>
    `;
  } else {
    root.innerHTML = `
      <div class="gallery-grid" role="region" aria-label="Project gallery">
        ${filtered.map((p, i) => renderCard(p, i)).join("")}
      </div>
    `;
    bindCardVideoHover(root);
  }
}

function syncControlsFromState() {
  for (const tab of document.querySelectorAll("#status-tabs .filter-tab")) {
    tab.setAttribute("aria-pressed", String(tab.dataset.status === state.status));
  }
  const categorySelect = document.getElementById("category-filter");
  if (categorySelect) categorySelect.value = state.category;

  const searchInput = document.getElementById("search-input");
  if (searchInput) searchInput.value = state.query;

  for (const btn of document.querySelectorAll(".view-switcher .view-btn")) {
    btn.setAttribute("aria-pressed", String(btn.dataset.view === state.view));
  }
}

function populateSiteChrome(catalog) {
  const site = catalog.site || {};
  const projects = catalog.projects || [];

  const brandEl = document.getElementById("site-brand");
  if (brandEl && site.title) brandEl.textContent = site.title;

  const countEl = document.getElementById("masthead-count");
  if (countEl) {
    countEl.textContent = `SOFTWARE INDEX · ${String(projects.length).padStart(2, "0")} REPOSITORIES`;
  }

  const repoEl = document.getElementById("masthead-repo");
  if (repoEl && isSafeExternalUrl(site.repoUrl)) {
    repoEl.href = site.repoUrl;
  }

  const titleEl = document.getElementById("hero-title");
  if (titleEl && site.headline) titleEl.textContent = site.headline;

  const descEl = document.getElementById("hero-desc");
  if (descEl && site.description) descEl.textContent = site.description;

  const totalEl = document.getElementById("stat-total");
  const releasesEl = document.getElementById("stat-releases");
  const updatedEl = document.getElementById("stat-updated");

  if (totalEl) totalEl.textContent = String(projects.length).padStart(2, "0");
  if (releasesEl) {
    const releaseCount = projects.filter((p) => Boolean(p.releaseTag)).length;
    releasesEl.textContent = String(releaseCount).padStart(2, "0");
  }
  if (updatedEl) {
    const latest = projects
      .map((p) => p.date)
      .filter(Boolean)
      .sort()
      .pop();
    updatedEl.textContent = formatDate(latest);
  }

  const facets = extractFacets(projects);
  const categorySelect = document.getElementById("category-filter");
  if (categorySelect) {
    categorySelect.innerHTML =
      `<option value="all">All Categories (${facets.categories.length})</option>` +
      facets.categories
        .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
        .join("");
  }
}

function bindEvents() {
  for (const tab of document.querySelectorAll("#status-tabs .filter-tab")) {
    tab.addEventListener("click", () => {
      state.status = tab.dataset.status || "all";
      syncControlsFromState();
      syncUrl();
      renderCatalog();
    });
  }

  const categorySelect = document.getElementById("category-filter");
  if (categorySelect) {
    categorySelect.addEventListener("change", () => {
      state.category = categorySelect.value || "all";
      syncUrl();
      renderCatalog();
    });
  }

  const searchInput = document.getElementById("search-input");
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      state.query = searchInput.value;
      syncUrl();
      renderCatalog();
    });
  }

  for (const btn of document.querySelectorAll(".view-switcher .view-btn")) {
    btn.addEventListener("click", () => {
      const nextView = btn.dataset.view === "list" ? "list" : "grid";
      state.view = nextView;
      try {
        localStorage.setItem(VIEW_STORAGE_KEY, nextView);
      } catch {
        // Ignore storage errors
      }
      syncControlsFromState();
      syncUrl();
      renderCatalog();
    });
  }
}

async function init() {
  initTheme();
  readInitialFilters();
  bindEvents();

  const root = document.getElementById("catalog-root");
  try {
    state.catalog = await loadCatalog();
    populateSiteChrome(state.catalog);
    syncControlsFromState();
    renderCatalog();
  } catch (err) {
    if (root) {
      const isFileProto = window.location.protocol === "file:";
      root.innerHTML = `
        <div class="state-panel">
          <h2 class="state-panel__title">Unable to load catalog</h2>
          <p class="state-panel__text">
            ${escapeHtml(err.message)}
            ${
              isFileProto
                ? " Browsers block fetch() over file:// URLs. Run <code>python3 -m http.server 8000</code> in the repo directory and open <code>http://localhost:8000</code>."
                : ""
            }
          </p>
        </div>
      `;
    }
  }
}

init();
