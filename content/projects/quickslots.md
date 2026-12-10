## Overview

**QuickSlots** is a lightweight menu bar utility written in Swift (SwiftUI + AppKit) for instant **1–9 app and window switching** without cycling through `⌘Tab`.

- **Zero network access, zero telemetry, zero third-party dependencies.**
- **Sub-50 ms switching** using direct `NSRunningApplication` lookups and Carbon / `CGEventTap` global hotkeys.
- **Near-zero idle CPU**: purely event-driven via `NSWorkspace` notifications; monitors only run while the popover, HUD, or settings window is open.

## How to Use

### 1. Launch QuickSlots

Run `./run.sh` or open `QuickSlots.app` (universal binary available on [GitHub Releases](https://github.com/disc-source/QuickSlots/releases/tag/v1.0.1)). QuickSlots lives in the menu bar (`LSUIElement = true`, no Dock icon).

- **Left-click** the menu bar icon (or press **`⌥Space`**) to open the popover.
- **Right-click** (or `Control`-click) the menu bar icon for quick access to **Slot Mode**, **Settings**, **Accessibility**, and **Quit**.

### 2. Assign Apps to Slots (1–9)

In **Pinned** mode (default), assign apps to slots `1` through `9` in three ways:

- **Drag and drop**: Drag any app from the **Running Apps** list onto a slot `1`–`9`.
- **Keyboard assignment**: Open the popover, highlight a running app with **`↑` / `↓`** (or click), and press **`1`–`9`** to assign it. While filtering with search text, press **`⌘1`–`⌘9`** to assign the highlighted match.
- **Reorder or clear**: Drag one slot onto another to swap or move it; hover over an occupied slot and click **`×`** to clear it.

> Pinned slots are saved by bundle ID in `UserDefaults` and persist across restarts. If a pinned app isn't running (`closed`), pressing its slot hotkey launches it automatically.

### 3. Switch Apps & Cycle Windows

- **From anywhere**: Press **`⌥1` … `⌥9`** to jump straight to that slot's app. Hidden apps unhide and minimized windows restore automatically across full-screen apps, Spaces, and monitors.
- **Cycle an app's windows**: Press the **same slot hotkey again** while the app is already frontmost to cycle through all open windows (requires Accessibility permission).
- **Inside the popover**:
  - Press **`1`–`9`** immediately upon opening to focus that slot and close the popover.
  - Type anywhere to **fuzzy-filter** running apps (e.g., `vsc` → Visual Studio Code), then press **`Enter`** to focus the top match.
  - Use **`↑` / `↓`** + **`Enter`** (or double-click) to focus any listed app; press **`Esc`** to dismiss.

### 4. Mini Cmd+Tab HUD (`⌥Tab`)

- Hold **`⌥`** and tap **`Tab`** to open the floating Mini HUD showing **only your slotted apps**.
- Keep tapping **`Tab`** (or **`→`**) to step forward, **`Shift+Tab`** (or **`←`**) to step backward.
- Release **`⌥`** (or click an icon / press `Enter`) to focus the highlighted app, or press **`Esc`** to cancel.

### 5. Pinned vs. Auto (MRU) Modes

Toggle the **`Pinned` / `Auto (MRU)`** pill in the popover header (or in Settings):

- **Pinned**: Slots stay fixed to the apps you assign.
- **Auto (MRU)**: Slots `1`–`9` dynamically track your most recently used running apps without erasing your saved Pinned layout.

### 6. Settings

Click the gear icon in the popover (or right-click the menu bar icon → **Settings…**) to configure:

- **Global Modifier**: `Option (⌥)`, `Control (⌃)`, `Right Command (Right ⌘)`, or `Hyper (⌃⌥⇧⌘)`.
- **Popover Toggle Key**: `Space` (default), `Q`, `P`, `K`, `S`, or `` ` ``.
- **Mini Cmd+Tab HUD**: Enable or disable `<modifier>+Tab`.
- **Menu Bar Badge**: Show or hide the active slot number next to the menu bar icon.
- **Launch at Login**: Native `SMAppService` registration.

## Default Keyboard Shortcuts

| Context | Shortcut | Action |
| --- | --- | --- |
| Global (anywhere) | `⌥1` – `⌥9` | Focus (or launch) app in slot 1–9; press again to cycle its windows |
| Global (anywhere) | `⌥Space` | Toggle QuickSlots popover |
| Global (anywhere) | `⌥Tab` / `⌥⇧Tab` | Open & cycle Mini Cmd+Tab HUD (release `⌥` to switch) |
| Popover (idle) | `1` – `9` | Activate slot 1–9 and close popover |
| Popover (app selected) | `1` – `9` | Assign selected running app to slot 1–9 (Pinned mode) |
| Popover (filtering) | `⌘1` – `⌘9` | Assign highlighted search match to slot 1–9 (Pinned mode) |
| Popover | Type any text | Fuzzy-filter running apps |
| Popover | `↑` / `↓` + `Enter` | Select and focus any running app |
| Popover / Mini HUD | `Esc` | Dismiss without switching |

## Accessibility Permission

On first launch, QuickSlots walks through granting Accessibility access:

1. Click **Grant Accessibility Access** or open **System Settings → Privacy & Security → Accessibility**.
2. Add or enable **QuickSlots** (detected automatically without restart).

Without Accessibility permission, QuickSlots still provides instant app-level switching (`⌥1`–`⌥9`), launching closed apps, popover navigation, and the Mini HUD via Carbon `RegisterEventHotKey`. Accessibility is only required for cycling multiple windows of the active app, restoring minimized windows, and using the **Right Command** modifier (`CGEventTap`).

> If window cycling stops working after a local rebuild invalidates the ad-hoc signature, remove and re-add QuickSlots in Accessibility settings or run `tccutil reset Accessibility com.quickslots.app`.

## Building & Running

```bash
# Build release .app bundle (outputs build/QuickSlots.app)
./build.sh

# Build (if needed) and launch in the menu bar
./run.sh

# Build and install to /Applications/QuickSlots.app
./build.sh --install

# Run Swift Testing unit tests
./test.sh
```

Or open `QuickSlots.xcodeproj` in Xcode 16+ (`⌘R` to run, `⌘U` to test).

## Known Limitations

- **Window cycling across Spaces / Stage Manager**: Public `kAXWindowsAttribute` primarily exposes windows on the active Space for some apps (notably Electron apps); QuickSlots activates the app first to bring its active Space forward.
- **Secure Input Fields**: When Secure Event Input is active (password fields or Terminal's Secure Keyboard Entry), `CGEventTap` and global `NSEvent` monitors are suspended by the OS; Carbon hotkeys (`Option`, `Control`, `Hyper`) continue working.
- **System Shortcut Conflicts**: If `⌃1`–`⌃9` (Mission Control Spaces) or `⌥Space` conflict with existing bindings, change the modifier or popover key in QuickSlots Settings.
- **App Sandbox Disabled**: Required because sandboxed apps cannot use `AXUIElement` window control or global `CGEventTap` monitoring.
