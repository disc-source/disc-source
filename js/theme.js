/**
 * Theme Controller (light / dark)
 * Persists user preference in localStorage and respects prefers-color-scheme.
 */

const STORAGE_KEY = "disc-source-theme";

export function getPreferredTheme() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
  } catch {
    // Ignore storage access restrictions
  }
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function applyTheme(theme) {
  const normalized = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", normalized);
  updateToggleButtons(normalized);
}

function updateToggleButtons(theme) {
  const buttons = document.querySelectorAll("[data-theme-toggle]");
  const nextLabel = theme === "dark" ? "Light" : "Dark";
  for (const btn of buttons) {
    btn.setAttribute("aria-pressed", String(theme === "dark"));
    btn.setAttribute("aria-label", `Switch to ${nextLabel.toLowerCase()} theme`);
    const label = btn.querySelector("[data-theme-label]");
    if (label) {
      label.textContent = nextLabel;
    }
  }
}

export function initTheme() {
  const current =
    document.documentElement.getAttribute("data-theme") || getPreferredTheme();
  applyTheme(current);

  const buttons = document.querySelectorAll("[data-theme-toggle]");
  for (const btn of buttons) {
    btn.addEventListener("click", () => {
      const now = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(STORAGE_KEY, now);
      } catch {
        // Ignore storage write errors
      }
      applyTheme(now);
    });
  }

  if (window.matchMedia) {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", (event) => {
      try {
        if (localStorage.getItem(STORAGE_KEY)) return;
      } catch {
        // Ignore
      }
      applyTheme(event.matches ? "dark" : "light");
    });
  }
}
