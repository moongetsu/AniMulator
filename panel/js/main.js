(function () {
  "use strict";

  const fs = require("fs");
  const path = require("path");

  const Cores = window.AniMulatorCores;
  const Storage = window.AniMulatorStorage;
  const ServerMod = window.AniMulatorServer;
  const Icons = window.AniMulatorIcons;

  if (Icons) Icons.hydrate(document);

  const csInterface = typeof CSInterface !== "undefined" ? new CSInterface() : null;

  const homeView = document.getElementById("home-view");
  const playView = document.getElementById("play-view");
  const frameWrap = document.getElementById("frame-wrap");
  const crtOverlay = document.getElementById("crt-overlay");
  const pauseOverlay = document.getElementById("pause-overlay");
  const pauseTitle = document.getElementById("pause-title");
  const pauseSub = document.getElementById("pause-sub");
  const keybindStrip = document.getElementById("keybind-strip");
  const keysPopTitle = document.getElementById("keys-pop-title");
  const keysPopRows = document.getElementById("keys-pop-rows");
  const btnToggleKeybar = document.getElementById("btn-toggle-keybar");
  const renderPill = document.getElementById("render-pill");
  const gamepadStatus = document.getElementById("gamepad-status");
  const slotsPop = document.getElementById("slots-pop");
  const slotsList = document.getElementById("slots-list");
  const spotlightCard = document.getElementById("spotlight-card");
  const spotBg = document.getElementById("spot-bg");
  const spotArt = document.getElementById("spot-art");
  const spotTitle = document.getElementById("spot-title");
  const spotSub = document.getElementById("spot-sub");
  const btnResumeLast = document.getElementById("btn-resume-last");
  const cartridgeGrid = document.getElementById("cartridge-grid");
  const consoleShelf = document.getElementById("console-shelf");
  const folderChips = document.getElementById("folder-chips");
  const btnAllConsoles = document.getElementById("btn-all-consoles");
  const recentLabel = document.getElementById("recent-label");
  const heroTitle = document.getElementById("hero-title");
  const heroDrop = document.getElementById("hero-drop");
  const heroSystems = document.getElementById("hero-systems");
  const shelfCount = document.getElementById("shelf-count");
  const searchInput = document.getElementById("search-input");
  const btnViewGrid = document.getElementById("btn-view-grid");
  const btnViewList = document.getElementById("btn-view-list");
  const powerLed = document.getElementById("power-led");
  const coreBadge = document.getElementById("core-badge");
  const statusText = document.getElementById("status-text");
  const engineText = document.getElementById("engine-text");
  const dropOverlay = document.getElementById("drop-overlay");
  const keysPop = document.getElementById("keys-pop");

  const btnHome = document.getElementById("btn-home");
  const btnFolder = document.getElementById("btn-folder");
  const btnPick = document.getElementById("btn-pick");
  const btnKeys = document.getElementById("btn-keys");
  const playControls = document.getElementById("play-controls");
  const btnTimer = document.getElementById("btn-timer");
  const timerLabel = document.getElementById("timer-label");
  const btnSlots = document.getElementById("btn-slots");
  const btnFf = document.getElementById("btn-ff");
  const btnAutoPause = document.getElementById("btn-autopause");
  const btnCrt = document.getElementById("btn-crt");
  const btnPause = document.getElementById("btn-pause");
  const icoPauseTi = document.getElementById("ico-pause-ti");
  const btnMute = document.getElementById("btn-mute");
  const icoMuteTi = document.getElementById("ico-mute-ti");
  const btnReset = document.getElementById("btn-reset");
  const btnHud = document.getElementById("btn-hud");
  const btnMore = document.getElementById("btn-more");
  const morePop = document.getElementById("more-pop");
  const hudReveal = document.getElementById("hud-reveal");
  const fileInput = document.getElementById("file-input");

  // Register unmodified + Shift-modified keys with AE CEP host
  (function registerAEKeys() {
    if (!window.__adobe_cep__) return;
    const codes = [8, 9, 13, 16, 32, 37, 38, 39, 40, 49, 50, 51, 65, 68, 69, 70, 71, 72, 81, 82, 83, 84, 86, 87, 88, 90, 220];
    const interest = [];
    for (let i = 0; i < codes.length; i++) {
      interest.push({ keyCode: codes[i] });
      interest.push({ keyCode: codes[i], shiftKey: true });
    }
    try {
      window.__adobe_cep__.registerKeyEventsInterest(JSON.stringify(interest));
    } catch (e) {
      console.warn("registerKeyEventsInterest failed:", e);
    }
  })();

  let currentRomBuf = null;
  let currentRomPath = null;
  let currentRomName = "";
  let currentCore = "gba";
  let romVersion = 0;
  let serverPort = null;
  let activeIframe = null;
  let isFastForward = false;
  let breakSecondsLeft = 0;
  const BREAK_PRESETS = [0, 300, 600, 900];
  let breakPresetIdx = 0;
  const prefs = Storage.getPrefs();
  let isPaused = false;
  let isMuted = !!prefs.muted;
  let isCrt = !!prefs.crt;
  let isAutoPause = prefs.autoPause !== false;
  let showKeybar = prefs.showKeybar !== false;
  let selectedConsole = null;
  let searchQuery = "";
  let lastRomPathCached = null;
  const DEFAULT_ACCEPT = fileInput.getAttribute("accept");

  engineText.textContent = Cores.IS_LEGACY_CHROME ? "AE 2020" : "AE 2022+";

  if (Cores.IS_LEGACY_CHROME) {
    heroSystems.textContent = "GBA (.gba) · NES (.nes)";
  }

  function setStatus(text, warn) {
    statusText.textContent = text;
    if (warn) statusText.classList.add("warn");
    else statusText.classList.remove("warn");
  }

  function focusIframe() {
    if (activeIframe && activeIframe.contentWindow) {
      try { activeIframe.contentWindow.focus(); } catch (e) {}
    }
  }

  function getConsoleSvg(coreId) {
    for (let k = 0; k < Cores.CONSOLES.length; k++) {
      if (Cores.CONSOLES[k].id === coreId) return Cores.CONSOLES[k].svg;
    }
    return "";
  }

  function formatGameTitle(filename) {
    let s = String(filename || "").replace(/\.[^.]+$/, "");
    s = s.replace(/\s*\([^)]*\)/g, "").replace(/\s*\[[^\]]*\]/g, "");
    s = s.replace(/_/g, " ").replace(/\s+/g, " ").trim();
    s = s.replace(/^(.+?),\s*The(?=\s+-|\s*$)/i, "The $1");
    s = s.replace(/\s+-\s+/, ": ");
    return s || filename;
  }

  function renderSpotlight() {
    const lastRom = Storage.getLastRom();
    if (!lastRom || !fs.existsSync(lastRom)) {
      spotlightCard.classList.add("hidden");
      lastRomPathCached = null;
      return;
    }
    lastRomPathCached = lastRom;
    const base = path.basename(lastRom);
    const core = Cores.detectCore(base);
    const ptStr = Storage.formatPlayTime(Storage.getPlaySeconds(lastRom));
    const flashMeta = (core === "flash" && window.AniMulatorFlashCatalog) ? window.AniMulatorFlashCatalog.getMetaForSwf(lastRom) : null;
    spotTitle.textContent = (flashMeta && flashMeta.title) ? flashMeta.title : formatGameTitle(base);
    const spotOrigin = (flashMeta && flashMeta.creator) ? flashMeta.creator : path.basename(path.dirname(lastRom));
    spotSub.textContent = core.toUpperCase() + (ptStr ? " · " + ptStr + " played" : "") + " · " + spotOrigin;
    spotArt.innerHTML = "";
    spotBg.style.backgroundImage = "";

    const img = document.createElement("img");
    img.alt = spotTitle.textContent;
    img.onload = function () {
      img.classList.add("loaded");
      spotBg.style.backgroundImage = "url('" + img.src + "')";
    };
    img.onerror = function () {
      spotArt.innerHTML = getConsoleSvg(core);
    };
    spotArt.appendChild(img);
    if (flashMeta && flashMeta.thumb) {
      img.src = flashMeta.thumb;
    } else if (window.AniMulatorBoxart) {
      window.AniMulatorBoxart.attachBoxart(img, base, core, function () {
        spotArt.innerHTML = getConsoleSvg(core);
      });
    }
    spotlightCard.classList.remove("hidden");
  }

  function notifyIframeResize() {
    if (activeIframe && activeIframe.contentWindow) {
      activeIframe.contentWindow.postMessage({ type: "resize" }, "*");
    }
  }

  function setHudHidden(hidden) {
    if (hidden) {
      document.body.classList.add("hud-hidden");
      hudReveal.classList.remove("hidden");
    } else {
      document.body.classList.remove("hud-hidden");
      hudReveal.classList.add("hidden");
    }
    setTimeout(notifyIframeResize, 60);
  }

  function showHomeView() {
    if (window.AniMulatorEmuPsp && typeof window.AniMulatorEmuPsp.stopNative === "function") {
      window.AniMulatorEmuPsp.stopNative();
    }
    if (window.AniMulatorRuffleNative && typeof window.AniMulatorRuffleNative.stopNative === "function") {
      window.AniMulatorRuffleNative.stopNative();
    }
    setHudHidden(false);
    document.body.classList.remove("mode-play");
    document.body.classList.add("mode-home");
    morePop.classList.add("hidden");
    // Keep iframe alive & paused so returning to the same game resumes instantly without restarting
    if (activeIframe) {
      applyPauseState(true, false);
    }
    playView.classList.add("hidden");
    homeView.classList.remove("hidden");
    btnHome.classList.add("hidden");
    playControls.classList.add("hidden");
    if (powerLed) powerLed.classList.remove("live");
    coreBadge.textContent = "";
    coreBadge.classList.remove("active");
    coreBadge.classList.add("hidden");
    renderSpotlight();
    renderCartridges();
  }

  function showPlayView() {
    document.body.classList.remove("mode-home");
    document.body.classList.add("mode-play");
    homeView.classList.add("hidden");
    playView.classList.remove("hidden");
    btnHome.classList.remove("hidden");
    playControls.classList.remove("hidden");
    if (powerLed) powerLed.classList.add("live");
    coreBadge.textContent = currentCore.toUpperCase();
    coreBadge.classList.add("active");
    coreBadge.classList.remove("hidden");
  }

  function renderConsoles() {
    consoleShelf.innerHTML = "";
    const hideUnsup = Storage.getPrefs().hideUnsupported !== false;
    const list = Cores.CONSOLES;
    for (let i = 0; i < list.length; i++) {
      (function (c) {
        const supported = Cores.isSupportedInCurrentHost(c.id);
        if (hideUnsup && !supported) return;
        const card = document.createElement("div");
        card.className = "console-card" +
          (selectedConsole && selectedConsole.id === c.id ? " selected" : "") +
          (supported ? "" : " disabled");
        card.title = c.name + " (" + c.exts.join(", ") + ")" + (supported ? "" : " - requires AE 2022+");

        const art = document.createElement("div");
        art.className = "console-art";
        art.innerHTML = c.svg;

        const name = document.createElement("div");
        name.className = "console-name";
        name.textContent = c.short;

        const tag = document.createElement("div");
        tag.className = "console-tag";
        tag.textContent = supported ? c.exts.join(" ") : "AE 2022+";

        card.appendChild(art);
        card.appendChild(name);
        card.appendChild(tag);

        card.addEventListener("click", function () {
          if (!supported) {
            setStatus(c.name + " requires AE 2022+ (Chromium 80+).", true);
            return;
          }
          selectedConsole = (selectedConsole && selectedConsole.id === c.id) ? null : c;
          applyConsoleFilter();
        });
        consoleShelf.appendChild(card);
      })(list[i]);
    }
  }

  function applyConsoleFilter() {
    if (selectedConsole) {
      btnAllConsoles.classList.remove("hidden");
      fileInput.setAttribute("accept", selectedConsole.exts.join(","));
      heroTitle.textContent = "Drop a " + selectedConsole.name + " ROM";
      recentLabel.textContent = selectedConsole.short + " LIBRARY";
    } else {
      btnAllConsoles.classList.add("hidden");
      fileInput.setAttribute("accept", DEFAULT_ACCEPT);
      heroTitle.textContent = "Drop a cartridge to play";
      recentLabel.textContent = "GAME LIBRARY";
    }
    renderConsoles();
    renderCartridges();
  }

  function scanDirRecursive(dir, depth, out) {
    if (depth > 3 || out.length >= 250) return;
    let entries;
    try { entries = fs.readdirSync(dir); } catch (e) { return; }
    for (let i = 0; i < entries.length && out.length < 250; i++) {
      const full = path.join(dir, entries[i]);
      let stat;
      try { stat = fs.statSync(full); } catch (e) { continue; }
      if (stat.isDirectory()) {
        scanDirRecursive(full, depth + 1, out);
      } else if (stat.isFile()) {
        const ext = path.extname(entries[i]).toLowerCase();
        if (Cores.CORE_MAP[ext]) out.push(full);
      }
    }
  }

  function getLibraryRoms() {
    const seen = {};
    const list = [];
    const recents = Storage.getRecentRoms();
    for (let i = 0; i < recents.length; i++) {
      if (!seen[recents[i]] && fs.existsSync(recents[i])) {
        seen[recents[i]] = true;
        list.push(recents[i]);
      }
    }
    const folders = Storage.getFolders();
    const scanned = [];
    for (let f = 0; f < folders.length; f++) {
      if (fs.existsSync(folders[f])) scanDirRecursive(folders[f], 0, scanned);
    }
    for (let s = 0; s < scanned.length; s++) {
      if (!seen[scanned[s]]) {
        seen[scanned[s]] = true;
        list.push(scanned[s]);
      }
    }
    if (window.AniMulatorFlashCatalog && typeof window.AniMulatorFlashCatalog.listCachedGames === "function") {
      const cachedFlash = window.AniMulatorFlashCatalog.listCachedGames();
      for (let c = 0; c < cachedFlash.length; c++) {
        if (cachedFlash[c].path && !seen[cachedFlash[c].path]) {
          seen[cachedFlash[c].path] = true;
          list.push(cachedFlash[c].path);
        }
      }
    }
    return list;
  }

  function renderFolders() {
    const folders = Storage.getFolders();
    folderChips.innerHTML = "";
    if (folders.length === 0) {
      folderChips.classList.add("hidden");
      return;
    }
    folderChips.classList.remove("hidden");
    for (let i = 0; i < folders.length; i++) {
      (function (dirPath) {
        const chip = document.createElement("div");
        chip.className = "folder-chip";
        chip.title = dirPath;
        const label = document.createElement("span");
        label.textContent = path.basename(dirPath) || dirPath;
        const rm = document.createElement("button");
        rm.className = "folder-chip-rm";
        rm.textContent = "x";
        rm.title = "Remove folder";
        rm.addEventListener("click", function () {
          Storage.removeFolder(dirPath);
          renderFolders();
          renderCartridges();
        });
        chip.appendChild(label);
        chip.appendChild(rm);
        folderChips.appendChild(chip);
      })(folders[i]);
    }
  }

  function renderCartridges() {
    let items = getLibraryRoms();
    const hideUnsup = Storage.getPrefs().hideUnsupported !== false;
    if (hideUnsup) {
      items = items.filter(function (p) { return Cores.isSupportedInCurrentHost(Cores.detectCore(path.basename(p))); });
    }
    if (selectedConsole) {
      items = items.filter(function (p) { return Cores.detectCore(path.basename(p)) === selectedConsole.id; });
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      items = items.filter(function (p) { return path.basename(p).toLowerCase().indexOf(q) !== -1; });
    }
    shelfCount.textContent = String(items.length);
    cartridgeGrid.innerHTML = "";
    const btnBrowseFlash = document.getElementById("btn-browse-flash");
    if (btnBrowseFlash) {
      if (selectedConsole && selectedConsole.id === "flash") {
        btnBrowseFlash.classList.remove("hidden");
      } else {
        btnBrowseFlash.classList.add("hidden");
      }
    }

    if (items.length === 0) {
      cartridgeGrid.innerHTML = "<div class=\"cart-empty\">No games found. Click + Folder, + ROM, or drop a file.</div>";
      return;
    }

    // Sort favorites to top
    items.sort(function (a, b) {
      const fa = Storage.isFavorite(a) ? 1 : 0;
      const fb = Storage.isFavorite(b) ? 1 : 0;
      return fb - fa;
    });

    for (let i = 0; i < items.length; i++) {
      (function (filePath) {
        const base = path.basename(filePath);
        const core = Cores.detectCore(base);
        const fav = Storage.isFavorite(filePath);
        const ptStr = Storage.formatPlayTime(Storage.getPlaySeconds(filePath));
        const card = document.createElement("div");
        card.className = "cart-card";

        const favBtn = document.createElement("button");
        favBtn.className = "cart-fav" + (fav ? " is-fav" : "");
        favBtn.title = fav ? "Unpin favorite" : "Pin favorite";
        favBtn.innerHTML = Icons ? Icons.svg(fav ? "starFilled" : "star", 12) : "*";
        favBtn.addEventListener("click", function (ev) {
          ev.stopPropagation();
          Storage.toggleFavorite(filePath);
          renderCartridges();
        });

        const thumb = document.createElement("div");
        thumb.className = "cart-thumb";
        const flashMeta = (core === "flash" && window.AniMulatorFlashCatalog) ? window.AniMulatorFlashCatalog.getMetaForSwf(filePath) : null;
        const img = document.createElement("img");
        img.alt = (flashMeta && flashMeta.title) ? flashMeta.title : base;
        img.onload = function () { img.classList.add("loaded"); };
        img.onerror = function () { thumb.innerHTML = getConsoleSvg(core); };
        thumb.appendChild(img);
        if (flashMeta && flashMeta.thumb) {
          img.src = flashMeta.thumb;
        } else if (window.AniMulatorBoxart) {
          window.AniMulatorBoxart.attachBoxart(img, base, core, function () {
            thumb.innerHTML = getConsoleSvg(core);
          });
        }

        const info = document.createElement("div");
        info.className = "cart-info";
        const title = document.createElement("div");
        title.className = "cart-title";
        title.textContent = (flashMeta && flashMeta.title) ? flashMeta.title : formatGameTitle(base);
        const sub = document.createElement("div");
        sub.className = "cart-path";
        const subText = (flashMeta && flashMeta.creator) ? (flashMeta.creator + (flashMeta.year ? " · " + flashMeta.year : "")) : filePath;
        sub.textContent = ptStr ? ptStr + " · " + subText : subText;

        const pill = document.createElement("span");
        pill.className = "cart-core";
        pill.textContent = ptStr ? core.toUpperCase() + " · " + ptStr : core.toUpperCase();

        info.appendChild(title);
        info.appendChild(sub);
        card.appendChild(favBtn);
        card.appendChild(thumb);
        card.appendChild(info);
        card.appendChild(pill);

        card.addEventListener("click", function () { loadLocalPath(filePath, true); });
        cartridgeGrid.appendChild(card);
      })(items[i]);
    }
  }

  function renderKeybinds(coreId) {
    const activeCore = coreId || (selectedConsole ? selectedConsole.id : currentCore) || "gba";
    let binds = window.AniMulatorKeybinds.get(activeCore, Cores.IS_LEGACY_CHROME);
    if (activeCore === "flash" && currentRomPath && window.AniMulatorFlashCatalog) {
      const customBinds = window.AniMulatorFlashCatalog.getKeybindsForSwf(currentRomPath);
      if (customBinds && customBinds.length > 0) binds = customBinds;
    }
    keysPopTitle.textContent = activeCore.toUpperCase() + " Controls";
    keysPopRows.innerHTML = "";
    keybindStrip.innerHTML = "";

    for (let i = 0; i < binds.length; i++) {
      const b = binds[i];
      const row = document.createElement("div");
      row.className = "key-row";
      row.innerHTML = "<span>" + b.label + "</span><kbd>" + b.key + "</kbd>";
      keysPopRows.appendChild(row);

      const chip = document.createElement("span");
      chip.className = "kb-chip";
      chip.innerHTML = "<kbd>" + b.key + "</kbd>" + b.label;
      keybindStrip.appendChild(chip);
    }

    if (showKeybar) {
      keybindStrip.classList.remove("hidden");
      btnToggleKeybar.textContent = "Hide Bar";
    } else {
      keybindStrip.classList.add("hidden");
      btnToggleKeybar.textContent = "Show Bar";
    }
  }

  function applyPauseState(paused, showOverlay) {
    isPaused = !!paused;
    if (isPaused) {
      btnPause.classList.add("active");
      if (Icons) icoPauseTi.innerHTML = Icons.svg("play", 14);
      if (showOverlay) pauseOverlay.classList.remove("hidden");
    } else {
      btnPause.classList.remove("active");
      if (Icons) icoPauseTi.innerHTML = Icons.svg("pause", 14);
      pauseOverlay.classList.add("hidden");
    }
    if (activeIframe && activeIframe.contentWindow) {
      activeIframe.contentWindow.postMessage({ type: "pause", value: isPaused }, "*");
    }
  }

  function applyMuteState(muted) {
    isMuted = !!muted;
    if (isMuted) {
      btnMute.classList.add("active");
      if (Icons) icoMuteTi.innerHTML = Icons.svg("volumeOff", 14);
    } else {
      btnMute.classList.remove("active");
      if (Icons) icoMuteTi.innerHTML = Icons.svg("volume", 14);
    }
    if (activeIframe && activeIframe.contentWindow) {
      activeIframe.contentWindow.postMessage({ type: "mute", value: isMuted }, "*");
    }
  }

  function applyViewMode(mode) {
    if (mode === "list") {
      btnViewList.classList.add("active");
      btnViewGrid.classList.remove("active");
      cartridgeGrid.classList.remove("view-grid");
      cartridgeGrid.classList.add("view-list");
    } else {
      btnViewGrid.classList.add("active");
      btnViewList.classList.remove("active");
      cartridgeGrid.classList.remove("view-list");
      cartridgeGrid.classList.add("view-grid");
    }
  }

  function applySavedPrefsUI() {
    const p = Storage.getPrefs();
    if (isCrt) { btnCrt.classList.add("active"); crtOverlay.classList.remove("hidden"); }
    else { btnCrt.classList.remove("active"); crtOverlay.classList.add("hidden"); }
    if (isAutoPause) btnAutoPause.classList.add("active");
    else btnAutoPause.classList.remove("active");
    applyViewMode(p.viewMode || "grid");
    applyMuteState(isMuted);
    if (!isMuted && activeIframe && activeIframe.contentWindow && typeof p.volume === "number") {
      activeIframe.contentWindow.postMessage({ type: "volume", value: p.volume / 100 }, "*");
    }
  }

  function resetToggleButtons() {
    applyPauseState(false, false);
    isFastForward = false;
    btnFf.classList.remove("active");
    if (Cores.IS_LEGACY_CHROME) {
      btnFf.classList.add("hidden");
      btnSlots.classList.add("hidden");
    } else {
      btnFf.classList.remove("hidden");
      btnSlots.classList.remove("hidden");
    }
    btnCrt.classList.remove("hidden");
    btnMute.classList.remove("hidden");
    applySavedPrefsUI();
  }

  function mountIframe() {
    if (!serverPort || (!currentRomBuf && !currentRomPath)) return;
    resetToggleButtons();
    renderKeybinds(currentCore);
    showPlayView();
    frameWrap.innerHTML = "";
    const iframe = document.createElement("iframe");
    iframe.allow = "autoplay; gamepad; fullscreen";
    iframe.src = "http://127.0.0.1:" + serverPort + "/player?v=" + romVersion;
    iframe.addEventListener("load", function () {
      focusIframe();
      if (isMuted) {
        setTimeout(function () { applyMuteState(true); }, 600);
      }
    });
    frameWrap.appendChild(iframe);
    activeIframe = iframe;
  }

  function loadRomBuffer(buf, name, diskPath) {
    const core = Cores.detectCore(name);
    if (core === "psp") {
      if (!diskPath) {
        setStatus("PSP requires a local .iso/.cso file.", true);
        return;
      }
      frameWrap.innerHTML = "";
      activeIframe = null;
      currentRomBuf = null;
      currentRomPath = diskPath;
      currentRomName = name;
      currentCore = "psp";
      romVersion += 1;
      resetToggleButtons();
      btnFf.classList.remove("hidden");
      btnSlots.classList.remove("hidden");
      btnCrt.classList.add("hidden");
      btnMute.classList.add("hidden");
      showPlayView();
      renderKeybinds("psp");
      setTimeout(function () {
        window.AniMulatorEmuPsp.launchNative(diskPath, formatGameTitle(name), setStatus);
      }, 80);
      return;
    }

    if (core === "flash") {
      if (!diskPath) {
        setStatus("Flash requires a local .swf file.", true);
        return;
      }
      frameWrap.innerHTML = "";
      activeIframe = null;
      currentRomBuf = null;
      currentRomPath = diskPath;
      currentRomName = name;
      currentCore = "flash";
      romVersion += 1;
      resetToggleButtons();
      btnFf.classList.add("hidden");
      btnSlots.classList.add("hidden");
      const useNativeFlash = Cores.IS_LEGACY_CHROME || !!Storage.getPrefs().preferNativeRuffle;
      if (useNativeFlash) {
        btnCrt.classList.add("hidden");
        btnMute.classList.add("hidden");
        showPlayView();
        renderKeybinds("flash");
        setTimeout(function () {
          window.AniMulatorRuffleNative.launchNative(diskPath, formatGameTitle(name), setStatus);
        }, 80);
      } else {
        showPlayView();
        renderKeybinds("flash");
        setStatus(formatGameTitle(name), false);
        window.AniMulatorRuffleWeb.launch(diskPath, frameWrap, function (err, iframe) {
          if (err) { setStatus("Flash error: " + err.message, true); return; }
          activeIframe = iframe;
        });
      }
      return;
    }

    if (!Cores.isSupportedInCurrentHost(core)) {
      setStatus("AE 2020 supports GBA, NES & PSP (got " + core.toUpperCase() + "). Open in AE 2022+ for " + core.toUpperCase() + ".", true);
      return;
    }
    currentRomBuf = buf;
    currentRomPath = diskPath || null;
    currentRomName = name;
    currentCore = core;
    romVersion += 1;

    const portWarn = serverPort !== ServerMod.PREFERRED_PORT;
    const prefix = portWarn ? "[Port " + serverPort + " · temp saves] " : "";
    setStatus(prefix + formatGameTitle(name), portWarn);
    mountIframe();
  }

  function loadLocalPath(filePath, savePref) {
    try {
      if (!fs.existsSync(filePath)) {
        setStatus("ROM not found: " + path.basename(filePath), true);
        return false;
      }
      // If the exact same game is already alive in the background, resume it without restarting!
      const isFlashNativePref = currentCore === "flash" && (Cores.IS_LEGACY_CHROME || !!Storage.getPrefs().preferNativeRuffle);
      if (activeIframe && currentRomPath === filePath && currentCore !== "psp" && !isFlashNativePref) {
        showPlayView();
        applyPauseState(false, false);
        focusIframe();
        setStatus(formatGameTitle(currentRomName), false);
        return true;
      }
      if (savePref) {
        Storage.setLastRom(filePath);
        renderSpotlight();
        renderCartridges();
      }
      // Stream directly from disk (zero RAM spike even for 1.6 GB PSP ISOs)
      loadRomBuffer(null, path.basename(filePath), filePath);
      return true;
    } catch (err) {
      setStatus("Error: " + err.message, true);
      return false;
    }
  }

  function loadFileObject(file) {
    if (file.path && fs.existsSync(file.path)) {
      loadLocalPath(file.path, true);
      return;
    }
    const reader = new FileReader();
    reader.onload = function () { loadRomBuffer(Buffer.from(reader.result), file.name); };
    reader.onerror = function () { setStatus("Failed to read: " + file.name, true); };
    reader.readAsArrayBuffer(file);
  }

  const srvObj = ServerMod.createServer(function () {
    return { buf: currentRomBuf, filePath: currentRomPath, name: currentRomName, core: currentCore, ver: romVersion };
  });

  srvObj.server.on("error", function (err) {
    if (err.code === "EADDRINUSE") srvObj.server.listen(0, "127.0.0.1");
    else setStatus("Server error: " + err.message, true);
  });

  srvObj.server.on("listening", function () {
    serverPort = srvObj.server.address().port;
    renderSpotlight();
    renderConsoles();
    renderFolders();
    renderCartridges();
    applySavedPrefsUI();
    renderKeybinds("gba");
    setStatus("Ready, pick a game, add a folder, or drop a ROM.", serverPort !== ServerMod.PREFERRED_PORT);
  });

  // Allow mouse wheel vertical scroll to scroll the Console Shelf horizontally
  consoleShelf.addEventListener("wheel", function (e) {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      e.preventDefault();
      consoleShelf.scrollLeft += e.deltaY;
    }
  });

  srvObj.server.listen(ServerMod.PREFERRED_PORT, "127.0.0.1");

  window.addEventListener("blur", function () {
    setTimeout(function () {
      if (document.activeElement === activeIframe) return;
      if (isAutoPause && activeIframe && !isPaused) {
        applyPauseState(true, true);
      }
    }, 50);
  });

  window.addEventListener("focus", function () {
    if (!isPaused) focusIframe();
  });

  window.addEventListener("gamepadconnected", function () {
    gamepadStatus.classList.remove("hidden");
  });
  window.addEventListener("gamepaddisconnected", function () {
    gamepadStatus.classList.add("hidden");
  });

  pauseOverlay.addEventListener("click", function () {
    pauseTitle.textContent = "Paused";
    pauseSub.textContent = "Click to resume your break";
    applyPauseState(false, false);
    focusIframe();
  });

  function getActiveGameKey() {
    return currentCore + "_" + Cores.hashGameId(currentRomName || "game");
  }

  function renderSlotsPopover() {
    if (!currentRomName) return;
    const key = getActiveGameKey();
    const slots = Storage.getSlots(key);
    slotsList.innerHTML = "";
    for (let i = 0; i < slots.length; i++) {
      (function (sl) {
        const row = document.createElement("div");
        row.className = "slot-row";

        const thumb = document.createElement("div");
        thumb.className = "slot-thumb";
        if (sl.exists && sl.thumb) {
          const img = document.createElement("img");
          img.src = sl.thumb;
          thumb.appendChild(img);
        } else {
          thumb.textContent = sl.exists ? "Saved" : "Empty";
        }

        const meta = document.createElement("div");
        meta.className = "slot-meta";
        const nm = document.createElement("div");
        nm.className = "slot-name";
        nm.textContent = "Slot " + sl.slot;
        const tm = document.createElement("div");
        tm.className = "slot-time";
        tm.textContent = sl.savedAt ? new Date(sl.savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "No save";
        meta.appendChild(nm);
        meta.appendChild(tm);

        const acts = document.createElement("div");
        acts.className = "slot-actions";

        const bSave = document.createElement("button");
        bSave.className = "pill-btn";
        bSave.textContent = "Save";
        bSave.addEventListener("click", function () {
          if (activeIframe && activeIframe.contentWindow) {
            activeIframe.contentWindow.postMessage({ type: "saveState", slot: sl.slot }, "*");
          }
        });

        const bLoad = document.createElement("button");
        bLoad.className = "pill-btn pill-accent";
        bLoad.textContent = "Load";
        if (!sl.exists) bLoad.disabled = true;
        bLoad.addEventListener("click", function () {
          const buf = Storage.loadSlotBytes(key, sl.slot);
          if (buf && activeIframe && activeIframe.contentWindow) {
            activeIframe.contentWindow.postMessage({ type: "loadState", bytes: Array.prototype.slice.call(buf) }, "*");
            slotsPop.classList.add("hidden");
            setStatus("Loaded Slot " + sl.slot, false);
            focusIframe();
          }
        });

        acts.appendChild(bSave);
        acts.appendChild(bLoad);
        row.appendChild(thumb);
        row.appendChild(meta);
        row.appendChild(acts);
        slotsList.appendChild(row);
      })(slots[i]);
    }
  }

  // Receive save state bytes + live thumbnail from EmulatorJS iframe
  window.addEventListener("message", function (ev) {
    if (ev.data && ev.data.type === "stateData" && ev.data.bytes && currentRomName) {
      const slot = ev.data.slot || 1;
      const ok = Storage.saveSlot(getActiveGameKey(), slot, ev.data.bytes, ev.data.thumb || "");
      setStatus(ok ? "Saved Slot " + slot + " for " + currentRomName : "Failed to save state.", !ok);
      renderSlotsPopover();
    }
  });

  btnSlots.addEventListener("click", function (e) {
    e.stopPropagation();
    e.currentTarget.blur();
    if (window.AniMulatorEmuPsp && window.AniMulatorEmuPsp.isActive()) {
      window.AniMulatorEmuPsp.sendCommand("SAVE");
      setStatus("Quick Saved PSP state (F2)", false);
      return;
    }
    if (!activeIframe) return;
    renderSlotsPopover();
    slotsPop.classList.toggle("hidden");
  });

  let resizeTimer = null;
  window.addEventListener("resize", function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(notifyIframeResize, 100);
  });

  btnMore.addEventListener("click", function (e) {
    e.stopPropagation();
    e.currentTarget.blur();
    morePop.classList.toggle("hidden");
  });

  morePop.addEventListener("click", function (e) {
    let el = e.target;
    while (el && el !== morePop && !el.getAttribute("data-proxy")) {
      el = el.parentElement;
    }
    if (!el || el === morePop) return;
    const targetId = el.getAttribute("data-proxy");
    morePop.classList.add("hidden");
    const targetBtn = document.getElementById(targetId);
    if (targetBtn) targetBtn.click();
  });

  document.addEventListener("click", function (e) {
    if (!morePop.classList.contains("hidden") && !morePop.contains(e.target) && e.target !== btnMore) {
      morePop.classList.add("hidden");
    }
    if (!slotsPop.classList.contains("hidden") && !slotsPop.contains(e.target) && e.target !== btnSlots) {
      slotsPop.classList.add("hidden");
    }
  });

  if (window.AniMulatorUpdater) {
    window.AniMulatorUpdater.init(csInterface, "1.0.0-beta.1");
    const btnCheckUpd = document.getElementById("s_checkUpdate");
    if (btnCheckUpd && typeof window.AniMulatorUpdater.checkNow === "function") {
      btnCheckUpd.addEventListener("click", function () {
        btnCheckUpd.textContent = "Checking...";
        window.AniMulatorUpdater.checkNow(function (status) {
          btnCheckUpd.textContent = status || "Up to date";
          setTimeout(function () { btnCheckUpd.textContent = "Check for Updates"; }, 3000);
        });
      });
    }
  }

  if (window.AniMulatorSettings) {
    window.AniMulatorSettings.init({
      onChange: function (p) {
        isAutoPause = p.autoPause !== false;
        isCrt = !!p.crt;
        isMuted = !!p.muted;
        showKeybar = p.showKeybar !== false;
        applySavedPrefsUI();
        renderConsoles();
        renderCartridges();
        renderKeybinds(currentCore);
      },
      onLibraryChange: function (msg) {
        renderSpotlight();
        renderCartridges();
        if (msg) setStatus(msg, false);
      },
      onClose: function () {
        if (!isPaused) focusIframe();
      }
    });
  }

  function isAnyGamePlaying() {
    return !!(activeIframe ||
      (window.AniMulatorEmuPsp && window.AniMulatorEmuPsp.isActive()) ||
      (window.AniMulatorRuffleNative && window.AniMulatorRuffleNative.isActive()));
  }

  // Start AE Render Queue Watcher (#1) - only polls while a game is actively playing
  if (window.AniMulatorRenderWatcher) {
    window.AniMulatorRenderWatcher.start({
      isEnabled: function () { return isAnyGamePlaying() && Storage.getPrefs().renderWatch !== false; },
      isChimeEnabled: function () { return Storage.getPrefs().renderChime !== false && !isMuted; },
      onRendering: function (comp) {
        renderPill.classList.remove("hidden");
        renderPill.title = "Rendering: " + comp;
      },
      onFinished: function (comp, isErr) {
        renderPill.classList.add("hidden");
        if (activeIframe && !isPaused) {
          pauseTitle.textContent = isErr ? "Render Error" : "Render Complete";
          pauseSub.textContent = comp + (isErr ? " stopped with error" : " finished - click to keep playing");
          applyPauseState(true, true);
        }
        setStatus((isErr ? "Render error: " : "Render done: ") + comp, isErr);
      },
      onIdle: function () {
        renderPill.classList.add("hidden");
      }
    });
  }

  btnFf.addEventListener("click", function (e) {
    e.currentTarget.blur();
    if (window.AniMulatorEmuPsp && window.AniMulatorEmuPsp.isActive()) {
      isFastForward = !isFastForward;
      btnFf.classList.toggle("active", isFastForward);
      window.AniMulatorEmuPsp.sendCommand("FF");
      return;
    }
    if (!activeIframe || !activeIframe.contentWindow) return;
    isFastForward = !isFastForward;
    if (isFastForward) btnFf.classList.add("active");
    else btnFf.classList.remove("active");
    activeIframe.contentWindow.postMessage({ type: "fastForward", value: isFastForward }, "*");
    focusIframe();
  });

  function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  btnTimer.addEventListener("click", function (e) {
    e.currentTarget.blur();
    const defSec = (Storage.getPrefs().defaultBreakMin || 0) * 60;
    if (breakSecondsLeft === 0 && defSec > 0) {
      breakSecondsLeft = defSec;
    } else {
      breakPresetIdx = (breakPresetIdx + 1) % BREAK_PRESETS.length;
      breakSecondsLeft = BREAK_PRESETS[breakPresetIdx];
    }
    if (breakSecondsLeft > 0) {
      btnTimer.classList.add("active");
      timerLabel.textContent = formatTimer(breakSecondsLeft);
      setStatus("Break timer set: " + Math.round(breakSecondsLeft / 60) + " min", false);
    } else {
      btnTimer.classList.remove("active");
      timerLabel.textContent = "Break";
      setStatus("Break timer off", false);
    }
    focusIframe();
  });

  // 1-second loop for Break Timer + Play Time tracking
  let playTickAcc = 0;
  setInterval(function () {
    if (!isAnyGamePlaying() || isPaused) return;
    playTickAcc += 1;
    if (playTickAcc >= 10) {
      if (currentRomPath) Storage.addPlaySeconds(currentRomPath, playTickAcc);
      playTickAcc = 0;
    }
    if (breakSecondsLeft > 0) {
      breakSecondsLeft -= 1;
      timerLabel.textContent = formatTimer(breakSecondsLeft);
      if (breakSecondsLeft === 0) {
        breakPresetIdx = 0;
        btnTimer.classList.remove("active");
        timerLabel.textContent = "Break";
        pauseTitle.textContent = "Break Over";
        pauseSub.textContent = "Time to get back to editing (click to keep playing)";
        applyPauseState(true, true);
      }
    }
  }, 1000);

  btnAutoPause.addEventListener("click", function (e) {
    e.currentTarget.blur();
    isAutoPause = !isAutoPause;
    Storage.setPrefs({ autoPause: isAutoPause });
    if (isAutoPause) btnAutoPause.classList.add("active");
    else btnAutoPause.classList.remove("active");
    setStatus("Auto-Pause on AE focus loss: " + (isAutoPause ? "ON" : "OFF"), false);
    focusIframe();
  });

  btnToggleKeybar.addEventListener("click", function (e) {
    e.currentTarget.blur();
    showKeybar = !showKeybar;
    Storage.setPrefs({ showKeybar: showKeybar });
    renderKeybinds(currentCore);
  });
  window.addEventListener("beforeunload", function () {
    try { if (typeof srvObj.server.closeAllConnections === "function") srvObj.server.closeAllConnections(); } catch (e) {}
    try { srvObj.server.close(); } catch (e) {}
  });

  btnResumeLast.addEventListener("click", function (e) {
    e.currentTarget.blur();
    if (lastRomPathCached) loadLocalPath(lastRomPathCached, true);
  });

  btnHome.addEventListener("click", function (e) {
    e.currentTarget.blur();
    showHomeView();
    setStatus("Library", false);
  });

  btnFolder.addEventListener("click", function (e) {
    e.currentTarget.blur();
    if (window.cep && window.cep.fs && typeof window.cep.fs.showOpenDialog === "function") {
      const res = window.cep.fs.showOpenDialog(false, true, "Select ROM Folder", "");
      if (res && res.err === 0 && res.data && res.data[0]) {
        Storage.addFolder(res.data[0]);
        renderFolders();
        renderCartridges();
        setStatus("Added folder: " + path.basename(res.data[0]), false);
      }
    } else {
      setStatus("Folder picker requires Adobe CEP host.", true);
    }
  });

  btnPick.addEventListener("click", function (e) { e.currentTarget.blur(); fileInput.click(); });
  heroDrop.addEventListener("click", function () { fileInput.click(); });

  fileInput.addEventListener("change", function (e) {
    const f = e.target.files[0];
    fileInput.value = "";
    if (f) loadFileObject(f);
    else focusIframe();
  });

  btnAllConsoles.addEventListener("click", function (e) {
    e.currentTarget.blur();
    selectedConsole = null;
    applyConsoleFilter();
  });

  searchInput.addEventListener("input", function (e) {
    searchQuery = e.target.value.trim();
    renderCartridges();
  });

  btnViewGrid.addEventListener("click", function (e) {
    e.currentTarget.blur();
    Storage.setPrefs({ viewMode: "grid" });
    applyViewMode("grid");
  });

  btnViewList.addEventListener("click", function (e) {
    e.currentTarget.blur();
    Storage.setPrefs({ viewMode: "list" });
    applyViewMode("list");
  });

  btnKeys.addEventListener("click", function (e) {
    e.stopPropagation();
    e.currentTarget.blur();
    keysPop.classList.toggle("hidden");
  });

  document.addEventListener("click", function (e) {
    if (!keysPop.classList.contains("hidden") && !keysPop.contains(e.target) && e.target !== btnKeys) {
      keysPop.classList.add("hidden");
    }
  });

  btnCrt.addEventListener("click", function (e) {
    e.currentTarget.blur();
    isCrt = !isCrt;
    Storage.setPrefs({ crt: isCrt });
    if (isCrt) { btnCrt.classList.add("active"); crtOverlay.classList.remove("hidden"); }
    else { btnCrt.classList.remove("active"); crtOverlay.classList.add("hidden"); }
    focusIframe();
  });

  btnPause.addEventListener("click", function (e) {
    e.currentTarget.blur();
    if (window.AniMulatorEmuPsp && window.AniMulatorEmuPsp.isActive()) {
      isPaused = !isPaused;
      btnPause.classList.toggle("active", isPaused);
      if (Icons) icoPauseTi.innerHTML = Icons.svg(isPaused ? "play" : "pause", 14);
      window.AniMulatorEmuPsp.sendCommand("PAUSE");
      return;
    }
    if (window.AniMulatorRuffleNative && window.AniMulatorRuffleNative.isActive()) {
      isPaused = !isPaused;
      btnPause.classList.toggle("active", isPaused);
      if (Icons) icoPauseTi.innerHTML = Icons.svg(isPaused ? "play" : "pause", 14);
      window.AniMulatorRuffleNative.setPaused(isPaused);
      return;
    }
    if (!activeIframe) return;
    applyPauseState(!isPaused, !isPaused);
    if (!isPaused) focusIframe();
  });

  btnMute.addEventListener("click", function (e) {
    e.currentTarget.blur();
    if (!activeIframe) return;
    applyMuteState(!isMuted);
    Storage.setPrefs({ muted: isMuted });
    focusIframe();
  });

  btnReset.addEventListener("click", function (e) {
    e.currentTarget.blur();
    if (currentCore === "psp" && currentRomPath) {
      window.AniMulatorEmuPsp.stopNative();
      resetToggleButtons();
      btnFf.classList.remove("hidden");
      btnSlots.classList.remove("hidden");
      btnCrt.classList.add("hidden");
      btnMute.classList.add("hidden");
      setStatus("Restarting PSP...", false);
      setTimeout(function () {
        window.AniMulatorEmuPsp.launchNative(currentRomPath, formatGameTitle(currentRomName), setStatus);
      }, 500);
      return;
    }
    if (currentCore === "flash" && currentRomPath) {
      if (window.AniMulatorRuffleNative && window.AniMulatorRuffleNative.isActive()) {
        window.AniMulatorRuffleNative.stopNative();
        setStatus("Restarting Flash...", false);
        setTimeout(function () {
          window.AniMulatorRuffleNative.launchNative(currentRomPath, formatGameTitle(currentRomName), setStatus);
        }, 400);
        return;
      }
      if (activeIframe && activeIframe.contentWindow) {
        activeIframe.contentWindow.postMessage({ type: "reset" }, "*");
        return;
      }
    }
    if (!currentRomBuf && !currentRomPath) return;
    romVersion += 1;
    mountIframe();
  });

  btnHud.addEventListener("click", function (e) {
    e.currentTarget.blur();
    setHudHidden(true);
    focusIframe();
  });

  hudReveal.addEventListener("click", function (e) {
    e.currentTarget.blur();
    setHudHidden(false);
    focusIframe();
  });

  // Flashpoint-style Internet Archive Catalog + Detail Inspector
  (function initFlashCatalogUI() {
    const btnOpen = document.getElementById("btn-browse-flash");
    const btnClose = document.getElementById("btn-close-flash-cat");
    const catWrap = document.getElementById("flashDrawer");
    const browseWrap = document.getElementById("flash-cat-browse");
    const detailWrap = document.getElementById("flash-cat-detail");
    const catGrid = document.getElementById("flash-cat-grid");
    const catStatus = document.getElementById("flash-cat-status");
    const catInput = document.getElementById("flash-search-input");
    const sortSelect = document.getElementById("flash-sort-select");
    const genreBar = document.getElementById("flash-genre-pills");

    const btnDetailBack = document.getElementById("btn-flash-detail-back");
    const detailSize = document.getElementById("flash-detail-size");
    const detailThumb = document.getElementById("flash-detail-thumb");
    const detailTitle = document.getElementById("flash-detail-title");
    const detailSub = document.getElementById("flash-detail-sub");
    const detailTags = document.getElementById("flash-detail-tags");
    const btnDetailPlay = document.getElementById("btn-flash-detail-play");
    const controlsSrc = document.getElementById("flash-controls-src");
    const controlsBadges = document.getElementById("flash-controls-badges");
    const controlsLines = document.getElementById("flash-controls-lines");
    const detailDescWrap = document.getElementById("flash-detail-desc-wrap");
    const detailDesc = document.getElementById("flash-detail-desc");

    if (!btnOpen || !catWrap || !window.AniMulatorFlashCatalog) return;

    let activeGenre = "all";
    let activeSort = "downloads desc";
    let searchDebounce = null;
    let activeDetailItem = null;
    let activeDetailData = null;

    function openDetail(item) {
      activeDetailItem = item;
      activeDetailData = null;
      browseWrap.classList.add("hidden");
      detailWrap.classList.remove("hidden");

      detailTitle.textContent = item.title;
      detailSub.textContent = (item.creator || "Internet Archive") + (item.year ? " · " + item.year : "");
      detailSize.textContent = item.cached ? "Cached locally" : "Loading info...";
      detailTags.innerHTML = "";
      detailThumb.innerHTML = "";
      const img = document.createElement("img");
      img.src = item.thumb;
      img.alt = item.title;
      img.onerror = function () { detailThumb.innerHTML = getConsoleSvg("flash"); };
      detailThumb.appendChild(img);

      controlsSrc.textContent = "Scanning...";
      controlsBadges.innerHTML = "";
      controlsLines.textContent = "";
      detailDesc.textContent = "Loading description...";
      detailDescWrap.open = false;
      btnDetailPlay.disabled = false;
      btnDetailPlay.innerHTML = (Icons ? Icons.svg("play", 13) + " " : "") + (item.cached ? "Play (Cached)" : "Download & Play");

      window.AniMulatorFlashCatalog.getGameDetails(item.identifier, function (err, det) {
        if (!activeDetailItem || activeDetailItem.identifier !== item.identifier) return;
        if (err || !det) {
          detailSize.textContent = "";
          controlsSrc.textContent = "Auto-detect on play";
          detailDesc.textContent = "No description available.";
          return;
        }
        activeDetailData = det;
        if (det.swfSize > 0) {
          const mb = (det.swfSize / (1024 * 1024)).toFixed(1);
          detailSize.textContent = (item.cached ? "Cached · " : "") + mb + " MB SWF";
        } else {
          detailSize.textContent = item.cached ? "Cached" : "";
        }
        detailSub.textContent = (det.creator || "Unknown") + (det.year ? " · " + det.year : "");
        detailTags.innerHTML = "";
        for (let i = 0; i < det.tags.length; i++) {
          const sp = document.createElement("span");
          sp.className = "flash-tag";
          sp.textContent = det.tags[i];
          detailTags.appendChild(sp);
        }

        const ctrl = det.controls || { badges: [], lines: [], source: "none" };
        controlsBadges.innerHTML = "";
        controlsLines.innerHTML = "";
        if (ctrl.badges.length > 0 || ctrl.lines.length > 0) {
          controlsSrc.textContent = "From game info";
          for (let j = 0; j < ctrl.badges.length; j++) {
            const b = ctrl.badges[j];
            const chip = document.createElement("span");
            chip.className = "flash-key-chip";
            chip.innerHTML = "<kbd>" + b.key + "</kbd>" + b.label;
            controlsBadges.appendChild(chip);
          }
          if (ctrl.lines.length > 0) {
            controlsLines.textContent = ctrl.lines.join(" · ");
          }
        } else {
          controlsSrc.textContent = "Auto-scan on play";
          controlsLines.textContent = "No controls listed in archive metadata. AniMulator will auto-scan the SWF for keys when launched.";
        }

        const fullDesc = [det.description, det.notes].filter(Boolean).join("\n\n");
        detailDesc.textContent = fullDesc || "No description provided.";
      });
    }

    function runFlashSearch(q) {
      browseWrap.classList.remove("hidden");
      detailWrap.classList.add("hidden");
      catStatus.textContent = q ? "Searching \"" + q + "\"..." : "Loading Flash Archive...";
      catGrid.innerHTML = "";
      window.AniMulatorFlashCatalog.searchGames(q, { genre: activeGenre, sort: activeSort, rows: 24 }, function (err, items) {
        if (err) {
          catStatus.textContent = "Search failed: " + err.message;
          return;
        }
        catStatus.textContent = items.length
          ? items.length + " games · click any game for controls & play"
          : "No Flash games found.";
        catGrid.innerHTML = "";
        for (let i = 0; i < items.length; i++) {
          (function (item) {
            const card = document.createElement("div");
            card.className = "cart-card";

            const thumb = document.createElement("div");
            thumb.className = "cart-thumb";
            const img = document.createElement("img");
            img.alt = item.title;
            img.src = item.thumb;
            img.onload = function () { img.classList.add("loaded"); };
            img.onerror = function () { thumb.innerHTML = getConsoleSvg("flash"); };
            thumb.appendChild(img);

            const info = document.createElement("div");
            info.className = "cart-info";
            const t = document.createElement("div");
            t.className = "cart-title";
            t.textContent = item.title;
            const sub = document.createElement("div");
            sub.className = "cart-path";
            sub.textContent = (item.creator || "Internet Archive") + (item.year ? " · " + item.year : "");
            info.appendChild(t);
            info.appendChild(sub);

            const pill = document.createElement("span");
            pill.className = "cart-core";
            pill.textContent = item.cached ? "CACHED" : "FLASH";

            card.appendChild(thumb);
            card.appendChild(info);
            card.appendChild(pill);

            card.addEventListener("click", function () { openDetail(item); });
            catGrid.appendChild(card);
          })(items[i]);
        }
      });
    }

    btnOpen.addEventListener("click", function (e) {
      e.currentTarget.blur();
      catWrap.classList.add("open");
      browseWrap.classList.remove("hidden");
      detailWrap.classList.add("hidden");
      if (!catGrid.children.length) runFlashSearch(catInput ? catInput.value : "");
    });

    if (btnClose) {
      btnClose.addEventListener("click", function (e) {
        e.currentTarget.blur();
        catWrap.classList.remove("open");
      });
    }

    if (btnDetailBack) {
      btnDetailBack.addEventListener("click", function (e) {
        e.currentTarget.blur();
        detailWrap.classList.add("hidden");
        browseWrap.classList.remove("hidden");
      });
    }

    if (btnDetailPlay) {
      btnDetailPlay.addEventListener("click", function (e) {
        e.currentTarget.blur();
        if (!activeDetailItem) return;
        btnDetailPlay.disabled = true;
        btnDetailPlay.textContent = "Downloading...";
        setStatus("Downloading " + activeDetailItem.title + "...", false);
        window.AniMulatorFlashCatalog.downloadSwf(
          activeDetailItem.identifier,
          activeDetailItem.title,
          activeDetailData,
          function (msg) { btnDetailPlay.textContent = msg; setStatus(msg, false); },
          function (dlErr, swfPath) {
            btnDetailPlay.disabled = false;
            if (dlErr) {
              btnDetailPlay.textContent = "Download Failed - Retry";
              setStatus("Flash download failed: " + dlErr.message, true);
              return;
            }
            catWrap.classList.remove("open");
            loadLocalPath(swfPath, true);
          }
        );
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", function () {
        activeSort = sortSelect.value;
        runFlashSearch(catInput ? catInput.value : "");
      });
    }

    if (genreBar) {
      genreBar.addEventListener("click", function (e) {
        const btn = e.target.closest ? e.target.closest(".genre-pill") : null;
        if (!btn) return;
        const pills = genreBar.querySelectorAll(".genre-pill");
        for (let i = 0; i < pills.length; i++) pills[i].classList.remove("active");
        btn.classList.add("active");
        activeGenre = btn.getAttribute("data-genre") || "all";
        runFlashSearch(catInput ? catInput.value : "");
      });
      genreBar.addEventListener("wheel", function (e) {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          genreBar.scrollLeft += e.deltaY;
        }
      });
    }

    if (catInput) {
      catInput.addEventListener("input", function () {
        if (searchDebounce) clearTimeout(searchDebounce);
        searchDebounce = setTimeout(function () {
          runFlashSearch(catInput.value);
        }, 380);
      });
      catInput.addEventListener("keydown", function (e) {
        if (e.key === "Enter") {
          if (searchDebounce) clearTimeout(searchDebounce);
          runFlashSearch(catInput.value);
        }
      });
    }
  })();

  let dragDepth = 0;
  window.addEventListener("dragenter", function (e) { e.preventDefault(); dragDepth += 1; dropOverlay.classList.add("visible"); });
  window.addEventListener("dragover", function (e) { e.preventDefault(); });
  window.addEventListener("dragleave", function () { dragDepth = Math.max(0, dragDepth - 1); if (dragDepth === 0) dropOverlay.classList.remove("visible"); });
  window.addEventListener("drop", function (e) {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.classList.remove("visible");
    const files = e.dataTransfer && e.dataTransfer.files;
    if (files && files[0]) loadFileObject(files[0]);
  });
})();
