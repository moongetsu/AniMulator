(function (global) {
  "use strict";

  function buildHtml(name, ver) {
    const encodedName = encodeURIComponent(name);
    return [
      "<!DOCTYPE html><html lang=\"en\"><head>",
      "<meta charset=\"UTF-8\" /><base href=\"/gbajs2/\" />",
      "<style>",
      "html,body{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden;display:flex;align-items:center;justify-content:center;}",
      "canvas{display:block;image-rendering:pixelated;image-rendering:crisp-edges;}",
      "#err{position:fixed;bottom:4px;left:4px;right:4px;background:rgba(0,0,0,0.85);color:#ff6b6b;font:11px monospace;padding:4px 6px;display:none;word-break:break-all;}",
      "</style>",
      "<script src=\"/gbajs2/js/util.js\"></script>",
      "<script src=\"/gbajs2/js/core.js\"></script>",
      "<script src=\"/gbajs2/js/arm.js\"></script>",
      "<script src=\"/gbajs2/js/thumb.js\"></script>",
      "<script src=\"/gbajs2/js/mmu.js\"></script>",
      "<script src=\"/gbajs2/js/io.js\"></script>",
      "<script src=\"/gbajs2/js/audio.js\"></script>",
      "<script src=\"/gbajs2/js/video.js\"></script>",
      "<script src=\"/gbajs2/js/video/proxy.js\"></script>",
      "<script src=\"/gbajs2/js/video/software.js\"></script>",
      "<script src=\"/gbajs2/js/irq.js\"></script>",
      "<script src=\"/gbajs2/js/keypad.js\"></script>",
      "<script src=\"/gbajs2/js/sio.js\"></script>",
      "<script src=\"/gbajs2/js/savedata.js\"></script>",
      "<script src=\"/gbajs2/js/gpio.js\"></script>",
      "<script src=\"/gbajs2/js/gba.js\"></script>",
      "<script src=\"/gbajs2/resources/biosbin.js\"></script>",
      "</head><body>",
      "<canvas id=\"screen\" width=\"240\" height=\"160\"></canvas>",
      "<div id=\"err\"></div>",
      "<script>",
      "var errEl=document.getElementById('err');",
      "function showErr(m){errEl.style.display='block';errEl.textContent=String(m);}",
      "window.onerror=function(m,s,l){showErr('JS: '+m+' @'+l);};",
      "var gba=new GameBoyAdvance();",
      "gba.keypad.eatInput=true;gba.logLevel=gba.LOG_ERROR;",
      "gba.setLogger(function(lvl,err){showErr('GBA['+lvl+']: '+err);gba.pause();});",
      "gba.setCanvas(document.getElementById('screen'));",
      "gba.setBios(biosBin);",
      "var xhr=new XMLHttpRequest();",
      "xhr.open('GET','/rom/" + encodedName + "?v=" + ver + "',true);",
      "xhr.responseType='arraybuffer';",
      "xhr.onerror=function(){showErr('XHR error loading ROM');};",
      "xhr.onload=function(){if(xhr.status===200&&xhr.response){if(!gba.setRom(xhr.response)){showErr('gba.setRom failed');return;}gba.runStable();}else{showErr('HTTP '+xhr.status);}};",
      "xhr.send();",
      "function fitCanvas(){var s=Math.min(window.innerWidth/240,window.innerHeight/160);var cv=document.getElementById('screen');cv.style.width=Math.max(1,Math.floor(240*s))+'px';cv.style.height=Math.max(1,Math.floor(160*s))+'px';}",
      "window.addEventListener('resize',fitCanvas);fitCanvas();",
      "window.addEventListener('keydown',function(e){if(e.repeat){e.stopImmediatePropagation();e.preventDefault();}},true);",
      "setInterval(function(){try{if(gba&&!gba.paused&&typeof gba.storeSavedata==='function')gba.storeSavedata();}catch(e){}},10000);",
      "window.addEventListener('message',function(ev){if(!ev.data)return;if(ev.data.type==='resize'){fitCanvas();}else if(ev.data.type==='pause'){if(ev.data.value){try{if(typeof gba.storeSavedata==='function')gba.storeSavedata();}catch(e){}gba.pause();}else gba.runStable();}else if(ev.data.type==='mute'){if(gba.audio){gba.audio.masterEnable=!ev.data.value;if(typeof gba.audio.pause==='function')gba.audio.pause(!!ev.data.value);}}});",
      "</script></body></html>"
    ].join("\n");
  }

  global.AniMulatorEmuGbajs2 = { buildHtml: buildHtml };
})(window);
