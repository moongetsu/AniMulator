(function (global) {
  "use strict";

  // Remix Icon (sharp, neutral pro-tool icons)
  const CLASSES = {
    grid: "ri-layout-grid-line",
    list: "ri-list-unordered",
    folderPlus: "ri-folder-add-line",
    plus: "ri-add-line",
    clock: "ri-timer-line",
    save: "ri-save-3-line",
    fastForward: "ri-speed-line",
    zap: "ri-flashlight-line",
    tv: "ri-tv-2-line",
    pause: "ri-pause-fill",
    play: "ri-play-fill",
    volume: "ri-volume-up-line",
    volumeOff: "ri-volume-mute-line",
    reload: "ri-restart-line",
    expand: "ri-fullscreen-line",
    dots: "ri-more-fill",
    keyboard: "ri-keyboard-box-line",
    search: "ri-search-line",
    chevronDown: "ri-arrow-down-s-line",
    gamepad: "ri-gamepad-line",
    loader: "ri-loader-4-line",
    star: "ri-star-line",
    starFilled: "ri-star-fill",
    settings: "ri-settings-3-line",
    arrowLeft: "ri-arrow-left-line"
  };

  function svg(name, size) {
    const cls = CLASSES[name] || CLASSES.grid;
    const s = size ? " style=\"font-size:" + size + "px;line-height:1;\"" : " style=\"font-size:13px;line-height:1;\"";
    return "<i class=\"" + cls + "\"" + s + "></i>";
  }

  function hydrate(root) {
    const nodes = (root || document).querySelectorAll("[data-icon]");
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const name = el.getAttribute("data-icon");
      const size = parseInt(el.getAttribute("data-size") || "13", 10);
      el.innerHTML = svg(name, size);
    }
  }

  global.AniMulatorIcons = {
    svg: svg,
    hydrate: hydrate
  };
})(window);
