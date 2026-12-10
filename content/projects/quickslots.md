## Overview

**QuickSlots** is a fast, lightweight, native **macOS 13+** menu bar app written in Swift (SwiftUI + AppKit) for instant **1–9 app and window switching** without cycling through `⌘Tab`.

## Highlights

- **Zero network access, zero telemetry, zero third-party dependencies.**
- **Sub-50 ms switching** using direct `NSRunningApplication` lookups and Carbon / `CGEventTap` global hotkeys.
- **Near-zero idle CPU**: purely event-driven via `NSWorkspace` notifications; monitors only run while the popover, HUD, or settings window is open.

## Workflow

- **Menu Bar Popover (`⌥Space`)**: View running apps, assign favorites to slots `1`–`9` via drag-and-drop or keyboard shortcuts (`↑`/`↓` then `1`–`9`, or `⌘1`–`⌘9` while searching), and reorder or swap slots.
- **Mini Cmd+Tab HUD (`⌥Tab`)**: Floating quick-access overlay for jumping straight to a numbered slot.
- **Right-click Menu**: Fast access to Slot Mode, Settings, Accessibility permissions, and Quit.

## Build & Download

```bash
# Build and launch from source
./run.sh

# Run unit tests
./test.sh
```

Universal macOS binaries (`QuickSlots-v1.0.1-macos-universal.zip` with SHA-256 checksum) are available on [GitHub Releases](https://github.com/disc-source/QuickSlots/releases/tag/v1.0.1).
