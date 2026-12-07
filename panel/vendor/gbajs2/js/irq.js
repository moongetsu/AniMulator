class GameBoyAdvanceInterruptHandler {
  constructor() {
    this.FREQUENCY = 16777216;
    this.cpu = null;
    this.enable = false;
    this.IRQ_VBLANK = 0;
    this.IRQ_HBLANK = 1;
    this.IRQ_VCOUNTER = 2;
    this.IRQ_TIMER0 = 3;
    this.IRQ_TIMER1 = 4;
    this.IRQ_TIMER2 = 5;
    this.IRQ_TIMER3 = 6;
    this.IRQ_SIO = 7;
    this.IRQ_DMA0 = 8;
    this.IRQ_DMA1 = 9;
    this.IRQ_DMA2 = 10;
    this.IRQ_DMA3 = 11;
    this.IRQ_KEYPAD = 12;
    this.IRQ_GAMEPAK = 13;
    this.MASK_VBLANK = 1;
    this.MASK_HBLANK = 2;
    this.MASK_VCOUNTER = 4;
    this.MASK_TIMER0 = 8;
    this.MASK_TIMER1 = 16;
    this.MASK_TIMER2 = 32;
    this.MASK_TIMER3 = 64;
    this.MASK_SIO = 128;
    this.MASK_DMA0 = 256;
    this.MASK_DMA1 = 512;
    this.MASK_DMA2 = 1024;
    this.MASK_DMA3 = 2048;
    this.MASK_KEYPAD = 4096;
    this.MASK_GAMEPAK = 8192;
  }
  clear() {
    this.enable = false;
    this.enabledIRQs = 0;
    this.interruptFlags = 0;
    this.dma = new Array();
    for (var i = 0; i < 4; ++i) {
      this.dma.push({
        source: 0,
        dest: 0,
        count: 0,
        nextSource: 0,
        nextDest: 0,
        nextCount: 0,
        srcControl: 0,
        dstControl: 0,
        repeat: false,
        width: 0,
        drq: false,
        timing: 0,
        doIrq: false,
        enable: false,
        nextIRQ: 0
      });
    }
    this.timersEnabled = 0;
    this.timers = new Array();
    for (var i = 0; i < 4; ++i) {
      this.timers.push({
        reload: 0,
        oldReload: 0,
        prescaleBits: 0,
        countUp: false,
        doIrq: false,
        enable: false,
        lastEvent: 0,
        nextEvent: 0,
        overflowInterval: 1
      });
    }
    this.nextEvent = 0;
    this.springIRQ = false;
    this.resetSP();
  }
  freeze() {
    return {
      enable: this.enable,
      enabledIRQs: this.enabledIRQs,
      interruptFlags: this.interruptFlags,
      dma: this.dma,
      timers: this.timers,
      nextEvent: this.nextEvent,
      springIRQ: this.springIRQ
    };
  }
  defrost(frost) {
    this.enable = frost.enable;
    this.enabledIRQs = frost.enabledIRQs;
    this.interruptFlags = frost.interruptFlags;
    this.dma = frost.dma;
    this.timers = frost.timers;
    this.timersEnabled = 0;
    if (this.timers[0].enable) {
      ++this.timersEnabled;
    }
    if (this.timers[1].enable) {
      ++this.timersEnabled;
    }
    if (this.timers[2].enable) {
      ++this.timersEnabled;
    }
    if (this.timers[3].enable) {
      ++this.timersEnabled;
    }
    this.nextEvent = frost.nextEvent;
    this.springIRQ = frost.springIRQ;
  }
  updateTimers() {
    if (this.nextEvent > this.cpu.cycles) {
      return;
    }
    if (this.springIRQ) {
      this.cpu.raiseIRQ();
      this.springIRQ = false;
    }
    this.video.updateTimers(this.cpu);
    this.audio.updateTimers();
    if (this.timersEnabled) {
      var timer = this.timers[0];
      if (timer.enable) {
        if (this.cpu.cycles >= timer.nextEvent) {
          timer.lastEvent = timer.nextEvent;
          timer.nextEvent += timer.overflowInterval;
          this.io.registers[this.io.TM0CNT_LO >> 1] = timer.reload;
          timer.oldReload = timer.reload;
          if (timer.doIrq) {
            this.raiseIRQ(this.IRQ_TIMER0);
          }
          if (this.audio.enabled) {
            if (this.audio.enableChannelA && !this.audio.soundTimerA && this.audio.dmaA >= 0) {
              this.audio.sampleFifoA();
            }
            if (this.audio.enableChannelB && !this.audio.soundTimerB && this.audio.dmaB >= 0) {
              this.audio.sampleFifoB();
            }
          }
          timer = this.timers[1];
          if (timer.countUp) {
            if (++this.io.registers[this.io.TM1CNT_LO >> 1] == 65536) {
              timer.nextEvent = this.cpu.cycles;
            }
          }
        }
      }
      timer = this.timers[1];
      if (timer.enable) {
        if (this.cpu.cycles >= timer.nextEvent) {
          timer.lastEvent = timer.nextEvent;
          timer.nextEvent += timer.overflowInterval;
          if (!timer.countUp || this.io.registers[this.io.TM1CNT_LO >> 1] == 65536) {
            this.io.registers[this.io.TM1CNT_LO >> 1] = timer.reload;
          }
          timer.oldReload = timer.reload;
          if (timer.doIrq) {
            this.raiseIRQ(this.IRQ_TIMER1);
          }
          if (timer.countUp) {
            timer.nextEvent = 0;
          }
          if (this.audio.enabled) {
            if (this.audio.enableChannelA && this.audio.soundTimerA && this.audio.dmaA >= 0) {
              this.audio.sampleFifoA();
            }
            if (this.audio.enableChannelB && this.audio.soundTimerB && this.audio.dmaB >= 0) {
              this.audio.sampleFifoB();
            }
          }
          timer = this.timers[2];
          if (timer.countUp) {
            if (++this.io.registers[this.io.TM2CNT_LO >> 1] == 65536) {
              timer.nextEvent = this.cpu.cycles;
            }
          }
        }
      }
      timer = this.timers[2];
      if (timer.enable) {
        if (this.cpu.cycles >= timer.nextEvent) {
          timer.lastEvent = timer.nextEvent;
          timer.nextEvent += timer.overflowInterval;
          if (!timer.countUp || this.io.registers[this.io.TM2CNT_LO >> 1] == 65536) {
            this.io.registers[this.io.TM2CNT_LO >> 1] = timer.reload;
          }
          timer.oldReload = timer.reload;
          if (timer.doIrq) {
            this.raiseIRQ(this.IRQ_TIMER2);
          }
          if (timer.countUp) {
            timer.nextEvent = 0;
          }
          timer = this.timers[3];
          if (timer.countUp) {
            if (++this.io.registers[this.io.TM3CNT_LO >> 1] == 65536) {
              timer.nextEvent = this.cpu.cycles;
            }
          }
        }
      }
      timer = this.timers[3];
      if (timer.enable) {
        if (this.cpu.cycles >= timer.nextEvent) {
          timer.lastEvent = timer.nextEvent;
          timer.nextEvent += timer.overflowInterval;
          if (!timer.countUp || this.io.registers[this.io.TM3CNT_LO >> 1] == 65536) {
            this.io.registers[this.io.TM3CNT_LO >> 1] = timer.reload;
          }
          timer.oldReload = timer.reload;
          if (timer.doIrq) {
            this.raiseIRQ(this.IRQ_TIMER3);
          }
          if (timer.countUp) {
            timer.nextEvent = 0;
          }
        }
      }
    }
    var dma = this.dma[0];
    if (dma.enable && dma.doIrq && dma.nextIRQ && this.cpu.cycles >= dma.nextIRQ) {
      dma.nextIRQ = 0;
      this.raiseIRQ(this.IRQ_DMA0);
    }
    dma = this.dma[1];
    if (dma.enable && dma.doIrq && dma.nextIRQ && this.cpu.cycles >= dma.nextIRQ) {
      dma.nextIRQ = 0;
      this.raiseIRQ(this.IRQ_DMA1);
    }
    dma = this.dma[2];
    if (dma.enable && dma.doIrq && dma.nextIRQ && this.cpu.cycles >= dma.nextIRQ) {
      dma.nextIRQ = 0;
      this.raiseIRQ(this.IRQ_DMA2);
    }
    dma = this.dma[3];
    if (dma.enable && dma.doIrq && dma.nextIRQ && this.cpu.cycles >= dma.nextIRQ) {
      dma.nextIRQ = 0;
      this.raiseIRQ(this.IRQ_DMA3);
    }
    this.pollNextEvent();
  }
  resetSP() {
    this.cpu.switchMode(this.cpu.MODE_SUPERVISOR);
    this.cpu.gprs[this.cpu.SP] = 50364384;
    this.cpu.switchMode(this.cpu.MODE_IRQ);
    this.cpu.gprs[this.cpu.SP] = 50364320;
    this.cpu.switchMode(this.cpu.MODE_SYSTEM);
    this.cpu.gprs[this.cpu.SP] = 50364160;
  }
  swi32(opcode) {
    this.swi(opcode >> 16);
  }
  swi(opcode) {
    if (this.core.mmu.bios.real) {
      this.cpu.raiseTrap();
      return;
    }
    switch (opcode) {
      case 0:
        var mem = this.core.mmu.memory[this.core.mmu.REGION_WORKING_IRAM];
        var flag = mem.loadU8(32762);
        for (var i = 32256; i < 32768; i += 4) {
          mem.store32(i, 0);
        }
        this.resetSP();
        if (!flag) {
          this.cpu.gprs[this.cpu.LR] = 134217728;
        } else {
          this.cpu.gprs[this.cpu.LR] = 33554432;
        }
        this.cpu.switchExecMode(this.cpu.MODE_ARM);
        this.cpu.instruction.writesPC = true;
        this.cpu.gprs[this.cpu.PC] = this.cpu.gprs[this.cpu.LR];
        break;
      case 1:
        var regions = this.cpu.gprs[0];
        if (regions & 1) {
          this.core.mmu.memory[this.core.mmu.REGION_WORKING_RAM] = new MemoryBlock(this.core.mmu.SIZE_WORKING_RAM, 9);
        }
        if (regions & 2) {
          for (var i = 0; i < this.core.mmu.SIZE_WORKING_IRAM - 512; i += 4) {
            this.core.mmu.memory[this.core.mmu.REGION_WORKING_IRAM].store32(i, 0);
          }
        }
        if (regions & 28) {
          this.video.renderPath.clearSubsets(this.core.mmu, regions);
        }
        if (regions & 224) {
          this.core.STUB("Unimplemented RegisterRamReset");
        }
        break;
      case 2:
        this.halt();
        break;
      case 5:
        this.cpu.gprs[0] = 1;
        this.cpu.gprs[1] = 1;
      // Fall through:
      case 4:
        if (!this.enable) {
          this.io.store16(this.io.IME, 1);
        }
        if (!this.cpu.gprs[0] && this.interruptFlags & this.cpu.gprs[1]) {
          return;
        }
        this.dismissIRQs(4294967295);
        this.cpu.raiseTrap();
        break;
      case 6:
        var result = (this.cpu.gprs[0] | 0) / (this.cpu.gprs[1] | 0);
        var mod = (this.cpu.gprs[0] | 0) % (this.cpu.gprs[1] | 0);
        this.cpu.gprs[0] = result | 0;
        this.cpu.gprs[1] = mod | 0;
        this.cpu.gprs[3] = Math.abs(result | 0);
        break;
      case 7:
        var result = (this.cpu.gprs[1] | 0) / (this.cpu.gprs[0] | 0);
        var mod = (this.cpu.gprs[1] | 0) % (this.cpu.gprs[0] | 0);
        this.cpu.gprs[0] = result | 0;
        this.cpu.gprs[1] = mod | 0;
        this.cpu.gprs[3] = Math.abs(result | 0);
        break;
      case 8:
        var root = Math.sqrt(this.cpu.gprs[0]);
        this.cpu.gprs[0] = root | 0;
        break;
      case 10:
        var x = this.cpu.gprs[0] / 16384;
        var y = this.cpu.gprs[1] / 16384;
        this.cpu.gprs[0] = Math.atan2(y, x) / (2 * Math.PI) * 65536;
        break;
      case 11:
        var source = this.cpu.gprs[0];
        var dest = this.cpu.gprs[1];
        var mode = this.cpu.gprs[2];
        var count = mode & 1048575;
        var fill = mode & 16777216;
        var wordsize = mode & 67108864 ? 4 : 2;
        if (fill) {
          if (wordsize == 4) {
            source &= 4294967292;
            dest &= 4294967292;
            var word = this.cpu.mmu.load32(source);
            for (var i = 0; i < count; ++i) {
              this.cpu.mmu.store32(dest + (i << 2), word);
            }
          } else {
            source &= 4294967294;
            dest &= 4294967294;
            var word = this.cpu.mmu.load16(source);
            for (var i = 0; i < count; ++i) {
              this.cpu.mmu.store16(dest + (i << 1), word);
            }
          }
        } else {
          if (wordsize == 4) {
            source &= 4294967292;
            dest &= 4294967292;
            for (var i = 0; i < count; ++i) {
              var word = this.cpu.mmu.load32(source + (i << 2));
              this.cpu.mmu.store32(dest + (i << 2), word);
            }
          } else {
            source &= 4294967294;
            dest &= 4294967294;
            for (var i = 0; i < count; ++i) {
              var word = this.cpu.mmu.load16(source + (i << 1));
              this.cpu.mmu.store16(dest + (i << 1), word);
            }
          }
        }
        return;
      case 12:
        var source = this.cpu.gprs[0] & 4294967292;
        var dest = this.cpu.gprs[1] & 4294967292;
        var mode = this.cpu.gprs[2];
        var count = mode & 1048575;
        count = count + 7 >> 3 << 3;
        var fill = mode & 16777216;
        if (fill) {
          var word = this.cpu.mmu.load32(source);
          for (var i = 0; i < count; ++i) {
            this.cpu.mmu.store32(dest + (i << 2), word);
          }
        } else {
          for (var i = 0; i < count; ++i) {
            var word = this.cpu.mmu.load32(source + (i << 2));
            this.cpu.mmu.store32(dest + (i << 2), word);
          }
        }
        return;
      case 14:
        var i = this.cpu.gprs[2];
        var ox, oy;
        var cx, cy;
        var sx, sy;
        var theta;
        var offset = this.cpu.gprs[0];
        var destination = this.cpu.gprs[1];
        var a, b, c, d;
        var rx, ry;
        while (i--) {
          ox = this.core.mmu.load32(offset) / 256;
          oy = this.core.mmu.load32(offset + 4) / 256;
          cx = this.core.mmu.load16(offset + 8);
          cy = this.core.mmu.load16(offset + 10);
          sx = this.core.mmu.load16(offset + 12) / 256;
          sy = this.core.mmu.load16(offset + 14) / 256;
          theta = (this.core.mmu.loadU16(offset + 16) >> 8) / 128 * Math.PI;
          offset += 20;
          a = d = Math.cos(theta);
          b = c = Math.sin(theta);
          a *= sx;
          b *= -sx;
          c *= sy;
          d *= sy;
          rx = ox - (a * cx + b * cy);
          ry = oy - (c * cx + d * cy);
          this.core.mmu.store16(destination, a * 256 | 0);
          this.core.mmu.store16(destination + 2, b * 256 | 0);
          this.core.mmu.store16(destination + 4, c * 256 | 0);
          this.core.mmu.store16(destination + 6, d * 256 | 0);
          this.core.mmu.store32(destination + 8, rx * 256 | 0);
          this.core.mmu.store32(destination + 12, ry * 256 | 0);
          destination += 16;
        }
        break;
      case 15:
        var i = this.cpu.gprs[2];
        var sx, sy;
        var theta;
        var offset = this.cpu.gprs[0];
        var destination = this.cpu.gprs[1];
        var diff = this.cpu.gprs[3];
        var a, b, c, d;
        while (i--) {
          sx = this.core.mmu.load16(offset) / 256;
          sy = this.core.mmu.load16(offset + 2) / 256;
          theta = (this.core.mmu.loadU16(offset + 4) >> 8) / 128 * Math.PI;
          offset += 6;
          a = d = Math.cos(theta);
          b = c = Math.sin(theta);
          a *= sx;
          b *= -sx;
          c *= sy;
          d *= sy;
          this.core.mmu.store16(destination, a * 256 | 0);
          this.core.mmu.store16(destination + diff, b * 256 | 0);
          this.core.mmu.store16(
            destination + diff * 2,
            c * 256 | 0
          );
          this.core.mmu.store16(
            destination + diff * 3,
            d * 256 | 0
          );
          destination += diff * 4;
        }
        break;
      case 17:
        this.lz77(this.cpu.gprs[0], this.cpu.gprs[1], 1);
        break;
      case 18:
        this.lz77(this.cpu.gprs[0], this.cpu.gprs[1], 2);
        break;
      case 19:
        this.huffman(this.cpu.gprs[0], this.cpu.gprs[1]);
        break;
      case 20:
        this.rl(this.cpu.gprs[0], this.cpu.gprs[1], 1);
        break;
      case 21:
        this.rl(this.cpu.gprs[0], this.cpu.gprs[1], 2);
        break;
      case 31:
        var key = this.cpu.mmu.load32(this.cpu.gprs[0] + 4);
        this.cpu.gprs[0] = key / Math.pow(2, (180 - this.cpu.gprs[1] - this.cpu.gprs[2] / 256) / 12) >>> 0;
        break;
      default:
        throw "Unimplemented software interrupt: 0x" + opcode.toString(16);
    }
  }
  masterEnable(value) {
    this.enable = value;
    if (this.enable && this.enabledIRQs & this.interruptFlags) {
      this.cpu.raiseIRQ();
    }
  }
  setInterruptsEnabled(value) {
    this.enabledIRQs = value;
    if (this.enabledIRQs & this.MASK_SIO) {
      this.core.STUB("Serial I/O interrupts not implemented");
    }
    if (this.enabledIRQs & this.MASK_KEYPAD) {
      this.core.STUB("Keypad interrupts not implemented");
    }
    if (this.enable && this.enabledIRQs & this.interruptFlags) {
      this.cpu.raiseIRQ();
    }
  }
  pollNextEvent() {
    var nextEvent = this.video.nextEvent;
    var test;
    if (this.audio.enabled) {
      test = this.audio.nextEvent;
      if (!nextEvent || test < nextEvent) {
        nextEvent = test;
      }
    }
    if (this.timersEnabled) {
      var timer = this.timers[0];
      test = timer.nextEvent;
      if (timer.enable && test && (!nextEvent || test < nextEvent)) {
        nextEvent = test;
      }
      timer = this.timers[1];
      test = timer.nextEvent;
      if (timer.enable && test && (!nextEvent || test < nextEvent)) {
        nextEvent = test;
      }
      timer = this.timers[2];
      test = timer.nextEvent;
      if (timer.enable && test && (!nextEvent || test < nextEvent)) {
        nextEvent = test;
      }
      timer = this.timers[3];
      test = timer.nextEvent;
      if (timer.enable && test && (!nextEvent || test < nextEvent)) {
        nextEvent = test;
      }
    }
    var dma = this.dma[0];
    test = dma.nextIRQ;
    if (dma.enable && dma.doIrq && test && (!nextEvent || test < nextEvent)) {
      nextEvent = test;
    }
    dma = this.dma[1];
    test = dma.nextIRQ;
    if (dma.enable && dma.doIrq && test && (!nextEvent || test < nextEvent)) {
      nextEvent = test;
    }
    dma = this.dma[2];
    test = dma.nextIRQ;
    if (dma.enable && dma.doIrq && test && (!nextEvent || test < nextEvent)) {
      nextEvent = test;
    }
    dma = this.dma[3];
    test = dma.nextIRQ;
    if (dma.enable && dma.doIrq && test && (!nextEvent || test < nextEvent)) {
      nextEvent = test;
    }
    this.core.ASSERT(
      nextEvent >= this.cpu.cycles,
      "Next event is before present"
    );
    this.nextEvent = nextEvent;
  }
  waitForIRQ() {
    var timer;
    var irqPending = this.testIRQ() || this.video.hblankIRQ || this.video.vblankIRQ || this.video.vcounterIRQ;
    if (this.timersEnabled) {
      timer = this.timers[0];
      irqPending = irqPending || timer.doIrq;
      timer = this.timers[1];
      irqPending = irqPending || timer.doIrq;
      timer = this.timers[2];
      irqPending = irqPending || timer.doIrq;
      timer = this.timers[3];
      irqPending = irqPending || timer.doIrq;
    }
    if (!irqPending) {
      return false;
    }
    for (; ; ) {
      this.pollNextEvent();
      if (!this.nextEvent) {
        return false;
      } else {
        this.cpu.cycles = this.nextEvent;
        this.updateTimers();
        if (this.interruptFlags) {
          return true;
        }
      }
    }
  }
  testIRQ() {
    if (this.enable && this.enabledIRQs & this.interruptFlags) {
      this.springIRQ = true;
      this.nextEvent = this.cpu.cycles;
      return true;
    }
    return false;
  }
  raiseIRQ(irqType) {
    this.interruptFlags |= 1 << irqType;
    this.io.registers[this.io.IF >> 1] = this.interruptFlags;
    if (this.enable && this.enabledIRQs & 1 << irqType) {
      this.cpu.raiseIRQ();
    }
  }
  dismissIRQs(irqMask) {
    this.interruptFlags &= ~irqMask;
    this.io.registers[this.io.IF >> 1] = this.interruptFlags;
  }
  dmaSetSourceAddress(dma, address) {
    this.dma[dma].source = address & 4294967294;
  }
  dmaSetDestAddress(dma, address) {
    this.dma[dma].dest = address & 4294967294;
  }
  dmaSetWordCount(dma, count) {
    this.dma[dma].count = count ? count : dma == 3 ? 65536 : 16384;
  }
  dmaWriteControl(dma, control) {
    var currentDma = this.dma[dma];
    var wasEnabled = currentDma.enable;
    currentDma.dstControl = (control & 96) >> 5;
    currentDma.srcControl = (control & 384) >> 7;
    currentDma.repeat = !!(control & 512);
    currentDma.width = control & 1024 ? 4 : 2;
    currentDma.drq = !!(control & 2048);
    currentDma.timing = (control & 12288) >> 12;
    currentDma.doIrq = !!(control & 16384);
    currentDma.enable = !!(control & 32768);
    currentDma.nextIRQ = 0;
    if (currentDma.drq) {
      this.core.WARN("DRQ not implemented");
    }
    if (!wasEnabled && currentDma.enable) {
      currentDma.nextSource = currentDma.source;
      currentDma.nextDest = currentDma.dest;
      currentDma.nextCount = currentDma.count;
      this.cpu.mmu.scheduleDma(dma, currentDma);
    }
  }
  timerSetReload(timer, reload) {
    this.timers[timer].reload = reload & 65535;
  }
  timerWriteControl(timer, control) {
    var currentTimer = this.timers[timer];
    var oldPrescale = currentTimer.prescaleBits;
    switch (control & 3) {
      case 0:
        currentTimer.prescaleBits = 0;
        break;
      case 1:
        currentTimer.prescaleBits = 6;
        break;
      case 2:
        currentTimer.prescaleBits = 8;
        break;
      case 3:
        currentTimer.prescaleBits = 10;
        break;
    }
    currentTimer.countUp = !!(control & 4);
    currentTimer.doIrq = !!(control & 64);
    currentTimer.overflowInterval = 65536 - currentTimer.reload << currentTimer.prescaleBits;
    var wasEnabled = currentTimer.enable;
    currentTimer.enable = !!((control & 128) >> 7 << timer);
    if (!wasEnabled && currentTimer.enable) {
      if (!currentTimer.countUp) {
        currentTimer.lastEvent = this.cpu.cycles;
        currentTimer.nextEvent = this.cpu.cycles + currentTimer.overflowInterval;
      } else {
        currentTimer.nextEvent = 0;
      }
      this.io.registers[this.io.TM0CNT_LO + (timer << 2) >> 1] = currentTimer.reload;
      currentTimer.oldReload = currentTimer.reload;
      ++this.timersEnabled;
    } else if (wasEnabled && !currentTimer.enable) {
      if (!currentTimer.countUp) {
        this.io.registers[this.io.TM0CNT_LO + (timer << 2) >> 1] = currentTimer.oldReload + (this.cpu.cycles - currentTimer.lastEvent) >> oldPrescale;
      }
      --this.timersEnabled;
    } else if (currentTimer.prescaleBits != oldPrescale && !currentTimer.countUp) {
      currentTimer.nextEvent = currentTimer.lastEvent + currentTimer.overflowInterval;
    }
    this.pollNextEvent();
  }
  timerRead(timer) {
    var currentTimer = this.timers[timer];
    if (currentTimer.enable && !currentTimer.countUp) {
      return currentTimer.oldReload + (this.cpu.cycles - currentTimer.lastEvent) >> currentTimer.prescaleBits;
    } else {
      return this.io.registers[this.io.TM0CNT_LO + (timer << 2) >> 1];
    }
  }
  halt() {
    if (!this.enable) {
      throw "Requested HALT when interrupts were disabled!";
    }
    if (!this.waitForIRQ()) {
      throw "Waiting on interrupt forever.";
    }
  }
  lz77(source, dest, unitsize) {
    var remaining = (this.cpu.mmu.load32(source) & 4294967040) >> 8;
    var blockheader;
    var sPointer = source + 4;
    var dPointer = dest;
    var blocksRemaining = 0;
    var block;
    var disp;
    var bytes;
    var buffer = 0;
    var loaded;
    while (remaining > 0) {
      if (blocksRemaining) {
        if (blockheader & 128) {
          block = this.cpu.mmu.loadU8(sPointer) | this.cpu.mmu.loadU8(sPointer + 1) << 8;
          sPointer += 2;
          disp = dPointer - ((block & 15) << 8 | (block & 65280) >> 8) - 1;
          bytes = ((block & 240) >> 4) + 3;
          while (bytes-- && remaining) {
            loaded = this.cpu.mmu.loadU8(disp++);
            if (unitsize == 2) {
              buffer >>= 8;
              buffer |= loaded << 8;
              if (dPointer & 1) {
                this.cpu.mmu.store16(dPointer - 1, buffer);
              }
            } else {
              this.cpu.mmu.store8(dPointer, loaded);
            }
            --remaining;
            ++dPointer;
          }
        } else {
          loaded = this.cpu.mmu.loadU8(sPointer++);
          if (unitsize == 2) {
            buffer >>= 8;
            buffer |= loaded << 8;
            if (dPointer & 1) {
              this.cpu.mmu.store16(dPointer - 1, buffer);
            }
          } else {
            this.cpu.mmu.store8(dPointer, loaded);
          }
          --remaining;
          ++dPointer;
        }
        blockheader <<= 1;
        --blocksRemaining;
      } else {
        blockheader = this.cpu.mmu.loadU8(sPointer++);
        blocksRemaining = 8;
      }
    }
  }
  huffman(source, dest) {
    source = source & 4294967292;
    var header = this.cpu.mmu.load32(source);
    var remaining = header >> 8;
    var bits = header & 15;
    if (32 % bits) {
      throw "Unimplemented unaligned Huffman";
    }
    var padding = 4 - remaining & 3;
    remaining &= 4294967292;
    var tree = [];
    var treesize = (this.cpu.mmu.loadU8(source + 4) << 1) + 1;
    var block;
    var sPointer = source + 5 + treesize;
    var dPointer = dest & 4294967292;
    var i;
    for (i = 0; i < treesize; ++i) {
      tree.push(this.cpu.mmu.loadU8(source + 5 + i));
    }
    var node;
    var offset = 0;
    var bitsRemaining;
    var readBits;
    var bitsSeen = 0;
    node = tree[0];
    while (remaining > 0) {
      var bitstream = this.cpu.mmu.load32(sPointer);
      sPointer += 4;
      for (bitsRemaining = 32; bitsRemaining > 0; --bitsRemaining, bitstream <<= 1) {
        if (typeof node === "number") {
          var next = (offset - 1 | 1) + ((node & 63) << 1) + 2;
          node = {
            l: next,
            r: next + 1,
            lTerm: node & 128,
            rTerm: node & 64
          };
          tree[offset] = node;
        }
        if (bitstream & 2147483648) {
          if (node.rTerm) {
            readBits = tree[node.r];
          } else {
            offset = node.r;
            node = tree[node.r];
            continue;
          }
        } else {
          if (node.lTerm) {
            readBits = tree[node.l];
          } else {
            offset = node.l;
            node = tree[offset];
            continue;
          }
        }
        block |= (readBits & (1 << bits) - 1) << bitsSeen;
        bitsSeen += bits;
        offset = 0;
        node = tree[0];
        if (bitsSeen == 32) {
          bitsSeen = 0;
          this.cpu.mmu.store32(dPointer, block);
          dPointer += 4;
          remaining -= 4;
          block = 0;
        }
      }
    }
    if (padding) {
      this.cpu.mmu.store32(dPointer, block);
    }
  }
  rl(source, dest, unitsize) {
    source = source & 4294967292;
    var remaining = (this.cpu.mmu.load32(source) & 4294967040) >> 8;
    var padding = 4 - remaining & 3;
    var blockheader;
    var block;
    var sPointer = source + 4;
    var dPointer = dest;
    var buffer = 0;
    while (remaining > 0) {
      blockheader = this.cpu.mmu.loadU8(sPointer++);
      if (blockheader & 128) {
        blockheader &= 127;
        blockheader += 3;
        block = this.cpu.mmu.loadU8(sPointer++);
        while (blockheader-- && remaining) {
          --remaining;
          if (unitsize == 2) {
            buffer >>= 8;
            buffer |= block << 8;
            if (dPointer & 1) {
              this.cpu.mmu.store16(dPointer - 1, buffer);
            }
          } else {
            this.cpu.mmu.store8(dPointer, block);
          }
          ++dPointer;
        }
      } else {
        blockheader++;
        while (blockheader-- && remaining) {
          --remaining;
          block = this.cpu.mmu.loadU8(sPointer++);
          if (unitsize == 2) {
            buffer >>= 8;
            buffer |= block << 8;
            if (dPointer & 1) {
              this.cpu.mmu.store16(dPointer - 1, buffer);
            }
          } else {
            this.cpu.mmu.store8(dPointer, block);
          }
          ++dPointer;
        }
      }
    }
    while (padding--) {
      this.cpu.mmu.store8(dPointer++, 0);
    }
  }
}
