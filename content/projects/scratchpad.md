## Overview

**Scratchpad** is a lightweight menu bar notepad built with SwiftUI and AppKit. It runs as a menu-bar-only utility (`LSUIElement = true`, no Dock icon) for instant plain-text capture from anywhere.

## Features

- **Menu Bar Only**: Lives quietly in the menu bar with a custom scratchpad icon and no Dock footprint.
- **Global Hotkey**: Record an optional system-wide keyboard shortcut to toggle Scratchpad from any app—no Accessibility permission required.
- **Instant Focus & Auto-Save**: Opens with immediate keyboard focus and automatically writes UTF-8 plain text as you type.
- **Native Editing**: Full undo/redo (`⌘Z` / `⇧⌘Z`), inline find bar (`⌘F`), monospace/sans-serif toggle, font size controls (10pt–24pt), copy all, clear note with confirmation, and live word/character count.
- **Start at Login**: Registers with Login Items (`SMAppService.mainApp`) when run as a packaged `.app` bundle.

## How to Use

### Opening & Closing

- Click the **Scratchpad** icon in the menu bar to open or dismiss the popover.
- If a global hotkey is configured, press it from any application to open Scratchpad, and press it again to dismiss and return focus to your previous app.

### Setting a Global Hotkey

1. Open Scratchpad and click **Add Hotkey** (or the current shortcut badge) in the bottom-left corner.
2. Press any shortcut that includes `⌘`, `⌥`, or `⌃` (such as `⌥Space`, `⌘D`, or `⌥⌘N`), or any function key (`F1`–`F20`).
3. Press `Esc` while recording to cancel without changing your hotkey.
4. Click `×` next to the shortcut badge (or press `⌫` while recording) to clear the hotkey.

### Toolbar & Editing Shortcuts

| Action | Control / Shortcut |
| --- | --- |
| Toggle Monospace / Sans-Serif | `</>` / `Aa` button in header |
| Decrease / Increase Font Size | `A-` / `A+` buttons in header (10pt – 24pt) |
| Copy All | Copy button in header |
| Clear Note | Trash button in header (asks for confirmation) |
| Find in Note | `⌘F` |
| Undo / Redo | `⌘Z` / `⇧⌘Z` |
| Start at Login | Checkbox in footer |
| Quit Scratchpad | `Quit` button or `⌘Q` |

## Notes Storage

Notes are stored as plain UTF-8 text at:

```text
~/Library/Application Support/Scratchpad/notes.txt
```

If you previously used **Tiny Text Editor**, existing notes at `~/Library/Application Support/TinyTextEditor/notes.txt` migrate automatically on first launch.

## Requirements & Installation

Requires macOS 13.0 (Ventura) or later and Xcode Command Line Tools (`xcode-select --install`) or Xcode to build locally:

```bash
# Build Scratchpad.app into ./build/
./scripts/build_app.sh

# Build, install to /Applications, and launch
./scripts/build_app.sh --install --open
```

Prebuilt `.dmg` and `.zip` packages (`v1.0.0`) with SHA-256 checksums are available on [GitHub Releases](https://github.com/disc-source/Scratchpad/releases/tag/v1.0.0).
