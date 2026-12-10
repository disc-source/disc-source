## Overview

**MachOParser** is a pure, presentation-free **Swift 6** library—bundled with the **`binspect` CLI**—that parses Mach-O binaries directly from bytes without calling `otool`, `nm`, or `codesign`. Zero external dependencies; requires macOS 14 or later.

It powers both [Machete](./project.html?slug=machete) and [MachAtlas](./project.html?slug=machatlas).

## Capabilities

- **1:1 C-Header Structs (`Raw.*`)**: Mirrors `<mach-o/loader.h>`, `<mach-o/fat.h>`, `<mach-o/nlist.h>`, `<mach-o/reloc.h>`, `<mach-o/fixup-chains.h>`, `<ar.h>`, and `cs_blobs.h`, preserving exact on-disk byte spans (`ByteSpan` / `Spanned<T>`).
- **Complete Table Coverage**: Thin binaries, 32-/64-bit universal (fat) binaries, and BSD/GNU `ar` archives; all load commands (including `dylib_use_command`, `routines_command(_64)`, `thread_command`, `twolevel_hints_command`, `prebound_dylib_command`); symbol & indirect tables; relocations; export tries; `LC_DYLD_INFO` rebase/bind opcodes; `LC_DYLD_CHAINED_FIXUPS` (including `page_start[]` and pointer bitfields); `LC_FUNCTION_STARTS`; `LC_DATA_IN_CODE`; `__LINKEDIT` layout; code signatures (hash slots, CDHash, BER/DER X.509 certificate chains); and Objective-C / Swift 5 metadata.
- **Scoped Walker & Visitor (`MachOWalker`, `MachOVisitor`, `MachOContext`)**: Streaming traversal over 1:1 structures with `WalkScope` opt-in and `WalkControl` early exit so downstream tools stay decoupled from parsing internals.

## Quick Start

Add `MachOParser` to your `Package.swift`:

```swift
dependencies: [
    .package(url: "https://github.com/disc-source/MachOParser.git", from: "1.0.0"),
]
```

Import `MachOParser` and inspect any Mach-O binary, universal file, bundle, or `.a` archive:

```swift
import Foundation
import MachOParser

let file = try BinaryFile(contentsOf: URL(fileURLWithPath: "/bin/ls"))
for slice in file.slices {
    guard let image = slice.image else { continue }
    print(slice.archName, image.header.fileTypeName, "libraries:", image.linkedLibraries.count)
    for field in try image.rawHeader.fields(in: image.reader) {
        print(" ", field.declaration, "=", field.value)
    }
}
```

For raw field layouts, streaming tables, chained fixups, code signatures, Objective-C/Swift metadata, and `MachOWalker`/`MachOVisitor` patterns, see [Docs/Usage.md](https://github.com/disc-source/MachOParser/blob/main/Docs/Usage.md) in the repository.

## Build & Test

```sh
swift build
swift test
```

When building with Command Line Tools alone (no Xcode), point SwiftPM at the Swift Testing framework explicitly:

```sh
dev="$(xcode-select -p)/Library/Developer"
swift test -Xswiftc -F -Xswiftc "$dev/Frameworks" -Xlinker -F -Xlinker "$dev/Frameworks" \
  -Xlinker -rpath -Xlinker "$dev/Frameworks" -Xlinker -rpath -Xlinker "$dev/usr/lib"
```

## API Compatibility Contract

`Tests/MachOParserContractTests` pins the public API surface consumed by [MachAtlas](./project.html?slug=machatlas) (imported without `@testable`), verifying C struct and field names, the `"Code signature"` region name, hex `cdHash`, and graceful handling of failed slices or missing tables. Additive API changes are safe; preserve existing symbols via typealiases or re-exports to keep downstream bridges compiling.
