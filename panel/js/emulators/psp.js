(function (global) {
  "use strict";

  const fs = require("fs");
  const path = require("path");
  const childProcess = require("child_process");

  let activeHelper = null;
  let activeTimer = null;

  function getPortableDir() {
    const appDir = global.AniMulatorStorage && global.AniMulatorStorage.getAppDir();
    return appDir ? path.join(appDir, "bin", "ppsspp") : null;
  }

  function findPpssppExe() {
    const portDir = getPortableDir();
    if (portDir) {
      const portExe = path.join(portDir, "PPSSPPWindows64.exe");
      if (fs.existsSync(portExe)) return portExe;
    }
    const saved = global.AniMulatorStorage.getPrefs().ppssppPath;
    if (saved && fs.existsSync(saved)) return saved;
    const candidates = [
      "C:\\Program Files\\PPSSPP\\PPSSPPWindows64.exe",
      "C:\\Program Files (x86)\\PPSSPP\\PPSSPPWindows64.exe",
      path.join(process.env.LOCALAPPDATA || "", "PPSSPP", "PPSSPPWindows64.exe")
    ];
    for (let i = 0; i < candidates.length; i++) {
      if (candidates[i] && fs.existsSync(candidates[i])) return candidates[i];
    }
    return null;
  }

  function installPortable(onProgress, onDone) {
    const destDir = getPortableDir();
    if (!destDir) { if (onDone) onDone(false, "AppData directory unavailable."); return; }
    global.AniMulatorStorage.mkdirp(destDir);
    const zipPath = path.join(destDir, "ppsspp_download.zip");
    const psScript = [
      "$ErrorActionPreference = 'Stop'",
      "$url = 'https://www.ppsspp.org/files/1_20_4/ppsspp_win.zip'",
      "try { $rel = Invoke-RestMethod 'https://api.github.com/repos/hrydgard/ppsspp/releases/latest' -Headers @{'User-Agent'='AniMulator'}; $a = $rel.assets | Where-Object { $_.name -like '*-Windows-x64.zip' } | Select-Object -First 1; if ($a) { $url = $a.browser_download_url } } catch {}",
      "Invoke-WebRequest -Uri $url -OutFile '" + zipPath.replace(/'/g, "''") + "'",
      "Expand-Archive -Path '" + zipPath.replace(/'/g, "''") + "' -DestinationPath '" + destDir.replace(/'/g, "''") + "' -Force",
      "Remove-Item -Force '" + zipPath.replace(/'/g, "''") + "' -ErrorAction SilentlyContinue"
    ].join("; ");

    if (onProgress) onProgress("Downloading PPSSPP (19 MB)...");
    const child = childProcess.spawn("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", psScript], {
      windowsHide: true
    });
    let errText = "";
    if (child.stderr) child.stderr.on("data", function (d) { errText += String(d); });
    child.on("close", function (code) {
      const exe = path.join(destDir, "PPSSPPWindows64.exe");
      if (code === 0 && fs.existsSync(exe)) {
        global.AniMulatorStorage.setPrefs({ ppssppPath: exe });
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
        global.AniMulatorStorage.setPrefs({ ppssppPath: "" });
        if (onDone) onDone();
      });
    } else {
      global.AniMulatorStorage.setPrefs({ ppssppPath: "" });
      if (onDone) onDone();
    }
  }

  function upsertIniKey(text, section, key, val) {
    const secRe = new RegExp("\\[" + section + "\\]", "i");
    const keyRe = new RegExp("^" + key + "\\s*=.*$", "mi");
    if (keyRe.test(text)) {
      return text.replace(keyRe, key + " = " + val);
    }
    if (secRe.test(text)) {
      return text.replace(secRe, "[" + section + "]\n" + key + " = " + val);
    }
    return text + "\n[" + section + "]\n" + key + " = " + val + "\n";
  }

  function syncMemstickIni() {
    const appDir = global.AniMulatorStorage && global.AniMulatorStorage.getAppDir();
    if (!appDir) return null;
    const memstick = path.join(appDir, "ppsspp-memstick");
    const sysDir = path.join(memstick, "PSP", "SYSTEM");
    try {
      global.AniMulatorStorage.mkdirp(sysDir);
      const iniPath = path.join(sysDir, "ppsspp.ini");
      let txt = fs.existsSync(iniPath) ? fs.readFileSync(iniPath, "utf8") : "";
      const p = global.AniMulatorStorage.getPrefs();
      const res = typeof p.pspRes === "number" ? p.pspRes : 2;
      const backend = typeof p.pspBackend === "number" ? p.pspBackend : 3;
      const vol = typeof p.volume === "number" ? p.volume : 100;

      txt = upsertIniKey(txt, "General", "AutoLoadSaveState", "2");
      txt = upsertIniKey(txt, "General", "PauseOnLostFocus", p.autoPause !== false ? "True" : "False");
      txt = upsertIniKey(txt, "Graphics", "InternalResolution", String(res));
      txt = upsertIniKey(txt, "Graphics", "GraphicsBackend", String(backend));
      txt = upsertIniKey(txt, "Graphics", "AlternativeSpeed", "200");
      txt = upsertIniKey(txt, "Sound", "Enable", p.muted ? "False" : "True");
      txt = upsertIniKey(txt, "Sound", "GameVolume", String(vol));

      fs.writeFileSync(iniPath, txt, "utf8");
      return memstick;
    } catch (e) {
      return null;
    }
  }

  function stopNative() {
    if (activeTimer) { clearInterval(activeTimer); activeTimer = null; }
    if (activeHelper) {
      try { activeHelper.stdin.write("QUIT\n"); activeHelper.stdin.end(); } catch (e) {}
      activeHelper = null;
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

  function launchNative(romPath, romName, onStatus) {
    if (!romPath) return false;
    let exe = findPpssppExe();
    if (!exe && window.cep && window.cep.fs && typeof window.cep.fs.showOpenDialog === "function") {
      const res = window.cep.fs.showOpenDialog(false, false, "Select PPSSPPWindows64.exe", "", ["exe"]);
      if (res && res.err === 0 && res.data && res.data[0]) {
        exe = res.data[0];
        global.AniMulatorStorage.setPrefs({ ppssppPath: exe });
      }
    }
    if (!exe) {
      if (onStatus) onStatus("Select PPSSPPWindows64.exe in Settings > System to play PSP.", true);
      return false;
    }
    stopNative();
    try {
      const args = ["--windowed", "--pause-menu-exit"];
      const memstick = syncMemstickIni();
      if (memstick) {
        args.push("--memstick=" + memstick);
        args.push("--config=" + path.join(memstick, "PSP", "SYSTEM", "ppsspp.ini"));
      }
      args.push(romPath);

      const pspChild = childProcess.spawn(exe, args, {
        stdio: "ignore",
        windowsHide: false
      });

      const panelDir = path.dirname(decodeURI(window.location.pathname).replace(/^\/([A-Za-z]:)/, "$1"));
      const ps1 = path.join(panelDir, "js", "emulators", "psp-embed.ps1");
      const rect = getViewportScreenRect();
      const myHelper = childProcess.spawn("powershell.exe", [
        "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", ps1,
        "-TargetPid", String(pspChild.pid),
        "-ParentPid", String(process.pid),
        "-X", String(rect.x), "-Y", String(rect.y), "-W", String(rect.w), "-H", String(rect.h)
      ], { windowsHide: true, stdio: ["pipe", "ignore", "ignore"] });
      activeHelper = myHelper;

      if (myHelper.stdin) myHelper.stdin.on("error", function () {});
      myHelper.on("exit", function () { if (activeHelper === myHelper) stopNative(); });

      let lastStr = rect.x + " " + rect.y + " " + rect.w + " " + rect.h;
      activeTimer = setInterval(function () {
        if (!activeHelper || activeHelper.killed) { stopNative(); return; }
        const el = document.getElementById("play-canvas-area") || document.getElementById("stage") || document.body;
        const raw = el.getBoundingClientRect();
        if (raw.width < 20 || raw.height < 20) {
          stopNative();
          return;
        }
        const nr = getViewportScreenRect();
        const s = nr.x + " " + nr.y + " " + nr.w + " " + nr.h;
        if (s !== lastStr) {
          lastStr = s;
          try { activeHelper.stdin.write(s + "\n"); } catch (e) {}
        } else {
          try { activeHelper.stdin.write("PING\n"); } catch (e) {}
        }
      }, 200);

      if (onStatus) onStatus(romName, false);
      return true;
    } catch (err) {
      if (onStatus) onStatus("PPSSPP launch error: " + err.message, true);
      return false;
    }
  }

  window.addEventListener("beforeunload", stopNative);
  window.addEventListener("unload", stopNative);
  window.addEventListener("pagehide", stopNative);
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stopNative();
  });
  if (typeof CSInterface === "function") {
    try {
      const cs = new CSInterface();
      const onVis = function (ev) {
        if (ev && (ev.data === false || String(ev.data) === "false")) stopNative();
      };
      cs.addEventListener("com.adobe.csxs.events.WindowVisibilityChanged", onVis);
      cs.addEventListener("com.adobe.csxs.events.panelWindowStatusChanged", onVis);
    } catch (e) {}
  }

  global.AniMulatorEmuPsp = {
    findPpssppExe: findPpssppExe,
    installPortable: installPortable,
    uninstallPortable: uninstallPortable,
    launchNative: launchNative,
    stopNative: stopNative,
    isActive: isActive,
    sendCommand: sendCommand
  };
})(window);
