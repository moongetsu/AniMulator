(function (global) {
  "use strict";

  function buildHtml(name, ver) {
    const encodedName = encodeURIComponent(name);
    return [
      "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\" />",
      "<style>html,body{margin:0;padding:0;width:100%;height:100%;background:#000;overflow:hidden;display:flex;align-items:center;justify-content:center;}canvas{display:block;image-rendering:pixelated;image-rendering:crisp-edges;}</style>",
      "<script src=\"/jsnes/jsnes.min.js\"></script>",
      "</head><body>",
      "<canvas id=\"screen\" width=\"256\" height=\"240\"></canvas>",
      "<script>",
      "var canvas=document.getElementById('screen');",
      "var ctx=canvas.getContext('2d');",
      "var imgData=ctx.createImageData(256,240);",
      "var buf32=new Uint32Array(imgData.data.buffer);",
      "var paused=false;",
      "var nes=new jsnes.NES({onFrame:function(fb){for(var i=0;i<fb.length;i++){buf32[i]=0xFF000000|fb[i];}ctx.putImageData(imgData,0,0);}});",
      "var keyMap={38:jsnes.Controller.BUTTON_UP,40:jsnes.Controller.BUTTON_DOWN,37:jsnes.Controller.BUTTON_LEFT,39:jsnes.Controller.BUTTON_RIGHT,90:jsnes.Controller.BUTTON_A,88:jsnes.Controller.BUTTON_B,13:jsnes.Controller.BUTTON_START,16:jsnes.Controller.BUTTON_SELECT};",
      "window.addEventListener('keydown',function(e){if(e.repeat){e.preventDefault();return;}if(keyMap[e.keyCode]!==undefined){e.preventDefault();nes.buttonDown(1,keyMap[e.keyCode]);}});",
      "window.addEventListener('keyup',function(e){if(keyMap[e.keyCode]!==undefined){e.preventDefault();nes.buttonUp(1,keyMap[e.keyCode]);}});",
      "function fitCanvas(){var s=Math.min(window.innerWidth/256,window.innerHeight/240);canvas.style.width=Math.max(1,Math.floor(256*s))+'px';canvas.style.height=Math.max(1,Math.floor(240*s))+'px';}",
      "window.addEventListener('resize',fitCanvas);fitCanvas();",
      "window.addEventListener('message',function(ev){if(!ev.data)return;if(ev.data.type==='resize')fitCanvas();else if(ev.data.type==='pause')paused=!!ev.data.value;});",
      "function loop(){if(!paused)nes.frame();requestAnimationFrame(loop);}",
      "var xhr=new XMLHttpRequest();",
      "xhr.open('GET','/rom/" + encodedName + "?v=" + ver + "',true);",
      "xhr.overrideMimeType('text/plain; charset=x-user-defined');",
      "xhr.onload=function(){if(xhr.status===200){nes.loadROM(xhr.responseText);requestAnimationFrame(loop);}};",
      "xhr.send();",
      "</script></body></html>"
    ].join("\n");
  }

  global.AniMulatorEmuJsnes = { buildHtml: buildHtml };
})(window);
