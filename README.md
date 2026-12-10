# disc-source

Systems tools, debuggers, binary internals, and compact desktop utilities.

Browse screenshots, release links, and project details on the **[web index →](https://disc-source.github.io/disc-source/)**

---

## Debugging & Binary Internals

| Project | Summary | Stack | Latest |
| --- | --- | --- | --- |
| [**Archer**](https://github.com/disc-source/Archer) | Graphical debugger frontend with source-first and OllyDbg/x64dbg-style disassembly, registers, memory, and hex panes (`LLDB-DAP` & `GDB/MI3`). | SwiftUI, AppKit, CoreText | [`v0.2.1`](https://github.com/disc-source/Archer/releases/tag/v0.2.1) |
| [**Machete**](https://github.com/disc-source/Machete) | Mach-O binary inspector showing headers, load commands, `__LINKEDIT` layout, symbols, strings, code signatures, and ObjC/Swift metadata. | Swift, SwiftUI, MachOParser | [`v1.2.0`](https://github.com/disc-source/Machete/releases/tag/v1.2.0) |
| [**MachAtlas**](https://github.com/disc-source/MachAtlas) | Four-view Mach-O explorer mapping every byte with entropy visualization and page-by-page SHA-256 code signature verification. | Swift 6, SwiftUI, MachOParser | — |
| [**MachOParser**](https://github.com/disc-source/MachOParser) | Presentation-free Swift 6 library and `binspect` CLI parsing Mach-O binaries, universal slices, and `ar` archives directly from bytes. | Swift 6, SwiftPM, CLI | — |

## Menu Bar Utilities

| Project | Summary | Stack | Latest |
| --- | --- | --- | --- |
| [**QuickSlots**](https://github.com/disc-source/QuickSlots) | Menu bar switcher for instant `1–9` app and window jumping with a floating mini HUD (`⌥Tab`). | SwiftUI, AppKit, Carbon, CGEventTap | [`v1.0.1`](https://github.com/disc-source/QuickSlots/releases/tag/v1.0.1) |
| [**Scratchpad**](https://github.com/disc-source/Scratchpad) | Lightweight menu bar scratchpad with global hotkey, instant focus, inline find, and auto-save. | SwiftUI, AppKit, SMAppService | [`v1.0.0`](https://github.com/disc-source/Scratchpad/releases/tag/v1.0.0) |
| [**NetAlive**](https://github.com/disc-source/NetAlive) | Real-time menu bar network monitor with throughput, HTTPS reachability probes, Wi-Fi diagnostics, and a local port manager. | SwiftUI, AppKit, NWPathMonitor, CoreWLAN | — |

---

## About

Tools for inspecting how software works and staying out of the way—built primarily with Swift, AppKit, and Darwin APIs. Many of the projects here are vibecoded tools and explorations.

<sub>Looking to preview or update the web index? See [SITE.md](SITE.md).</sub>
