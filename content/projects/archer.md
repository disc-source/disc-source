## Overview

**Archer** is a native **macOS 14+** graphical debugger frontend built with **SwiftUI + AppKit**. It provides a source-first debugging workflow alongside an OllyDbg/x64dbg-style workspace with disassembly, registers, memory, and hex panes.

## Architecture & Backends

Archer is structured around a pluggable `DebuggerBackend` protocol so new debugger adapters plug in without modifying the UI:

- **`BackendGDBMI3`** — Remote and cross-target GDB over **GDB/MI3**, tuned for QEMU, OSDev, kernel `aarch64` & `x86_64` ELF stubs, `gdbserver`, OpenOCD, and SSH GDB.
- **`BackendLLDB`** — Native macOS debugging of Mach-O `arm64` and `x86_64` executables via `lldb-dap`.
- **`BackendMock`** — Built-in AArch64 and x86_64 kernel trace fixtures (`swift run Archer --mock`) for testing UI layouts and ergonomics without launching a target debugger.
- **AppKit High-Density Panes** — CoreText and CoreGraphics panes inside `Sources/DebuggerUI` for disassembly flow arrows, register views, and hex dumps.

## Quick Start

Requires macOS 14+ and Xcode 15.3+ (or Swift Command Line Tools):

```bash
# Open in Xcode
open Package.swift

# Build & launch from Terminal
swift run Archer

# Launch against the built-in mock backend
swift run Archer --mock

# Run headless unit tests
scripts/test.sh
```

## Packaging & Releases

- Build a local release bundle with `scripts/package_app.sh`.
- Prebuilt `arm64` archives (`Archer-macos-arm64.zip`) are published on [GitHub Releases](https://github.com/disc-source/Archer/releases/tag/v0.2.1).
- Runtime logs are emitted to macOS unified logging under subsystem `dev.sahayaraj.archer` (`gdb`, `lldb`, `wire`, and `session` categories).
