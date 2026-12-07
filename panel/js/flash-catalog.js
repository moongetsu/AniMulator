(function (global) {
  "use strict";

  const https = require("https");
  const http = require("http");
  const fs = require("fs");
  const path = require("path");
  const urlMod = require("url");
  const zlib = require("zlib");

  function getCacheDir() {
    const appDir = global.AniMulatorStorage && global.AniMulatorStorage.getAppDir();
    if (!appDir) return null;
    const dir = path.join(appDir, "flash-cache");
    global.AniMulatorStorage.mkdirp(dir);
    return dir;
  }

  function httpGetBuffer(targetUrl, redirects, cb) {
    if (redirects > 5) { cb(new Error("Too many redirects")); return; }
    const parsed = urlMod.parse(targetUrl);
    const mod = parsed.protocol === "http:" ? http : https;
    const opts = {
      hostname: parsed.hostname,
      port: parsed.port || (parsed.protocol === "http:" ? 80 : 443),
      path: parsed.path,
      headers: { "User-Agent": "AniMulator/1.0" }
    };
    const req = mod.get(opts, function (res) {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        const nextUrl = urlMod.resolve(targetUrl, res.headers.location);
        res.resume();
        httpGetBuffer(nextUrl, redirects + 1, cb);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        cb(new Error("HTTP " + res.statusCode));
        return;
      }
      const chunks = [];
      res.on("data", function (c) { chunks.push(c); });
      res.on("end", function () { cb(null, Buffer.concat(chunks)); });
    });
    req.on("error", function (err) { cb(err); });
    req.setTimeout(25000, function () { req.abort(); cb(new Error("Request timeout")); });
  }

  function stripHtml(html) {
    if (!html) return "";
    const s = Array.isArray(html) ? html.join("\n") : String(html);
    return s
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|tr|h\d)>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, "\"")
      .replace(/&#39;/gi, "'")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function extractControlsFromText(rawText) {
    const text = stripHtml(rawText);
    const lines = [];
    const badges = [];
    const seenBadge = {};

    function addBadge(label, key) {
      const id = key.toLowerCase();
      if (seenBadge[id]) return;
      seenBadge[id] = true;
      badges.push({ label: label, key: key });
    }

    if (!text) return { lines: lines, badges: badges, source: "none" };

    // Extract explicit "Controls:" / "How to play:" block lines
    const secMatch = text.match(/(?:controls?|how to play|keys?|instructions?)\s*[:\-]\s*([\s\S]{1,420})/i);
    const scanTarget = secMatch ? secMatch[1] : text;
    if (secMatch) {
      const rawLines = secMatch[1].split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean);
      for (let i = 0; i < Math.min(rawLines.length, 5); i++) {
        if (rawLines[i].length > 2 && rawLines[i].length < 140) {
          lines.push(rawLines[i]);
        }
      }
    }

    // Detect common control key tokens in control-relevant text
    if (/\bwasd\b/i.test(scanTarget)) addBadge("Move", "WASD");
    if (/\barrow\s*keys?\b|\barrows\b|\bup\s*\/?\s*down\b/i.test(scanTarget)) addBadge("Move", "Arrows");
    if (/\bmouse\b|\bleft\s*click\b|\bclick\s+to\b|\bdrag\b/i.test(scanTarget)) addBadge("Aim / Click", "Mouse");
    if (/\bspace\s*bar\b|\bspace\b/i.test(scanTarget)) addBadge("Action / Jump", "Space");
    if (/\bshift\b/i.test(scanTarget)) addBadge("Sprint / Special", "Shift");
    if (/\bctrl\b|\bcontrol\b/i.test(scanTarget)) addBadge("Special", "Ctrl");
    if (/\benter\b|\breturn\b/i.test(scanTarget)) addBadge("Start / Confirm", "Enter");
    if (/\b[z]\s*[\/,&]\s*[x]\b/i.test(scanTarget)) addBadge("Actions", "Z / X");
    if (/\bp\b\s*(?:to|=|:|-)\s*pause/i.test(scanTarget)) addBadge("Pause", "P");
    if (/\bm\b\s*(?:to|=|:|-)\s*mute/i.test(scanTarget)) addBadge("Mute", "M");

    return {
      lines: lines,
      badges: badges,
      source: (lines.length || badges.length) ? "metadata" : "none"
    };
  }

  function scanSwfKeys(swfPath) {
    const badges = [];
    const seen = {};
    function add(label, key) {
      if (seen[key]) return;
      seen[key] = true;
      badges.push({ label: label, key: key });
    }
    try {
      if (!swfPath || !fs.existsSync(swfPath)) return badges;
      const raw = fs.readFileSync(swfPath);
      if (raw.length < 16) return badges;
      const sig = raw.slice(0, 3).toString("ascii");
      let body = raw;
      if (sig === "CWS") {
        body = zlib.inflateSync(raw.slice(8));
      } else if (sig !== "FWS") {
        return badges;
      }
      // Scan ASCII strings in decompressed SWF bytecode/constant pool
      const str = body.toString("latin1");
      if (/MouseEvent|onPress|onRelease|onMouseDown|startDrag|_xmouse|mouseX/i.test(str)) {
        add("Pointer", "Mouse");
      }
      if (/KeyboardEvent|Key\.isDown|keyCode|KEY_DOWN|onKeyDown/i.test(str)) {
        if (/LEFT|RIGHT|UP|DOWN|37|38|39|40/.test(str)) add("Move", "Arrows");
        if (/SPACE|32/.test(str)) add("Action", "Space");
        if (/WASD|KeyW|KeyA|KeyS|KeyD/i.test(str)) add("Move", "WASD");
        if (/SHIFT|16/.test(str) && /Key\.SHIFT|Keyboard\.SHIFT/.test(str)) add("Special", "Shift");
        if (/ENTER|13/.test(str) && /Key\.ENTER|Keyboard\.ENTER/.test(str)) add("Confirm", "Enter");
      }
    } catch (e) {}
    return badges;
  }

  function getMetaPathForSwf(swfPath) {
    if (!swfPath) return null;
    return swfPath.replace(/\.swf$/i, ".meta.json");
  }

  function saveSwfMeta(swfPath, metaObj) {
    try {
      const mp = getMetaPathForSwf(swfPath);
      if (mp) fs.writeFileSync(mp, JSON.stringify(metaObj, null, 2), "utf8");
    } catch (e) {}
  }

  function getMetaForSwf(swfPath) {
    try {
      const mp = getMetaPathForSwf(swfPath);
      if (mp && fs.existsSync(mp)) {
        return JSON.parse(fs.readFileSync(mp, "utf8"));
      }
    } catch (e) {}
    return null;
  }

  function getKeybindsForSwf(swfPath) {
    const m = getMetaForSwf(swfPath);
    if (m && m.controls && m.controls.badges && m.controls.badges.length > 0) {
      return m.controls.badges;
    }
    const scanned = scanSwfKeys(swfPath);
    if (scanned.length > 0) return scanned;
    return null;
  }

  function searchGames(query, opts, cb) {
    if (typeof opts === "function") { cb = opts; opts = {}; }
    opts = opts || {};
    const count = opts.rows || 24;
    const genre = (opts.genre || "").trim();
    const sortMode = opts.sort || "downloads desc";
    const cleanQ = (query || "").trim().replace(/[^a-zA-Z0-9\s\-_']/g, " ").trim();

    let qExpr = "collection:softwarelibrary_flash AND mediatype:software AND format:\"Shockwave Flash\"";
    if (cleanQ) qExpr += " AND (title:(" + cleanQ + ") OR subject:(" + cleanQ + "))";
    if (genre && genre.toLowerCase() !== "all") qExpr += " AND subject:(" + genre + ")";

    const apiUrl = "https://archive.org/advancedsearch.php?q=" + encodeURIComponent(qExpr) +
      "&fl[]=identifier&fl[]=title&fl[]=creator&fl[]=downloads&fl[]=date&fl[]=subject" +
      "&sort[]=" + encodeURIComponent(sortMode) + "&rows=" + count + "&page=1&output=json";

    const cacheDir = getCacheDir();

    httpGetBuffer(apiUrl, 0, function (err, buf) {
      if (err) { cb(err, []); return; }
      try {
        const json = JSON.parse(buf.toString("utf8"));
        const docs = (json && json.response && json.response.docs) ? json.response.docs : [];
        const items = [];
        for (let i = 0; i < docs.length; i++) {
          const d = docs[i];
          if (!d || !d.identifier) continue;
          const safeId = d.identifier.replace(/[^a-zA-Z0-9_\-]/g, "_");
          const isCached = !!(cacheDir && fs.existsSync(path.join(cacheDir, safeId + ".swf")));
          const yr = d.date ? String(d.date).slice(0, 4) : "";
          items.push({
            identifier: d.identifier,
            title: Array.isArray(d.title) ? d.title[0] : (d.title || d.identifier),
            creator: Array.isArray(d.creator) ? d.creator[0] : (d.creator || ""),
            year: yr,
            downloads: d.downloads || 0,
            cached: isCached,
            thumb: "https://archive.org/services/img/" + encodeURIComponent(d.identifier)
          });
        }
        cb(null, items);
      } catch (e) {
        cb(e, []);
      }
    });
  }

  function getGameDetails(identifier, cb) {
    const metaUrl = "https://archive.org/metadata/" + encodeURIComponent(identifier);
    httpGetBuffer(metaUrl, 0, function (err, buf) {
      if (err) { cb(err); return; }
      try {
        const json = JSON.parse(buf.toString("utf8"));
        const m = (json && json.metadata) ? json.metadata : {};
        const files = (json && json.files) ? json.files : [];

        let swfFile = null;
        let bestSize = -1;
        for (let i = 0; i < files.length; i++) {
          const f = files[i];
          if (f && f.name && /\.swf$/i.test(f.name)) {
            const sz = parseInt(f.size || "0", 10) || 0;
            if (sz > bestSize) { bestSize = sz; swfFile = f.name; }
          }
        }

        const desc = stripHtml(m.description);
        const notes = stripHtml(m.notes);
        const combined = [desc, notes].filter(Boolean).join("\n\n");
        const controls = extractControlsFromText(combined);
        let tags = [];
        if (Array.isArray(m.subject)) tags = m.subject.slice(0, 6);
        else if (typeof m.subject === "string") tags = m.subject.split(/[;,]/).map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 6);

        cb(null, {
          identifier: identifier,
          title: Array.isArray(m.title) ? m.title[0] : (m.title || identifier),
          creator: Array.isArray(m.creator) ? m.creator[0] : (m.creator || "Unknown"),
          year: m.date ? String(m.date).slice(0, 4) : (m.year ? String(m.year) : ""),
          tags: tags,
          description: desc,
          notes: notes,
          controls: controls,
          swfFile: swfFile,
          swfSize: bestSize > 0 ? bestSize : 0,
          thumb: "https://archive.org/services/img/" + encodeURIComponent(identifier)
        });
      } catch (e) {
        cb(e);
      }
    });
  }

  function downloadSwf(identifier, title, detailsObj, onProgress, cb) {
    if (typeof detailsObj === "function") {
      cb = onProgress;
      onProgress = detailsObj;
      detailsObj = null;
    }
    const cacheDir = getCacheDir();
    if (!cacheDir) { cb(new Error("Cache directory unavailable")); return; }
    const safeId = identifier.replace(/[^a-zA-Z0-9_\-]/g, "_");
    const cachedPath = path.join(cacheDir, safeId + ".swf");

    function finalize(swfPath, det) {
      const meta = {
        identifier: identifier,
        title: (det && det.title) || title || identifier,
        creator: (det && det.creator) || "",
        year: (det && det.year) || "",
        thumb: "https://archive.org/services/img/" + encodeURIComponent(identifier),
        controls: (det && det.controls) ? det.controls : { lines: [], badges: [], source: "none" }
      };
      if (!meta.controls.badges || meta.controls.badges.length === 0) {
        const scanned = scanSwfKeys(swfPath);
        if (scanned.length > 0) {
          meta.controls = { lines: [], badges: scanned, source: "swf-scan" };
        }
      }
      saveSwfMeta(swfPath, meta);
      cb(null, swfPath, meta);
    }

    if (fs.existsSync(cachedPath) && fs.statSync(cachedPath).size > 256) {
      finalize(cachedPath, detailsObj);
      return;
    }

    function proceedWithDetails(det) {
      if (!det || !det.swfFile) {
        cb(new Error("No .swf file found in this archive item."));
        return;
      }
      if (onProgress) onProgress("Downloading " + (det.title || det.swfFile) + "...");
      const dlUrl = "https://archive.org/download/" + encodeURIComponent(identifier) + "/" +
        det.swfFile.split("/").map(encodeURIComponent).join("/");
      httpGetBuffer(dlUrl, 0, function (dlErr, swfBuf) {
        if (dlErr) { cb(dlErr); return; }
        try {
          fs.writeFileSync(cachedPath, swfBuf);
          finalize(cachedPath, det);
        } catch (wErr) {
          cb(wErr);
        }
      });
    }

    if (detailsObj && detailsObj.swfFile) {
      proceedWithDetails(detailsObj);
    } else {
      if (onProgress) onProgress("Fetching game metadata...");
      getGameDetails(identifier, function (err, det) {
        if (err) { cb(err); return; }
        proceedWithDetails(det);
      });
    }
  }

  function listCachedGames() {
    const dir = getCacheDir();
    if (!dir || !fs.existsSync(dir)) return [];
    const list = [];
    try {
      const files = fs.readdirSync(dir);
      for (let i = 0; i < files.length; i++) {
        if (!/\.swf$/i.test(files[i])) continue;
        const full = path.join(dir, files[i]);
        let size = 0;
        try { size = fs.statSync(full).size; } catch (e) {}
        const meta = getMetaForSwf(full);
        list.push({
          path: full,
          filename: files[i],
          title: (meta && meta.title) ? meta.title : files[i].replace(/\.swf$/i, ""),
          creator: (meta && meta.creator) ? meta.creator : "",
          year: (meta && meta.year) ? meta.year : "",
          size: size
        });
      }
    } catch (e) {}
    list.sort(function (a, b) { return a.title.localeCompare(b.title); });
    return list;
  }

  function deleteCachedGame(swfPath) {
    try {
      if (swfPath && fs.existsSync(swfPath)) fs.unlinkSync(swfPath);
      const mp = getMetaPathForSwf(swfPath);
      if (mp && fs.existsSync(mp)) fs.unlinkSync(mp);
      return true;
    } catch (e) {
      return false;
    }
  }

  function clearCache() {
    const games = listCachedGames();
    let count = 0;
    for (let i = 0; i < games.length; i++) {
      if (deleteCachedGame(games[i].path)) count++;
    }
    return count;
  }

  global.AniMulatorFlashCatalog = {
    searchGames: searchGames,
    getGameDetails: getGameDetails,
    downloadSwf: downloadSwf,
    scanSwfKeys: scanSwfKeys,
    getMetaForSwf: getMetaForSwf,
    getKeybindsForSwf: getKeybindsForSwf,
    getCacheDir: getCacheDir,
    listCachedGames: listCachedGames,
    deleteCachedGame: deleteCachedGame,
    clearCache: clearCache
  };
})(window);
