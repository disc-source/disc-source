/**
 * Zero-dependency XSS-safe Markdown renderer for project documentation.
 * Supports headings, paragraphs, bold, italic, inline code, links, images, lists,
 * blockquotes, horizontal rules, and fenced code blocks with one-click copy.
 */

import { escapeHtml } from "./data.js";

function sanitizeUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("mailto:") ||
    trimmed.startsWith("./") ||
    trimmed.startsWith("#") ||
    /^[a-zA-Z0-9._/-]+$/.test(trimmed)
  ) {
    return trimmed;
  }
  return "#";
}

function renderInline(rawText) {
  let text = escapeHtml(rawText);

  const codeTokens = [];
  text = text.replace(/`([^`]+)`/g, (_, code) => {
    const idx = codeTokens.length;
    codeTokens.push(`<code>${code}</code>`);
    return `@@CODE_${idx}@@`;
  });

  text = text.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, src) => {
    const safeSrc = escapeHtml(sanitizeUrl(src));
    return `<img src="${safeSrc}" alt="${alt}" loading="lazy">`;
  });

  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const safeHref = escapeHtml(sanitizeUrl(url));
    const isExternal = safeHref.startsWith("http://") || safeHref.startsWith("https://");
    const attrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
    return `<a href="${safeHref}"${attrs}>${label}</a>`;
  });

  text = text.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  text = text.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");

  text = text.replace(/@@CODE_(\d+)@@/g, (_, idx) => codeTokens[Number(idx)] || "");
  return text;
}

function renderCodeBlock(lang, content) {
  const normalizedLang = (lang || "").trim().toLowerCase();
  const label = normalizedLang ? normalizedLang.toUpperCase() : "Code";
  const escaped = escapeHtml(content.replace(/\n$/, ""));

  return [
    `<figure class="code-specimen">`,
    `<figcaption class="code-specimen__head">`,
    `<span>${escapeHtml(label)}</span>`,
    `<button type="button" class="code-specimen__copy" data-copy-specimen>Copy</button>`,
    `</figcaption>`,
    `<pre><code>${escaped}</code></pre>`,
    `</figure>`,
  ].join("");
}

export function renderMarkdown(markdown) {
  const lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];

  let i = 0;
  let paragraph = [];

  function flushParagraph() {
    if (paragraph.length === 0) return;
    out.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
    paragraph = [];
  }

  while (i < lines.length) {
    const line = lines[i];

    const fenceMatch = line.match(/^```(.*)$/);
    if (fenceMatch) {
      flushParagraph();
      const lang = fenceMatch[1].trim();
      const block = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith("```")) {
        block.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push(renderCodeBlock(lang, block.join("\n")));
      continue;
    }

    if (!line.trim()) {
      flushParagraph();
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      flushParagraph();
      out.push("<hr>");
      i += 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      const level = headingMatch[1].length;
      out.push(`<h${level}>${renderInline(headingMatch[2].trim())}</h${level}>`);
      i += 1;
      continue;
    }

    if (line.startsWith(">")) {
      flushParagraph();
      const quoteLines = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        quoteLines.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      out.push(`<blockquote><p>${renderInline(quoteLines.join(" "))}</p></blockquote>`);
      continue;
    }

    if (/^[-*+]\s+/.test(line)) {
      flushParagraph();
      const items = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^[-*+]\s+/, ""))}</li>`);
        i += 1;
      }
      out.push(`<ul>${items.join("")}</ul>`);
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      flushParagraph();
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${renderInline(lines[i].replace(/^\d+\.\s+/, ""))}</li>`);
        i += 1;
      }
      out.push(`<ol>${items.join("")}</ol>`);
      continue;
    }

    paragraph.push(line.trim());
    i += 1;
  }

  flushParagraph();
  return out.join("\n");
}
