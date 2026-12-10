/**
 * Catalog data loader, filtering, and facet helpers.
 * Uses strictly relative paths so the site works at root or any GitHub Pages subpath.
 */

const CATALOG_URL = "./data/projects.json";

export async function loadCatalog() {
  const response = await fetch(CATALOG_URL, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Failed to load catalog (${response.status} ${response.statusText})`);
  }
  const data = await response.json();
  if (!data || !Array.isArray(data.projects)) {
    throw new Error("Catalog JSON is missing a valid 'projects' array.");
  }
  return data;
}

export async function loadMarkdown(path) {
  const safePath = sanitizeRelativePath(path);
  const response = await fetch(safePath, { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Failed to load documentation (${response.status})`);
  }
  return response.text();
}

export function sanitizeRelativePath(path) {
  if (typeof path !== "string" || !path.trim()) {
    throw new Error("Invalid file path.");
  }
  const trimmed = path.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }
  if (trimmed.startsWith("/") || trimmed.includes("..")) {
    throw new Error(`Disallowed path: ${trimmed}`);
  }
  return trimmed.startsWith("./") ? trimmed : `./${trimmed}`;
}

export function getProjectBySlug(catalog, slug) {
  if (!slug) return null;
  return catalog.projects.find((p) => p.slug === slug) || null;
}

export function getAdjacentProjects(catalog, slug) {
  const index = catalog.projects.findIndex((p) => p.slug === slug);
  if (index === -1) return { prev: null, next: null, index: -1 };
  return {
    prev: index > 0 ? catalog.projects[index - 1] : null,
    next: index < catalog.projects.length - 1 ? catalog.projects[index + 1] : null,
    index,
  };
}

export function extractFacets(projects) {
  const categories = new Set();
  const statuses = new Set();

  for (const project of projects) {
    if (project.status) statuses.add(project.status);
    if (project.category) categories.add(project.category);
  }

  return {
    categories: Array.from(categories).sort((a, b) => a.localeCompare(b)),
    statuses: Array.from(statuses),
  };
}

export function filterProjects(projects, { status = "all", category = "all", query = "" } = {}) {
  const q = query.trim().toLowerCase();

  return projects.filter((project) => {
    if (status !== "all" && project.status !== status) {
      return false;
    }
    if (category !== "all" && project.category !== category) {
      return false;
    }
    if (q) {
      const haystack = [
        project.title,
        project.tagline,
        project.category,
        project.platform,
        project.status,
        project.releaseTag,
        ...(project.stack || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(q)) {
        return false;
      }
    }
    return true;
  });
}

export function formatDate(isoDate) {
  if (!isoDate) return "—";
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    timeZone: "UTC",
  });
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function isSafeExternalUrl(url) {
  if (typeof url !== "string") return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("mailto:")
  );
}
