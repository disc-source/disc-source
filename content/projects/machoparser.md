## Overview

**MachOParser** is a pure, presentation-free **Swift 6** library—paired with the **`binspect` CLI**—that parses Mach-O binaries directly from bytes without calling `otool`, `nm`, or `codesign`. It has zero external dependencies and requires macOS 14 or later.

It is the underlying binary parsing package used by both [Machete](./project.html?slug=machete) and [MachAtlas](./project.html?slug=machatlas).

## Features

- **1:1 C-Header Structs (`Raw.*`)**: Mirrors `<mach-o/loader.h>`, `<mach-o/fat.h>`, `<mach-o/nlist.h>`, `<mach-o/reloc.h>`, `<mach-o/fixup-chains.h>`, `<ar.h>`, and `cs_blobs.h`, preserving exact on-disk byte ranges via `ByteSpan` and `Spanned<T>`.
- **Complete Table Coverage**: Thin binaries, 32-/64-bit universal binaries, and BSD/GNU `ar` archives; load commands, symbol & indirect tables, relocations, export tries, `LC_DYLD_INFO` opcodes, `LC_DYLD_CHAINED_FIXUPS`, `LC_FUNCTION_STARTS`, `LC_DATA_IN_CODE`, `__LINKEDIT` layout, code signatures (hash slots, CDHash, BER/DER X.509 certificate chains), and Objective-C / Swift 5 metadata.
- **Scoped Walker & Visitor**: `MachOWalker`, `MachOVisitor`, and `MachOContext` support streaming traversal with `WalkScope` opt-in and `WalkControl` early exit.

## Quick Start

Add `MachOParser` to your `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/disc-source/MachOParser.git", from: "1.0.0"),
]
```

Inspect any Mach-O binary, universal file, bundle, or `.a` archive in Swift:

```swift
import Foundation
import MachOParser

let file = try BinaryFile(contentsOf: URL(fileURLWithPath: "/bin/ls"))
for slice in file.slices {
    guard let image = slice.image else { continue }
    print(slice.archName, image.header.fileTypeName, "libraries:", image.linkedLibraries.count)
}
```
