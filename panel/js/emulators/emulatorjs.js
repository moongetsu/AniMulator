(function (global) {
  "use strict";

  function buildHtml(name, core, ver, hasLocalData) {
    const safeName = JSON.stringify(name).replace(/</g, "\\u003c");
    const safeCore = JSON.stringify(core).replace(/</g, "\\u003c");
    const encodedName = encodeURIComponent(name);
    const gameId = global.AniMulatorCores.hashGameId(name);
    const dataPath = hasLocalData ? "/data/" : "https://cdn.emulatorjs.org/stable/data/";
    const loaderSrc = dataPath + "loader.js";
    return [
      "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\" />",
      "<style>html,body{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden;}#game{width:100%;height:100%;}</style>",
      "</head><body>",
      "<div id=\"game\"></div>",
      "<script>",
      "window.EJS_player='#game';",
      "window.EJS_core=" + safeCore + ";",
      "window.EJS_gameName=" + safeName + ";",
      "window.EJS_gameID=" + gameId + ";",
      "window.EJS_gameUrl='/rom/" + encodedName + "?v=" + ver + "';",
      "window.EJS_pathtodata=" + JSON.stringify(dataPath) + ";",
      "window.EJS_threads=false;",
      "window.EJS_startOnLoaded=true;",
      "window.addEventListener('keydown',function(e){if(e.repeat){e.stopImmediatePropagation();e.preventDefault();}},true);",
      "window.addEventListener('message',function(ev){var emu=window.EJS_emulator;if(!ev.data)return;if(ev.data.type==='resize'){window.dispatchEvent(new Event('resize'));return;}if(!emu)return;if(ev.data.type==='pause'){try{ev.data.value?emu.pause():emu.play();}catch(e){}}else if(ev.data.type==='mute'){try{emu.setVolume(ev.data.value?0:1);}catch(e){}}else if(ev.data.type==='volume'){try{emu.setVolume(Math.max(0,Math.min(1,Number(ev.data.value))));}catch(e){}}else if(ev.data.type==='fastForward'){try{if(typeof emu.toggleFastForward==='function')emu.toggleFastForward(ev.data.value?1:0);else if(emu.gameManager&&typeof emu.gameManager.toggleFastForward==='function')emu.gameManager.toggleFastForward(ev.data.value?1:0);}catch(e){}}else if(ev.data.type==='saveState'){try{var st=emu.gameManager&&emu.gameManager.getState();var cv=document.querySelector('#game canvas');var thumb='';try{if(cv)thumb=cv.toDataURL('image/jpeg',0.55);}catch(e2){}if(st)window.parent.postMessage({type:'stateData',slot:ev.data.slot||1,thumb:thumb,bytes:Array.prototype.slice.call(new Uint8Array(st))},'*');}catch(e){}}else if(ev.data.type==='loadState'&&ev.data.bytes){try{if(emu.gameManager)emu.gameManager.loadState(new Uint8Array(ev.data.bytes));}catch(e){}}});",
      "</script>",
      "<script src=\"" + loaderSrc + "\"></script>",
      "</body></html>"
    ].join("\n");
  }

  global.AniMulatorEmuEmulatorJs = { buildHtml: buildHtml };
})(window);
