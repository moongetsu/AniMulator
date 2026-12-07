<p align="center">
  <img src="assets/animulator-logo-transparent.png" width="120" alt="AniMulator"/>
</p>
<h1 align="center">AniMulator</h1>
<p align="center">
  <b>The first multi-console &amp; Flash game emulator built directly for Adobe After Effects.</b><br>
  <i>Play retro consoles, 60fps PSP, and classic Flash games in a docked AE panel while you render.</i>
</p>

<p align="center">
  <img src="https://readme-typing-svg.herokuapp.com?font=Press+Start+2P&size=12&duration=3200&pause=1100&color=FFFFFF&center=true&vCenter=true&width=520&height=32&lines=INSERT+CARTRIDGE...;13+SYSTEMS+%2B+FLASH+ARCHIVE;RENDERING%3F+PLAY+A+GAME." alt="AniMulator" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/After_Effects-2020--2026+-27272a?style=flat-square&logo=adobeaftereffects&logoColor=white&labelColor=09090b" alt="After Effects 2020-2026+"/>
  <img src="https://img.shields.io/badge/Platforms-Win_%26_macOS-27272a?style=flat-square&logo=windows11&logoColor=white&labelColor=09090b" alt="Windows and macOS"/>
  <img src="https://img.shields.io/badge/Supporting-13_Consoles_%2B_Flash-27272a?style=flat-square&logo=retroarch&logoColor=white&labelColor=09090b" alt="Supporting 13 Consoles + Flash"/>
  <img src="https://img.shields.io/badge/License-GPL--3.0-27272a?style=flat-square&logo=gnu&logoColor=white&labelColor=09090b" alt="GPL-3.0"/>
</p>

<p align="center">
  <a href="#-quick-start">Quick Start</a> ·
  <a href="#-supported-systems">Systems</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-controls">Controls</a> ·
  <a href="#-faq">FAQ</a> ·
  <a href="#-installation">Install</a>
</p>

<p align="center">
  <a href="https://github.com/Moongetsu/AniMulator/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=Moongetsu/AniMulator" height="36" alt="Contributors"/>
  </a>
</p>

<hr>

## 🎬 What is AniMulator?

**AniMulator** is a free, open-source After Effects panel made by **Moongetsu** (AniScripts). Instead of alt-tabbing out of After Effects while waiting for heavy renders or taking a quick break, you can dock AniMulator right next to your timeline and jump into a game in one click.

It is built specifically around an editor's workflow:
- **Zero slowdown when idle** - When you are not playing, AniMulator sits completely idle and uses virtually no CPU or GPU.
- **Render-aware** - Watches your After Effects Render Queue while you play, automatically pauses your game the moment your render finishes, and plays a retro 8-bit alert chime.
- **Instant focus protection** - Clicking back into your comp or timeline automatically pauses the game so you never die mid-boss while checking a keyframe.
- **Safe saves** - Your saves, library, and downloaded Flash games are stored outside of After Effects, so clearing your AE disk cache will never wipe your progress.

> [!NOTE]
> **Works on After Effects 2020 through 2026+** on **Windows** and **macOS**.

> [!IMPORTANT]
> **Disclaimer:** AniMulator does not include, host, or distribute any game ROMs, ISOs, BIOS files, or copyrighted assets. Users are responsible for supplying their own legally obtained game files; Flash Archive browsing connects directly to the public Internet Archive library. All console, game, and software names (including Adobe After Effects, Nintendo, PlayStation, Sega, Atari, and Flash) are trademarks of their respective owners, and AniMulator is not affiliated with or endorsed by any of them.

---

## ⚡ Quick Start

1. Open **Window -> Extensions -> AniMulator** and dock it anywhere in your workspace.
2. **Want to play right away with zero setup?** Click **FLASH** on the console shelf, then click **Browse Flash Archive** to search and play thousands of classic Flash games from the Internet Archive.
3. **Have your own ROMs?** Drag and drop any ROM file straight onto the panel, or click **+ Folder** to scan your ROM folder and automatically pull cover art.

---

## 🎮 Supported Systems

| System | File Types | AE 2020 | AE 2022 - 2026+ | Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Game Boy Advance (GBA)** | `.gba` | Built-in | Built-in | Auto-saves progress |
| **Nintendo (NES)** | `.nes` | Built-in | Built-in | Offline ready |
| **Adobe Flash** | `.swf` | Optional (1-click) | Built-in | Includes built-in Flash Archive browser |
| **PlayStation Portable (PSP)** | `.iso`, `.cso` | Optional (1-click) | Optional (1-click) | Full 60fps docked via portable PPSSPP |
| **Super Nintendo (SNES)** | `.sfc`, `.smc` | - | Built-in | 3 visual save slots |
| **Game Boy / GBC** | `.gb`, `.gbc` | - | Built-in | 3 visual save slots |
| **Nintendo 64 (N64)** | `.n64`, `.z64`, `.v64` | - | Built-in | Controller recommended |
| **Nintendo DS (NDS)** | `.nds` | - | Built-in | Mouse works as touch screen |
| **PlayStation 1 (PS1)** | `.chd`, `.bin`, `.cue`, `.pbp` | - | Built-in | 3 visual save slots |
| **Sega Genesis / MD** | `.md`, `.gen`, `.smd` | - | Built-in | 3 visual save slots |
| **Sega Master System / GG** | `.sms`, `.gg` | - | Built-in | 3 visual save slots |
| **Atari 2600 / 7800** | `.a26`, `.a78` | - | Built-in | 3 visual save slots |
| **Arcade (MAME / FBNeo)** | `.zip` | - | Built-in | 3 visual save slots |

