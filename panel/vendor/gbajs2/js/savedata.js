class SRAMSavedata extends MemoryView {
  constructor(size) {
    super(new ArrayBuffer(size), 0);
    this.writePending = false;
  }
  store8(offset, value) {
    this.view.setInt8(offset, value);
    this.writePending = true;
  }
  store16(offset, value) {
    this.view.setInt16(offset, value, true);
    this.writePending = true;
  }
  store32(offset, value) {
    this.view.setInt32(offset, value, true);
    this.writePending = true;
  }
}
class FlashSavedata extends MemoryView {
  constructor(size) {
    super(new ArrayBuffer(size), 0);
    this.COMMAND_WIPE = 16;
    this.COMMAND_ERASE_SECTOR = 48;
    this.COMMAND_ERASE = 128;
    this.COMMAND_ID = 144;
    this.COMMAND_WRITE = 160;
    this.COMMAND_SWITCH_BANK = 176;
    this.COMMAND_TERMINATE_ID = 240;
    this.ID_PANASONIC = 6962;
    this.ID_SANYO = 4962;
    this.bank0 = new DataView(this.buffer, 0, 65536);
    if (size > 65536) {
      this.id = this.ID_SANYO;
      this.bank1 = new DataView(this.buffer, 65536);
    } else {
      this.id = this.ID_PANASONIC;
      this.bank1 = null;
    }
    this.bank = this.bank0;
    this.idMode = false;
    this.writePending = false;
    this.first = 0;
    this.second = 0;
    this.command = 0;
    this.pendingCommand = 0;
  }
  load8(offset) {
    if (this.idMode && offset < 2) {
      return this.id >> (offset << 3) & 255;
    } else if (offset < 65536) {
      return this.bank.getInt8(offset);
    } else {
      return 0;
    }
  }
  load16(offset) {
    return this.load8(offset) & 255 | this.load8(offset + 1) << 8;
  }
  load32(offset) {
    return this.load8(offset) & 255 | this.load8(offset + 1) << 8 | this.load8(offset + 2) << 16 | this.load8(offset + 3) << 24;
  }
  loadU8(offset) {
    return this.load8(offset) & 255;
  }
  loadU16(offset) {
    return this.loadU8(offset) & 255 | this.loadU8(offset + 1) << 8;
  }
  store8(offset, value) {
    switch (this.command) {
      case 0:
        if (offset == 21845) {
          if (this.second == 85) {
            switch (value) {
              case this.COMMAND_ERASE:
                this.pendingCommand = value;
                break;
              case this.COMMAND_ID:
                this.idMode = true;
                break;
              case this.COMMAND_TERMINATE_ID:
                this.idMode = false;
                break;
              default:
                this.command = value;
                break;
            }
            this.second = 0;
            this.first = 0;
          } else {
            this.command = 0;
            this.first = value;
            this.idMode = false;
          }
        } else if (offset == 10922 && this.first == 170) {
          this.first = 0;
          if (this.pendingCommand) {
            this.command = this.pendingCommand;
          } else {
            this.second = value;
          }
        }
        break;
      case this.COMMAND_ERASE:
        switch (value) {
          case this.COMMAND_WIPE:
            if (offset == 21845) {
              for (var i = 0; i < this.view.byteLength; i += 4) {
                this.view.setInt32(i, -1);
              }
            }
            break;
          case this.COMMAND_ERASE_SECTOR:
            if ((offset & 4095) == 0) {
              for (var i = offset; i < offset + 4096; i += 4) {
                this.bank.setInt32(i, -1);
              }
            }
            break;
        }
        this.pendingCommand = 0;
        this.command = 0;
        break;
      case this.COMMAND_WRITE:
        this.bank.setInt8(offset, value);
        this.command = 0;
        this.writePending = true;
        break;
      case this.COMMAND_SWITCH_BANK:
        if (this.bank1 && offset == 0) {
          if (value == 1) {
            this.bank = this.bank1;
          } else {
            this.bank = this.bank0;
          }
        }
        this.command = 0;
        break;
    }
  }
  store16(offset, value) {
    throw new Error("Unaligned save to flash!");
  }
  store32(offset, value) {
    throw new Error("Unaligned save to flash!");
  }
  replaceData(memory) {
    var bank = this.view === this.bank1;
    MemoryView.prototype.replaceData.call(this, memory, 0);
    this.bank0 = new DataView(this.buffer, 0, 65536);
    if (memory.byteLength > 65536) {
      this.bank1 = new DataView(this.buffer, 65536);
    } else {
      this.bank1 = null;
    }
    this.bank = bank ? this.bank1 : this.bank0;
  }
}
class EEPROMSavedata extends MemoryView {
  constructor(size, mmu) {
    super(new ArrayBuffer(size), 0);
    this.writeAddress = 0;
    this.readBitsRemaining = 0;
    this.readAddress = 0;
    this.command = 0;
    this.commandBitsRemaining = 0;
    this.realSize = 0;
    this.addressBits = 0;
    this.writePending = false;
    this.dma = mmu.core.irq.dma[3];
    this.COMMAND_NULL = 0;
    this.COMMAND_PENDING = 1;
    this.COMMAND_WRITE = 2;
    this.COMMAND_READ_PENDING = 3;
    this.COMMAND_READ = 4;
  }
  load8(offset) {
    throw new Error("Unsupported 8-bit access!");
  }
  load16(offset) {
    return this.loadU16(offset);
  }
  loadU8(offset) {
    throw new Error("Unsupported 8-bit access!");
  }
  loadU16(offset) {
    if (this.command != this.COMMAND_READ || !this.dma.enable) {
      return 1;
    }
    --this.readBitsRemaining;
    if (this.readBitsRemaining < 64) {
      var step = 63 - this.readBitsRemaining;
      var data = this.view.getUint8(this.readAddress + step >> 3, false) >> 7 - (step & 7);
      if (!this.readBitsRemaining) {
        this.command = this.COMMAND_NULL;
      }
      return data & 1;
    }
    return 0;
  }
  load32(offset) {
    throw new Error("Unsupported 32-bit access!");
  }
  store8(offset, value) {
    throw new Error("Unsupported 8-bit access!");
  }
  store16(offset, value) {
    switch (this.command) {
      // Read header
      case this.COMMAND_NULL:
      default:
        this.command = value & 1;
        break;
      case this.COMMAND_PENDING:
        this.command <<= 1;
        this.command |= value & 1;
        if (this.command == this.COMMAND_WRITE) {
          if (!this.realSize) {
            var bits = this.dma.count - 67;
            this.realSize = 8 << bits;
            this.addressBits = bits;
          }
          this.commandBitsRemaining = this.addressBits + 64 + 1;
          this.writeAddress = 0;
        } else {
          if (!this.realSize) {
            var bits = this.dma.count - 3;
            this.realSize = 8 << bits;
            this.addressBits = bits;
          }
          this.commandBitsRemaining = this.addressBits + 1;
          this.readAddress = 0;
        }
        break;
      // Do commands
      case this.COMMAND_WRITE:
        if (--this.commandBitsRemaining > 64) {
          this.writeAddress <<= 1;
          this.writeAddress |= (value & 1) << 6;
        } else if (this.commandBitsRemaining <= 0) {
          this.command = this.COMMAND_NULL;
          this.writePending = true;
        } else {
          var current = this.view.getUint8(this.writeAddress >> 3);
          current &= ~(1 << 7 - (this.writeAddress & 7));
          current |= (value & 1) << 7 - (this.writeAddress & 7);
          this.view.setUint8(this.writeAddress >> 3, current);
          ++this.writeAddress;
        }
        break;
      case this.COMMAND_READ_PENDING:
        if (--this.commandBitsRemaining > 0) {
          this.readAddress <<= 1;
          if (value & 1) {
            this.readAddress |= 64;
          }
        } else {
          this.readBitsRemaining = 68;
          this.command = this.COMMAND_READ;
        }
        break;
    }
  }
  store32(offset, value) {
    throw new Error("Unsupported 32-bit access!");
  }
  replaceData(memory) {
    MemoryView.prototype.replaceData.call(this, memory, 0);
  }
}
