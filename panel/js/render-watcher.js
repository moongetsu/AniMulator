(function (global) {
  "use strict";

  function playChime(isError) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = isError ? [330, 220] : [523.25, 659.25, 783.99, 1046.5];
      let t = ctx.currentTime;
      for (let i = 0; i < notes.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "square";
        osc.frequency.setValueAtTime(notes[i], t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.15);
        t += 0.11;
      }
      setTimeout(function () {
        try { ctx.close(); } catch (e) {}
      }, 1200);
    } catch (e) {}
  }

  function start(opts) {
    if (!window.__adobe_cep__ || typeof CSInterface !== "function") return;
    const cs = new CSInterface();
    let wasRendering = false;
    let lastComp = "";

    setInterval(function () {
      if (opts && typeof opts.isEnabled === "function" && !opts.isEnabled()) {
        if (wasRendering) {
          wasRendering = false;
          if (opts.onIdle) opts.onIdle();
        }
        return;
      }
      cs.evalScript("AniMulator.getRenderStatus()", function (res) {
        if (!res || typeof res !== "string") return;
        const parts = res.split("|");
        const state = parts[0] || "IDLE";
        const comp = parts.slice(1).join("|") || "Comp";

        if (state === "RENDERING") {
          wasRendering = true;
          lastComp = comp;
          if (opts && opts.onRendering) opts.onRendering(comp);
        } else if (wasRendering && (state === "DONE" || state === "ERROR")) {
          wasRendering = false;
          const isErr = state === "ERROR";
          const allowChime = !opts || typeof opts.isChimeEnabled !== "function" || opts.isChimeEnabled();
          if (allowChime) playChime(isErr);
          if (opts && opts.onFinished) opts.onFinished(comp || lastComp, isErr);
        } else if (!wasRendering && opts && opts.onIdle) {
          opts.onIdle();
        }
      });
    }, 3000);
  }

  global.AniMulatorRenderWatcher = {
    start: start,
    playChime: playChime
  };
})(window);
