## Overview

**Scratchpad** is a lightweight, native **macOS 13+** menu bar scratchpad built with SwiftUI and AppKit. It runs as a menu-bar-only utility (`LSUIElement = true`, no Dock icon) for fast plain-text notes from anywhere.

## Features

- **Global Hotkey**: Record an optional system-wide shortcut (`⌘`, `⌥`, or `⌃` combinations, or `F1`–`F20`) to toggle Scratchpad from any app without requiring Accessibility permissions.
- **Instant Focus & Auto-Save**: Opens with immediate keyboard focus and automatically writes UTF-8 text to `~/Library/Application Support/Scratchpad/notes.txt`.
- **Native macOS Editing**: Undo/redo (`⌘Z` / `⇧⌘Z`), inline find bar (`⌘F`), monospace/sans-serif toggle, font size controls, copy all, clear note, and live word/character count.
- **Start at Login**: Registers with macOS Login Items (`SMAppService.mainApp`) when run as a `.app` bundle.

## Build & Install

Requires macOS 13.0+ and Xcode Command Line Tools or Xcode:

```bash
# Build Scratchpad.app into ./build/, install to /Applications, and launch
./scripts/build_app.sh --install --open
```

Prebuilt `.dmg` and `.zip` packages (`v1.0.0`) with SHA-256 checksums are available on [GitHub Releases](https://github.com/disc-source/Scratchpad/releases/tag/v1.0.0).
