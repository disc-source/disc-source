## Overview

**Machete** is a native **macOS 14+** application that opens Mach-O binaries and presents their full structure as a navigable tree—covering the header, load commands, segments and sections, symbols, strings, `__LINKEDIT` layout, code signatures, and Objective-C and Swift metadata.

It is written in Swift and SwiftUI with **zero third-party dependencies** and parses every file directly via [MachOParser](./project.html?slug=machoparser) without invoking `otool`, `nm`, or `codesign`.

## Key Features

- **Navigable Binary Tree**: Browse Mach-O headers, load commands, segments, sections, symbols, strings, and runtime metadata in a three-pane native layout.
- **Complete `__LINKEDIT` Layout**: Accounts for every table inside `__LINKEDIT` and flags alignment padding and unclaimed bytes.
- **Linked Field & Hex View**: Selecting any decoded structure or field highlights its corresponding byte range in the hex pane.
- **Light & Dark Themes**: Native macOS light and dark appearance tuned for reading dense binary tables.

## Building & Running

Builds directly with SwiftPM and the Command Line Tools (Xcode is not required):

```bash
# Build and launch straight from .build
swift run Machete

# Open a binary directly
swift run Machete /bin/ls
```

To develop against a local checkout of `MachOParser`:

```bash
swift package edit MachOParser --path ../MachOParser
```

## Releases

Prebuilt `arm64` archives (`Machete-1.2.0-macOS-arm64.zip` with SHA-256 checksum) are available on [GitHub Releases](https://github.com/disc-source/Machete/releases/tag/v1.2.0).
