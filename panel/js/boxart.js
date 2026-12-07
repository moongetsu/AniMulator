(function (global) {
  "use strict";

  const fs = (typeof require === "function") ? require("fs") : null;
  const path = (typeof require === "function") ? require("path") : null;
  const https = (typeof require === "function") ? require("https") : null;

  const REPO_MAP = {
    gba: "Nintendo_-_Game_Boy_Advance",
    nes: "Nintendo_-_Nintendo_Entertainment_System",
    snes: "Nintendo_-_Super_Nintendo_Entertainment_System",
    gb: "Nintendo_-_Game_Boy_Color",
    n64: "Nintendo_-_Nintendo_64",
    nds: "Nintendo_-_Nintendo_DS",
    psx: "Sony_-_PlayStation",
    psp: "Sony_-_PlayStation_Portable",
    segaMD: "Sega_-_Mega_Drive_-_Genesis",
    segaMS: "Sega_-_Master_System_-_Mark_III",
    segaGG: "Sega_-_Game_Gear",
    sega32x: "Sega_-_32X",
    atari2600: "Atari_-_2600",
    atari7800: "Atari_-_7800",
    jaguar: "Atari_-_Jaguar",
    pce: "NEC_-_PC_Engine_-_TurboGrafx_16",
    ngp: "SNK_-_Neo_Geo_Pocket_Color",
    ws: "Bandai_-_WonderSwan_Color",
    vb: "Nintendo_-_Virtual_Boy",
    arcade: "MAME"
  };

  const repoIndexCache = {};
  const repoPending = {};

  function sanitizeTitle(filename) {
    const base = String(filename || "").replace(/\.[^.]+$/, "").trim();
    return base.replace(/[&*\/:<>?\\|"]/g, "_");
  }

  function normalizeForMatch(str) {
    return String(str || "")
      .replace(/\.[^.]+$/, "")
      .replace(/\([^)]*\)/g, " ")
      .replace(/\[[^\]]*\]/g, " ")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  function getCacheFile(repo) {
    if (!fs || !path || !global.AniMulatorStorage) return null;
    const appDir = global.AniMulatorStorage.getAppDir();
    if (!appDir) return null;
    const dir = path.join(appDir, "boxart-cache");
    try { global.AniMulatorStorage.mkdirp(dir); } catch (e) { return null; }
    return path.join(dir, repo + ".json");
  }

  function httpsGetJson(url, cb) {
    if (!https) { cb(null); return; }
    const parsed = require("url").parse(url);
    const req = https.get({
      hostname: parsed.hostname,
      port: parsed.port || 443,
      path: parsed.path,
      headers: { "User-Agent": "AniMulator" }
    }, function (res) {
      if (res.statusCode !== 200) { res.resume(); cb(null); return; }
      let body = "";
      res.on("data", function (chunk) { body += chunk; });
      res.on("end", function () {
        try { cb(JSON.parse(body)); } catch (e) { cb(null); }
      });
    });
    req.on("error", function () { cb(null); });
  }

  function loadRepoIndex(repo, cb) {
    if (repoIndexCache[repo]) { cb(repoIndexCache[repo]); return; }
    const cacheFile = getCacheFile(repo);
    if (cacheFile && fs.existsSync(cacheFile)) {
      try {
        const list = JSON.parse(fs.readFileSync(cacheFile, "utf8"));
        if (Array.isArray(list)) {
          repoIndexCache[repo] = list;
          cb(list);
          return;
        }
      } catch (e) {}
    }
    if (repoPending[repo]) {
      repoPending[repo].push(cb);
      return;
    }
    repoPending[repo] = [cb];
    function finish(list) {
      repoIndexCache[repo] = list || [];
      if (cacheFile && list && list.length > 0) {
        try { fs.writeFileSync(cacheFile, JSON.stringify(list), "utf8"); } catch (e) {}
      }
      const cbs = repoPending[repo] || [];
      delete repoPending[repo];
      for (let i = 0; i < cbs.length; i++) cbs[i](repoIndexCache[repo]);
    }
    httpsGetJson("https://api.github.com/repos/libretro-thumbnails/" + repo + "/git/trees/master", function (root) {
      if (!root || !Array.isArray(root.tree)) { finish([]); return; }
      let boxUrl = null;
      for (let i = 0; i < root.tree.length; i++) {
        if (root.tree[i].path === "Named_Boxarts") { boxUrl = root.tree[i].url; break; }
      }
      if (!boxUrl) { finish([]); return; }
      httpsGetJson(boxUrl, function (tree) {
        if (!tree || !Array.isArray(tree.tree)) { finish([]); return; }
        const names = [];
        for (let j = 0; j < tree.tree.length; j++) {
          if (tree.tree[j].path) names.push(tree.tree[j].path);
        }
        finish(names);
      });
    });
  }

  function fuzzyFind(filename, list) {
    const target = normalizeForMatch(filename);
    if (!target || !list || list.length === 0) return null;
    const tokens = target.split(" ");
    let best = null;
    let bestScore = 0;
    for (let i = 0; i < list.length; i++) {
      const norm = normalizeForMatch(list[i]);
      if (norm === target) return list[i];
      let hits = 0;
      for (let t = 0; t < tokens.length; t++) {
        if (tokens[t].length >= 2 && norm.indexOf(tokens[t]) !== -1) hits += 1;
      }
      const score = hits / Math.max(tokens.length, 1);
      if (score > bestScore && score >= 0.65) {
        bestScore = score;
        best = list[i];
      }
    }
    return best;
  }

  function getThumbnailUrls(filename, coreId) {
    const repo = REPO_MAP[coreId];
    if (!repo) return [];
    const title = sanitizeTitle(filename);
    if (!title) return [];
    const encTitle = encodeURIComponent(title);
    const base = "https://raw.githubusercontent.com/libretro-thumbnails/" + repo + "/master";
    const urls = [
      base + "/Named_Boxarts/" + encTitle + ".png",
      base + "/Named_Titles/" + encTitle + ".png"
    ];
    if (coreId === "gb") {
      urls.push("https://raw.githubusercontent.com/libretro-thumbnails/Nintendo_-_Game_Boy/master/Named_Boxarts/" + encTitle + ".png");
    }
    return urls;
  }

  function attachBoxart(imgEl, filename, coreId, onFail) {
    const repo = REPO_MAP[coreId];
    const urls = getThumbnailUrls(filename, coreId);
    if (!repo || urls.length === 0) {
      if (onFail) onFail();
      return;
    }
    let idx = 0;
    let triedFuzzy = false;
    imgEl.onerror = function () {
      idx += 1;
      if (idx < urls.length) {
        imgEl.src = urls[idx];
        return;
      }
      if (!triedFuzzy) {
        triedFuzzy = true;
        loadRepoIndex(repo, function (list) {
          const match = fuzzyFind(filename, list);
          if (match) {
            imgEl.onerror = function () { imgEl.onerror = null; if (onFail) onFail(); };
            imgEl.src = "https://raw.githubusercontent.com/libretro-thumbnails/" + repo + "/master/Named_Boxarts/" + encodeURIComponent(match);
          } else {
            imgEl.onerror = null;
            if (onFail) onFail();
          }
        });
        return;
      }
      imgEl.onerror = null;
      if (onFail) onFail();
    };
    imgEl.src = urls[0];
  }

  function clearCache() {
    for (const k in repoIndexCache) {
      if (Object.prototype.hasOwnProperty.call(repoIndexCache, k)) delete repoIndexCache[k];
    }
    if (!fs || !path || !global.AniMulatorStorage) return 0;
    const appDir = global.AniMulatorStorage.getAppDir();
    if (!appDir) return 0;
    const dir = path.join(appDir, "boxart-cache");
    if (!fs.existsSync(dir)) return 0;
    let removed = 0;
    try {
      const files = fs.readdirSync(dir);
      for (let i = 0; i < files.length; i++) {
        try { fs.unlinkSync(path.join(dir, files[i])); removed += 1; } catch (e) {}
      }
    } catch (e) {}
    return removed;
  }

  global.AniMulatorBoxart = {
    REPO_MAP: REPO_MAP,
    getThumbnailUrls: getThumbnailUrls,
    attachBoxart: attachBoxart,
    clearCache: clearCache
  };
})(window);
