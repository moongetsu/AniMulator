(function (global) {
  "use strict";

  const path = require("path");

  const chromeMatch = navigator.userAgent.match(/Chrome\/(\d+)/);
  const CHROME_VER = chromeMatch ? parseInt(chromeMatch[1], 10) : 99;
  const IS_LEGACY_CHROME = CHROME_VER < 80;

  const CONSOLES = [
    {
      id: "gba",
      name: "Game Boy Advance",
      short: "GBA",
      exts: [".gba"],
      color: "#8b5cf6",
      ae2020: true,
      svg: "<svg viewBox=\"0 0 64 36\" width=\"44\" height=\"26\"><rect x=\"2\" y=\"4\" width=\"60\" height=\"28\" rx=\"10\" fill=\"#2a2a32\" stroke=\"#8b5cf6\" stroke-width=\"2\"/><rect x=\"18\" y=\"8\" width=\"28\" height=\"18\" rx=\"2\" fill=\"#111\" stroke=\"#555\"/><path d=\"M9 14h2v3h3v2h-3v3H9v-3H6v-2h3v-3z\" fill=\"#aaa\"/><circle cx=\"52\" cy=\"16\" r=\"2.2\" fill=\"#8b5cf6\"/><circle cx=\"56\" cy=\"13\" r=\"2.2\" fill=\"#a78bfa\"/></svg>"
    },
    {
      id: "nes",
      name: "Nintendo (NES)",
      short: "NES",
      exts: [".nes"],
      color: "#ef4444",
      ae2020: true,
      svg: "<svg viewBox=\"0 0 64 36\" width=\"44\" height=\"26\"><rect x=\"4\" y=\"7\" width=\"56\" height=\"22\" rx=\"3\" fill=\"#2a2a32\" stroke=\"#ef4444\" stroke-width=\"2\"/><rect x=\"8\" y=\"11\" width=\"48\" height=\"14\" rx=\"1\" fill=\"#17171b\"/><path d=\"M14 14h2v3h3v2h-3v3h-2v-3h-3v-2h3v-3z\" fill=\"#ccc\"/><rect x=\"27\" y=\"20\" width=\"4\" height=\"2\" rx=\"1\" fill=\"#777\"/><rect x=\"33\" y=\"20\" width=\"4\" height=\"2\" rx=\"1\" fill=\"#777\"/><circle cx=\"46\" cy=\"19\" r=\"2.4\" fill=\"#ef4444\"/><circle cx=\"52\" cy=\"19\" r=\"2.4\" fill=\"#ef4444\"/></svg>"
    },
    {
      id: "snes",
      name: "Super Nintendo",
      short: "SNES",
      exts: [".sfc", ".smc"],
      color: "#a855f7",
      ae2020: false,
      svg: "<svg viewBox=\"0 0 64 36\" width=\"44\" height=\"26\"><rect x=\"4\" y=\"8\" width=\"56\" height=\"20\" rx=\"10\" fill=\"#2a2a32\" stroke=\"#a855f7\" stroke-width=\"2\"/><path d=\"M14 14h2v3h3v2h-3v3h-2v-3h-3v-2h3v-3z\" fill=\"#ccc\"/><circle cx=\"48\" cy=\"14\" r=\"2\" fill=\"#3b82f6\"/><circle cx=\"52\" cy=\"18\" r=\"2\" fill=\"#ef4444\"/><circle cx=\"48\" cy=\"22\" r=\"2\" fill=\"#eab308\"/><circle cx=\"44\" cy=\"18\" r=\"2\" fill=\"#22c55e\"/></svg>"
    },
    {
      id: "gb",
      name: "Game Boy / GBC",
      short: "GB / GBC",
      exts: [".gb", ".gbc"],
      color: "#84cc16",
      ae2020: false,
      svg: "<svg viewBox=\"0 0 40 48\" width=\"24\" height=\"28\"><rect x=\"6\" y=\"2\" width=\"28\" height=\"44\" rx=\"4\" fill=\"#2a2a32\" stroke=\"#84cc16\" stroke-width=\"2\"/><rect x=\"11\" y=\"7\" width=\"18\" height=\"15\" rx=\"1\" fill=\"#1a2e05\" stroke=\"#84cc16\"/><path d=\"M13 28h2v2h2v2h-2v2h-2v-2h-2v-2h2v-2z\" fill=\"#ccc\"/><circle cx=\"25\" cy=\"32\" r=\"2\" fill=\"#84cc16\"/><circle cx=\"29\" cy=\"29\" r=\"2\" fill=\"#a3e635\"/></svg>"
    },
    {
      id: "n64",
      name: "Nintendo 64",
      short: "N64",
      exts: [".n64", ".z64", ".v64"],
      color: "#22c55e",
      ae2020: false,
      svg: "<svg viewBox=\"0 0 64 40\" width=\"44\" height=\"26\"><path d=\"M12 8h40c5 0 8 5 7 12l-3 14h-7l-4-11h-7l-2 11h-8l-2-11h-7l-4 11H8L5 20C4 13 7 8 12 8z\" fill=\"#2a2a32\" stroke=\"#22c55e\" stroke-width=\"2\"/><circle cx=\"32\" cy=\"20\" r=\"3\" fill=\"#999\"/><circle cx=\"46\" cy=\"15\" r=\"2\" fill=\"#3b82f6\"/><circle cx=\"50\" cy=\"19\" r=\"2\" fill=\"#22c55e\"/></svg>"
    },
    {
      id: "nds",
      name: "Nintendo DS",
      short: "NDS",
      exts: [".nds"],
      color: "#38bdf8",
      ae2020: false,
      svg: "<svg viewBox=\"0 0 56 40\" width=\"38\" height=\"26\"><rect x=\"6\" y=\"3\" width=\"44\" height=\"15\" rx=\"3\" fill=\"#2a2a32\" stroke=\"#38bdf8\" stroke-width=\"1.8\"/><rect x=\"16\" y=\"6\" width=\"24\" height=\"9\" fill=\"#111\"/><rect x=\"6\" y=\"22\" width=\"44\" height=\"15\" rx=\"3\" fill=\"#2a2a32\" stroke=\"#38bdf8\" stroke-width=\"1.8\"/><rect x=\"16\" y=\"25\" width=\"24\" height=\"9\" fill=\"#111\"/></svg>"
    },
    {
      id: "psx",
      name: "PlayStation 1",
      short: "PS1",
      exts: [".chd", ".bin", ".cue", ".pbp"],
      color: "#06b6d4",
      ae2020: false,
      svg: "<svg viewBox=\"0 0 64 36\" width=\"44\" height=\"26\"><rect x=\"8\" y=\"6\" width=\"48\" height=\"24\" rx=\"4\" fill=\"#2a2a32\" stroke=\"#06b6d4\" stroke-width=\"2\"/><circle cx=\"32\" cy=\"18\" r=\"8\" fill=\"#17171b\" stroke=\"#06b6d4\" stroke-width=\"1.5\"/><circle cx=\"15\" cy=\"24\" r=\"2\" fill=\"#06b6d4\"/><circle cx=\"49\" cy=\"24\" r=\"2\" fill=\"#666\"/></svg>"
    },
    {
      id: "psp",
      name: "PlayStation Portable",
      short: "PSP",
      exts: [".iso", ".cso"],
      color: "#f97316",
      ae2020: false,
      svg: "<svg viewBox=\"0 0 64 32\" width=\"44\" height=\"24\"><rect x=\"2\" y=\"4\" width=\"60\" height=\"24\" rx=\"12\" fill=\"#2a2a32\" stroke=\"#f97316\" stroke-width=\"2\"/><rect x=\"15\" y=\"7\" width=\"34\" height=\"18\" rx=\"1.5\" fill=\"#111\" stroke=\"#555\"/><circle cx=\"9\" cy=\"16\" r=\"2.5\" fill=\"#888\"/><circle cx=\"55\" cy=\"16\" r=\"2.5\" fill=\"#f97316\"/></svg>"
    },
    {
      id: "segaMD",
      name: "Sega Genesis / MD",
      short: "SEGA MD",
      exts: [".md", ".gen", ".smd"],
      color: "#3b82f6",
      ae2020: false,
      svg: "<svg viewBox=\"0 0 64 36\" width=\"44\" height=\"26\"><rect x=\"4\" y=\"7\" width=\"56\" height=\"22\" rx=\"11\" fill=\"#2a2a32\" stroke=\"#3b82f6\" stroke-width=\"2\"/><circle cx=\"16\" cy=\"18\" r=\"4\" fill=\"#555\"/><circle cx=\"42\" cy=\"20\" r=\"2\" fill=\"#3b82f6\"/><circle cx=\"48\" cy=\"18\" r=\"2\" fill=\"#3b82f6\"/><circle cx=\"54\" cy=\"16\" r=\"2\" fill=\"#3b82f6\"/></svg>"
    },
    {
      id: "segaMS",
      name: "Sega MS / GG",
      short: "SMS / GG",
      exts: [".sms", ".gg"],
      color: "#60a5fa",
      ae2020: false,
      svg: "<svg viewBox=\"0 0 64 36\" width=\"44\" height=\"26\"><rect x=\"6\" y=\"6\" width=\"52\" height=\"24\" rx=\"6\" fill=\"#2a2a32\" stroke=\"#60a5fa\" stroke-width=\"2\"/><rect x=\"19\" y=\"10\" width=\"26\" height=\"16\" rx=\"1\" fill=\"#111\"/><circle cx=\"12\" cy=\"18\" r=\"3\" fill=\"#666\"/><circle cx=\"52\" cy=\"16\" r=\"2\" fill=\"#60a5fa\"/><circle cx=\"52\" cy=\"22\" r=\"2\" fill=\"#60a5fa\"/></svg>"
    },
    {
      id: "atari2600",
      name: "Atari 2600 / 7800",
      short: "ATARI",
      exts: [".a26", ".a78"],
      color: "#eab308",
      ae2020: false,
      svg: "<svg viewBox=\"0 0 44 44\" width=\"28\" height=\"26\"><rect x=\"8\" y=\"20\" width=\"28\" height=\"20\" rx=\"3\" fill=\"#2a2a32\" stroke=\"#eab308\" stroke-width=\"2\"/><line x1=\"22\" y1=\"22\" x2=\"22\" y2=\"7\" stroke=\"#ccc\" stroke-width=\"3\" stroke-linecap=\"round\"/><circle cx=\"22\" cy=\"6\" r=\"3.5\" fill=\"#eab308\"/><circle cx=\"14\" cy=\"26\" r=\"2\" fill=\"#ef4444\"/></svg>"
    },
    {
      id: "arcade",
      name: "Arcade (MAME/FBNeo)",
      short: "ARCADE",
      exts: [".zip"],
      color: "#ec4899",
      ae2020: false,
      svg: "<svg viewBox=\"0 0 44 48\" width=\"26\" height=\"28\"><path d=\"M10 4h24l2 18 2 22H6l2-22 2-18z\" fill=\"#2a2a32\" stroke=\"#ec4899\" stroke-width=\"2\"/><rect x=\"13\" y=\"9\" width=\"18\" height=\"11\" rx=\"1\" fill=\"#111\" stroke=\"#555\"/><circle cx=\"16\" cy=\"26\" r=\"2\" fill=\"#ec4899\"/><circle cx=\"26\" cy=\"26\" r=\"1.5\" fill=\"#ccc\"/><circle cx=\"30\" cy=\"26\" r=\"1.5\" fill=\"#ccc\"/></svg>"
    },
    {
      id: "flash",
      name: "Adobe Flash",
      short: "FLASH",
      exts: [".swf"],
      color: "#dc2626",
      ae2020: true,
      svg: "<svg viewBox=\"0 0 44 44\" width=\"26\" height=\"26\"><rect x=\"4\" y=\"4\" width=\"36\" height=\"36\" rx=\"6\" fill=\"#2a2a32\" stroke=\"#dc2626\" stroke-width=\"2\"/><path d=\"M29 12c-5 0-8 3-9 8h6v5h-7c-1 5-4 8-8 8v-5c2 0 3-1 4-4l1-5c1-7 5-12 13-12v5z\" fill=\"#dc2626\"/></svg>"
    }
  ];

  const CORE_MAP = {};
  for (let i = 0; i < CONSOLES.length; i++) {
    const c = CONSOLES[i];
    for (let j = 0; j < c.exts.length; j++) {
      CORE_MAP[c.exts[j]] = c.id;
    }
  }
  // Extra plug-and-play extensions
  CORE_MAP[".vb"] = "vb";
  CORE_MAP[".32x"] = "sega32x";
  CORE_MAP[".j64"] = "jaguar";
  CORE_MAP[".pce"] = "pce";
  CORE_MAP[".ngp"] = "ngp";
  CORE_MAP[".ngc"] = "ngp";
  CORE_MAP[".ws"] = "ws";
  CORE_MAP[".wsc"] = "ws";
  CORE_MAP[".wad"] = "doom";

  function detectCore(filename) {
    const ext = path.extname(filename || "").toLowerCase();
    return CORE_MAP[ext] || "gba";
  }

  function isSupportedInCurrentHost(coreId) {
    if (coreId === "psp") {
      return !!(global.AniMulatorStorage && global.AniMulatorStorage.getPrefs().pspEnabled);
    }
    if (coreId === "flash") {
      if (!IS_LEGACY_CHROME) return true;
      return !!(global.AniMulatorStorage && global.AniMulatorStorage.getPrefs().flashEnabled);
    }
    if (!IS_LEGACY_CHROME) return true;
    return coreId === "gba" || coreId === "nes";
  }

  function hashGameId(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0) || 1;
  }

  function getKeybinds(coreId, isLegacy) {
    if (isLegacy) {
      if (coreId === "nes") {
        return [
          { label: "D-Pad", key: "Arrows" },
          { label: "A", key: "Z" },
          { label: "B", key: "X" },
          { label: "Start", key: "Enter" },
          { label: "Select", key: "Shift" }
        ];
      }
      return [
        { label: "D-Pad", key: "Arrows" },
        { label: "A", key: "Z" },
        { label: "B", key: "X" },
        { label: "L / R", key: "A / S" },
        { label: "Start", key: "Enter" },
        { label: "Select", key: "\\" }
      ];
    }

    const map = {
      gba: [
        { label: "D-Pad", key: "Arrows" },
        { label: "B / A", key: "Z / X" },
        { label: "L / R", key: "Q / E" },
        { label: "Start", key: "Enter" },
        { label: "Select", key: "V" }
      ],
      nes: [
        { label: "D-Pad", key: "Arrows" },
        { label: "B / A", key: "Z / X" },
        { label: "Start", key: "Enter" },
        { label: "Select", key: "V" }
      ],
      gb: [
        { label: "D-Pad", key: "Arrows" },
        { label: "B / A", key: "Z / X" },
        { label: "Start", key: "Enter" },
        { label: "Select", key: "V" }
      ],
      snes: [
        { label: "D-Pad", key: "Arrows" },
        { label: "B / A", key: "Z / X" },
        { label: "Y / X", key: "A / S" },
        { label: "L / R", key: "Q / E" },
        { label: "Start / Sel", key: "Enter / V" }
      ],
      n64: [
        { label: "Stick", key: "Arrows" },
        { label: "B / A", key: "Z / X" },
        { label: "Z / R", key: "Q / E" },
        { label: "Start", key: "Enter" }
      ],
      nds: [
        { label: "D-Pad", key: "Arrows" },
        { label: "B / A", key: "Z / X" },
        { label: "Y / X", key: "A / S" },
        { label: "L / R", key: "Q / E" },
        { label: "Touch", key: "Mouse" }
      ],
      psx: [
        { label: "D-Pad", key: "Arrows" },
        { label: "X / O", key: "Z / X" },
        { label: "Sq / Tri", key: "A / S" },
        { label: "L1 / R1", key: "Q / E" },
        { label: "L2 / R2", key: "Tab / R" },
        { label: "Start / Sel", key: "Enter / V" }
      ],
      psp: [
        { label: "D-Pad", key: "Arrows" },
        { label: "X / O", key: "Z / X" },
        { label: "Sq / Tri", key: "A / S" },
        { label: "L / R", key: "Q / E" },
        { label: "Start / Sel", key: "Enter / V" }
      ],
      segaMD: [
        { label: "D-Pad", key: "Arrows" },
        { label: "B / C / A", key: "Z / X / A" },
        { label: "Start", key: "Enter" }
      ],
      segaMS: [
        { label: "D-Pad", key: "Arrows" },
        { label: "Btn 1 / 2", key: "Z / X" },
        { label: "Start", key: "Enter" }
      ],
      atari2600: [
        { label: "Stick", key: "Arrows" },
        { label: "Fire", key: "Z" },
        { label: "Reset / Sel", key: "Enter / V" }
      ],
      arcade: [
        { label: "Stick", key: "Arrows" },
        { label: "Actions", key: "Z / X / A / S" },
        { label: "Coin / Start", key: "V / Enter" }
      ],
      flash: [
        { label: "Input", key: "Mouse + Keyboard" },
        { label: "Move", key: "Arrows / WASD" },
        { label: "Action", key: "Space / Click" }
      ]
    };
    return map[coreId] || map.gba;
  }

  global.AniMulatorCores = {
    CHROME_VER: CHROME_VER,
    IS_LEGACY_CHROME: IS_LEGACY_CHROME,
    CONSOLES: CONSOLES,
    CORE_MAP: CORE_MAP,
    detectCore: detectCore,
    isSupportedInCurrentHost: isSupportedInCurrentHost,
    getKeybinds: getKeybinds,
    hashGameId: hashGameId
  };
})(window);
