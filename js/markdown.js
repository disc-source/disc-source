/**
 * Zero-dependency XSS-safe Markdown renderer for project documentation.
 * Supports headings (with anchor IDs & TOC extraction), paragraphs, bold, italic,
 * inline code, links, images, nested lists, GFM pipe tables, blockquotes,
 * horizontal rules, and fenced code blocks with one-click copy.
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

function slugifyHeading(text, seen) {
  const base = text
    .toLowerCase()
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "section";

  const count = seen.get(base) || 0;
  seen.set(base, count + 1);
  return count === 0 ? base : `${base}-${count + 1}`;
}

function stripInlineSyntax(text) {
  return text
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .trim();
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

function splitTableRow(line) {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|") && !trimmed.endsWith("\\|")) trimmed = trimmed.slice(0, -1);

  const cells = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i += 1) {
    if (trimmed[i] === "\\" && trimmed[i + 1] === "|") {
      current += "|";
      i += 1;
    } else if (trimmed[i] === "|") {
      cells.push(current.trim());
      current = "";
    } else {
      current += trimmed[i];
    }
  }
  cells.push(current.trim());
  return cells;
}

function isTableSeparator(line) {
  if (!line || !line.includes("|")) return false;
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function parseAlignments(sepLine) {
  return splitTableRow(sepLine).map((cell) => {
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    if (left && right) return "center";
    if (right) return "right";
    return "left";
  });
}

function parseList(lines, startIndex) {
  const firstMatch = lines[startIndex].match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
  const baseIndent = firstMatch[1].length;
  const isOrdered = /^\d+\.$/.test(firstMatch[2]);
  const tag = isOrdered ? "ol" : "ul";
  const items = [];
  let i = startIndex;

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      // Check if next non-empty line continues the same list
      let look = i + 1;
      while (look < lines.length && !lines[look].trim()) look += 1;
      if (look < lines.length) {
        const nextMatch = lines[look].match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
        if (
          nextMatch &&
          nextMatch[1].length === baseIndent &&
          /^\d+\.$/.test(nextMatch[2]) === isOrdered
        ) {
          i = look;
          continue;
        }
      }
      break;
    }

    const match = line.match(/^(\s*)([-*+]|\d+\.)\s+(.*)$/);
    if (!match) break;

    const indent = match[1].length;
    const itemOrdered = /^\d+\.$/.test(match[2]);
    if (indent < baseIndent || (indent === baseIndent && itemOrdered !== isOrdered)) {
      break;
    }

    if (indent > baseIndent) {
      // Nested list attached to previous item
      const nested = parseList(lines, i);
      if (items.length > 0) {
        items[items.length - 1] += nested.html;
      } else {
        items.push(nested.html);
      }
      i = nested.nextIndex;
      continue;
    }

    let content = renderInline(match[3]);
    i += 1;

    // Consume indented continuation lines, nested lists, or indented code blocks
    while (i < lines.length) {
      const next = lines[i];
      if (!next.trim()) {
        // Peek ahead to see if indented continuation follows
        let peek = i + 1;
        while (peek < lines.length && !lines[peek].trim()) peek += 1;
        if (peek < lines.length && /^\s+```/.test(lines[peek])) {
          i = peek;
          continue;
        }
        break;
      }

      const nestedListMatch = next.match(/^(\s+)([-*+]|\d+\.)\s+(.*)$/);
      if (nestedListMatch && nestedListMatch[1].length > baseIndent) {
        const nested = parseList(lines, i);
        content += nested.html;
        i = nested.nextIndex;
        continue;
      }

      const indentedFence = next.match(/^(\s+)```(.*)$/);
      if (indentedFence && indentedFence[1].length > baseIndent) {
        const fenceIndent = indentedFence[1].length;
        const lang = indentedFence[2].trim();
        const block = [];
        i += 1;
        while (i < lines.length && !/^\s*```/.test(lines[i])) {
          block.push(lines[i].slice(Math.min(fenceIndent, lines[i].search(/\S|$/))));
          i += 1;
        }
        i += 1;
        content += renderCodeBlock(lang, block.join("\n"));
        continue;
      }

      const contMatch = next.match(/^(\s+)(\S.*)$/);
      if (contMatch && contMatch[1].length > baseIndent) {
        content += " " + renderInline(contMatch[2]);
        i += 1;
        continue;
      }

      break;
    }

    items.push(`<li>${content}</li>`);
  }

  return {
    html: `<${tag}>${items.join("")}</${tag}>`,
    nextIndex: i,
  };
}

export function renderMarkdownWithToc(markdown) {
  const lines = String(markdown || "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  const headings = [];
  const seenIds = new Map();

  let i = 0;
  let paragraph = [];

  function flushParagraph() {
    if (paragraph.length === 0) return;
    out.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
    paragraph = [];
  }

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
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

    // Blank line
    if (!line.trim()) {
      flushParagraph();
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      flushParagraph();
      out.push("<hr>");
      i += 1;
      continue;
    }

    // Headings (# to ####)
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushParagraph();
      const level = headingMatch[1].length;
      const rawHeading = headingMatch[2].trim();
      const id = slugifyHeading(rawHeading, seenIds);
      if (level === 2 || level === 3) {
        headings.push({ level, id, text: stripInlineSyntax(rawHeading) });
      }
      out.push(`<h${level} id="${escapeHtml(id)}">${renderInline(rawHeading)}</h${level}>`);
      i += 1;
      continue;
    }

    // GFM Pipe Table
    if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      flushParagraph();
      const headerCells = splitTableRow(line);
      const alignments = parseAlignments(lines[i + 1]);
      i += 2;

      const bodyRows = [];
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        bodyRows.push(splitTableRow(lines[i]));
        i += 1;
      }

      const thead =
        "<thead><tr>" +
        headerCells
          .map((cell, idx) => {
            const align = alignments[idx] || "left";
            return `<th style="text-align:${align};">${renderInline(cell)}</th>`;
          })
          .join("") +
        "</tr></thead>";

      const tbody =
        "<tbody>" +
        bodyRows
          .map(
            (row) =>
              "<tr>" +
              headerCells
                .map((_, idx) => {
                  const align = alignments[idx] || "left";
                  return `<td style="text-align:${align};">${renderInline(row[idx] || "")}</td>`;
                })
                .join("") +
              "</tr>"
          )
          .join("") +
        "</tbody>";

      out.push(`<div class="prose-table-wrap"><table>${thead}${tbody}</table></div>`);
      continue;
    }

    // Blockquote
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

    // Lists (unordered or ordered, including nested)
    if (/^\s*([-*+]|\d+\.)\s+/.test(line)) {
      flushParagraph();
      const list = parseList(lines, i);
      out.push(list.html);
      i = list.nextIndex;
      continue;
    }

    paragraph.push(line.trim());
    i += 1;
  }

  flushParagraph();
  return { html: out.join("\n"), headings };
}

export function renderMarkdown(markdown) {
  return renderMarkdownWithToc(markdown).html;
}
