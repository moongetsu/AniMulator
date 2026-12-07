(function (global) {
  "use strict";

  const fs = require("fs");
  const path = require("path");
  const http = require("http");

  const PREFERRED_PORT = 17429;
  const PANEL_DIR = path.dirname(decodeURI(window.location.pathname).replace(/^\/([A-Za-z]:)/, "$1"));
  const LOCAL_GBAJS2_DIR = path.join(PANEL_DIR, "vendor", "gbajs2");
  const LOCAL_JSNES_DIR = path.join(PANEL_DIR, "vendor", "jsnes");
  const LOCAL_DATA_DIR = path.join(PANEL_DIR, "data");
  const HAS_LOCAL_DATA = fs.existsSync(path.join(LOCAL_DATA_DIR, "loader.js"));

  const MIME_MAP = {
    ".js": "application/javascript",
    ".wasm": "application/wasm",
    ".css": "text/css",
    ".html": "text/html",
    ".json": "application/json",
    ".data": "application/octet-stream",
    ".bin": "application/octet-stream",
    ".png": "image/png",
    ".svg": "image/svg+xml"
  };

  function serveStaticDir(baseDir, relPath, res, extraHeaders) {
    let decoded = relPath;
    try { decoded = decodeURIComponent(relPath); } catch (e) { res.writeHead(400, { "Connection": "close" }); res.end("Bad request"); return; }
    const normBase = path.resolve(baseDir) + path.sep;
    const full = path.resolve(baseDir, decoded);
    if (full.indexOf(normBase) !== 0 || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404, { "Connection": "close" });
      res.end("Not found");
      return;
    }
    const ext = path.extname(full).toLowerCase();
    const headers = Object.assign({
      "Content-Type": MIME_MAP[ext] || "application/octet-stream",
      "Connection": "close"
    }, extraHeaders || {});
    res.writeHead(200, headers);
    fs.createReadStream(full).pipe(res);
  }

  function createServer(getState) {
    const server = http.createServer(function (req, res) {
      const urlPath = (req.url || "/").split("?")[0];
      const state = getState();

      if (urlPath === "/player") {
        res.writeHead(200, {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store",
          "Connection": "close"
        });
        let html;
        if (global.AniMulatorCores.IS_LEGACY_CHROME) {
          html = state.core === "nes"
            ? global.AniMulatorEmuJsnes.buildHtml(state.name, state.ver)
            : global.AniMulatorEmuGbajs2.buildHtml(state.name, state.ver);
        } else {
          html = global.AniMulatorEmuEmulatorJs.buildHtml(state.name, state.core, state.ver, HAS_LOCAL_DATA);
        }
        res.end(html);
        return;
      }

      if (urlPath.indexOf("/rom/") === 0) {
        if (state.filePath && fs.existsSync(state.filePath)) {
          const stat = fs.statSync(state.filePath);
          const total = stat.size;
          const range = req.headers.range;
          if (range) {
            const m = range.match(/bytes=(\d*)-(\d*)/);
            const start = m && m[1] ? parseInt(m[1], 10) : 0;
            const end = m && m[2] ? Math.min(parseInt(m[2], 10), total - 1) : total - 1;
            res.writeHead(206, {
              "Content-Type": "application/octet-stream",
              "Content-Range": "bytes " + start + "-" + end + "/" + total,
              "Accept-Ranges": "bytes",
              "Content-Length": (end - start) + 1,
              "Cache-Control": "no-store",
              "Connection": "close",
              "Cross-Origin-Resource-Policy": "cross-origin"
            });
            fs.createReadStream(state.filePath, { start: start, end: end }).pipe(res);
          } else {
            res.writeHead(200, {
              "Content-Type": "application/octet-stream",
              "Accept-Ranges": "bytes",
              "Content-Length": total,
              "Cache-Control": "no-store",
              "Connection": "close",
              "Cross-Origin-Resource-Policy": "cross-origin"
            });
            fs.createReadStream(state.filePath).pipe(res);
          }
          return;
        }
        if (!state.buf) {
          res.writeHead(404, { "Connection": "close" });
          res.end("No ROM loaded");
          return;
        }
        res.writeHead(200, {
          "Content-Type": "application/octet-stream",
          "Content-Length": state.buf.length,
          "Cache-Control": "no-store",
          "Connection": "close",
          "Cross-Origin-Resource-Policy": "cross-origin"
        });
        res.end(state.buf);
        return;
      }

      if (urlPath.indexOf("/gbajs2/") === 0) {
        serveStaticDir(LOCAL_GBAJS2_DIR, decodeURIComponent(urlPath.slice(8)), res);
        return;
      }

      if (urlPath.indexOf("/jsnes/") === 0) {
        serveStaticDir(LOCAL_JSNES_DIR, decodeURIComponent(urlPath.slice(7)), res);
        return;
      }

      if (HAS_LOCAL_DATA && urlPath.indexOf("/data/") === 0) {
        serveStaticDir(LOCAL_DATA_DIR, decodeURIComponent(urlPath.slice(6)), res, {
          "Cross-Origin-Resource-Policy": "cross-origin"
        });
        return;
      }

      res.writeHead(404, { "Connection": "close" });
      res.end("Not found");
    });

    return {
      server: server,
      PREFERRED_PORT: PREFERRED_PORT,
      HAS_LOCAL_DATA: HAS_LOCAL_DATA
    };
  }

  global.AniMulatorServer = {
    createServer: createServer,
    PREFERRED_PORT: PREFERRED_PORT
  };
})(window);