---

## 🚀 Features

### Your Game Library
- **Automatic Cover Art** - Add your ROM folders (`+ Folder`) and AniMulator scans them recursively and downloads matching box art automatically.
- **Continue Playing Spotlight** - Resume your last played game in one click, pin favorites to the top, track total play time, and switch between Cover Grid and Compact List views.
- **Background Resume** - Returning to the library keeps your active game paused in the background so you can jump right back in without restarting.

### Built-In Flash Archive
- **Thousands of Classic Flash Games** - Full-page sliding browser powered by the Internet Archive's Flash collection with live search, genre pills (Action, Platformer, Puzzle, Arcade, Shooter, Racing, Strategy), and sorting (Popular, A - Z, Newest).
- **Game Inspector &amp; Auto Controls** - Click any game to see its cover, creator, year, file size, description, and automatically detected controls before you play.
- **Downloads Manager** - Manage cached Flash games, check total disk usage, open the cache folder, or delete individual games anytime in **Settings > Downloads**.

### Optional 60fps PSP
- **1-Click Portable Setup** - Enable PSP in **Settings > System** and click **Install PPSSPP** to play full-speed 60fps PSP games docked inside your After Effects panel.
- **Graphics &amp; Speed Controls** - Choose 1x to 4x internal resolution, pick Vulkan / D3D11 / OpenGL, toggle 2x fast-forward, and quick-save with one click.

### Built for Editors
- **Render Queue Watcher** - Monitors your Render Queue only while a game is running, pauses when the render finishes, and plays an optional 8-bit chime.
- **Break Timer** - Set a 5, 10, 15, or 30 minute timer right in the top bar so a quick break does not turn into an hour.
- **Full-Bleed Play Mode &amp; CRT Filter** - Hide the toolbar for edge-to-edge gameplay (with a top pull-tab to bring it back) and toggle adjustable CRT scanlines.
- **Visual Save Slots &amp; Controllers** - 3 quick save/load slots with live screenshot thumbnails, plus plug-and-play USB and Bluetooth gamepad support.

---

## ⌨️ Controls

<p align="center">
  <img src="assets/controls.svg" width="640" alt="AniMulator Controls Layout"/>
</p>

