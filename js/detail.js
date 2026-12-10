/**
 * Project detail page controller (project.html?slug=...)
 * Renders Specifications table, media gallery + lightbox, Markdown docs,
 * and Prev/Next navigation.
 */

import { initTheme } from "./theme.js";
import {
  loadCatalog,
  loadMarkdown,
  getProjectBySlug,
  getAdjacentProjects,
  formatDate,
  escapeHtml,
  sanitizeRelativePath,
  isSafeExternalUrl,
} from "./data.js";
import { renderMarkdownWithToc } from "./markdown.js";

let activeGallery = [];
let activeMediaIndex = 0;

function renderMediaItem(item, { forLightbox = false } = {}) {
  const src = sanitizeRelativePath(item.src);
  const alt = escapeHtml(item.alt || "Project media");
  if (item.type === "video" || /\.(mp4|webm|mov)$/i.test(src)) {
    return `<video class="media-stage__item media-stage__item--video" src="${escapeHtml(src)}" controls playsinline muted loop${forLightbox ? " autoplay" : ""}></video>`;
  }
  return `<img class="media-stage__item" src="${escapeHtml(src)}" alt="${alt}"${forLightbox ? "" : ' data-open-lightbox tabindex="0" role="button"'}>`;
}

function updateMainMedia(index) {
  if (!activeGallery.length) return;
  activeMediaIndex = (index + activeGallery.length) % activeGallery.length;
  const current = activeGallery[activeMediaIndex];

  const viewport = document.getElementById("media-viewport");
  const caption = document.getElementById("media-caption");
  if (viewport) {
    viewport.innerHTML = renderMediaItem(current);
    const clickable = viewport.querySelector("[data-open-lightbox]");
    if (clickable) {
      clickable.addEventListener("click", () => openLightbox(activeMediaIndex));
      clickable.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          openLightbox(activeMediaIndex);
        }
      });
    }
  }
  if (caption) {
    caption.textContent = current.caption || current.alt || "";
  }

  for (const thumb of document.querySelectorAll(".media-thumb")) {
    const isCurrent = Number(thumb.dataset.index) === activeMediaIndex;
    thumb.setAttribute("aria-current", String(isCurrent));
  }
}

function renderLightboxContents() {
  const current = activeGallery[activeMediaIndex];
  if (!current) return;

  const counter = document.getElementById("lightbox-counter");
  const body = document.getElementById("lightbox-body");
  const caption = document.getElementById("lightbox-caption");

  if (counter) counter.textContent = `${activeMediaIndex + 1} / ${activeGallery.length}`;
  if (body) body.innerHTML = renderMediaItem(current, { forLightbox: true });
  if (caption) caption.textContent = current.caption || current.alt || "";
}

function openLightbox(index) {
  const dialog = document.getElementById("lightbox");
  if (!dialog || !activeGallery.length) return;
  activeMediaIndex = (index + activeGallery.length) % activeGallery.length;
  renderLightboxContents();
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
  } else {
    dialog.setAttribute("open", "");
  }
}

function bindLightboxControls() {
  const dialog = document.getElementById("lightbox");
  if (!dialog) return;

  const closeBtn = document.getElementById("lightbox-close");
  const prevBtn = document.getElementById("lightbox-prev");
  const nextBtn = document.getElementById("lightbox-next");

  const closeDialog = () => {
    const video = dialog.querySelector("video");
    if (video) video.pause();
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
  };

  if (closeBtn) closeBtn.addEventListener("click", closeDialog);
  if (prevBtn) {
    prevBtn.addEventListener("click", () => {
      activeMediaIndex = (activeMediaIndex - 1 + activeGallery.length) % activeGallery.length;
      renderLightboxContents();
      updateMainMedia(activeMediaIndex);
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", () => {
      activeMediaIndex = (activeMediaIndex + 1) % activeGallery.length;
      renderLightboxContents();
      updateMainMedia(activeMediaIndex);
    });
  }

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog();
  });

  document.addEventListener("keydown", (event) => {
    if (!dialog.open) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      activeMediaIndex = (activeMediaIndex - 1 + activeGallery.length) % activeGallery.length;
      renderLightboxContents();
      updateMainMedia(activeMediaIndex);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      activeMediaIndex = (activeMediaIndex + 1) % activeGallery.length;
      renderLightboxContents();
      updateMainMedia(activeMediaIndex);
    }
  });
}

function renderSpecRow(label, htmlContent) {
  if (!htmlContent) return "";
  return `
    <div class="spec-row">
      <dt>${escapeHtml(label)}</dt>
      <dd>${htmlContent}</dd>
    </div>
  `;
}

