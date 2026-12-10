## Overview

**Machete** opens Mach-O binaries and presents their structure as a navigable tree: header, load commands, segments and sections, symbols, strings, the `__LINKEDIT` layout (every table, with alignment padding and unclaimed bytes flagged), code signature, and Objective-C and Swift metadata.

Written in Swift and SwiftUI with zero third-party dependencies, it parses every file directly through [MachOParser](./project.html?slug=machoparser) without calling `otool`, `nm`, or `codesign`. Requires macOS 14 or later.

## Supported Files

- **Thin Mach-O files**: executables, dylibs, bundles, object files (`.o`), dSYM DWARF companions, kernel extensions, `dyld`.
- **Universal (fat) binaries**: each architecture slice appears as a top-level node. The toolbar picker (or `⌃⌘1`, `⌃⌘2`…) switches slices; the host architecture is selected first.
- **Static libraries (`.a`)**: each archived object file is listed as its own image.
- **Bundles**: `.app`, `.framework`, `.kext`, and `.bundle` resolve to their main executable; `.dSYM` resolves to the DWARF file in `Contents/Resources/DWARF`.

Files always open read-only via **File › Open (`⌘O`)**, **Open Recent**, drag-and-drop onto a window, or dropping onto the Dock icon.

## How to Use

| Pane | Purpose |
| --- | --- |
| Sidebar | The structure tree. Arrow keys move through nodes; `→` and `←` expand and collapse. |
| Content | Sortable table for the selected node (sections, symbols, libraries, strings, classes, etc.). Click a column header to sort; right-click a header to toggle columns. |
| Inspector | Every field of the selected row (or node), above a byte-colored hex view with the item's byte range highlighted. |

### Navigation & Shortcuts

| Action | Shortcut / Control |
| --- | --- |
| Open file | `⌘O` |
| Switch universal slices | `⌃⌘1`, `⌃⌘2`, … |
| Filter current table | `⌘F` (matches name, demangled name, type, or details) |
| Copy selected row values | `⌘C` (context menu also offers Copy Address & Show in Hex View `⌥⌘H`) |
| Export selected node (JSON or text) | `⌘E` (**File › Export Selection…**) |
| Export full file summary | `⇧⌘E` (**File › Export File Summary…**) |
| Toggle raw vs. demangled Swift/C++ names | `⇧⌘D` (**View › Demangle Symbol Names**) |

- Addresses and offsets display in hex; hovering a human-readable size reveals the exact byte count.
- Offsets are measured from the start of the image (matching `otool`'s convention for universal slices).
- Clicking any byte in the hex view selects the most specific structure containing it and reveals it in the sidebar.
- Window size, column widths, visible columns, expanded nodes, and selection are remembered per file.

## Building & Scripts

Builds with SwiftPM and Command Line Tools (Xcode is not required):

```sh
swift run Machete              # build and run straight from .build
swift run Machete /bin/ls      # build and open a binary directly
```

To build a proper `.app` bundle (signed ad hoc with sandbox entitlements and registered with Launch Services for **Open With** and Dock drop):

```sh
scripts/run.sh                 # build release app bundle and open it (CONFIG=debug for debug)
scripts/run.sh /bin/ls         # build and open a file in it
scripts/run.sh test            # run the parser's unit tests
scripts/run.sh cli /bin/ls     # run the binspect command-line viewer
swift scripts/make-icon.swift  # redraw the app icon
```

To co-develop alongside a local checkout of [MachOParser](./project.html?slug=machoparser):

```sh
swift package edit MachOParser --path ../MachOParser
```

Prebuilt `arm64` archives (`Machete-1.2.0-macOS-arm64.zip` + SHA-256 checksum) are published on [GitHub Releases](https://github.com/disc-source/Machete/releases/tag/v1.2.0).

## Architecture

```text
Package.swift                  App executable; links MachOParser
App/                           SwiftUI app (macOS 14+)
  MacheteApp.swift             DocumentGroup(viewing:), menu commands
  Model/
    DocumentModel.swift        Per-window loading, selection, filtering, export, persistence
    Tree.swift                 Sidebar nodes (NodeKind) and TreeBuilder
    Analysis.swift             Background per-image analysis (symbols, strings, ObjC/Swift)
    ContentBuilder.swift       Node → table rows, row/node → inspector fields
    Rows.swift                 Row, TableSpec, RowComparator, inspector types
    Support.swift              Formatting, plain-language errors, JSON/text export
  Views/
    DocumentView.swift         NavigationSplitView, toolbar, search, drop target, exporter
    SidebarView.swift          Outline built from DisclosureGroups
    ContentColumn.swift        NSTableView-backed sortable table with context menu
    InspectorColumn.swift      Grouped fields plus hex panel
    HexView.swift              AppKit NSView drawing only dirty-rect rows
    WindowSupport.swift        Per-document frame and split autosave; ⌘F focus
```

- **Memory-mapped parsing**: `ByteReader` reads directly over `Data(contentsOf:options: .alwaysMapped)` with bounds checks on every read; slices share mappings without copying.
- **Lazy analysis**: Structure tree renders immediately while heavier passes (demangled symbols, strings, exports, code signatures, Objective-C & Swift metadata) compute once off the main actor and cache per slice.
- **Dirty-rect hex view**: `HexView` only draws visible rows, keeping multi-gigabyte images responsive.

## Current Limitations

- ELF files are not supported.
- Mach-O binaries inside the `dyld` shared cache are not extracted directly.
- Legacy `LC_DYLD_INFO` bind/rebase opcodes are not expanded into individual binds; imports come from chained fixups or the symbol table.
- Because files are memory-mapped, truncating a file on disk while it is open can crash the app.
