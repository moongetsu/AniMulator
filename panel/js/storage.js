(function (global) {
  "use strict";

  const fs = (typeof require === "function") ? require("fs") : null;
  const path = (typeof require === "function") ? require("path") : null;

  const KEY_LAST_ROM = "animulator_last_rom";
  const KEY_RECENTS = "animulator_recent_roms";
  const KEY_FOLDERS = "animulator_rom_folders";
  const MAX_RECENTS = 16;

  // Node 8.6-safe recursive mkdirp (no { recursive: true })
  function mkdirp(dir) {
    if (!fs || !path || !dir) return;
    if (fs.existsSync(dir)) return;
    const parent = path.dirname(dir);
    if (parent && parent !== dir) {
      mkdirp(parent);
    }
    try {
      fs.mkdirSync(dir);
    } catch (e) {
      if (e && e.code !== "EEXIST") throw e;
    }
  }

  function resolveAppDir() {
    if (!fs || !path) return null;
    let base = null;
    if (window.__adobe_cep__ && typeof window.__adobe_cep__.getSystemPath === "function") {
      try {
        base = decodeURI(window.__adobe_cep__.getSystemPath("userData")).replace(/^file:\/\/\//i, "");
      } catch (e) {}
    }
    if (!base && typeof process !== "undefined" && process.env) {
      base = process.env.APPDATA || process.env.HOME || null;
    }
    if (!base) return null;
    const dir = path.join(base, "AniMulator");
    try {
      mkdirp(dir);
      return dir;
    } catch (e) {
      return null;
    }
  }

  const APP_DIR = resolveAppDir();
  const DATA_FILE = (APP_DIR && path) ? path.join(APP_DIR, "library.json") : null;
  let memCache = null;

  function readStore() {
    if (memCache) return memCache;
    if (DATA_FILE && fs) {
      try {
        if (fs.existsSync(DATA_FILE)) {
          const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
          if (parsed && typeof parsed === "object") {
            memCache = parsed;
            return memCache;
          }
        }
      } catch (e) {}
    }
    const data = { lastRom: null, recents: [], folders: [] };
    try {
      data.lastRom = localStorage.getItem(KEY_LAST_ROM) || null;
      const r = JSON.parse(localStorage.getItem(KEY_RECENTS) || "[]");
      if (Array.isArray(r)) data.recents = r;
      const f = JSON.parse(localStorage.getItem(KEY_FOLDERS) || "[]");
      if (Array.isArray(f)) data.folders = f;
    } catch (e) {}
    memCache = data;
    return memCache;
  }

  function writeStore(data) {
    memCache = data;
    if (DATA_FILE && fs) {
      try {
        mkdirp(APP_DIR);
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), "utf8");
      } catch (e) {}
    }
    try {
      if (data.lastRom) localStorage.setItem(KEY_LAST_ROM, data.lastRom);
      else localStorage.removeItem(KEY_LAST_ROM);
      localStorage.setItem(KEY_RECENTS, JSON.stringify(data.recents || []));
      localStorage.setItem(KEY_FOLDERS, JSON.stringify(data.folders || []));
    } catch (e) {}
  }

  function getLastRom() {
    return readStore().lastRom || null;
  }

  function setLastRom(filePath) {
    if (!filePath) return;
    const data = readStore();
    data.lastRom = filePath;
    const recents = (data.recents || []).filter(function (p) { return p !== filePath; });
    recents.unshift(filePath);
    if (recents.length > MAX_RECENTS) recents.length = MAX_RECENTS;
    data.recents = recents;
    writeStore(data);
  }

  function getRecentRoms() {
    const r = readStore().recents;
    return Array.isArray(r) ? r : [];
  }

  function addRecentRom(filePath) {
    if (!filePath) return;
    const data = readStore();
    const recents = (data.recents || []).filter(function (p) { return p !== filePath; });
    recents.unshift(filePath);
    if (recents.length > MAX_RECENTS) recents.length = MAX_RECENTS;
    data.recents = recents;
    writeStore(data);
  }

  function getFolders() {
    const f = readStore().folders;
    return Array.isArray(f) ? f : [];
  }

  function addFolder(dirPath) {
    if (!dirPath) return;
    const data = readStore();
    const folders = (data.folders || []).filter(function (p) { return p !== dirPath; });
    folders.push(dirPath);
    data.folders = folders;
    writeStore(data);
  }

  function removeFolder(dirPath) {
    const data = readStore();
    data.folders = (data.folders || []).filter(function (p) { return p !== dirPath; });
    writeStore(data);
  }

  const DEFAULT_PREFS = {
    muted: false,
    crt: false,
    autoPause: true,
    showKeybar: true,
    hideUnsupported: true,
    renderWatch: true,
    renderChime: true,
    volume: 100,
    crtIntensity: 28,
    cardHeight: 112,
    defaultBreakMin: 10,
    viewMode: "grid",
    pspEnabled: false,
    ppssppPath: "",
    pspRes: 2,
    pspBackend: 3
  };

  function clearRecents() {
    const data = readStore();
    data.recents = [];
    data.lastRom = null;
    writeStore(data);
  }

  function getPrefs() {
    const saved = readStore().prefs;
    return Object.assign({}, DEFAULT_PREFS, saved && typeof saved === "object" ? saved : {});
  }

  function setPrefs(partial) {
    const data = readStore();
    data.prefs = Object.assign({}, DEFAULT_PREFS, data.prefs || {}, partial || {});
    writeStore(data);
    return data.prefs;
  }

  function getPlaySeconds(filePath) {
    const pt = readStore().playTime;
    return (pt && pt[filePath]) ? pt[filePath] : 0;
  }

  function addPlaySeconds(filePath, sec) {
    if (!filePath || !sec) return;
    const data = readStore();
    if (!data.playTime || typeof data.playTime !== "object") data.playTime = {};
    data.playTime[filePath] = (data.playTime[filePath] || 0) + sec;
    writeStore(data);
  }

  function formatPlayTime(sec) {
    if (!sec || sec < 60) return "";
    const mins = Math.floor(sec / 60);
    if (mins < 60) return mins + "m";
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    return rem > 0 ? hrs + "h " + rem + "m" : hrs + "h";
  }

  function getFavorites() {
    const favs = readStore().favorites;
    return Array.isArray(favs) ? favs : [];
  }

  function isFavorite(filePath) {
    return getFavorites().indexOf(filePath) !== -1;
  }

  function toggleFavorite(filePath) {
    if (!filePath) return false;
    const data = readStore();
    const favs = Array.isArray(data.favorites) ? data.favorites : [];
    const idx = favs.indexOf(filePath);
    let nowFav = false;
    if (idx === -1) {
      favs.push(filePath);
      nowFav = true;
    } else {
      favs.splice(idx, 1);
    }
    data.favorites = favs;
    writeStore(data);
    return nowFav;
  }

  function getSavesDir() {
    if (!APP_DIR || !path) return null;
    const dir = path.join(APP_DIR, "saves");
    try { mkdirp(dir); return dir; } catch (e) { return null; }
  }

  function saveStateBytes(gameKey, uint8Arr) {
    const dir = getSavesDir();
    if (!dir || !fs) return false;
    try {
      const safe = String(gameKey).replace(/[^a-zA-Z0-9_-]/g, "_");
      fs.writeFileSync(path.join(dir, safe + ".state"), Buffer.from(uint8Arr));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadStateBytes(gameKey) {
    const dir = getSavesDir();
    if (!dir || !fs) return null;
    try {
      const safe = String(gameKey).replace(/[^a-zA-Z0-9_-]/g, "_");
      const full = path.join(dir, safe + ".state");
      if (!fs.existsSync(full)) return null;
      return fs.readFileSync(full);
    } catch (e) {
      return null;
    }
  }

  function saveSlot(gameKey, slot, uint8Arr, thumbDataUrl) {
    const dir = getSavesDir();
    if (!dir || !fs) return false;
    try {
      const safe = String(gameKey).replace(/[^a-zA-Z0-9_-]/g, "_") + "_s" + slot;
      fs.writeFileSync(path.join(dir, safe + ".state"), Buffer.from(uint8Arr));
      const meta = { thumb: thumbDataUrl || "", savedAt: Date.now() };
      fs.writeFileSync(path.join(dir, safe + ".json"), JSON.stringify(meta), "utf8");
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadSlotBytes(gameKey, slot) {
    const dir = getSavesDir();
    if (!dir || !fs) return null;
    try {
      const safe = String(gameKey).replace(/[^a-zA-Z0-9_-]/g, "_") + "_s" + slot;
      const full = path.join(dir, safe + ".state");
      if (!fs.existsSync(full)) return null;
      return fs.readFileSync(full);
    } catch (e) {
      return null;
    }
  }

  function getSlots(gameKey) {
    const dir = getSavesDir();
    const out = [];
    for (let s = 1; s <= 3; s++) {
      let exists = false;
      let thumb = "";
      let savedAt = 0;
      if (dir && fs) {
        const safe = String(gameKey).replace(/[^a-zA-Z0-9_-]/g, "_") + "_s" + s;
        exists = fs.existsSync(path.join(dir, safe + ".state"));
        const metaFile = path.join(dir, safe + ".json");
        if (exists && fs.existsSync(metaFile)) {
          try {
            const m = JSON.parse(fs.readFileSync(metaFile, "utf8"));
            thumb = m.thumb || "";
            savedAt = m.savedAt || 0;
          } catch (e) {}
        }
      }
      out.push({ slot: s, exists: exists, thumb: thumb, savedAt: savedAt });
    }
    return out;
  }

  global.AniMulatorStorage = {
    getAppDir: function () { return APP_DIR; },
    mkdirp: mkdirp,
    getLastRom: getLastRom,
    setLastRom: setLastRom,
    getRecentRoms: getRecentRoms,
    addRecentRom: addRecentRom,
    clearRecents: clearRecents,
    getFolders: getFolders,
    addFolder: addFolder,
    removeFolder: removeFolder,
    getPrefs: getPrefs,
    setPrefs: setPrefs,
    getPlaySeconds: getPlaySeconds,
    addPlaySeconds: addPlaySeconds,
    formatPlayTime: formatPlayTime,
    getFavorites: getFavorites,
    isFavorite: isFavorite,
    toggleFavorite: toggleFavorite,
    saveStateBytes: saveStateBytes,
    loadStateBytes: loadStateBytes,
    saveSlot: saveSlot,
    loadSlotBytes: loadSlotBytes,
    getSlots: getSlots
  };
})(window);
