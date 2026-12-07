(function (global) {
  "use strict";

  const fs = (typeof require === "function") ? require("fs") : null;
  const os = (typeof require === "function") ? require("os") : null;
  const path = (typeof require === "function") ? require("path") : null;

  const LOG_FILE = (os && path) ? path.join(os.tmpdir(), "AniMulator.log") : null;

  function log(tag, msg) {
    if (!fs || !LOG_FILE) return;
    try {
      const line = "[" + new Date().toISOString() + "] [" + tag + "] " + String(msg) + "\n";
      fs.appendFileSync(LOG_FILE, line, "utf8");
    } catch (e) {}
  }

  global.AniMulatorLog = {
    file: LOG_FILE,
    log: log
  };
})(window);
