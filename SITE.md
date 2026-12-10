# disc-source — Site Maintenance Guide

This repository hosts the static software index website alongside the GitHub profile README. Built with plain HTML, CSS, ES modules, JSON, and Markdown—ready for GitHub Pages with no build step.

## Preview Locally

Serve the directory with Python 3 (or any static HTTP server):

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Adding a Repository

1. **Add screenshots or artwork** under `assets/projects/<slug>/`.
2. **Add project details** in `content/projects/<slug>.md`.
3. **Add an entry** to `data/projects.json`:
   ```json
   {
     "slug": "my-app",
     "number": "08",
     "title": "My App",
     "tagline": "Short summary of what the software does.",
     "date": "2026-12-11",
     "status": "shipped",
     "category": "Menu Bar",
     "platform": "macOS 14+",
     "releaseTag": "v1.0.0",
     "notes": "Requires macOS 14+ or Swift 6.",
     "featured": false,
     "stack": ["SwiftUI", "AppKit"],
     "links": {
       "repo": "https://github.com/disc-source/my-app",
       "download": "https://github.com/disc-source/my-app/releases/tag/v1.0.0"
     },
     "media": {
       "cover": "assets/projects/my-app/screenshot.png",
       "coverAlt": "Screenshot of My App",
       "fit": "cover",
       "gallery": [
         {
           "type": "image",
           "src": "assets/projects/my-app/screenshot.png",
           "alt": "Screenshot of My App",
           "caption": "Main window."
         }
       ]
     },
     "storyFile": "content/projects/my-app.md"
   }
   ```
4. **Validate before pushing**:
   ```bash
   python3 scripts/validate.py
   python3 -m unittest discover -s tests -v
   ```

## Deploying to GitHub Pages

Push to `main` and enable **Settings → Pages → Source: GitHub Actions**. The workflow in `.github/workflows/pages.yml` validates the catalog, runs the smoke tests, and deploys automatically.
