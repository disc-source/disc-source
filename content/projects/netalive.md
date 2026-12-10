## Overview

**NetAlive** is a menu bar network monitor built with SwiftUI and AppKit. It pairs real-time upload and download speeds with active HTTPS reachability probes, Wi-Fi radio diagnostics, and a local open/active ports inspector.

## Key Features

- **Reachability, Quality & Stability**: Combines `NWPathMonitor` with rolling, non-cached HTTPS probes (`captive.apple.com`, `1.1.1.1`, `connectivitycheck.gstatic.com`) to measure live latency (`ms`), jitter (`±ms`), drops, and Wi-Fi link capacity—distinguishing **Stable**, **Slow**, **Unstable**, **No Internet**, and **Offline** states even when idle (`0 B/s`).
- **Quiet-When-Healthy Menu Bar Monitor**: Shows pure monochrome speeds when online and stable (avoiding green/orange circular privacy-dot collisions) and surfaces non-circular orange/red warning glyphs (`⚠` / `wifi.slash`) only when degraded or offline. Reads BSD interface byte counters via `getifaddrs` with 32-bit counter wrap-around protection, sleep/wake gap handling, and loopback/AWDL/VPN filtering.
- **Wi-Fi Signal & Connection Diagnostics**: Displays live 4-bar signal meter, RSSI (`dBm`), noise/SNR (`dB`), Wi-Fi standard (`4/5/6/7`), link speed, channel/width, security, IPv4/IPv6, router, DNS, and `VPN`/`Metered` badges with one-click clipboard copy.
- **Open & Active Local Ports Manager**: Backed by `/usr/sbin/lsof` to list listening local servers (`:3000`, `:5432`, etc.) and active sockets with protocol (`TCP`/`UDP`), process name, bind scope/remote peer, `PID`, and inline two-tap process termination.
- **Start at Login**: Uses `SMAppService.mainApp` with no separate helper bundle.

## Usage Guide

### 1. Menu Bar Indicator States

| Menu Bar Icon | Menu Bar Text | Meaning |
| :--- | :--- | :--- |
| *(None — quiet)* | Live `↑` / `↓` speeds | **Connected & Stable** — Healthy latency, low jitter, solid link speed |
| `⚠` *(orange triangle)* | Live `↑` / `↓` speeds | **Slow or Unstable** — Online with elevated latency/jitter, probe drops, or weak Wi-Fi link |
| `⚠` *(orange triangle)* | `No Net` | **No Internet** — Local Wi-Fi/Ethernet connected, external internet unreachable |
| `wifi.slash` *(red)* | `Offline` | **Offline** — No active network interface |
| `⋯` *(gray)* | `Checking` | **Checking…** — Verifying reachability after a network change |

- **Left-click** the menu bar item to open or close the popover panel.
- **Right-click** for quick actions: **Start at Login**, **Check Connection Now (`⌘R`)**, and **Quit (`⌘Q`)**.

### 2. Throughput Cards & Activity Graph

- **Download & Upload Cards** show live transfer rates alongside cumulative **Session** totals (resettable anytime via **Reset Totals**).
- **Activity Sparkline** plots the last 60 samples of download and upload throughput, auto-scaled to the window's peak.
- Click **`↻`** in the top-right header to run an immediate reachability probe and diagnostics refresh.

### 3. Wi-Fi Signal & Connection Diagnostics

Click **`▸ Connection Diagnostics`** to expand:

- **Wi-Fi Radio**: Signal (`dBm`, rating, `%`), noise floor & SNR (`dB`), link speed (`Mbps`/`Gbps`), standard (`Wi-Fi 4/5/6/7`), channel (`2.4 / 5 / 6 GHz` & width), and security mode.
- **Routing & Addressing**: Active BSD interface (`en0`, etc.), Local IPv4, IPv6, Router/Gateway, DNS servers, latency, and capability pills (`IPv4`, `IPv6`, `VPN`, `Metered`, `Low Data`).
- Click the copy button (`⧉`) on the header to copy a plain-text diagnostic summary.

