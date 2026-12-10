#!/usr/bin/env python3
"""
Catalog & asset validator for disc-source.
Uses Python 3 standard library only.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

VALID_STATUSES = {"shipped", "prototype", "experiment", "archived"}
SLUG_RE = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def is_external(value: str) -> bool:
    return value.startswith("https://") or value.startswith("http://")


def validate_relative_asset(repo_root: Path, rel_path: str, label: str, errors: list[str]) -> bool:
    if not isinstance(rel_path, str) or not rel_path.strip():
        errors.append(f"{label}: path must be a non-empty string")
        return False
    if is_external(rel_path):
        return True
    if rel_path.startswith("/") or ".." in Path(rel_path).parts:
        errors.append(f"{label}: path '{rel_path}' must be relative inside the repository")
        return False
    target = (repo_root / rel_path).resolve()
    try:
        target.relative_to(repo_root.resolve())
    except ValueError:
        errors.append(f"{label}: path '{rel_path}' escapes repository root")
        return False
    if not target.is_file():
        errors.append(f"{label}: missing file '{rel_path}'")
        return False
    return True


def validate_catalog(repo_root: Path, catalog_path: Path | None = None) -> tuple[list[str], dict]:
    errors: list[str] = []
    manifest = catalog_path or (repo_root / "data" / "projects.json")

    if not manifest.is_file():
        return [f"Missing catalog file: {manifest}"], {}

    try:
        data = json.loads(manifest.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"Invalid JSON in {manifest}: {exc}"], {}

    if not isinstance(data, dict):
        return ["Catalog root must be a JSON object"], {}

    projects = data.get("projects")
    if not isinstance(projects, list) or len(projects) == 0:
        errors.append("Catalog must contain a non-empty 'projects' list")
        return errors, {"projects": 0, "assets": 0}

    seen_slugs: set[str] = set()
    asset_count = 0

    for idx, project in enumerate(projects):
        prefix = f"projects[{idx}]"
        if not isinstance(project, dict):
            errors.append(f"{prefix}: entry must be an object")
            continue

        slug = project.get("slug")
        if not isinstance(slug, str) or not SLUG_RE.match(slug):
            errors.append(f"{prefix}.slug: must be lowercase alphanumeric/hyphen (got {slug!r})")
        elif slug in seen_slugs:
            errors.append(f"{prefix}.slug: duplicate slug '{slug}'")
        else:
            seen_slugs.add(slug)
            prefix = f"project '{slug}'"

        for field in ("title", "tagline", "category", "platform"):
            val = project.get(field)
            if not isinstance(val, str) or not val.strip():
                errors.append(f"{prefix}.{field}: must be a non-empty string")

        date_val = project.get("date")
        if not isinstance(date_val, str) or not DATE_RE.match(date_val):
            errors.append(f"{prefix}.date: must be YYYY-MM-DD (got {date_val!r})")

        status = project.get("status")
        if status not in VALID_STATUSES:
            errors.append(
                f"{prefix}.status: must be one of {sorted(VALID_STATUSES)} (got {status!r})"
            )

        stack = project.get("stack")
        if not isinstance(stack, list) or len(stack) == 0:
            errors.append(f"{prefix}.stack: must be a non-empty list of strings")

        links = project.get("links", {})
        if not isinstance(links, dict):
            errors.append(f"{prefix}.links: must be an object")
        else:
            for key, url in links.items():
                if url and not (isinstance(url, str) and (url.startswith("https://") or url.startswith("http://"))):
                    errors.append(f"{prefix}.links.{key}: must start with http:// or https://")

        media = project.get("media")
        if not isinstance(media, dict):
            errors.append(f"{prefix}.media: must be an object")
        else:
            if validate_relative_asset(repo_root, media.get("cover", ""), f"{prefix}.media.cover", errors):
                asset_count += 1
            gallery = media.get("gallery", [])
            if not isinstance(gallery, list):
                errors.append(f"{prefix}.media.gallery: must be a list")
            else:
                for g_idx, item in enumerate(gallery):
                    if not isinstance(item, dict):
                        errors.append(f"{prefix}.media.gallery[{g_idx}]: must be an object")
                        continue
                    if validate_relative_asset(
                        repo_root,
                        item.get("src", ""),
                        f"{prefix}.media.gallery[{g_idx}].src",
                        errors,
                    ):
                        asset_count += 1

        if validate_relative_asset(repo_root, project.get("storyFile", ""), f"{prefix}.storyFile", errors):
            asset_count += 1

    return errors, {"projects": len(projects), "assets": asset_count}


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    errors, stats = validate_catalog(repo_root)
    if errors:
        print("Catalog validation FAILED:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print(
        f"Catalog valid: {stats['projects']} projects, {stats['assets']} referenced files verified."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