function renderToc(headings) {
  if (!headings || headings.length < 2) return "";
  return `
    <nav class="doc-toc" aria-label="On this page">
      <div class="doc-toc__header">On This Page</div>
      <ul class="doc-toc__list">
        ${headings
          .map((h) => {
            const subClass = h.level === 3 ? " doc-toc__link--sub" : "";
            return `<li><a class="doc-toc__link${subClass}" href="#${escapeHtml(h.id)}" data-toc-id="${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`;
          })
          .join("")}
      </ul>
    </nav>
  `;
}

function bindTocScrollSpy(headings) {
  if (!headings || headings.length < 2 || !("IntersectionObserver" in window)) return;
  const links = new Map();
  for (const el of document.querySelectorAll("[data-toc-id]")) {
    links.set(el.dataset.tocId, el);
  }
  if (!links.size) return;

  const setActive = (id) => {
    for (const [key, link] of links.entries()) {
      link.setAttribute("aria-current", String(key === id));
    }
  };

  setActive(headings[0].id);

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length > 0) {
        setActive(visible[0].target.id);
      }
    },
    { rootMargin: "-80px 0px -65% 0px", threshold: 0 }
  );

  for (const h of headings) {
    const target = document.getElementById(h.id);
    if (target) observer.observe(target);
  }
}

function renderSpecSheet(project) {
  const statusSafe = escapeHtml(project.status || "prototype");

  const stackHtml =
    project.stack && project.stack.length
      ? `<div class="spec-tags">${project.stack
          .map((s) => `<span class="vibe-chip">${escapeHtml(s)}</span>`)
          .join("")}</div>`
      : "";

  const statusHtml = `
    <span class="status-badge status-badge--${statusSafe}">
      <span class="status-badge__dot" aria-hidden="true"></span>${statusSafe}
    </span>
    ${project.notes ? `<p class="spec-note">${escapeHtml(project.notes)}</p>` : ""}
  `;

  return `
    <aside class="spec-sheet" aria-label="Project specifications">
      <div class="spec-sheet__header">
        <span>Specifications</span>
        <span>NO. ${escapeHtml(project.number || "—")}</span>
      </div>
      <dl class="spec-list">
        ${renderSpecRow("Status", statusHtml)}
        ${renderSpecRow("Category", project.category ? `<span class="vibe-chip vibe-chip--model">${escapeHtml(project.category)}</span>` : "")}
        ${renderSpecRow("Platform", project.platform ? escapeHtml(project.platform) : "")}
        ${renderSpecRow("Stack", stackHtml)}
        ${renderSpecRow("Release", project.releaseTag ? `<code>${escapeHtml(project.releaseTag)}</code>` : "")}
        ${renderSpecRow("Updated", escapeHtml(formatDate(project.date)))}
      </dl>
    </aside>
  `;
}

function renderActionLinks(project) {
  const buttons = [];
  if (isSafeExternalUrl(project.links?.live)) {
    buttons.push(
      `<a class="btn btn--primary" href="${escapeHtml(project.links.live)}" target="_blank" rel="noopener noreferrer">Open Live ↗</a>`
    );
  }
  if (isSafeExternalUrl(project.links?.download)) {
    const primaryClass = buttons.length === 0 ? "btn btn--primary" : "btn";
    buttons.push(
      `<a class="${primaryClass}" href="${escapeHtml(project.links.download)}" target="_blank" rel="noopener noreferrer">Download Release ↓</a>`
    );
  }
  if (isSafeExternalUrl(project.links?.repo)) {
    const primaryClass = buttons.length === 0 ? "btn btn--primary" : "btn";
    buttons.push(
      `<a class="${primaryClass}" href="${escapeHtml(project.links.repo)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`
    );
  }
  return buttons.join("");
}

function renderMediaStage(project) {
  const items =
    project.media?.gallery && project.media.gallery.length
      ? project.media.gallery
      : [
          {
            type: "image",
            src: project.media.cover,
            alt: project.media.coverAlt || project.title,
            caption: project.tagline,
          },
        ];

  activeGallery = items;
  activeMediaIndex = 0;

  const thumbsHtml =
    items.length > 1
      ? `<div class="media-thumbs" role="list" aria-label="Media thumbnails">
          ${items
            .map((item, idx) => {
              const safeSrc = escapeHtml(sanitizeRelativePath(item.poster || item.src));
              return `
                <button type="button" class="media-thumb" data-index="${idx}" aria-current="${idx === 0}" aria-label="View slide ${idx + 1}">
                  <img src="${safeSrc}" alt="" loading="lazy">
                </button>
              `;
            })
            .join("")}
        </div>`
      : "";

  return `
    <section class="media-stage" aria-label="Project media">
      <div class="media-stage__viewport" id="media-viewport"></div>
      <div class="media-stage__bar">
        <p class="media-stage__caption" id="media-caption"></p>
        <button type="button" class="btn" id="open-lightbox-btn">Expand ⤢</button>
      </div>
      ${thumbsHtml}
    </section>
  `;
}