### 4. Open & Active Ports (Inspect & Close Processes)

Click **`▸ Open & Active Ports`** to inspect user-owned TCP and UDP sockets:

- **Open** — Listening local ports (dev servers, databases, daemons) sorted by port number.
- **Active** — Established inbound/outbound connections (`→ remote_ip:port`).
- **All** — Combined view of listening and active sockets.

To close an owning process:

1. Click **`×`** on a row to arm confirmation (turns into a red **`Close`** pill for 3.5 seconds).
2. Click **`Close`** for a graceful quit (`NSRunningApplication.terminate()` for GUI apps, `SIGTERM` for CLI processes).
3. Hold **`Option (⌥)`** while clicking **`Close`** to force quit (`forceTerminate()` / `SIGKILL`).

Click **`↻`** to rescan immediately or **`⧉`** to copy the filtered table as TSV text.

### 5. Preferences & Controls

- **Start at Login**: Registers `NetAlive.app` in **System Settings → General → Login Items** (requires running the packaged `.app` from `/Applications`).
- **Menu Bar Layout**: **Stacked** (two-line `↑ / ↓`) or **Inline** (`↓  ↑`).
- **Units**: **B/s** (base-1024) or **b/s** (base-1000).
- **Refresh Cadence**: **1s**, **2s**, or **5s**.

| Action | Shortcut / Gesture |
| :--- | :--- |
| Open / Close Panel | **Left-click** menu bar widget |
| Quick Context Menu | **Right-click** menu bar widget |
| Dismiss Open Panel | **`Esc`** or click outside |
| Graceful Quit Port Process | Click **`×`**, then click **`Close`** |
| Force Quit Port Process | Click **`×`**, then **`⌥ + Click Close`** |

## Installation & Development

Requires macOS 13.0+ and Xcode 15+ or Swift 5.9+ Command Line Tools:

```bash
# Compile release binary, bundle build/NetAlive.app, and install to /Applications
./scripts/build_app.sh
cp -R build/NetAlive.app /Applications/
open /Applications/NetAlive.app
```

Or run directly during development:

```bash
swift run NetAlive
swift test
```

Prebuilt CI artifacts (`NetAlive-macOS.zip`) are also published under the repository's [GitHub Actions](https://github.com/disc-source/NetAlive/actions) tab.

## Project Structure

```text
Sources/
├── NetworkWidgetCore/                   # Platform-independent testable core
│   ├── AppSettings.swift                # UserDefaults-backed preferences
│   ├── ConnectionQualityEvaluator.swift # Rolling latency/jitter/drop & link quality scorer
│   ├── LocalPortParser.swift            # lsof machine-readable parser & models
│   ├── Models.swift                     # Connectivity, signal, diagnostics & speed types
│   ├── SpeedCalculator.swift            # Per-interface rate & 32-bit wrap-around math
│   ├── SpeedFormatter.swift             # B/s, b/s, and session total formatting
│   └── SpeedHistory.swift               # Rolling window for sparkline chart
└── NetAlive/                            # AppKit + SwiftUI application
    ├── ConnectionDiagnosticsReader.swift # CoreWLAN + getifaddrs + SystemConfiguration
    ├── InterfaceCounterReader.swift     # Darwin getifaddrs byte counter reader
    ├── InternetProbe.swift              # Active HTTPS reachability & latency probe
    ├── LaunchAtLoginManager.swift       # SMAppService.mainApp wrapper
    ├── LocalPortsReader.swift           # /usr/sbin/lsof socket scanner
    ├── NetworkMonitorService.swift      # Central coordinator & timers
    ├── PopoverView.swift                # SwiftUI dropdown panel UI
    ├── ProcessTerminator.swift          # Graceful & force process termination
    ├── SpeedSparklineView.swift         # SwiftUI Canvas dual-series chart
    └── StatusBarController.swift        # NSStatusItem, pinned panel & context menu
```
