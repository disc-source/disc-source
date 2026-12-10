## Overview

**NetAlive** is a native **macOS 13+** menu bar network monitor built with SwiftUI and AppKit. It displays real-time upload and download throughput alongside active internet reachability checks, Wi-Fi link diagnostics, and an open local ports inspector.

## Features

- **Reachability, Latency & Stability**: Combines `NWPathMonitor` with non-cached HTTPS probes (`captive.apple.com`, `1.1.1.1`, `connectivitycheck.gstatic.com`) to measure live latency (`ms`), jitter (`±ms`), and drops—distinguishing **Stable**, **Slow**, **Unstable**, **No Internet**, and **Offline** states even when traffic is idle.
- **Monochrome Menu Bar Indicator**: Renders fixed-width Stacked (`↑ / ↓`) or Inline (`↓  ↑`) speeds from BSD interface counters (`getifaddrs`) with 32-bit counter wrap-around handling and sleep/wake recovery, surfacing non-circular alert glyphs only when degraded or offline.
- **Wi-Fi Signal & Connection Diagnostics**: Shows SSID, 4-bar signal meter, RSSI (`dBm`), noise/SNR, Wi-Fi standard (`4/5/6/7`), link speed, channel/band/width, security, IPv4/IPv6, router, DNS, and `VPN`/`Metered` status with one-click clipboard copy.
- **Open & Active Local Ports Manager**: Powered by `/usr/sbin/lsof` to inspect listening local dev servers and active sockets by protocol (`TCP`/`UDP`), process name, bind scope/peer, and `PID`.
- **Start at Login**: Uses `SMAppService.mainApp` for native Login Items registration.

## Development

Requires macOS 13.0+ and Swift 5.9+ Command Line Tools or Xcode 15+:

```bash
# Run directly during development
swift run NetAlive

# Run unit tests
swift test
```
