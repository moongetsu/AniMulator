class MemoryAligned16 {
  constructor(size) {
    this.buffer = new Uint16Array(size >> 1);
  }
  load8(offset) {
    return this.loadU8(offset) << 24 >> 24;
  }
  load16(offset) {
    return this.loadU16(offset) << 16 >> 16;
  }
  loadU8(offset) {
    var index = offset >> 1;
    if (offset & 1) {
      return (this.buffer[index] & 65280) >>> 8;
    } else {
      return this.buffer[index] & 255;
    }
  }
  loadU16(offset) {
    return this.buffer[offset >> 1];
  }
  load32(offset) {
    return this.buffer[offset >> 1 & ~1] | this.buffer[offset >> 1 | 1] << 16;
  }
  store8(offset, value) {
    var index = offset >> 1;
    this.store16(offset, value << 8 | value);
  }
  store16(offset, value) {
    this.buffer[offset >> 1] = value;
  }
  store32(offset, value) {
    var index = offset >> 1;
    this.store16(offset, this.buffer[index] = value & 65535);
    this.store16(offset + 2, this.buffer[index + 1] = value >>> 16);
  }
  insert(start, data) {
    this.buffer.set(data, start);
  }
  invalidatePage(address) {
  }
}
;
class GameBoyAdvanceVRAM extends MemoryAligned16 {
  constructor(size) {
    super(size);
    this.vram = this.buffer;
  }
}
;
class GameBoyAdvanceOAM extends MemoryAligned16 {
  constructor(size) {
    super(size);
    this.oam = this.buffer;
    this.objs = new Array(128);
    for (var i = 0; i < 128; ++i) {
      this.objs[i] = new GameBoyAdvanceOBJ(this, i);
    }
    this.scalerot = new Array(32);
    for (var i = 0; i < 32; ++i) {
      this.scalerot[i] = {
        a: 1,
        b: 0,
        c: 0,
        d: 1
      };
    }
  }
  overwrite(memory) {
    for (var i = 0; i < this.buffer.byteLength >> 1; ++i) {
      this.store16(i << 1, memory[i]);
    }
  }
  store16(offset, value) {
    var index = (offset & 1016) >> 3;
    var obj = this.objs[index];
    var scalerot = this.scalerot[index >> 2];
    var layer = obj.priority;
    var disable = obj.disable;
    var y = obj.y;
    switch (offset & 6) {
      case 0:
        obj.y = value & 255;
        var wasScalerot = obj.scalerot;
        obj.scalerot = value & 256;
        if (obj.scalerot) {
          obj.scalerotOam = this.scalerot[obj.scalerotParam];
          obj.doublesize = !!(value & 512);
          obj.disable = 0;
          obj.hflip = 0;
          obj.vflip = 0;
        } else {
          obj.doublesize = false;
          obj.disable = value & 512;
          if (wasScalerot) {
            obj.hflip = obj.scalerotParam & 8;
            obj.vflip = obj.scalerotParam & 16;
          }
        }
        obj.mode = (value & 3072) >> 6;
        obj.mosaic = value & 4096;
        obj.multipalette = value & 8192;
        obj.shape = (value & 49152) >> 14;
        obj.recalcSize();
        break;
      case 2:
        obj.x = value & 511;
        if (obj.scalerot) {
          obj.scalerotParam = (value & 15872) >> 9;
          obj.scalerotOam = this.scalerot[obj.scalerotParam];
          obj.hflip = 0;
          obj.vflip = 0;
          obj.drawScanline = obj.drawScanlineAffine;
        } else {
          obj.hflip = value & 4096;
          obj.vflip = value & 8192;
          obj.drawScanline = obj.drawScanlineNormal;
        }
        obj.size = (value & 49152) >> 14;
        obj.recalcSize();
        break;
      case 4:
        obj.tileBase = value & 1023;
        obj.priority = (value & 3072) >> 10;
        obj.palette = (value & 61440) >> 8;
        break;
      case 6:
        switch (index & 3) {
          case 0:
            scalerot.a = (value << 16) / 16777216;
            break;
          case 1:
            scalerot.b = (value << 16) / 16777216;
            break;
          case 2:
            scalerot.c = (value << 16) / 16777216;
            break;
          case 3:
            scalerot.d = (value << 16) / 16777216;
            break;
        }
        break;
    }
    MemoryAligned16.prototype.store16.call(this, offset, value);
  }
}
;
GameBoyAdvanceOAM.prototype = Object.create(MemoryAligned16.prototype);
class GameBoyAdvancePalette {
  constructor() {
    this.colors = [new Array(256), new Array(256)];
    this.adjustedColors = [new Array(256), new Array(256)];
    this.passthroughColors = [
      this.colors[0],
      // BG0
      this.colors[0],
      // BG1
      this.colors[0],
      // BG2
      this.colors[0],
      // BG3
      this.colors[1],
      // OBJ
      this.colors[0]
      // Backdrop
    ];
    this.blendY = 1;
  }
  overwrite(memory) {
    for (var i = 0; i < 512; ++i) {
      this.store16(i << 1, memory[i]);
    }
  }
  loadU8(offset) {
    return this.loadU16(offset) >> 8 * (offset & 1) & 255;
  }
  loadU16(offset) {
    return this.colors[(offset & 512) >> 9][(offset & 511) >> 1];
  }
  load16(offset) {
    return this.loadU16(offset) << 16 >> 16;
  }
  load32(offset) {
    return this.loadU16(offset) | this.loadU16(offset + 2) << 16;
  }
  store16(offset, value) {
    var type = (offset & 512) >> 9;
    var index = (offset & 511) >> 1;
    this.colors[type][index] = value;
    this.adjustedColors[type][index] = this.adjustColor(value);
  }
  store32(offset, value) {
    this.store16(offset, value & 65535);
    this.store16(offset + 2, value >> 16);
  }
  invalidatePage(address) {
  }
  convert16To32(value, input) {
    var r = (value & 31) << 3;
    var g = (value & 992) >> 2;
    var b = (value & 31744) >> 7;
    input[0] = r;
    input[1] = g;
    input[2] = b;
  }
  mix(aWeight, aColor, bWeight, bColor) {
    var ar = aColor & 31;
    var ag = (aColor & 992) >> 5;
    var ab = (aColor & 31744) >> 10;
    var br = bColor & 31;
    var bg = (bColor & 992) >> 5;
    var bb = (bColor & 31744) >> 10;
    var r = Math.min(aWeight * ar + bWeight * br, 31);
    var g = Math.min(aWeight * ag + bWeight * bg, 31);
    var b = Math.min(aWeight * ab + bWeight * bb, 31);
    return r | g << 5 | b << 10;
  }
  makeDarkPalettes(layers) {
    if (this.adjustColor != this.adjustColorDark) {
      this.adjustColor = this.adjustColorDark;
      this.resetPalettes();
    }
    this.resetPaletteLayers(layers);
  }
  makeBrightPalettes(layers) {
    if (this.adjustColor != this.adjustColorBright) {
      this.adjustColor = this.adjustColorBright;
      this.resetPalettes();
    }
    this.resetPaletteLayers(layers);
  }
  makeNormalPalettes() {
    this.passthroughColors[0] = this.colors[0];
    this.passthroughColors[1] = this.colors[0];
    this.passthroughColors[2] = this.colors[0];
    this.passthroughColors[3] = this.colors[0];
    this.passthroughColors[4] = this.colors[1];
    this.passthroughColors[5] = this.colors[0];
  }
  makeSpecialPalette(layer) {
    this.passthroughColors[layer] = this.adjustedColors[layer == 4 ? 1 : 0];
  }
  makeNormalPalette(layer) {
    this.passthroughColors[layer] = this.colors[layer == 4 ? 1 : 0];
  }
  resetPaletteLayers(layers) {
    if (layers & 1) {
      this.passthroughColors[0] = this.adjustedColors[0];
    } else {
      this.passthroughColors[0] = this.colors[0];
    }
    if (layers & 2) {
      this.passthroughColors[1] = this.adjustedColors[0];
    } else {
      this.passthroughColors[1] = this.colors[0];
    }
    if (layers & 4) {
      this.passthroughColors[2] = this.adjustedColors[0];
    } else {
      this.passthroughColors[2] = this.colors[0];
    }
    if (layers & 8) {
      this.passthroughColors[3] = this.adjustedColors[0];
    } else {
      this.passthroughColors[3] = this.colors[0];
    }
    if (layers & 16) {
      this.passthroughColors[4] = this.adjustedColors[1];
    } else {
      this.passthroughColors[4] = this.colors[1];
    }
    if (layers & 32) {
      this.passthroughColors[5] = this.adjustedColors[0];
    } else {
      this.passthroughColors[5] = this.colors[0];
    }
  }
  resetPalettes() {
    var i;
    var outPalette = this.adjustedColors[0];
    var inPalette = this.colors[0];
    for (i = 0; i < 256; ++i) {
      outPalette[i] = this.adjustColor(inPalette[i]);
    }
    outPalette = this.adjustedColors[1];
    inPalette = this.colors[1];
    for (i = 0; i < 256; ++i) {
      outPalette[i] = this.adjustColor(inPalette[i]);
    }
  }
  accessColor(layer, index) {
    return this.passthroughColors[layer][index];
  }
  adjustColorDark(color) {
    var r = color & 31;
    var g = (color & 992) >> 5;
    var b = (color & 31744) >> 10;
    r = r - r * this.blendY;
    g = g - g * this.blendY;
    b = b - b * this.blendY;
    return r | g << 5 | b << 10;
  }
  adjustColorBright(color) {
    var r = color & 31;
    var g = (color & 992) >> 5;
    var b = (color & 31744) >> 10;
    r = r + (31 - r) * this.blendY;
    g = g + (31 - g) * this.blendY;
    b = b + (31 - b) * this.blendY;
    return r | g << 5 | b << 10;
  }
  setBlendY(y) {
    if (this.blendY != y) {
      this.blendY = y;
      this.resetPalettes();
    }
  }
}
GameBoyAdvancePalette.prototype.adjustColor = GameBoyAdvancePalette.prototype.adjustColorBright;
class GameBoyAdvanceOBJ {
  constructor(oam, index) {
    this.TILE_OFFSET = 65536;
    this.oam = oam;
    this.index = index;
    this.x = 0;
    this.y = 0;
    this.scalerot = 0;
    this.doublesize = false;
    this.disable = 1;
    this.mode = 0;
    this.mosaic = false;
    this.multipalette = false;
    this.shape = 0;
    this.scalerotParam = 0;
    this.hflip = 0;
    this.vflip = 0;
    this.tileBase = 0;
    this.priority = 0;
    this.palette = 0;
    this.drawScanline = this.drawScanlineNormal;
    this.pushPixel = GameBoyAdvanceSoftwareRenderer.pushPixel;
    this.cachedWidth = 8;
    this.cachedHeight = 8;
  }
  drawScanlineNormal(backing, y, yOff, start, end) {
    var video = this.oam.video;
    var x;
    var underflow;
    var offset;
    var mask = this.mode | video.target2[video.LAYER_OBJ] | this.priority << 1;
    if (this.mode == 16) {
      mask |= video.TARGET1_MASK;
    }
    if (video.blendMode == 1 && video.alphaEnabled) {
      mask |= video.target1[video.LAYER_OBJ];
    }
    var totalWidth = this.cachedWidth;
    if (this.x < video.HORIZONTAL_PIXELS) {
      if (this.x < start) {
        underflow = start - this.x;
        offset = start;
      } else {
        underflow = 0;
        offset = this.x;
      }
      if (end < this.cachedWidth + this.x) {
        totalWidth = end - this.x;
      }
    } else {
      underflow = start + 512 - this.x;
      offset = start;
      if (end < this.cachedWidth - underflow) {
        totalWidth = end;
      }
    }
    var localX;
    var localY;
    if (!this.vflip) {
      localY = y - yOff;
    } else {
      localY = this.cachedHeight - y + yOff - 1;
    }
    var localYLo = localY & 7;
    var mosaicX;
    var tileOffset;
    var paletteShift = this.multipalette ? 1 : 0;
    if (video.objCharacterMapping) {
      tileOffset = (localY & 504) * this.cachedWidth >> 6;
    } else {
      tileOffset = (localY & 504) << 2 - paletteShift;
    }
    if (this.mosaic) {
      mosaicX = video.objMosaicX - 1 - (video.objMosaicX + offset - 1) % video.objMosaicX;
      offset += mosaicX;
      underflow += mosaicX;
    }
    if (!this.hflip) {
      localX = underflow;
    } else {
      localX = this.cachedWidth - underflow - 1;
    }
    var tileRow = video.accessTile(this.TILE_OFFSET + (x & 4) * paletteShift, this.tileBase + (tileOffset << paletteShift) + ((localX & 504) >> 3 - paletteShift), localYLo << paletteShift);
    for (x = underflow; x < totalWidth; ++x) {
      mosaicX = this.mosaic ? offset % video.objMosaicX : 0;
      if (!this.hflip) {
        localX = x - mosaicX;
      } else {
        localX = this.cachedWidth - (x - mosaicX) - 1;
      }
      if (!paletteShift) {
        if (!(x & 7) || this.mosaic && !mosaicX) {
          tileRow = video.accessTile(this.TILE_OFFSET, this.tileBase + tileOffset + (localX >> 3), localYLo);
        }
      } else {
        if (!(x & 3) || this.mosaic && !mosaicX) {
          tileRow = video.accessTile(this.TILE_OFFSET + (localX & 4), this.tileBase + (tileOffset << 1) + ((localX & 504) >> 2), localYLo << 1);
        }
      }
      this.pushPixel(video.LAYER_OBJ, this, video, tileRow, localX & 7, offset, backing, mask, false);
      offset++;
    }
  }
  drawScanlineAffine(backing, y, yOff, start, end) {
    var video = this.oam.video;
    var x;
    var underflow;
    var offset;
    var mask = this.mode | video.target2[video.LAYER_OBJ] | this.priority << 1;
    if (this.mode == 16) {
      mask |= video.TARGET1_MASK;
    }
    if (video.blendMode == 1 && video.alphaEnabled) {
      mask |= video.target1[video.LAYER_OBJ];
    }
    var localX;
    var localY;
    var yDiff = y - yOff;
    var tileOffset;
    var paletteShift = this.multipalette ? 1 : 0;
    var totalWidth = this.cachedWidth << this.doublesize;
    var totalHeight = this.cachedHeight << this.doublesize;
    var drawWidth = totalWidth;
    if (drawWidth > video.HORIZONTAL_PIXELS) {
      totalWidth = video.HORIZONTAL_PIXELS;
    }
    if (this.x < video.HORIZONTAL_PIXELS) {
      if (this.x < start) {
        underflow = start - this.x;
        offset = start;
      } else {
        underflow = 0;
        offset = this.x;
      }
      if (end < drawWidth + this.x) {
        drawWidth = end - this.x;
      }
    } else {
      underflow = start + 512 - this.x;
      offset = start;
      if (end < drawWidth - underflow) {
        drawWidth = end;
      }
    }
    for (x = underflow; x < drawWidth; ++x) {
      localX = this.scalerotOam.a * (x - (totalWidth >> 1)) + this.scalerotOam.b * (yDiff - (totalHeight >> 1)) + (this.cachedWidth >> 1);
      localY = this.scalerotOam.c * (x - (totalWidth >> 1)) + this.scalerotOam.d * (yDiff - (totalHeight >> 1)) + (this.cachedHeight >> 1);
      if (this.mosaic) {
        localX -= x % video.objMosaicX * this.scalerotOam.a + y % video.objMosaicY * this.scalerotOam.b;
        localY -= x % video.objMosaicX * this.scalerotOam.c + y % video.objMosaicY * this.scalerotOam.d;
      }
      if (localX < 0 || localX >= this.cachedWidth || localY < 0 || localY >= this.cachedHeight) {
        offset++;
        continue;
      }
      if (video.objCharacterMapping) {
        tileOffset = (localY & 504) * this.cachedWidth >> 6;
      } else {
        tileOffset = (localY & 504) << 2 - paletteShift;
      }
      var tileRow = video.accessTile(this.TILE_OFFSET + (localX & 4) * paletteShift, this.tileBase + (tileOffset << paletteShift) + ((localX & 504) >> 3 - paletteShift), (localY & 7) << paletteShift);
      this.pushPixel(video.LAYER_OBJ, this, video, tileRow, localX & 7, offset, backing, mask, false);
      offset++;
    }
  }
  recalcSize() {
    switch (this.shape) {
      case 0:
        this.cachedHeight = this.cachedWidth = 8 << this.size;
        break;
      case 1:
        switch (this.size) {
          case 0:
            this.cachedHeight = 8;
            this.cachedWidth = 16;
            break;
          case 1:
            this.cachedHeight = 8;
            this.cachedWidth = 32;
            break;
          case 2:
            this.cachedHeight = 16;
            this.cachedWidth = 32;
            break;
          case 3:
            this.cachedHeight = 32;
            this.cachedWidth = 64;
            break;
        }
        break;
      case 2:
        switch (this.size) {
          case 0:
            this.cachedHeight = 16;
            this.cachedWidth = 8;
            break;
          case 1:
            this.cachedHeight = 32;
            this.cachedWidth = 8;
            break;
          case 2:
            this.cachedHeight = 32;
            this.cachedWidth = 16;
            break;
          case 3:
            this.cachedHeight = 64;
            this.cachedWidth = 32;
            break;
        }
        break;
      default:
    }
  }
}
class GameBoyAdvanceOBJLayer {
  constructor(video, index) {
    this.video = video;
    this.bg = false;
    this.index = video.LAYER_OBJ;
    this.priority = index;
    this.enabled = false;
    this.objwin = 0;
  }
  drawScanline(backing, layer, start, end) {
    var y = this.video.vcount;
    var wrappedY;
    var mosaicY;
    var obj;
    if (start >= end) {
      return;
    }
    var objs = this.video.oam.objs;
    for (var i = 0; i < objs.length; ++i) {
      obj = objs[i];
      if (obj.disable) {
        continue;
      }
      if ((obj.mode & this.video.OBJWIN_MASK) != this.objwin) {
        continue;
      }
      if (!(obj.mode & this.video.OBJWIN_MASK) && this.priority != obj.priority) {
        continue;
      }
      if (obj.y < this.video.VERTICAL_PIXELS) {
        wrappedY = obj.y;
      } else {
        wrappedY = obj.y - 256;
      }
      var totalHeight;
      if (!obj.scalerot) {
        totalHeight = obj.cachedHeight;
      } else {
        totalHeight = obj.cachedHeight << obj.doublesize;
      }
      if (!obj.mosaic) {
        mosaicY = y;
      } else {
        mosaicY = y - y % this.video.objMosaicY;
      }
      if (wrappedY <= y && wrappedY + totalHeight > y) {
        obj.drawScanline(backing, mosaicY, wrappedY, start, end);
      }
    }
  }
  objComparator(a, b) {
    return a.index - b.index;
  }
}
;
class GameBoyAdvanceSoftwareRenderer {
  constructor() {
    this.LAYER_BG0 = 0;
    this.LAYER_BG1 = 1;
    this.LAYER_BG2 = 2;
    this.LAYER_BG3 = 3;
    this.LAYER_OBJ = 4;
    this.LAYER_BACKDROP = 5;
    this.HORIZONTAL_PIXELS = 240;
    this.VERTICAL_PIXELS = 160;
    this.LAYER_MASK = 6;
    this.BACKGROUND_MASK = 1;
    this.TARGET2_MASK = 8;
    this.TARGET1_MASK = 16;
    this.OBJWIN_MASK = 32;
    this.WRITTEN_MASK = 128;
    this.PRIORITY_MASK = this.LAYER_MASK | this.BACKGROUND_MASK;
    this.drawBackdrop = new (function(video) {
      this.bg = true;
      this.priority = -1;
      this.index = video.LAYER_BACKDROP;
      this.enabled = true;
      this.drawScanline = function(backing, layer, start, end) {
        for (var x = start; x < end; ++x) {
          if (!(backing.stencil[x] & video.WRITTEN_MASK)) {
            backing.color[x] = video.palette.accessColor(this.index, 0);
            backing.stencil[x] = video.WRITTEN_MASK;
          } else if (backing.stencil[x] & video.TARGET1_MASK) {
            backing.color[x] = video.palette.mix(video.blendB, video.palette.accessColor(this.index, 0), video.blendA, backing.color[x]);
            backing.stencil[x] = video.WRITTEN_MASK;
          }
        }
      };
    })(this);
  }
  clear(mmu) {
    this.palette = new GameBoyAdvancePalette();
    this.vram = new GameBoyAdvanceVRAM(mmu.SIZE_VRAM);
    this.oam = new GameBoyAdvanceOAM(mmu.SIZE_OAM);
    this.oam.video = this;
    this.objLayers = [
      new GameBoyAdvanceOBJLayer(this, 0),
      new GameBoyAdvanceOBJLayer(this, 1),
      new GameBoyAdvanceOBJLayer(this, 2),
      new GameBoyAdvanceOBJLayer(this, 3)
    ];
    this.objwinLayer = new GameBoyAdvanceOBJLayer(this, 4);
    this.objwinLayer.objwin = this.OBJWIN_MASK;
    this.backgroundMode = 0;
    this.displayFrameSelect = 0;
    this.hblankIntervalFree = 0;
    this.objCharacterMapping = 0;
    this.forcedBlank = 1;
    this.win0 = 0;
    this.win1 = 0;
    this.objwin = 0;
    this.vcount = -1;
    this.win0Left = 0;
    this.win0Right = 240;
    this.win1Left = 0;
    this.win1Right = 240;
    this.win0Top = 0;
    this.win0Bottom = 160;
    this.win1Top = 0;
    this.win1Bottom = 160;
    this.windows = new Array();
    for (var i = 0; i < 4; ++i) {
      this.windows.push({
        enabled: [false, false, false, false, false, true],
        special: 0
      });
    }
    ;
    this.target1 = new Array(5);
    this.target2 = new Array(5);
    this.blendMode = 0;
    this.blendA = 0;
    this.blendB = 0;
    this.blendY = 0;
    this.bgMosaicX = 1;
    this.bgMosaicY = 1;
    this.objMosaicX = 1;
    this.objMosaicY = 1;
    this.lastHblank = 0;
    this.nextHblank = this.HDRAW_LENGTH;
    this.nextEvent = this.nextHblank;
    this.nextHblankIRQ = 0;
    this.nextVblankIRQ = 0;
    this.nextVcounterIRQ = 0;
    this.bg = new Array();
    for (var i = 0; i < 4; ++i) {
      this.bg.push({
        bg: true,
        index: i,
        enabled: false,
        video: this,
        vram: this.vram,
        priority: 0,
        charBase: 0,
        mosaic: false,
        multipalette: false,
        screenBase: 0,
        overflow: 0,
        size: 0,
        x: 0,
        y: 0,
        refx: 0,
        refy: 0,
        dx: 1,
        dmx: 0,
        dy: 0,
        dmy: 1,
        sx: 0,
        sy: 0,
        pushPixel: GameBoyAdvanceSoftwareRenderer.pushPixel,
        drawScanline: this.drawScanlineBGMode0
      });
    }
    this.bgModes = [
      this.drawScanlineBGMode0,
      this.drawScanlineBGMode2,
      // Modes 1 and 2 are identical for layers 2 and 3
      this.drawScanlineBGMode2,
      this.drawScanlineBGMode3,
      this.drawScanlineBGMode4,
      this.drawScanlineBGMode5
    ];
    this.drawLayers = [
      this.bg[0],
      this.bg[1],
      this.bg[2],
      this.bg[3],
      this.objLayers[0],
      this.objLayers[1],
      this.objLayers[2],
      this.objLayers[3],
      this.objwinLayer,
      this.drawBackdrop
    ];
    this.objwinActive = false;
    this.alphaEnabled = false;
    this.scanline = {
      color: new Uint16Array(this.HORIZONTAL_PIXELS),
      // Stencil format:
      // Bits 0-1: Layer
      // Bit 2: Is background
      // Bit 3: Is Target 2
      // Bit 4: Is Target 1
      // Bit 5: Is OBJ Window
      // Bit 6: Reserved
      // Bit 7: Has been written
      stencil: new Uint8Array(this.HORIZONTAL_PIXELS)
    };
    this.sharedColor = [0, 0, 0];
    this.sharedMap = {
      tile: 0,
      hflip: false,
      vflip: false,
      palette: 0
    };
  }
  clearSubsets(mmu, regions) {
    if (regions & 4) {
      this.palette.overwrite(new Uint16Array(mmu.SIZE_PALETTE >> 1));
    }
    if (regions & 8) {
      this.vram.insert(0, new Uint16Array(mmu.SIZE_VRAM >> 1));
    }
    if (regions & 16) {
      this.oam.overwrite(new Uint16Array(mmu.SIZE_OAM >> 1));
      this.oam.video = this;
    }
  }
  freeze() {
  }
  defrost(frost) {
  }
  setBacking(backing) {
    this.pixelData = backing;
    for (var offset = 0; offset < this.HORIZONTAL_PIXELS * this.VERTICAL_PIXELS * 4; ) {
      this.pixelData.data[offset++] = 255;
      this.pixelData.data[offset++] = 255;
      this.pixelData.data[offset++] = 255;
      this.pixelData.data[offset++] = 255;
    }
  }
  writeDisplayControl(value) {
    this.backgroundMode = value & 7;
    this.displayFrameSelect = value & 16;
    this.hblankIntervalFree = value & 32;
    this.objCharacterMapping = value & 64;
    this.forcedBlank = value & 128;
    this.bg[0].enabled = value & 256;
    this.bg[1].enabled = value & 512;
    this.bg[2].enabled = value & 1024;
    this.bg[3].enabled = value & 2048;
    this.objLayers[0].enabled = value & 4096;
    this.objLayers[1].enabled = value & 4096;
    this.objLayers[2].enabled = value & 4096;
    this.objLayers[3].enabled = value & 4096;
    this.win0 = value & 8192;
    this.win1 = value & 16384;
    this.objwin = value & 32768;
    this.objwinLayer.enabled = value & 4096 && value & 32768;
    this.bg[2].multipalette &= ~1;
    this.bg[3].multipalette &= ~1;
    if (this.backgroundMode > 0) {
      this.bg[2].multipalette |= 1;
    }
    if (this.backgroundMode == 2) {
      this.bg[3].multipalette |= 1;
    }
    this.resetLayers();
  }
  writeBackgroundControl(bg, value) {
    var bgData = this.bg[bg];
    bgData.priority = value & 3;
    bgData.charBase = (value & 12) << 12;
    bgData.mosaic = value & 64;
    bgData.multipalette &= ~128;
    if (bg < 2 || this.backgroundMode == 0) {
      bgData.multipalette |= value & 128;
    }
    bgData.screenBase = (value & 7936) << 3;
    bgData.overflow = value & 8192;
    bgData.size = (value & 49152) >> 14;
    this.drawLayers.sort(this.layerComparator);
  }
  writeBackgroundHOffset(bg, value) {
    this.bg[bg].x = value & 511;
  }
  writeBackgroundVOffset(bg, value) {
    this.bg[bg].y = value & 511;
  }
  writeBackgroundRefX(bg, value) {
    this.bg[bg].refx = (value << 4) / 4096;
    this.bg[bg].sx = this.bg[bg].refx;
  }
  writeBackgroundRefY(bg, value) {
    this.bg[bg].refy = (value << 4) / 4096;
    this.bg[bg].sy = this.bg[bg].refy;
  }
  writeBackgroundParamA(bg, value) {
    this.bg[bg].dx = (value << 16) / 16777216;
  }
  writeBackgroundParamB(bg, value) {
    this.bg[bg].dmx = (value << 16) / 16777216;
  }
  writeBackgroundParamC(bg, value) {
    this.bg[bg].dy = (value << 16) / 16777216;
  }
  writeBackgroundParamD(bg, value) {
    this.bg[bg].dmy = (value << 16) / 16777216;
  }
  writeWin0H(value) {
    this.win0Left = (value & 65280) >> 8;
    this.win0Right = Math.min(this.HORIZONTAL_PIXELS, value & 255);
    if (this.win0Left > this.win0Right) {
      this.win0Right = this.HORIZONTAL_PIXELS;
    }
  }
  writeWin1H(value) {
    this.win1Left = (value & 65280) >> 8;
    this.win1Right = Math.min(this.HORIZONTAL_PIXELS, value & 255);
    if (this.win1Left > this.win1Right) {
      this.win1Right = this.HORIZONTAL_PIXELS;
    }
  }
  writeWin0V(value) {
    this.win0Top = (value & 65280) >> 8;
    this.win0Bottom = Math.min(this.VERTICAL_PIXELS, value & 255);
    if (this.win0Top > this.win0Bottom) {
      this.win0Bottom = this.VERTICAL_PIXELS;
    }
  }
  writeWin1V(value) {
    this.win1Top = (value & 65280) >> 8;
    this.win1Bottom = Math.min(this.VERTICAL_PIXELS, value & 255);
    if (this.win1Top > this.win1Bottom) {
      this.win1Bottom = this.VERTICAL_PIXELS;
    }
  }
  writeWindow(index, value) {
    var window = this.windows[index];
    window.enabled[0] = value & 1;
    window.enabled[1] = value & 2;
    window.enabled[2] = value & 4;
    window.enabled[3] = value & 8;
    window.enabled[4] = value & 16;
    window.special = value & 32;
  }
  writeWinIn(value) {
    this.writeWindow(0, value);
    this.writeWindow(1, value >> 8);
  }
  writeWinOut(value) {
    this.writeWindow(2, value);
    this.writeWindow(3, value >> 8);
  }
  writeBlendControl(value) {
    this.target1[0] = !!(value & 1) * this.TARGET1_MASK;
    this.target1[1] = !!(value & 2) * this.TARGET1_MASK;
    this.target1[2] = !!(value & 4) * this.TARGET1_MASK;
    this.target1[3] = !!(value & 8) * this.TARGET1_MASK;
    this.target1[4] = !!(value & 16) * this.TARGET1_MASK;
    this.target1[5] = !!(value & 32) * this.TARGET1_MASK;
    this.target2[0] = !!(value & 256) * this.TARGET2_MASK;
    this.target2[1] = !!(value & 512) * this.TARGET2_MASK;
    this.target2[2] = !!(value & 1024) * this.TARGET2_MASK;
    this.target2[3] = !!(value & 2048) * this.TARGET2_MASK;
    this.target2[4] = !!(value & 4096) * this.TARGET2_MASK;
    this.target2[5] = !!(value & 8192) * this.TARGET2_MASK;
    this.blendMode = (value & 192) >> 6;
    switch (this.blendMode) {
      case 1:
      // Alpha
      // Fall through
      case 0:
        this.palette.makeNormalPalettes();
        break;
      case 2:
        this.palette.makeBrightPalettes(value & 63);
        break;
      case 3:
        this.palette.makeDarkPalettes(value & 63);
        break;
    }
  }
  setBlendEnabled(layer, enabled, override) {
    this.alphaEnabled = enabled && override == 1;
    if (enabled) {
      switch (override) {
        case 1:
        // Alpha
        // Fall through
        case 0:
          this.palette.makeNormalPalette(layer);
          break;
        case 2:
        // Brighter
        case 3:
          this.palette.makeSpecialPalette(layer);
          break;
      }
    } else {
      this.palette.makeNormalPalette(layer);
    }
  }
  writeBlendAlpha(value) {
    this.blendA = (value & 31) / 16;
    if (this.blendA > 1) {
      this.blendA = 1;
    }
    this.blendB = ((value & 7936) >> 8) / 16;
    if (this.blendB > 1) {
      this.blendB = 1;
    }
  }
  writeBlendY(value) {
    this.blendY = value;
    this.palette.setBlendY(value >= 16 ? 1 : value / 16);
  }
  writeMosaic(value) {
    this.bgMosaicX = (value & 15) + 1;
    this.bgMosaicY = (value >> 4 & 15) + 1;
    this.objMosaicX = (value >> 8 & 15) + 1;
    this.objMosaicY = (value >> 12 & 15) + 1;
  }
  resetLayers() {
    if (this.backgroundMode > 1) {
      this.bg[0].enabled = false;
      this.bg[1].enabled = false;
    }
    if (this.bg[2].enabled) {
      this.bg[2].drawScanline = this.bgModes[this.backgroundMode];
    }
    if (this.backgroundMode == 0 || this.backgroundMode == 2) {
      if (this.bg[3].enabled) {
        this.bg[3].drawScanline = this.bgModes[this.backgroundMode];
      }
    } else {
      this.bg[3].enabled = false;
    }
    this.drawLayers.sort(this.layerComparator);
  }
  layerComparator(a, b) {
    var diff = b.priority - a.priority;
    if (!diff) {
      if (a.bg && !b.bg) {
        return -1;
      } else if (!a.bg && b.bg) {
        return 1;
      }
      return b.index - a.index;
    }
    return diff;
  }
  accessMapMode0(base, size, x, yBase, out) {
    var offset = base + (x >> 2 & 62) + yBase;
    if (size & 1) {
      offset += (x & 256) << 3;
    }
    var mem = this.vram.loadU16(offset);
    out.tile = mem & 1023;
    out.hflip = mem & 1024;
    out.vflip = mem & 2048;
    out.palette = (mem & 61440) >> 8;
  }
  accessMapMode1(base, size, x, yBase, out) {
    var offset = base + (x >> 3) + yBase;
    out.tile = this.vram.loadU8(offset);
  }
  accessTile(base, tile, y) {
    var offset = base + (tile << 5);
    offset |= y << 2;
    return this.vram.load32(offset);
  }
  static pushPixel(layer, map, video, row, x, offset, backing, mask, raw) {
    var index;
    if (!raw) {
      if (this.multipalette) {
        index = row >> (x << 3) & 255;
      } else {
        index = row >> (x << 2) & 15;
      }
      if (!index) {
        return;
      } else if (!this.multipalette) {
        index |= map.palette;
      }
    }
    var stencil = video.WRITTEN_MASK;
    var oldStencil = backing.stencil[offset];
    var blend = video.blendMode;
    if (video.objwinActive) {
      if (oldStencil & video.OBJWIN_MASK) {
        if (video.windows[3].enabled[layer]) {
          video.setBlendEnabled(layer, video.windows[3].special && video.target1[layer], blend);
          if (video.windows[3].special && video.alphaEnabled) {
            mask |= video.target1[layer];
          }
          stencil |= video.OBJWIN_MASK;
        } else {
          return;
        }
      } else if (video.windows[2].enabled[layer]) {
        video.setBlendEnabled(layer, video.windows[2].special && video.target1[layer], blend);
        if (video.windows[2].special && video.alphaEnabled) {
          mask |= video.target1[layer];
        }
      } else {
        return;
      }
    }
    if (mask & video.TARGET1_MASK && oldStencil & video.TARGET2_MASK) {
      video.setBlendEnabled(layer, true, 1);
    }
    var pixel = raw ? row : video.palette.accessColor(layer, index);
    if (mask & video.TARGET1_MASK) {
      video.setBlendEnabled(layer, !!blend, blend);
    }
    var highPriority = (mask & video.PRIORITY_MASK) < (oldStencil & video.PRIORITY_MASK);
    if ((mask & video.PRIORITY_MASK) == (oldStencil & video.PRIORITY_MASK)) {
      highPriority = mask & video.BACKGROUND_MASK;
    }
    if (!(oldStencil & video.WRITTEN_MASK)) {
      stencil |= mask;
    } else if (highPriority) {
      if (mask & video.TARGET1_MASK && oldStencil & video.TARGET2_MASK) {
        pixel = video.palette.mix(video.blendA, pixel, video.blendB, backing.color[offset]);
      }
      stencil |= mask & ~video.TARGET1_MASK;
    } else if ((mask & video.PRIORITY_MASK) > (oldStencil & video.PRIORITY_MASK)) {
      stencil = oldStencil & ~(video.TARGET1_MASK | video.TARGET2_MASK);
      if (mask & video.TARGET2_MASK && oldStencil & video.TARGET1_MASK) {
        pixel = video.palette.mix(video.blendB, pixel, video.blendA, backing.color[offset]);
      } else {
        return;
      }
    } else {
      return;
    }
    if (mask & video.OBJWIN_MASK) {
      backing.stencil[offset] |= video.OBJWIN_MASK;
      return;
    }
    backing.color[offset] = pixel;
    backing.stencil[offset] = stencil;
  }
  identity(x) {
    return x;
  }
  drawScanlineBlank(backing) {
    for (var x = 0; x < this.HORIZONTAL_PIXELS; ++x) {
      backing.color[x] = 65535;
      backing.stencil[x] = 0;
    }
  }
  prepareScanline(backing) {
    for (var x = 0; x < this.HORIZONTAL_PIXELS; ++x) {
      backing.stencil[x] = this.target2[this.LAYER_BACKDROP];
    }
  }
  drawScanlineBGMode0(backing, bg, start, end) {
    var video = this.video;
    var x;
    var y = video.vcount;
    var offset = start;
    var xOff = bg.x;
    var yOff = bg.y;
    var localX;
    var localXLo;
    var localY = y + yOff;
    if (this.mosaic) {
      localY -= y % video.bgMosaicY;
    }
    var localYLo = localY & 7;
    var mosaicX;
    var screenBase = bg.screenBase;
    var charBase = bg.charBase;
    var size = bg.size;
    var index = bg.index;
    var map = video.sharedMap;
    var paletteShift = bg.multipalette ? 1 : 0;
    var mask = video.target2[index] | bg.priority << 1 | video.BACKGROUND_MASK;
    if (video.blendMode == 1 && video.alphaEnabled) {
      mask |= video.target1[index];
    }
    var yBase = localY << 3 & 1984;
    if (size == 2) {
      yBase += localY << 3 & 2048;
    } else if (size == 3) {
      yBase += localY << 4 & 4096;
    }
    var xMask;
    if (size & 1) {
      xMask = 511;
    } else {
      xMask = 255;
    }
    video.accessMapMode0(screenBase, size, start + xOff & xMask, yBase, map);
    var tileRow = video.accessTile(charBase, map.tile << paletteShift, (!map.vflip ? localYLo : 7 - localYLo) << paletteShift);
    for (x = start; x < end; ++x) {
      localX = x + xOff & xMask;
      mosaicX = this.mosaic ? offset % video.bgMosaicX : 0;
      localX -= mosaicX;
      localXLo = localX & 7;
      if (!paletteShift) {
        if (!localXLo || this.mosaic && !mosaicX) {
          video.accessMapMode0(screenBase, size, localX, yBase, map);
          tileRow = video.accessTile(charBase, map.tile, !map.vflip ? localYLo : 7 - localYLo);
          if (!tileRow && !localXLo) {
            x += 7;
            offset += 8;
            continue;
          }
        }
      } else {
        if (!localXLo || this.mosaic && !mosaicX) {
          video.accessMapMode0(screenBase, size, localX, yBase, map);
        }
        if (!(localXLo & 3) || this.mosaic && !mosaicX) {
          tileRow = video.accessTile(charBase + (!!(localX & 4) == !map.hflip ? 4 : 0), map.tile << 1, (!map.vflip ? localYLo : 7 - localYLo) << 1);
          if (!tileRow && !(localXLo & 3)) {
            x += 3;
            offset += 4;
            continue;
          }
        }
      }
      if (map.hflip) {
        localXLo = 7 - localXLo;
      }
      bg.pushPixel(index, map, video, tileRow, localXLo, offset, backing, mask, false);
      offset++;
    }
  }
  drawScanlineBGMode2(backing, bg, start, end) {
    var video = this.video;
    var x;
    var y = video.vcount;
    var offset = start;
    var localX;
    var localY;
    var screenBase = bg.screenBase;
    var charBase = bg.charBase;
    var size = bg.size;
    var sizeAdjusted = 128 << size;
    var index = bg.index;
    var map = video.sharedMap;
    var color;
    var mask = video.target2[index] | bg.priority << 1 | video.BACKGROUND_MASK;
    if (video.blendMode == 1 && video.alphaEnabled) {
      mask |= video.target1[index];
    }
    var yBase;
    for (x = start; x < end; ++x) {
      localX = bg.dx * x + bg.sx;
      localY = bg.dy * x + bg.sy;
      if (this.mosaic) {
        localX -= x % video.bgMosaicX * bg.dx + y % video.bgMosaicY * bg.dmx;
        localY -= x % video.bgMosaicX * bg.dy + y % video.bgMosaicY * bg.dmy;
      }
      if (bg.overflow) {
        localX &= sizeAdjusted - 1;
        if (localX < 0) {
          localX += sizeAdjusted;
        }
        localY &= sizeAdjusted - 1;
        if (localY < 0) {
          localY += sizeAdjusted;
        }
      } else if (localX < 0 || localY < 0 || localX >= sizeAdjusted || localY >= sizeAdjusted) {
        offset++;
        continue;
      }
      yBase = (localY << 1 & 2032) << size;
      video.accessMapMode1(screenBase, size, localX, yBase, map);
      color = this.vram.loadU8(charBase + (map.tile << 6) + ((localY & 7) << 3) + (localX & 7));
      bg.pushPixel(index, map, video, color, 0, offset, backing, mask, false);
      offset++;
    }
  }
  drawScanlineBGMode3(backing, bg, start, end) {
    var video = this.video;
    var x;
    var y = video.vcount;
    var offset = start;
    var localX;
    var localY;
    var index = bg.index;
    var map = video.sharedMap;
    var color;
    var mask = video.target2[index] | bg.priority << 1 | video.BACKGROUND_MASK;
    if (video.blendMode == 1 && video.alphaEnabled) {
      mask |= video.target1[index];
    }
    var yBase;
    for (x = start; x < end; ++x) {
      localX = bg.dx * x + bg.sx;
      localY = bg.dy * x + bg.sy;
      if (this.mosaic) {
        localX -= x % video.bgMosaicX * bg.dx + y % video.bgMosaicY * bg.dmx;
        localY -= x % video.bgMosaicX * bg.dy + y % video.bgMosaicY * bg.dmy;
      }
      if (localX < 0 || localY < 0 || localX >= video.HORIZONTAL_PIXELS || localY >= video.VERTICAL_PIXELS) {
        offset++;
        continue;
      }
      color = this.vram.loadU16(localY * video.HORIZONTAL_PIXELS + localX << 1);
      bg.pushPixel(index, map, video, color, 0, offset, backing, mask, true);
      offset++;
    }
  }
  drawScanlineBGMode4(backing, bg, start, end) {
    var video = this.video;
    var x;
    var y = video.vcount;
    var offset = start;
    var localX;
    var localY;
    var charBase = 0;
    if (video.displayFrameSelect) {
      charBase += 40960;
    }
    var size = bg.size;
    var index = bg.index;
    var map = video.sharedMap;
    var color;
    var mask = video.target2[index] | bg.priority << 1 | video.BACKGROUND_MASK;
    if (video.blendMode == 1 && video.alphaEnabled) {
      mask |= video.target1[index];
    }
    var yBase;
    for (x = start; x < end; ++x) {
      localX = bg.dx * x + bg.sx;
      localY = 0 | bg.dy * x + bg.sy;
      if (this.mosaic) {
        localX -= x % video.bgMosaicX * bg.dx + y % video.bgMosaicY * bg.dmx;
        localY -= x % video.bgMosaicX * bg.dy + y % video.bgMosaicY * bg.dmy;
      }
      yBase = localY << 2 & 2016;
      if (localX < 0 || localY < 0 || localX >= video.HORIZONTAL_PIXELS || localY >= video.VERTICAL_PIXELS) {
        offset++;
        continue;
      }
      color = this.vram.loadU8(charBase + localY * video.HORIZONTAL_PIXELS + localX);
      bg.pushPixel(index, map, video, color, 0, offset, backing, mask, false);
      offset++;
    }
  }
  drawScanlineBGMode5(backing, bg, start, end) {
    var video = this.video;
    var x;
    var y = video.vcount;
    var offset = start;
    var localX;
    var localY;
    var charBase = 0;
    if (video.displayFrameSelect) {
      charBase += 40960;
    }
    var index = bg.index;
    var map = video.sharedMap;
    var color;
    var mask = video.target2[index] | bg.priority << 1 | video.BACKGROUND_MASK;
    if (video.blendMode == 1 && video.alphaEnabled) {
      mask |= video.target1[index];
    }
    var yBase;
    for (x = start; x < end; ++x) {
      localX = bg.dx * x + bg.sx;
      localY = bg.dy * x + bg.sy;
      if (this.mosaic) {
        localX -= x % video.bgMosaicX * bg.dx + y % video.bgMosaicY * bg.dmx;
        localY -= x % video.bgMosaicX * bg.dy + y % video.bgMosaicY * bg.dmy;
      }
      if (localX < 0 || localY < 0 || localX >= 160 || localY >= 128) {
        offset++;
        continue;
      }
      color = this.vram.loadU16(charBase + (localY * 160 + localX) << 1);
      bg.pushPixel(index, map, video, color, 0, offset, backing, mask, true);
      offset++;
    }
  }
  drawScanline(y) {
    var backing = this.scanline;
    if (this.forcedBlank) {
      this.drawScanlineBlank(backing);
      return;
    }
    this.prepareScanline(backing);
    var layer;
    var firstStart;
    var firstEnd;
    var lastStart;
    var lastEnd;
    this.vcount = y;
    for (var i = 0; i < this.drawLayers.length; ++i) {
      layer = this.drawLayers[i];
      if (!layer.enabled) {
        continue;
      }
      this.objwinActive = false;
      if (!(this.win0 || this.win1 || this.objwin)) {
        this.setBlendEnabled(layer.index, this.target1[layer.index], this.blendMode);
        layer.drawScanline(backing, layer, 0, this.HORIZONTAL_PIXELS);
      } else {
        firstStart = 0;
        firstEnd = this.HORIZONTAL_PIXELS;
        lastStart = 0;
        lastEnd = this.HORIZONTAL_PIXELS;
        if (this.win0 && y >= this.win0Top && y < this.win0Bottom) {
          if (this.windows[0].enabled[layer.index]) {
            this.setBlendEnabled(layer.index, this.windows[0].special && this.target1[layer.index], this.blendMode);
            layer.drawScanline(backing, layer, this.win0Left, this.win0Right);
          }
          firstStart = Math.max(firstStart, this.win0Left);
          firstEnd = Math.min(firstEnd, this.win0Left);
          lastStart = Math.max(lastStart, this.win0Right);
          lastEnd = Math.min(lastEnd, this.win0Right);
        }
        if (this.win1 && y >= this.win1Top && y < this.win1Bottom) {
          if (this.windows[1].enabled[layer.index]) {
            this.setBlendEnabled(layer.index, this.windows[1].special && this.target1[layer.index], this.blendMode);
            if (!this.windows[0].enabled[layer.index] && (this.win1Left < firstStart || this.win1Right < lastStart)) {
              layer.drawScanline(backing, layer, this.win1Left, firstStart);
              layer.drawScanline(backing, layer, lastEnd, this.win1Right);
            } else {
              layer.drawScanline(backing, layer, this.win1Left, this.win1Right);
            }
          }
          firstStart = Math.max(firstStart, this.win1Left);
          firstEnd = Math.min(firstEnd, this.win1Left);
          lastStart = Math.max(lastStart, this.win1Right);
          lastEnd = Math.min(lastEnd, this.win1Right);
        }
        if (this.windows[2].enabled[layer.index] || this.objwin && this.windows[3].enabled[layer.index]) {
          this.objwinActive = this.objwin;
          this.setBlendEnabled(layer.index, this.windows[2].special && this.target1[layer.index], this.blendMode);
          if (firstEnd > lastStart) {
            layer.drawScanline(backing, layer, 0, this.HORIZONTAL_PIXELS);
          } else {
            if (firstEnd) {
              layer.drawScanline(backing, layer, 0, firstEnd);
            }
            if (lastStart < this.HORIZONTAL_PIXELS) {
              layer.drawScanline(backing, layer, lastStart, this.HORIZONTAL_PIXELS);
            }
            if (lastEnd < firstStart) {
              layer.drawScanline(backing, layer, lastEnd, firstStart);
            }
          }
        }
        this.setBlendEnabled(this.LAYER_BACKDROP, this.target1[this.LAYER_BACKDROP] && this.windows[2].special, this.blendMode);
      }
      if (layer.bg) {
        layer.sx += layer.dmx;
        layer.sy += layer.dmy;
      }
    }
    this.finishScanline(backing);
  }
  finishScanline(backing) {
    var color;
    var bd = this.palette.accessColor(this.LAYER_BACKDROP, 0);
    var xx = this.vcount * this.HORIZONTAL_PIXELS * 4;
    var isTarget2 = this.target2[this.LAYER_BACKDROP];
    for (var x = 0; x < this.HORIZONTAL_PIXELS; ++x) {
      if (backing.stencil[x] & this.WRITTEN_MASK) {
        color = backing.color[x];
        if (isTarget2 && backing.stencil[x] & this.TARGET1_MASK) {
          color = this.palette.mix(this.blendA, color, this.blendB, bd);
        }
        this.palette.convert16To32(color, this.sharedColor);
      } else {
        this.palette.convert16To32(bd, this.sharedColor);
      }
      this.pixelData.data[xx++] = this.sharedColor[0];
      this.pixelData.data[xx++] = this.sharedColor[1];
      this.pixelData.data[xx++] = this.sharedColor[2];
      xx++;
    }
  }
  startDraw() {
  }
  finishDraw(caller) {
    this.bg[2].sx = this.bg[2].refx;
    this.bg[2].sy = this.bg[2].refy;
    this.bg[3].sx = this.bg[3].refx;
    this.bg[3].sy = this.bg[3].refy;
    caller.finishDraw(this.pixelData);
  }
}
