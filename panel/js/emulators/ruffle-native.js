(function (global) {
  "use strict";

  const fs = require("fs");
  const path = require("path");
  const childProcess = require("child_process");

  let activeHelper = null;
  let activeChild = null;
  let activeTimer = null;

  function getPortableDir() {
    const appDir = global.AniMulatorStorage && global.AniMulatorStorage.getAppDir();
    return appDir ? path.join(appDir, "bin", "ruffle") : null;
  }

  function findRuffleExe() {
    const portDir = getPortableDir();
    if (portDir) {
      const portExe = path.join(portDir, "ruffle.exe");
      if (fs.existsSync(portExe)) return portExe;
    }
    const saved = global.AniMulatorStorage.getPrefs().rufflePath;
    if (saved && fs.existsSync(saved)) return saved;
    return null;
  }

  function installPortable(onProgress, onDone) {
    const destDir = getPortableDir();
    if (!destDir) { if (onDone) onDone(false, "AppData directory unavailable."); return; }
    global.AniMulatorStorage.mkdirp(destDir);
    const zipPath = path.join(destDir, "ruffle_download.zip");
    const psScript = [
      "$ErrorActionPreference = 'Stop'",
      "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12",
      "$rels = Invoke-RestMethod 'https://api.github.com/repos/ruffle-rs/ruffle/releases?per_page=5' -Headers @{'User-Agent'='AniMulator'}",
      "$url = $null",
      "foreach ($r in $rels) { $a = $r.assets | Where-Object { $_.name -like '*windows-x86_64.zip' } | Select-Object -First 1; if ($a) { $url = $a.browser_download_url; break } }",
      "if (-not $url) { throw 'Could not find Ruffle Windows x64 release.' }",
      "Invoke-WebRequest -Uri $url -OutFile '" + zipPath.replace(/'/g, "''") + "'",
      "Expand-Archive -Path '" + zipPath.replace(/'/g, "''") + "' -DestinationPath '" + destDir.replace(/'/g, "''") + "' -Force",
      "Remove-Item -Force '" + zipPath.replace(/'/g, "''") + "' -ErrorAction SilentlyContinue"
    ].join("; ");

    if (onProgress) onProgress("Downloading Ruffle Desktop (~20 MB)...");
    const child = childProcess.spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", psScript], {
      windowsHide: true
    });
    let errText = "";
    if (child.stderr) child.stderr.on("data", function (d) { errText += String(d); });
    child.on("close", function (code) {
      const exe = path.join(destDir, "ruffle.exe");
      if (code === 0 && fs.existsSync(exe)) {
        global.AniMulatorStorage.setPrefs({ rufflePath: exe });
        if (onDone) onDone(true, exe);
      } else {
        if (onDone) onDone(false, errText.trim() || "Download failed (code " + code + ")");
      }
    });
  }

  function uninstallPortable(onDone) {
    const destDir = getPortableDir();
    if (destDir && fs.existsSync(destDir)) {
      childProcess.spawn("powershell.exe", [
        "-NoProfile", "-Command", "Remove-Item -Recurse -Force '" + destDir.replace(/'/g, "''") + "' -ErrorAction SilentlyContinue"
      ], { windowsHide: true }).on("close", function () {
        global.AniMulatorStorage.setPrefs({ rufflePath: "" });
        if (onDone) onDone();
      });
    } else {
      global.AniMulatorStorage.setPrefs({ rufflePath: "" });
      if (onDone) onDone();
    }
  }

  function stopNative() {
    if (activeTimer) { clearInterval(activeTimer); activeTimer = null; }
    if (activeHelper) {
      try { activeHelper.stdin.write("QUIT\n"); activeHelper.stdin.end(); } catch (e) {}
      activeHelper = null;
    }
    if (activeChild) {
      try { activeChild.kill(); } catch (e) {}
      activeChild = null;
    }
  }

  function isActive() {
    return !!(activeHelper && !activeHelper.killed);
  }

  function sendCommand(cmd) {
    if (!isActive()) return false;
    try { activeHelper.stdin.write(cmd + "\n"); return true; } catch (e) { return false; }
  }

  function getViewportScreenRect() {
    const el = document.getElementById("play-canvas-area") || document.getElementById("stage") || document.body;
    const r = el.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const sx = (typeof window.screenX === "number" ? window.screenX : window.screenLeft || 0);
    const sy = (typeof window.screenY === "number" ? window.screenY : window.screenTop || 0);
    const topPad = document.body.classList.contains("hud-hidden") ? 18 : 0;
    return {
      x: Math.round(sx + r.left * dpr),
      y: Math.round(sy + (r.top + topPad) * dpr),
      w: Math.max(160, Math.round(r.width * dpr)),
      h: Math.max(120, Math.round((r.height - topPad) * dpr))
    };
  }

  function launchNative(swfPath, gameName, onStatus) {
    if (!swfPath) return false;
    let exe = findRuffleExe();
    if (!exe && window.cep && window.cep.fs && typeof window.cep.fs.showOpenDialog === "function") {
      const res = window.cep.fs.showOpenDialog(false, false, "Select ruffle.exe", "", ["exe"]);
      if (res && res.err === 0 && res.data && res.data[0]) {
        exe = res.data[0];
        global.AniMulatorStorage.setPrefs({ rufflePath: exe });
      }
    }
    if (!exe) {
      if (onStatus) onStatus("Ruffle Desktop not installed. Open Settings > System to install.");
      return false;
    }

    stopNative();

    try {
      const args = ["--no-gui", swfPath];
      const ruffleProc = childProcess.spawn(exe, args, { windowsHide: false });
      ruffleProc.on("error", function () {});
      activeChild = ruffleProc;
      const rufflePid = ruffleProc.pid;

      const scriptPath = path.join(
        decodeURIComponent(window.location.pathname.replace(/^\/([A-Za-z]:)/, "$1")),
        "..", "js", "emulators", "psp-embed.ps1"
      );
      const rect = getViewportScreenRect();
      const psArgs = [
        "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", scriptPath,
        "-TargetPid", String(rufflePid),
        "-ParentPid", String(process.pid),
        "-X", String(rect.x), "-Y", String(rect.y),
        "-W", String(rect.w), "-H", String(rect.h)
      ];
      const helper = childProcess.spawn("powershell.exe", psArgs, { windowsHide: true });
      if (helper.stdin) helper.stdin.on("error", function () {});
      activeHelper = helper;

      let lastRectStr = rect.x + " " + rect.y + " " + rect.w + " " + rect.h;
      let pingTick = 0;
      const timer = setInterval(function () {
        if (!activeHelper || activeHelper !== helper) { clearInterval(timer); return; }
        const nr = getViewportScreenRect();
        const s = nr.x + " " + nr.y + " " + nr.w + " " + nr.h;
        pingTick++;
        if (s !== lastRectStr) {
          lastRectStr = s;
          try { helper.stdin.write(s + "\n"); } catch (e) {}
        } else if (pingTick % 3 === 0) {
          try { helper.stdin.write("PING\n"); } catch (e) {}
        }
      }, 220);
      activeTimer = timer;

      helper.on("close", function () {
        if (activeHelper === helper) {
          if (activeTimer === timer) { clearInterval(activeTimer); activeTimer = null; }
          activeHelper = null;
          if (onStatus) onStatus("EXITED");
        }
      });

      if (onStatus) onStatus("Ruffle Desktop active");
      return true;
    } catch (e) {
      if (onStatus) onStatus("Failed to launch Ruffle: " + e.message);
      return false;
    }
  }

  window.addEventListener("beforeunload", stopNative);
  window.addEventListener("unload", stopNative);

  global.AniMulatorRuffleNative = {
    findRuffleExe: findRuffleExe,
    installPortable: installPortable,
    uninstallPortable: uninstallPortable,
    launchNative: launchNative,
    stopNative: stopNative,
    isActive: isActive,
    sendCommand: sendCommand,
    setPaused: function (p) { return sendCommand(p ? "PAUSE" : "RESUME"); }
  };
})(window);
