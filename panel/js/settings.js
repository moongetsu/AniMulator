(function (global) {
  "use strict";

  function init(callbacks) {
    const Storage = global.AniMulatorStorage;
    const Cores = global.AniMulatorCores;

    const drawer = document.getElementById("settingsDrawer");
    const btnOpen = document.getElementById("btn-settings");
    const btnBack = document.getElementById("s_backBtn");
    const btnDone = document.getElementById("s_doneBtn");
    const btnReset = document.getElementById("s_resetAll");

    const chkAutoPause = document.getElementById("s_autoPause");
    const chkMute = document.getElementById("s_muted");
    const chkKeybar = document.getElementById("s_showKeybar");
    const chkRenderWatch = document.getElementById("s_renderWatch");
    const chkRenderChime = document.getElementById("s_renderChime");
    const chkCrt = document.getElementById("s_crt");
    const chkHideUnsup = document.getElementById("s_hideUnsupported");
    const rngVol = document.getElementById("s_vol");
    const valVol = document.getElementById("s_volVal");
    const rngCrtAlpha = document.getElementById("s_crtAlpha");
    const valCrtAlpha = document.getElementById("s_crtAlphaVal");
    const rngCardH = document.getElementById("s_cardHeight");
    const valCardH = document.getElementById("s_cardHeightVal");
    const rngBreak = document.getElementById("s_breakMin");
    const valBreak = document.getElementById("s_breakMinVal");
    const btnViewGrid = document.getElementById("s_viewGrid");
    const btnViewList = document.getElementById("s_viewList");
    const ppssppPathEl = document.getElementById("s_ppssppPath");
    const chkPspEnabled = document.getElementById("s_pspEnabled");
    const pspConfigWrap = document.getElementById("s_pspConfigWrap");
    const chkFlashEnabled = document.getElementById("s_flashEnabled");
    const flashConfigWrap = document.getElementById("s_flashConfigWrap");
    const pspStatusEl = document.getElementById("s_pspStatus");
    const btnInstallPpsspp = document.getElementById("s_installPpsspp");
    const btnBrowsePpsspp = document.getElementById("s_browsePpsspp");
    const btnClearPpsspp = document.getElementById("s_clearPpsspp");
    const rngPspRes = document.getElementById("s_pspRes");
    const valPspRes = document.getElementById("s_pspResVal");
    const btnPspVulkan = document.getElementById("s_pspVulkan");
    const btnPspD3D11 = document.getElementById("s_pspD3D11");
    const btnPspGL = document.getElementById("s_pspGL");
    const ruffleStatusEl = document.getElementById("s_ruffleStatus");
    const rufflePathEl = document.getElementById("s_rufflePath");
    const btnInstallRuffle = document.getElementById("s_installRuffle");
    const btnBrowseRuffle = document.getElementById("s_browseRuffle");
    const btnClearRuffle = document.getElementById("s_clearRuffle");
    const chkPreferNativeRuffle = document.getElementById("s_preferNativeRuffle");
    const dlSummaryEl = document.getElementById("s_dlSummary");
    const dlListEl = document.getElementById("s_dlList");
    const btnDlOpenFolder = document.getElementById("s_dlOpenFolder");
    const btnDlDeleteAll = document.getElementById("s_dlDeleteAll");
    const btnClearBoxart = document.getElementById("s_clearBoxart");
    const btnClearRecents = document.getElementById("s_clearRecents");
    const aboutEngine = document.getElementById("s_aboutEngine");

    if (aboutEngine && Cores) {
      aboutEngine.textContent = Cores.IS_LEGACY_CHROME
        ? "After Effects 2020 Mode"
        : "After Effects 2022+ Mode";
    }

    function syncFromPrefs() {
      const p = Storage.getPrefs();
      chkAutoPause.checked = p.autoPause !== false;
      chkMute.checked = !!p.muted;
      chkKeybar.checked = p.showKeybar !== false;
      chkRenderWatch.checked = p.renderWatch !== false;
      chkRenderChime.checked = p.renderChime !== false;
      chkCrt.checked = !!p.crt;
      chkHideUnsup.checked = p.hideUnsupported !== false;

      const vol = typeof p.volume === "number" ? p.volume : 100;
      rngVol.value = String(vol);
      valVol.textContent = vol + "%";

      const crtA = typeof p.crtIntensity === "number" ? p.crtIntensity : 28;
      rngCrtAlpha.value = String(crtA);
      valCrtAlpha.textContent = crtA + "%";

      const cardH = typeof p.cardHeight === "number" ? p.cardHeight : 112;
      rngCardH.value = String(cardH);
      valCardH.textContent = cardH + "px";

      const brk = typeof p.defaultBreakMin === "number" ? p.defaultBreakMin : 10;
      rngBreak.value = String(brk);
      valBreak.textContent = brk === 0 ? "Off" : brk + " min";

      const vm = p.viewMode === "list" ? "list" : "grid";
      if (vm === "grid") {
        btnViewGrid.classList.add("pill-white");
        btnViewList.classList.remove("pill-white");
      } else {
        btnViewList.classList.add("pill-white");
        btnViewGrid.classList.remove("pill-white");
      }

      const pspOn = !!p.pspEnabled;
      chkPspEnabled.checked = pspOn;
      if (pspOn) pspConfigWrap.classList.remove("hidden");
      else pspConfigWrap.classList.add("hidden");

      const flashOn = !!p.flashEnabled;
      if (chkFlashEnabled) chkFlashEnabled.checked = flashOn;
      if (flashConfigWrap) {
        if (flashOn || (Cores && !Cores.IS_LEGACY_CHROME)) flashConfigWrap.classList.remove("hidden");
        else flashConfigWrap.classList.add("hidden");
      }

      const detectedExe = global.AniMulatorEmuPsp ? global.AniMulatorEmuPsp.findPpssppExe() : p.ppssppPath;
      ppssppPathEl.textContent = detectedExe ? detectedExe : "Not installed yet (click Install PPSSPP)";
      if (detectedExe) {
        pspStatusEl.textContent = "Installed";
        pspStatusEl.classList.add("active");
        btnInstallPpsspp.textContent = "Reinstall PPSSPP";
      } else {
        pspStatusEl.textContent = "Not Installed";
        pspStatusEl.classList.remove("active");
        btnInstallPpsspp.textContent = "Install PPSSPP";
      }

      const pRes = typeof p.pspRes === "number" ? p.pspRes : 2;
      rngPspRes.value = String(pRes);
      valPspRes.textContent = pRes + "x PSP";

      const pBe = typeof p.pspBackend === "number" ? p.pspBackend : 3;
      btnPspVulkan.classList.toggle("pill-white", pBe === 3);
      btnPspD3D11.classList.toggle("pill-white", pBe === 2);
      btnPspGL.classList.toggle("pill-white", pBe === 0);

      const detectedRuffle = global.AniMulatorRuffleNative ? global.AniMulatorRuffleNative.findRuffleExe() : p.rufflePath;
      if (rufflePathEl) rufflePathEl.textContent = detectedRuffle ? detectedRuffle : "Not installed yet (click Install Ruffle)";
      if (ruffleStatusEl) {
        if (detectedRuffle) {
          ruffleStatusEl.textContent = "Installed";
          ruffleStatusEl.classList.add("active");
          if (btnInstallRuffle) btnInstallRuffle.textContent = "Reinstall Ruffle";
        } else {
          ruffleStatusEl.textContent = "Not Installed";
          ruffleStatusEl.classList.remove("active");
          if (btnInstallRuffle) btnInstallRuffle.textContent = "Install Ruffle";
        }
      }
      if (chkPreferNativeRuffle) chkPreferNativeRuffle.checked = !!p.preferNativeRuffle;
      renderDownloadsList();
    }

    function renderDownloadsList() {
      if (!dlListEl || !dlSummaryEl || !global.AniMulatorFlashCatalog) return;
      const games = global.AniMulatorFlashCatalog.listCachedGames();
      let totalBytes = 0;
      for (let i = 0; i < games.length; i++) totalBytes += games[i].size || 0;
      const totalMb = (totalBytes / (1024 * 1024)).toFixed(1);
      dlSummaryEl.textContent = games.length + (games.length === 1 ? " game" : " games") + " · " + totalMb + " MB";
      dlListEl.innerHTML = "";
      if (games.length === 0) {
        dlListEl.innerHTML = "<div class=\"s-dl-empty\">No downloaded Flash games yet.</div>";
        return;
      }
      for (let i = 0; i < games.length; i++) {
        (function (g) {
          const row = document.createElement("div");
          row.className = "s-dl-row";
          const info = document.createElement("div");
          info.className = "s-dl-info";
          const t = document.createElement("div");
          t.className = "s-dl-title";
          t.textContent = g.title;
          const sub = document.createElement("div");
          sub.className = "s-dl-sub";
          const mb = (g.size / (1024 * 1024)).toFixed(2) + " MB";
          sub.textContent = mb + (g.creator ? " · " + g.creator : "");
          info.appendChild(t);
          info.appendChild(sub);

          const delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "pill-btn";
          delBtn.textContent = "Delete";
          delBtn.addEventListener("click", function () {
            global.AniMulatorFlashCatalog.deleteCachedGame(g.path);
            renderDownloadsList();
            if (callbacks && callbacks.onLibraryChange) callbacks.onLibraryChange("Deleted " + g.title);
          });

          row.appendChild(info);
          row.appendChild(delBtn);
          dlListEl.appendChild(row);
        })(games[i]);
      }
    }

    function applyVisualVars() {
      const p = Storage.getPrefs();
      const crtA = (typeof p.crtIntensity === "number" ? p.crtIntensity : 28) / 100;
      const cardH = typeof p.cardHeight === "number" ? p.cardHeight : 112;
      document.documentElement.style.setProperty("--crt-alpha", String(crtA));
      document.documentElement.style.setProperty("--card-height", cardH + "px");
    }

    function openDrawer() {
      syncFromPrefs();
      drawer.classList.add("open");
      document.body.classList.add("settings-open");
    }

    function closeDrawer() {
      drawer.classList.remove("open");
      document.body.classList.remove("settings-open");
      if (callbacks && callbacks.onClose) callbacks.onClose();
    }

    function emitChange() {
      applyVisualVars();
      if (callbacks && callbacks.onChange) callbacks.onChange(Storage.getPrefs());
    }

    if (btnOpen) btnOpen.addEventListener("click", function (e) { e.currentTarget.blur(); openDrawer(); });
    if (btnBack) btnBack.addEventListener("click", closeDrawer);
    if (btnDone) btnDone.addEventListener("click", closeDrawer);

    const tabs = drawer.querySelectorAll(".s-tab");
    const panes = drawer.querySelectorAll(".s-pane");
    for (let i = 0; i < tabs.length; i++) {
      (function (tab) {
        tab.addEventListener("click", function () {
          const target = tab.getAttribute("data-stab");
          for (let j = 0; j < tabs.length; j++) tabs[j].classList.remove("active");
          for (let k = 0; k < panes.length; k++) {
            if (panes[k].getAttribute("data-spane") === target) panes[k].classList.add("active");
            else panes[k].classList.remove("active");
          }
          tab.classList.add("active");
        });
      })(tabs[i]);
    }

    chkAutoPause.addEventListener("change", function () { Storage.setPrefs({ autoPause: chkAutoPause.checked }); emitChange(); });
    chkMute.addEventListener("change", function () { Storage.setPrefs({ muted: chkMute.checked }); emitChange(); });
    chkKeybar.addEventListener("change", function () { Storage.setPrefs({ showKeybar: chkKeybar.checked }); emitChange(); });
    chkRenderWatch.addEventListener("change", function () { Storage.setPrefs({ renderWatch: chkRenderWatch.checked }); emitChange(); });
    chkRenderChime.addEventListener("change", function () { Storage.setPrefs({ renderChime: chkRenderChime.checked }); emitChange(); });
    chkCrt.addEventListener("change", function () { Storage.setPrefs({ crt: chkCrt.checked }); emitChange(); });
    chkHideUnsup.addEventListener("change", function () { Storage.setPrefs({ hideUnsupported: chkHideUnsup.checked }); emitChange(); });

    rngVol.addEventListener("input", function () {
      const v = parseInt(rngVol.value, 10);
      valVol.textContent = v + "%";
      Storage.setPrefs({ volume: v });
      emitChange();
    });

    rngCrtAlpha.addEventListener("input", function () {
      const v = parseInt(rngCrtAlpha.value, 10);
      valCrtAlpha.textContent = v + "%";
      Storage.setPrefs({ crtIntensity: v });
      emitChange();
    });

    rngCardH.addEventListener("input", function () {
      const v = parseInt(rngCardH.value, 10);
      valCardH.textContent = v + "px";
      Storage.setPrefs({ cardHeight: v });
      emitChange();
    });

    rngBreak.addEventListener("input", function () {
      const v = parseInt(rngBreak.value, 10);
      valBreak.textContent = v === 0 ? "Off" : v + " min";
      Storage.setPrefs({ defaultBreakMin: v });
      emitChange();
    });

    btnViewGrid.addEventListener("click", function () {
      Storage.setPrefs({ viewMode: "grid" });
      syncFromPrefs();
      emitChange();
    });

    btnViewList.addEventListener("click", function () {
      Storage.setPrefs({ viewMode: "list" });
      syncFromPrefs();
      emitChange();
    });

    chkPspEnabled.addEventListener("change", function () {
      Storage.setPrefs({ pspEnabled: chkPspEnabled.checked });
      syncFromPrefs();
      emitChange();
    });

    if (chkFlashEnabled) {
      chkFlashEnabled.addEventListener("change", function () {
        Storage.setPrefs({ flashEnabled: chkFlashEnabled.checked });
        syncFromPrefs();
        emitChange();
      });
    }

    btnInstallPpsspp.addEventListener("click", function () {
      if (!global.AniMulatorEmuPsp) return;
      btnInstallPpsspp.disabled = true;
      global.AniMulatorEmuPsp.installPortable(
        function (msg) { ppssppPathEl.textContent = msg; },
        function (ok, info) {
          btnInstallPpsspp.disabled = false;
          syncFromPrefs();
          if (!ok) ppssppPathEl.textContent = "Error: " + info;
          emitChange();
        }
      );
    });

    btnBrowsePpsspp.addEventListener("click", function () {
      if (window.cep && window.cep.fs && typeof window.cep.fs.showOpenDialog === "function") {
        const res = window.cep.fs.showOpenDialog(false, false, "Select PPSSPPWindows64.exe", "", ["exe"]);
        if (res && res.err === 0 && res.data && res.data[0]) {
          Storage.setPrefs({ ppssppPath: res.data[0] });
          syncFromPrefs();
        }
      }
    });

    btnClearPpsspp.addEventListener("click", function () {
      if (global.AniMulatorEmuPsp) {
        global.AniMulatorEmuPsp.uninstallPortable(function () {
          syncFromPrefs();
          emitChange();
        });
      }
    });

    rngPspRes.addEventListener("input", function () {
      const v = parseInt(rngPspRes.value, 10);
      valPspRes.textContent = v + "x PSP";
      Storage.setPrefs({ pspRes: v });
    });

    btnPspVulkan.addEventListener("click", function () { Storage.setPrefs({ pspBackend: 3 }); syncFromPrefs(); });
    btnPspD3D11.addEventListener("click", function () { Storage.setPrefs({ pspBackend: 2 }); syncFromPrefs(); });
    btnPspGL.addEventListener("click", function () { Storage.setPrefs({ pspBackend: 0 }); syncFromPrefs(); });

    if (btnInstallRuffle) {
      btnInstallRuffle.addEventListener("click", function () {
        if (!global.AniMulatorRuffleNative) return;
        btnInstallRuffle.disabled = true;
        global.AniMulatorRuffleNative.installPortable(
          function (msg) { if (rufflePathEl) rufflePathEl.textContent = msg; },
          function (ok, info) {
            btnInstallRuffle.disabled = false;
            syncFromPrefs();
            if (!ok && rufflePathEl) rufflePathEl.textContent = "Error: " + info;
            emitChange();
          }
        );
      });
    }

    if (btnBrowseRuffle) {
      btnBrowseRuffle.addEventListener("click", function () {
        if (window.cep && window.cep.fs && typeof window.cep.fs.showOpenDialog === "function") {
          const res = window.cep.fs.showOpenDialog(false, false, "Select ruffle.exe", "", ["exe"]);
          if (res && res.err === 0 && res.data && res.data[0]) {
            Storage.setPrefs({ rufflePath: res.data[0] });
            syncFromPrefs();
          }
        }
      });
    }

    if (btnClearRuffle) {
      btnClearRuffle.addEventListener("click", function () {
        if (global.AniMulatorRuffleNative) {
          global.AniMulatorRuffleNative.uninstallPortable(function () {
            syncFromPrefs();
            emitChange();
          });
        }
      });
    }

    if (chkPreferNativeRuffle) {
      chkPreferNativeRuffle.addEventListener("change", function () {
        Storage.setPrefs({ preferNativeRuffle: chkPreferNativeRuffle.checked });
        emitChange();
      });
    }

    if (btnDlOpenFolder) {
      btnDlOpenFolder.addEventListener("click", function () {
        if (!global.AniMulatorFlashCatalog) return;
        const dir = global.AniMulatorFlashCatalog.getCacheDir();
        if (dir) {
          try {
            const cmd = process.platform === "darwin" ? "open" : "explorer.exe";
            require("child_process").spawn(cmd, [dir], { windowsHide: true });
          } catch (e) {}
        }
      });
    }

    if (btnDlDeleteAll) {
      btnDlDeleteAll.addEventListener("click", function () {
        if (!global.AniMulatorFlashCatalog) return;
        const n = global.AniMulatorFlashCatalog.clearCache();
        renderDownloadsList();
        if (callbacks && callbacks.onLibraryChange) callbacks.onLibraryChange("Deleted " + n + " downloaded Flash games.");
      });
    }

    btnClearBoxart.addEventListener("click", function () {
      if (global.AniMulatorBoxart) {
        const n = global.AniMulatorBoxart.clearCache();
        if (callbacks && callbacks.onLibraryChange) callbacks.onLibraryChange("Cleared " + n + " cached boxart files.");
      }
    });

    btnClearRecents.addEventListener("click", function () {
      Storage.clearRecents();
      if (callbacks && callbacks.onLibraryChange) callbacks.onLibraryChange("Cleared recent ROMs.");
    });

    btnReset.addEventListener("click", function () {
      Storage.setPrefs({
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
        flashEnabled: false,
        pspRes: 2,
        pspBackend: 3,
        ppssppPath: "",
        rufflePath: "",
        preferNativeRuffle: false
      });
      syncFromPrefs();
      emitChange();
    });

    applyVisualVars();
    return { open: openDrawer, close: closeDrawer };
  }

  global.AniMulatorSettings = { init: init };
})(window);