| Action | Default Keys (AE 2022+ &amp; PSP) | Default Keys (AE 2020 GBA / NES) |
| :--- | :--- | :--- |
| Move / D-Pad | `Arrow Keys` | `Arrow Keys` |
| B / A (or X / O) | `Z` / `X` | `Z` / `X` |
| Y / X (or Square / Triangle) | `A` / `S` | - |
| L / R Shoulders | `Q` / `E` | `A` / `S` (GBA) |
| Start / Select | `Enter` / `V` | `Enter` / `\` (GBA) or `Shift` (NES) |
| Flash Games | Shown per game (Mouse &amp; Keyboard) | Shown per game (Mouse &amp; Keyboard) |
| Controller | Plug in any USB / Bluetooth gamepad | Plug in any USB / Bluetooth gamepad |

---

## ❓ FAQ

<details>
<summary><b>Does AniMulator come with console ROMs?</b></summary>
<br>
No. You supply your own legally owned ROM files (<code>.gba</code>, <code>.nes</code>, <code>.iso</code>, etc.). If you want to play immediately with zero setup, open the <b>FLASH</b> tab and click <b>Browse Flash Archive</b> to play thousands of classic Flash games directly from the public Internet Archive.
</details>

<details>
<summary><b>Will this slow down After Effects or my renders?</b></summary>
<br>
No. When you are on the Library screen or the panel is closed, no emulator is running and resource usage is near zero. While you play, <b>Render Queue Watcher</b> monitors your active render and automatically pauses your game (with an optional 8-bit alert chime) the moment your render finishes.
</details>

<details>
<summary><b>Why do I only see GBA and NES on After Effects 2020?</b></summary>
<br>
After Effects 2020 uses an older built-in browser engine, so AniMulator automatically uses fast offline engines for GBA and NES. You can also enable <b>60fps PSP</b> and <b>Flash</b> on AE 2020 inside <b>Settings &gt; System</b> with 1-click portable setup. After Effects 2022 - 2026+ supports all 13 systems out of the box.
</details>

<details>
<summary><b>How do I enable 60fps PSP or Native Flash?</b></summary>
<br>
Open <b>Settings (gear icon) &gt; System</b>, toggle on <b>Enable PSP Support</b> (or <b>Enable Flash Support</b> on AE 2020), and click the 1-click <b>Install</b> button. AniMulator downloads the portable runtime into your user AppData folder automatically with no system-wide install required.
</details>

<details>
<summary><b>Where are my saves and downloaded Flash games stored?</b></summary>
<br>
Everything is stored in your user AppData folder (<code>%APPDATA%\AniMulator\</code>), completely separate from After Effects' cache. Clearing your AE disk cache will never wipe your saves. You can also view, open, or delete downloaded Flash games anytime in <b>Settings &gt; Downloads</b>.
</details>

<details>
<summary><b>Why are keys triggering After Effects instead of the game (or vice versa)?</b></summary>
<br>
Click once inside the game viewport to send keyboard input to the game. Click anywhere in After Effects (like your timeline or comp) to return focus to AE. If <b>Auto-Pause</b> is enabled, AniMulator will automatically pause your game the moment you click back into AE.
</details>

<details>
<summary><b>Does it work with Xbox, PlayStation, or Switch controllers?</b></summary>
<br>
Yes. Plug in or pair any USB or Bluetooth gamepad and press a button. A <b>Pad</b> badge will appear in the bottom status bar and your controller will work automatically.
</details>

---

## 📦 Installation

### Option 1: ZXP Installer (Easiest - Windows &amp; macOS)
1. Download `AniMulator-vX.Y.Z.zxp` from **[Releases](https://github.com/moongetsu/AniMulator/releases)**.
2. Drag and drop it into [aescripts ZXP/UXP Installer](https://aescripts.com/learn/zxp-installer/) or [Anastasiy's Extension Manager](https://install.anastasiy.com/).
3. Restart After Effects and open **Window -> Extensions -> AniMulator**.

### Option 2: Manual Install
1. Download and extract `AniMulator-vX.Y.Z-manual.zip` from **[Releases](https://github.com/moongetsu/AniMulator/releases)**.
2. **Windows:** Run `scripts/install.ps1` in PowerShell.
3. **macOS:** Double-click `scripts/Install-macOS.command`.
4. Restart After Effects and open **Window -> Extensions -> AniMulator**.

---

## 🛠️ Developer &amp; Technical Info

<details>
<summary>Architecture, Storage Paths &amp; Building from Source</summary>

### Architecture
```mermaid
flowchart LR
  AE["After Effects Panel (CEP 9-12)"] --> UI["AniMulator UI & Library"]
  UI -->|"AE 2020"| LEG["Offline gbajs2 / jsnes"]
  UI -->|"AE 2022+"| WASM["EmulatorJS & Ruffle Web (WASM)"]
  UI -->|"Optional Native"| WIN["Win32 Docked PPSSPP / Ruffle Desktop"]
  UI -->|"Flash Archive"| IA["Internet Archive API + Local Cache"]
  AE <-->|"Render Watcher"| JSX["ExtendScript (main.jsx)"]
```
- **CEP Compatibility:** Targets `AEFT [17.0,99.9]` (CEP 9 - CEP 12). All panel JS/CSS is compatible with AE 2020 (Chromium 61 / Node 8.6.0) as well as AE 2022 - 2026+ (Chromium 88 - 99).
- **Emulation Engines:**
  - **AE 2020:** Transpiled offline `gbajs2` (GBA) and `jsnes` (NES), plus optional native Win32 borderless overlays for portable **PPSSPP** (PSP) and **Ruffle Desktop** (Flash).
  - **AE 2022+:** Local HTTP-served **EmulatorJS** (WASM) cores and **Ruffle Web** (WASM) for `.swf` files, plus optional native PPSSPP / Ruffle Desktop.
- **Flash Archive:** Queries Internet Archive's public `softwarelibrary_flash` JSON API, extracts per-game controls from metadata or decompressed `.swf` bytecode (`CWS`/`FWS`), and caches `.swf` + `.meta.json` locally.

### Local Storage Paths
- Library &amp; preferences: `%APPDATA%\AniMulator\library.json`
- Save states &amp; boxart cache: `%APPDATA%\AniMulator\saves\` and `%APPDATA%\AniMulator\boxart-cache\`
- Downloaded Flash games: `%APPDATA%\AniMulator\flash-cache\`
- Optional portable runtimes: `%APPDATA%\AniMulator\bin\ppsspp\` and `%APPDATA%\AniMulator\bin\ruffle\`

### Building from Source
```bash
npm install
npm run package
```
Outputs signed `dist/AniMulator-vX.Y.Z.zxp` and `dist/AniMulator-vX.Y.Z-manual.zip`.

</details>

---

## 🙏 Credits

Built under the **AniScripts** ecosystem (modeled on **AniFlow**). Powered by [EmulatorJS](https://emulatorjs.org/), [PPSSPP](https://www.ppsspp.org/), [Ruffle](https://ruffle.rs/), [gbajs2](https://github.com/andychase/gbajs2), [jsnes](https://github.com/bfirsh/jsnes), [Libretro Thumbnails](https://github.com/libretro-thumbnails), and [Internet Archive](https://archive.org/details/softwarelibrary_flash).

---

## 📄 License

Licensed under the **GNU General Public License v3.0 (GPL-3.0)** - see [LICENSE.md](LICENSE.md) for details.
