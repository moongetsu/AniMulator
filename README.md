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
  <a href="https://github.com/moongetsu/AniMulator/releases"><img src="https://img.shields.io/github/v/release/moongetsu/AniMulator?include_prereleases&style=flat-square&color=27272a&labelColor=09090b&label=Release" alt="Latest Release"/></a>
  <a href="https://github.com/moongetsu/AniMulator/releases"><img src="https://img.shields.io/github/downloads/moongetsu/AniMulator/total?style=flat-square&color=27272a&labelColor=09090b&label=Downloads" alt="Total Downloads"/></a>
  <img src="https://img.shields.io/badge/After_Effects-2020--2026+-27272a?style=flat-square&logo=adobeaftereffects&logoColor=white&labelColor=09090b" alt="After Effects 2020-2026+"/>
  <img src="https://img.shields.io/badge/Platforms-Win_%26_macOS-27272a?style=flat-square&logo=windows11&logoColor=white&labelColor=09090b" alt="Windows and macOS"/>
  <img src="https://img.shields.io/badge/Supporting-13_Consoles_%2B_Flash-27272a?style=flat-square&logo=retroarch&logoColor=white&labelColor=09090b" alt="Supporting 13 Consoles + Flash"/>
  <img src="https://img.shields.io/badge/License-GPL--3.0-27272a?style=flat-square&logo=gnu&logoColor=white&labelColor=09090b" alt="GPL-3.0"/>
</p>

<p align="center">
  <a href="#-quick-start">Quick Start</a> ·
  <a href="#-highlights">Highlights</a> ·
  <a href="#-installation">Install</a> ·
  <a href="https://github.com/moongetsu/AniMulator/wiki/Supported-Systems">Systems</a> ·
  <a href="https://github.com/moongetsu/AniMulator/wiki/Controls">Controls</a> ·
  <a href="https://github.com/moongetsu/AniMulator/wiki/FAQ">FAQ</a> ·
  <a href="https://github.com/moongetsu/AniMulator/wiki">Wiki</a> ·
  <a href="https://github.com/moongetsu/AniMulator/projects">Roadmap</a>
</p>

<p align="center">
  <a href="https://github.com/Moongetsu/AniMulator/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=Moongetsu/AniMulator" height="36" alt="Contributors"/>
  </a>
</p>

<hr>

## 🎬 What is AniMulator?

**AniMulator** is a free, open-source After Effects panel made by **Moongetsu** (AniScripts). Dock it right next to your timeline and jump into a game while waiting on heavy renders or taking a quick break.

> [!NOTE]
> **Works on After Effects 2020 through 2026+** on **Windows** and **macOS**.

> [!IMPORTANT]
> **Disclaimer:** AniMulator does not include, host, or distribute any game ROMs, ISOs, BIOS files, or copyrighted assets. Users are responsible for supplying their own legally obtained game files; Flash Archive browsing connects directly to the public Internet Archive library. All console, game, and software names (including Adobe After Effects, Nintendo, PlayStation, Sega, Atari, and Flash) are trademarks of their respective owners, and AniMulator is not affiliated with or endorsed by any of them.

---

## 🎬 Demos

<table>
  <tr>
    <th colspan="2" align="center">60fps PSP (via PPSSPP)</th>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="assets/demos/psp-demo.webp" width="100%" alt="60fps PSP Emulation in After Effects"/>
    </td>
  </tr>
  <tr>
    <th align="center">GBA Emulation</th>
    <th align="center">Flash Archive Search</th>
  </tr>
  <tr>
    <td align="center">
      <img src="assets/demos/gba-demo.webp" width="100%" alt="GBA Emulation in After Effects"/>
    </td>
    <td align="center">
      <img src="assets/demos/flash-demo.webp" width="100%" alt="Built-in Flash Archive Browser"/>
    </td>
  </tr>
</table>

## 📸 Screenshots

| Game Library | 60fps PSP | Flash Archive |
| :---: | :---: | :---: |
| <img src="assets/screenshots/library.jpg" width="260" alt="AniMulator Game Library"/> | <img src="assets/screenshots/psp-gameplay.jpg" width="260" alt="60fps Docked PSP Gameplay"/> | <img src="assets/screenshots/flash-archive.jpg" width="260" alt="Built-in Flash Archive Browser"/> |

---

## ⚡ Quick Start

1. Open **Window -> Extensions -> AniMulator** and dock it anywhere in your workspace.
2. **Play immediately with zero setup:** Click **FLASH** on the console shelf, then click **Browse Flash Archive** to search and play thousands of classic Flash games from the Internet Archive.
3. **Have your own ROMs?** Drag and drop any ROM file straight onto the panel, or click **+ Folder** to scan your ROM folder and automatically pull cover art.

---

## 🚀 Highlights

- **13 Retro Consoles + Built-in Flash Archive** - Play GBA, NES, SNES, GB/GBC, N64, NDS, PS1, Genesis, SMS/GG, Atari, Arcade, optional 60fps PSP (1-click portable PPSSPP), and thousands of Flash games.
- **Built for Editors** - Near-zero CPU/GPU when idle, **Render Queue Watcher** (auto-pauses with an 8-bit chime when your render finishes), **Auto-Pause** when clicking back into AE, and a built-in **Break Timer**.
- **Clean Game Library** - Automatic box art, Continue Playing spotlight, favorites, play time tracking, 3 visual save slots with thumbnails, and plug-and-play USB/Bluetooth controllers.
- **Safe Local Storage** - Saves, library, and cached Flash games live in `%APPDATA%\AniMulator\`, so clearing your After Effects disk cache never wipes your progress.

---

## 📖 Documentation (Wiki)

Full guides and reference tables live in the **[AniMulator Wiki](https://github.com/moongetsu/AniMulator/wiki)**:

| Page | What's Inside |
| :--- | :--- |
| **[Supported Systems](https://github.com/moongetsu/AniMulator/wiki/Supported-Systems)** | All 13 consoles + Flash, file extensions, AE 2020 vs AE 2022+ support, and 1-click PSP/Flash setup |
| **[Controls](https://github.com/moongetsu/AniMulator/wiki/Controls)** | Visual keyboard diagram, default bindings, Flash auto-controls, and gamepad support |
| **[FAQ](https://github.com/moongetsu/AniMulator/wiki/FAQ)** | ROMs, render performance, AE 2020 setup, save locations, focus behavior, and controllers |
| **[Developer Guide](https://github.com/moongetsu/AniMulator/wiki/Developer-Guide)** | Architecture diagram, CEP 9-12 compatibility, storage paths, and building from source |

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

## 🙏 Credits &amp; License

Built under the **AniScripts** ecosystem (modeled on **AniFlow**). Powered by [EmulatorJS](https://emulatorjs.org/), [PPSSPP](https://www.ppsspp.org/), [Ruffle](https://ruffle.rs/), [gbajs2](https://github.com/andychase/gbajs2), [jsnes](https://github.com/bfirsh/jsnes), [Libretro Thumbnails](https://github.com/libretro-thumbnails), and [Internet Archive](https://archive.org/details/softwarelibrary_flash).

Licensed under the **GNU General Public License v3.0 (GPL-3.0)** - see [LICENSE.md](LICENSE.md) for details.
