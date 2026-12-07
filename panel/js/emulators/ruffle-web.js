(function (global) {
  "use strict";

  const http = require("http");
  const fs = require("fs");
  const path = require("path");

  let server = null;
  let serverPort = 0;
  let currentSwfPath = null;

  function ensureServer(cb) {
    if (server && serverPort) { cb(null, serverPort); return; }
    server = http.createServer(function (req, res) {
      const urlPath = (req.url || "/").split("?")[0];
      if (urlPath === "/game.swf") {
        if (!currentSwfPath || !fs.existsSync(currentSwfPath)) {
          res.writeHead(404); res.end("SWF not found"); return;
        }
        try {
          const data = fs.readFileSync(currentSwfPath);
          res.writeHead(200, {
            "Content-Type": "application/x-shockwave-flash",
            "Content-Length": data.length,
            "Access-Control-Allow-Origin": "*"
          });
          res.end(data);
        } catch (e) {
          res.writeHead(500); res.end(e.message);
        }
        return;
      }
      if (urlPath === "/player.html" || urlPath === "/") {
        const html = buildPlayerHtml();
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(html);
        return;
      }
      res.writeHead(404);
      res.end("Not found");
    });

    server.listen(0, "127.0.0.1", function () {
      serverPort = server.address().port;
      cb(null, serverPort);
    });
    server.on("error", function (err) { cb(err); });
  }

  function buildPlayerHtml() {
    return [
      "<!DOCTYPE html><html><head><meta charset=\"utf-8\"/>",
      "<style>",
      "html,body{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden;display:flex;align-items:center;justify-content:center;}",
      "#container{width:100%;height:100%;display:flex;align-items:center;justify-content:center;}",
      "ruffle-player{width:100%;height:100%;display:block;}",
      "</style>",
      "<script src=\"https://unpkg.com/@ruffle-rs/ruffle\"></script>",
      "</head><body><div id=\"container\"></div><script>",
      "var player = null;",
      "window.addEventListener('DOMContentLoaded', function() {",
      "  var ruffle = window.RufflePlayer && window.RufflePlayer.newest();",
      "  if (!ruffle) { document.body.innerHTML = '<div style=\"color:#fff;font-family:sans-serif;padding:20px;\">Ruffle Web failed to load. Check internet connection or switch to Ruffle Desktop in Settings.</div>'; return; }",
      "  player = ruffle.createPlayer();",
      "  player.config = { autoplay: 'on', unmuteOverlay: 'hidden', backgroundColor: '#000000', letterbox: 'on', quality: 'high', contextMenu: 'off', splashScreen: false };",
      "  document.getElementById('container').appendChild(player);",
      "  player.load('/game.swf');",
      "});",
      "window.addEventListener('message', function(ev) {",
      "  if (!player || !ev.data || typeof ev.data !== 'object') return;",
      "  var t = ev.data.type;",
      "  if (t === 'pause') { try { if (ev.data.value === false) player.play(); else player.pause(); } catch(e){} }",
      "  else if (t === 'resume') { try { player.play(); } catch(e){} }",
      "  else if (t === 'mute') { try { player.volume = ev.data.value ? 0 : 1; } catch(e){} }",
      "  else if (t === 'volume') { try { player.volume = typeof ev.data.value === 'number' ? ev.data.value : 1; } catch(e){} }",
      "  else if (t === 'reset') { try { player.reload(); } catch(e){} }",
      "});",
      "</script></body></html>"
    ].join("\n");
  }

  function launch(swfPath, containerEl, onReady) {
    currentSwfPath = swfPath;
    ensureServer(function (err, port) {
      if (err) { if (onReady) onReady(err); return; }
      const iframe = document.createElement("iframe");
      iframe.src = "http://127.0.0.1:" + port + "/player.html?t=" + Date.now();
      iframe.setAttribute("allow", "autoplay; fullscreen");
      iframe.style.width = "100%";
      iframe.style.height = "100%";
      iframe.style.border = "0";
      iframe.style.background = "#000";
      containerEl.innerHTML = "";
      containerEl.appendChild(iframe);
      if (onReady) onReady(null, iframe);
    });
  }

  function closeServer() {
    if (server) {
      try { server.close(); } catch (e) {}
      server = null;
      serverPort = 0;
    }
  }

  window.addEventListener("beforeunload", closeServer);
  window.addEventListener("unload", closeServer);

  global.AniMulatorRuffleWeb = {
    launch: launch,
    closeServer: closeServer
  };
})(window);
