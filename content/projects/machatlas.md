## Overview

**MachAtlas** is a native **macOS 14+** application for exploring Mach-O binaries: executables, universal binaries, dylibs, `.app` and `.framework` bundles, and object files. It maps every byte of a file, links each decoded field to its bytes, and verifies code signatures page by page.

## Four Views of One File

1. **Structure**: Header, load commands, sections, dyld info, symbols, and signature presented as an outline with a field table and a bidirectional hex view.
2. **Layout**: Segments and sections drawn to scale, paired with an entropy byte map to reveal compressed, encrypted, or padded regions.
3. **Symbols**: Imported, exported, and local symbols grouped by library and filterable.
4. **Signature**: Decoded code-signing SuperBlob and CodeDirectory with background SHA-256 verification across every code page.

## Additional Capabilities

- **Proportional File Layout Strip**: Visualizes header, load commands, zero fill, sections, `__LINKEDIT`, and signature regions with click-to-jump navigation.
- **Memory-Mapped & Off-Main-Thread Parsing**: Safely opens large, universal, or damaged binaries and surfaces structural issues in a banner.
- **Modular Swift 6 Architecture**: Separated into `MachOCore` (immutable `Sendable` models), `MachOUI` (state/reducer/store and `AppIconArt`), `MachOBridge` (`MachOParser` adapter), and the `MachAtlas` app target.

## Getting Started

Requires macOS 14+ and Swift 6 (Xcode or Command Line Tools):

```bash
git clone https://github.com/disc-source/MachAtlas.git
cd MachAtlas
swift run MachAtlas

# Scriptable launch options
swift run MachAtlas --open /usr/lib/dyld
swift run MachAtlas --sample

# Run Swift Testing suite
scripts/test.sh
```
