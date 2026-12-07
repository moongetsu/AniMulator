(function (global) {
  "use strict";

  const EMULATORJS_MAP = {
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

  function get(coreId, isLegacy) {
    if (coreId === "psp") {
      return EMULATORJS_MAP.psp;
    }
    if (coreId === "flash") {
      return EMULATORJS_MAP.flash;
    }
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
    return EMULATORJS_MAP[coreId] || EMULATORJS_MAP.gba;
  }

  global.AniMulatorKeybinds = { get: get };
})(window);
