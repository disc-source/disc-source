"""Unit & HTTP smoke tests for disc-source static index."""

from __future__ import annotations

import functools
import http.server
import json
import sys
import tempfile
import threading
import unittest
import urllib.request
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "scripts"))

import validate  # noqa: E402


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args) -> None:  # noqa: A002
        return


class ValidatorTests(unittest.TestCase):
    def test_real_catalog_is_valid(self) -> None:
        errors, stats = validate.validate_catalog(REPO_ROOT)
        self.assertEqual(errors, [], f"Unexpected validation errors: {errors}")
        self.assertGreaterEqual(stats["projects"], 7)

    def test_rejects_duplicate_slug_and_bad_status(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            (root / "data").mkdir()
            (root / "story.md").write_text("# Hi\n", encoding="utf-8")
            (root / "cover.svg").write_text("<svg/>", encoding="utf-8")
            bad = {
                "schemaVersion": 1,
                "projects": [
                    {
                        "slug": "dup",
                        "title": "One",
                        "tagline": "First",
                        "category": "Menu Bar",
                        "platform": "macOS 14+",
                        "date": "2026-12-10",
                        "status": "shipped",
                        "stack": ["Swift"],
                        "media": {"cover": "cover.svg", "gallery": []},
                        "storyFile": "story.md",
                    },
                    {
                        "slug": "dup",
                        "title": "Two",
                        "tagline": "Second",
                        "category": "Menu Bar",
                        "platform": "macOS 14+",
                        "date": "2026-12-10",
                        "status": "broken-status",
                        "stack": ["Swift"],
                        "media": {"cover": "missing.png", "gallery": []},
                        "storyFile": "missing.md",
                    },
                ],
            }
            manifest = root / "data" / "projects.json"
            manifest.write_text(json.dumps(bad), encoding="utf-8")
            errors, _ = validate.validate_catalog(root, manifest)
            joined = "\n".join(errors)
            self.assertIn("duplicate slug", joined)
            self.assertIn("broken-status", joined)
            self.assertIn("missing.png", joined)
            self.assertIn("missing.md", joined)


class StaticServerSmokeTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        handler = functools.partial(QuietHandler, directory=str(REPO_ROOT))
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()

    def fetch(self, path: str) -> tuple[int, str, bytes]:
        url = f"http://127.0.0.1:{self.port}/{path.lstrip('/')}"
        with urllib.request.urlopen(url, timeout=5) as resp:
            return resp.status, resp.headers.get("Content-Type", ""), resp.read()

    def test_core_pages_and_assets_serve_200(self) -> None:
        core_paths = [
            "index.html",
            "project.html",
            "assets/favicon.svg",
            "css/tokens.css",
            "css/layout.css",
            "css/components.css",
            "js/theme.js",
            "js/data.js",
            "js/markdown.js",
            "js/gallery.js",
            "js/detail.js",
            "data/projects.json",
        ]
        for path in core_paths:
            status, _, body = self.fetch(path)
            self.assertEqual(status, 200, f"Failed fetching {path}")
            self.assertGreater(len(body), 0, f"Empty body for {path}")

    def test_all_catalog_stories_and_media_serve_200(self) -> None:
        _, _, raw = self.fetch("data/projects.json")
        catalog = json.loads(raw.decode("utf-8"))
        for project in catalog["projects"]:
            status, _, story = self.fetch(project["storyFile"])
            self.assertEqual(status, 200, f"Missing story for {project['slug']}")
            self.assertIn(b"## ", story)

            status, _, cover = self.fetch(project["media"]["cover"])
            self.assertEqual(status, 200, f"Missing cover for {project['slug']}")
            self.assertGreater(len(cover), 100)

            for item in project["media"].get("gallery", []):
                status, _, media_bytes = self.fetch(item["src"])
                self.assertEqual(status, 200, f"Missing gallery media {item['src']}")
                self.assertGreater(len(media_bytes), 100)


if __name__ == "__main__":
    unittest.main()