function renderAdjacentNav(prev, next) {
  if (!prev && !next) return "";
  const prevCard = prev
    ? `<a class="entry-nav__card" href="./project.html?slug=${encodeURIComponent(prev.slug)}">
         <span class="entry-nav__dir">← Previous · NO. ${escapeHtml(prev.number || "")}</span>
         <span class="entry-nav__title">${escapeHtml(prev.title)}</span>
       </a>`
    : `<div class="entry-nav__card" aria-hidden="true"></div>`;

  const nextCard = next
    ? `<a class="entry-nav__card entry-nav__card--next" href="./project.html?slug=${encodeURIComponent(next.slug)}">
         <span class="entry-nav__dir">Next · NO. ${escapeHtml(next.number || "")} →</span>
         <span class="entry-nav__title">${escapeHtml(next.title)}</span>
       </a>`
    : `<div class="entry-nav__card entry-nav__card--next" aria-hidden="true"></div>`;

  return `<nav class="entry-nav" aria-label="Adjacent projects">${prevCard}${nextCard}</nav>`;
}

function bindCopyButtons(container) {
  for (const btn of container.querySelectorAll("[data-copy-specimen]")) {
    btn.addEventListener("click", async () => {
      const figure = btn.closest(".code-specimen");
      const code = figure ? figure.querySelector("pre code")?.textContent || "" : "";
      if (!code) return;
      try {
        await navigator.clipboard.writeText(code);
        const orig = btn.textContent;
        btn.textContent = "Copied";
        setTimeout(() => {
          btn.textContent = orig;
        }, 1600);
      } catch {
        btn.textContent = "Select & Copy";
      }
    });
  }
}

async function init() {
  initTheme();
  bindLightboxControls();

  const root = document.getElementById("detail-root");
  const params = new URLSearchParams(window.location.search);
  const slug = params.get("slug");

  try {
    const catalog = await loadCatalog();
    const siteTitle = catalog.site?.title || "disc-source";
    const brandEl = document.getElementById("site-brand");
    if (brandEl) brandEl.textContent = siteTitle;

    const project = getProjectBySlug(catalog, slug);
    if (!project) {
      document.title = `Not Found — ${siteTitle}`;
      root.innerHTML = `
        <section class="catalog-section">
          <div class="container">
            <div class="state-panel">
              <h1 class="state-panel__title">Project not found</h1>
              <p class="state-panel__text">No repository entry matches slug <code>${escapeHtml(slug || "(empty)")}</code>.</p>
              <a class="btn btn--primary" href="./index.html">← Return to Index</a>
            </div>
          </div>
        </section>
      `;
      return;
    }

    const { prev, next, index } = getAdjacentProjects(catalog, project.slug);
    const total = catalog.projects.length;
    const entryNum = project.number || String(index + 1).padStart(2, "0");

    document.title = `${project.title} — ${siteTitle}`;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute("content", project.tagline);

    const counterEl = document.getElementById("detail-counter");
    if (counterEl) {
      counterEl.textContent = `PROJECT ${entryNum} / ${String(total).padStart(2, "0")}`;
    }

    let storyHtml = "";
    let storyHeadings = [];
    try {
      const md = await loadMarkdown(project.storyFile);
      const rendered = renderMarkdownWithToc(md);
      storyHtml = rendered.html;
      storyHeadings = rendered.headings;
    } catch {
      storyHtml = `<p>Documentation unavailable for this repository.</p>`;
    }

    root.innerHTML = `
      <section class="detail-header">
        <div class="container">
          <nav class="breadcrumb" aria-label="Breadcrumb">
            <a href="./index.html">Index</a>
            <span aria-hidden="true">/</span>
            <span>No. ${escapeHtml(entryNum)}</span>
          </nav>
          <div class="detail-header__grid">
            <div class="detail-header__main">
              <h1 class="detail-title">${escapeHtml(project.title)}</h1>
              <p class="detail-tagline">${escapeHtml(project.tagline)}</p>
            </div>
            <div class="detail-header__actions">
              ${renderActionLinks(project)}
            </div>
          </div>
        </div>
      </section>

      <section class="detail-body">
        <div class="container">
          <div class="detail-body__grid">
            <div class="detail-rail">
              ${renderSpecSheet(project)}
              ${renderToc(storyHeadings)}
            </div>
            <div class="detail-main">
              ${renderMediaStage(project)}
              <div class="doc-section-bar">
                <span>Documentation &amp; Usage</span>
                <span>${escapeHtml(project.title)}</span>
              </div>
              <article class="prose" id="project-story">
                ${storyHtml}
              </article>
              ${renderAdjacentNav(prev, next)}
            </div>
          </div>
        </div>
      </section>
    `;

    updateMainMedia(0);
    bindTocScrollSpy(storyHeadings);

    for (const thumb of document.querySelectorAll(".media-thumb")) {
      thumb.addEventListener("click", () => {
        updateMainMedia(Number(thumb.dataset.index));
      });
    }

    const expandBtn = document.getElementById("open-lightbox-btn");
    if (expandBtn) {
      expandBtn.addEventListener("click", () => openLightbox(activeMediaIndex));
    }

    bindCopyButtons(root);
  } catch (err) {
    root.innerHTML = `
      <section class="catalog-section">
        <div class="container">
          <div class="state-panel">
            <h1 class="state-panel__title">Unable to load project</h1>
            <p class="state-panel__text">${escapeHtml(err.message)}</p>
            <a class="btn" href="./index.html">← Return to Index</a>
          </div>
        </div>
      </section>
    `;
  }
}

init();
