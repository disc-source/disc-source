## Overview

**MachAtlas** explores Mach-O binaries—executables, universal binaries, dylibs, bundles, and object files. It maps every byte of a file, links each decoded field bidirectionally to its bytes, and verifies code signatures page by page.

## Four Views of One File

- **Structure (`⌘1`)**: Header, load commands, sections, dyld info, symbols, and signature as an outline paired with a field table and linked hex view. Selecting a field highlights its bytes; clicking a byte selects its field.
- **Layout (`⌘2`)**: Segments and sections drawn to scale with a byte map that visualizes entropy to highlight compressed, encrypted, or zero-padded regions.
- **Symbols (`⌘3`)**: Imported, exported, and local symbols grouped by library and filterable.
- **Signature (`⌘4`)**: Decoded code-signing SuperBlob and CodeDirectory, with background SHA-256 verification of every code page showing matches and mismatches.

Additional highlights:

- **Proportional File Layout Strip**: Draws the whole slice (header, load commands, zero fill, sections, `__LINKEDIT`, signature) to scale—click any region to jump to it.
- **Memory-Mapped & Safe**: Files parse off the main thread; `.app` and `.framework` bundles automatically resolve their main executable; damaged files still open with structural issues surfaced in a banner.
- **Universal Binaries**: Switch slices from the sidebar or choose a slice from the welcome window.

## Getting Started

Requires macOS 14+ and Swift 6 (Xcode or Command Line Tools):

```bash
git clone https://github.com/disc-source/MachAtlas.git
cd MachAtlas
swift run MachAtlas
```

SwiftPM fetches [MachOParser](./project.html?slug=machoparser) automatically on first build. To work on the parser locally alongside MachAtlas, run `swift package edit MachOParser --path ../MachOParser`.

To build a standalone `.app` bundle for `/Applications`:

```bash
scripts/package_app.sh   # writes dist/MachAtlas.app and dist/MachAtlas-macos-arm64.zip
```

## How to Use

Open a file from the welcome window, via **File ▸ Open (`⌘O`)**, or by dragging it onto any window. **Help ▸ Open Sample Binary** opens the built-in universal `hello` binary.

### Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `⌘O` | Open a file |
| `⇧⌘A` | Open an app from `/Applications` |
| `⇧⌘G` | Go to a typed or pasted file path |
| `⇧⌘1` | Show the welcome window |
| `⌘1` – `⌘4` | Switch views: Structure, Layout, Symbols, Signature |
| `⌘[` / `⌘]` | Navigate Back / Forward |
| `⌃⌘S` | Show or hide the structure sidebar |
| `⌥⌘I` | Show or hide the inspector |

### Launch Options

Useful for scripting and automated inspection:

```bash
swift run MachAtlas --open /usr/lib/dyld   # open a file directly
swift run MachAtlas --sample               # open the built-in sample binary
swift run MachAtlas --view layout          # open sample in layout | symbols | signature
```

> Pass `--sample` on its own. AppKit parses `-key value` pairs from the command line, so combining `--sample --view layout` causes AppKit to treat `layout` as a document path.

## Development & Testing

```bash
scripts/test.sh        # unit tests (Swift Testing; works with CLT alone)
scripts/ui_flows.sh    # automated Accessibility UI flow tests
scripts/make_icon.sh   # render AppIconArt to Assets/AppIcon.icns & .png
open Package.swift     # open in Xcode
```

| Environment Variable | Effect |
| --- | --- |
| `MACH_TRACE_ACTIONS=1` | Log every dispatched action and welcome-window event to stderr |
| `MACH_DEFAULTS_SUITE=<name>` | Isolate settings and recent files in a separate defaults domain |

## Architecture

MachAtlas uses unidirectional data flow with pure `Equatable` SwiftUI views:

```text
MachOFile (immutable model) ─┐
                             ├─► selectors (pure funcs) ─► Props (Hashable) ─► pure Views
ExplorerState (one struct) ──┘                                                      │
      ▲                                                                             │
      └──── ExplorerReducer.reduce(state, action) ◄── ExplorerAction ◄── Send ◄─────┘
```

| Module | Responsibility |
| --- | --- |
| `MachOCore` | Immutable `Sendable` models (`MachOFile`, `Slice`, `LoadCommand`, `Segment`, `Section`, `Symbol`), `Fmt`, `MachOFileSource`, `SignatureVerifier`, and `SampleHello` fixture |
| `MachOUI` | `Theme` tokens, `AppIconArt`, `ExplorerState` / `ExplorerAction` / `ExplorerReducer` / `ExplorerStore`, memoized `Selectors/`, pure `Components/`, `Screens/`, and `Welcome/` |
| `MachOBridge` | Sole module importing `MachOParser`; maps 1:1 parser structs onto `MachOCore` models (`ParserFileSource`, `MachOFileMapper`, `FilePeek`) |
| `MachAtlas` | App entry point, window scenes, open panels, launch options, and menu commands |
