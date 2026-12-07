class ARMCore {
  constructor() {
    this.SP = 13;
    this.LR = 14;
    this.PC = 15;
    this.MODE_ARM = 0;
    this.MODE_THUMB = 1;
    this.MODE_USER = 16;
    this.MODE_FIQ = 17;
    this.MODE_IRQ = 18;
    this.MODE_SUPERVISOR = 19;
    this.MODE_ABORT = 23;
    this.MODE_UNDEFINED = 27;
    this.MODE_SYSTEM = 31;
    this.BANK_NONE = 0;
    this.BANK_FIQ = 1;
    this.BANK_IRQ = 2;
    this.BANK_SUPERVISOR = 3;
    this.BANK_ABORT = 4;
    this.BANK_UNDEFINED = 5;
    this.UNALLOC_MASK = 268435200;
    this.USER_MASK = 4026531840;
    this.PRIV_MASK = 207;
    this.STATE_MASK = 32;
    this.WORD_SIZE_ARM = 4;
    this.WORD_SIZE_THUMB = 2;
    this.BASE_RESET = 0;
    this.BASE_UNDEF = 4;
    this.BASE_SWI = 8;
    this.BASE_PABT = 12;
    this.BASE_DABT = 16;
    this.BASE_IRQ = 24;
    this.BASE_FIQ = 28;
    this.armCompiler = new ARMCoreArm(this);
    this.thumbCompiler = new ARMCoreThumb(this);
    this.generateConds();
    this.gprs = new Int32Array(16);
  }
  resetCPU(startOffset) {
    for (var i = 0; i < this.PC; ++i) {
      this.gprs[i] = 0;
    }
    this.gprs[this.PC] = startOffset + this.WORD_SIZE_ARM;
    this.loadInstruction = this.loadInstructionArm;
    this.execMode = this.MODE_ARM;
    this.instructionWidth = this.WORD_SIZE_ARM;
    this.mode = this.MODE_SYSTEM;
    this.cpsrI = false;
    this.cpsrF = false;
    this.cpsrV = false;
    this.cpsrC = false;
    this.cpsrZ = false;
    this.cpsrN = false;
    this.bankedRegisters = [
      new Int32Array(7),
      new Int32Array(7),
      new Int32Array(2),
      new Int32Array(2),
      new Int32Array(2),
      new Int32Array(2)
    ];
    this.spsr = 0;
    this.bankedSPSRs = new Int32Array(6);
    this.cycles = 0;
    this.shifterOperand = 0;
    this.shifterCarryOut = 0;
    this.page = null;
    this.pageId = 0;
    this.pageRegion = -1;
    this.instruction = null;
    this.irq.clear();
    var gprs = this.gprs;
    var mmu = this.mmu;
    this.step = function() {
      var instruction = this.instruction || (this.instruction = this.loadInstruction(
        gprs[this.PC] - this.instructionWidth
      ));
      gprs[this.PC] += this.instructionWidth;
      this.conditionPassed = true;
      instruction();
      if (!instruction.writesPC) {
        if (this.instruction != null) {
          if (instruction.next == null || instruction.next.page.invalid) {
            instruction.next = this.loadInstruction(
              gprs[this.PC] - this.instructionWidth
            );
          }
          this.instruction = instruction.next;
        }
      } else {
        if (this.conditionPassed) {
          var pc = gprs[this.PC] &= 4294967294;
          if (this.execMode == this.MODE_ARM) {
            mmu.wait32(pc);
            mmu.waitPrefetch32(pc);
          } else {
            mmu.wait(pc);
            mmu.waitPrefetch(pc);
          }
          gprs[this.PC] += this.instructionWidth;
          if (!instruction.fixedJump) {
            this.instruction = null;
          } else if (this.instruction != null) {
            if (instruction.next == null || instruction.next.page.invalid) {
              instruction.next = this.loadInstruction(
                gprs[this.PC] - this.instructionWidth
              );
            }
            this.instruction = instruction.next;
          }
        } else {
          this.instruction = null;
        }
      }
      this.irq.updateTimers();
    };
  }
  freeze() {
    return {
      gprs: [
        this.gprs[0],
        this.gprs[1],
        this.gprs[2],
        this.gprs[3],
        this.gprs[4],
        this.gprs[5],
        this.gprs[6],
        this.gprs[7],
        this.gprs[8],
        this.gprs[9],
        this.gprs[10],
        this.gprs[11],
        this.gprs[12],
        this.gprs[13],
        this.gprs[14],
        this.gprs[15]
      ],
      mode: this.mode,
      cpsrI: this.cpsrI,
      cpsrF: this.cpsrF,
      cpsrV: this.cpsrV,
      cpsrC: this.cpsrC,
      cpsrZ: this.cpsrZ,
      cpsrN: this.cpsrN,
      bankedRegisters: [
        [
          this.bankedRegisters[0][0],
          this.bankedRegisters[0][1],
          this.bankedRegisters[0][2],
          this.bankedRegisters[0][3],
          this.bankedRegisters[0][4],
          this.bankedRegisters[0][5],
          this.bankedRegisters[0][6]
        ],
        [
          this.bankedRegisters[1][0],
          this.bankedRegisters[1][1],
          this.bankedRegisters[1][2],
          this.bankedRegisters[1][3],
          this.bankedRegisters[1][4],
          this.bankedRegisters[1][5],
          this.bankedRegisters[1][6]
        ],
        [this.bankedRegisters[2][0], this.bankedRegisters[2][1]],
        [this.bankedRegisters[3][0], this.bankedRegisters[3][1]],
        [this.bankedRegisters[4][0], this.bankedRegisters[4][1]],
        [this.bankedRegisters[5][0], this.bankedRegisters[5][1]]
      ],
      spsr: this.spsr,
      bankedSPSRs: [
        this.bankedSPSRs[0],
        this.bankedSPSRs[1],
        this.bankedSPSRs[2],
        this.bankedSPSRs[3],
        this.bankedSPSRs[4],
        this.bankedSPSRs[5]
      ],
      cycles: this.cycles
    };
  }
  defrost(frost) {
    this.instruction = null;
    this.page = null;
    this.pageId = 0;
    this.pageRegion = -1;
    this.gprs[0] = frost.gprs[0];
    this.gprs[1] = frost.gprs[1];
    this.gprs[2] = frost.gprs[2];
    this.gprs[3] = frost.gprs[3];
    this.gprs[4] = frost.gprs[4];
    this.gprs[5] = frost.gprs[5];
    this.gprs[6] = frost.gprs[6];
    this.gprs[7] = frost.gprs[7];
    this.gprs[8] = frost.gprs[8];
    this.gprs[9] = frost.gprs[9];
    this.gprs[10] = frost.gprs[10];
    this.gprs[11] = frost.gprs[11];
    this.gprs[12] = frost.gprs[12];
    this.gprs[13] = frost.gprs[13];
    this.gprs[14] = frost.gprs[14];
    this.gprs[15] = frost.gprs[15];
    this.mode = frost.mode;
    this.cpsrI = frost.cpsrI;
    this.cpsrF = frost.cpsrF;
    this.cpsrV = frost.cpsrV;
    this.cpsrC = frost.cpsrC;
    this.cpsrZ = frost.cpsrZ;
    this.cpsrN = frost.cpsrN;
    this.bankedRegisters[0][0] = frost.bankedRegisters[0][0];
    this.bankedRegisters[0][1] = frost.bankedRegisters[0][1];
    this.bankedRegisters[0][2] = frost.bankedRegisters[0][2];
    this.bankedRegisters[0][3] = frost.bankedRegisters[0][3];
    this.bankedRegisters[0][4] = frost.bankedRegisters[0][4];
    this.bankedRegisters[0][5] = frost.bankedRegisters[0][5];
    this.bankedRegisters[0][6] = frost.bankedRegisters[0][6];
    this.bankedRegisters[1][0] = frost.bankedRegisters[1][0];
    this.bankedRegisters[1][1] = frost.bankedRegisters[1][1];
    this.bankedRegisters[1][2] = frost.bankedRegisters[1][2];
    this.bankedRegisters[1][3] = frost.bankedRegisters[1][3];
    this.bankedRegisters[1][4] = frost.bankedRegisters[1][4];
    this.bankedRegisters[1][5] = frost.bankedRegisters[1][5];
    this.bankedRegisters[1][6] = frost.bankedRegisters[1][6];
    this.bankedRegisters[2][0] = frost.bankedRegisters[2][0];
    this.bankedRegisters[2][1] = frost.bankedRegisters[2][1];
    this.bankedRegisters[3][0] = frost.bankedRegisters[3][0];
    this.bankedRegisters[3][1] = frost.bankedRegisters[3][1];
    this.bankedRegisters[4][0] = frost.bankedRegisters[4][0];
    this.bankedRegisters[4][1] = frost.bankedRegisters[4][1];
    this.bankedRegisters[5][0] = frost.bankedRegisters[5][0];
    this.bankedRegisters[5][1] = frost.bankedRegisters[5][1];
    this.spsr = frost.spsr;
    this.bankedSPSRs[0] = frost.bankedSPSRs[0];
    this.bankedSPSRs[1] = frost.bankedSPSRs[1];
    this.bankedSPSRs[2] = frost.bankedSPSRs[2];
    this.bankedSPSRs[3] = frost.bankedSPSRs[3];
    this.bankedSPSRs[4] = frost.bankedSPSRs[4];
    this.bankedSPSRs[5] = frost.bankedSPSRs[5];
    this.cycles = frost.cycles;
  }
  fetchPage(address) {
    var region = address >> this.mmu.BASE_OFFSET;
    var pageId = this.mmu.addressToPage(
      region,
      address & this.mmu.OFFSET_MASK
    );
    if (region == this.pageRegion) {
      if (pageId == this.pageId && !this.page.invalid) {
        return;
      }
      this.pageId = pageId;
    } else {
      this.pageMask = this.mmu.memory[region].PAGE_MASK;
      this.pageRegion = region;
      this.pageId = pageId;
    }
    this.page = this.mmu.accessPage(region, pageId);
  }
  loadInstructionArm(address) {
    var next = null;
    this.fetchPage(address);
    var offset = (address & this.pageMask) >> 2;
    next = this.page.arm[offset];
    if (next) {
      return next;
    }
    var instruction = this.mmu.load32(address) >>> 0;
    next = this.compileArm(instruction);
    next.next = null;
    next.page = this.page;
    next.address = address;
    next.opcode = instruction;
    this.page.arm[offset] = next;
    return next;
  }
  loadInstructionThumb(address) {
    var next = null;
    this.fetchPage(address);
    var offset = (address & this.pageMask) >> 1;
    next = this.page.thumb[offset];
    if (next) {
      return next;
    }
    var instruction = this.mmu.load16(address);
    next = this.compileThumb(instruction);
    next.next = null;
    next.page = this.page;
    next.address = address;
    next.opcode = instruction;
    this.page.thumb[offset] = next;
    return next;
  }
  selectBank(mode) {
    switch (mode) {
      case this.MODE_USER:
      case this.MODE_SYSTEM:
        return this.BANK_NONE;
      case this.MODE_FIQ:
        return this.BANK_FIQ;
      case this.MODE_IRQ:
        return this.BANK_IRQ;
      case this.MODE_SUPERVISOR:
        return this.BANK_SUPERVISOR;
      case this.MODE_ABORT:
        return this.BANK_ABORT;
      case this.MODE_UNDEFINED:
        return this.BANK_UNDEFINED;
      default:
        throw "Invalid user mode passed to selectBank";
    }
  }
  switchExecMode(newMode) {
    if (this.execMode != newMode) {
      this.execMode = newMode;
      if (newMode == this.MODE_ARM) {
        this.instructionWidth = this.WORD_SIZE_ARM;
        this.loadInstruction = this.loadInstructionArm;
      } else {
        this.instructionWidth = this.WORD_SIZE_THUMB;
        this.loadInstruction = this.loadInstructionThumb;
      }
    }
  }
  switchMode(newMode) {
    if (newMode == this.mode) {
      return;
    }
    if (newMode != this.MODE_USER || newMode != this.MODE_SYSTEM) {
      var newBank = this.selectBank(newMode);
      var oldBank = this.selectBank(this.mode);
      if (newBank != oldBank) {
        if (newMode == this.MODE_FIQ || this.mode == this.MODE_FIQ) {
          var oldFiqBank = (oldBank == this.BANK_FIQ) + 0;
          var newFiqBank = (newBank == this.BANK_FIQ) + 0;
          this.bankedRegisters[oldFiqBank][2] = this.gprs[8];
          this.bankedRegisters[oldFiqBank][3] = this.gprs[9];
          this.bankedRegisters[oldFiqBank][4] = this.gprs[10];
          this.bankedRegisters[oldFiqBank][5] = this.gprs[11];
          this.bankedRegisters[oldFiqBank][6] = this.gprs[12];
          this.gprs[8] = this.bankedRegisters[newFiqBank][2];
          this.gprs[9] = this.bankedRegisters[newFiqBank][3];
          this.gprs[10] = this.bankedRegisters[newFiqBank][4];
          this.gprs[11] = this.bankedRegisters[newFiqBank][5];
          this.gprs[12] = this.bankedRegisters[newFiqBank][6];
        }
        this.bankedRegisters[oldBank][0] = this.gprs[this.SP];
        this.bankedRegisters[oldBank][1] = this.gprs[this.LR];
        this.gprs[this.SP] = this.bankedRegisters[newBank][0];
        this.gprs[this.LR] = this.bankedRegisters[newBank][1];
        this.bankedSPSRs[oldBank] = this.spsr;
        this.spsr = this.bankedSPSRs[newBank];
      }
    }
    this.mode = newMode;
  }
  packCPSR() {
    return this.mode | !!this.execMode << 5 | !!this.cpsrF << 6 | !!this.cpsrI << 7 | !!this.cpsrN << 31 | !!this.cpsrZ << 30 | !!this.cpsrC << 29 | !!this.cpsrV << 28;
  }
  unpackCPSR(spsr) {
    this.switchMode(spsr & 31);
    this.switchExecMode(!!(spsr & 32));
    this.cpsrF = spsr & 64;
    this.cpsrI = spsr & 128;
    this.cpsrN = spsr & 2147483648;
    this.cpsrZ = spsr & 1073741824;
    this.cpsrC = spsr & 536870912;
    this.cpsrV = spsr & 268435456;
    this.irq.testIRQ();
  }
  hasSPSR() {
    return this.mode != this.MODE_SYSTEM && this.mode != this.MODE_USER;
  }
  raiseIRQ() {
    if (this.cpsrI) {
      return;
    }
    var cpsr = this.packCPSR();
    var instructionWidth = this.instructionWidth;
    this.switchMode(this.MODE_IRQ);
    this.spsr = cpsr;
    this.gprs[this.LR] = this.gprs[this.PC] - instructionWidth + 4;
    this.gprs[this.PC] = this.BASE_IRQ + this.WORD_SIZE_ARM;
    this.instruction = null;
    this.switchExecMode(this.MODE_ARM);
    this.cpsrI = true;
  }
  raiseTrap() {
    var cpsr = this.packCPSR();
    var instructionWidth = this.instructionWidth;
    this.switchMode(this.MODE_SUPERVISOR);
    this.spsr = cpsr;
    this.gprs[this.LR] = this.gprs[this.PC] - instructionWidth;
    this.gprs[this.PC] = this.BASE_SWI + this.WORD_SIZE_ARM;
    this.instruction = null;
    this.switchExecMode(this.MODE_ARM);
    this.cpsrI = true;
  }
  badOp(instruction) {
    var func = function() {
      throw "Illegal instruction: 0x" + instruction.toString(16);
    };
    func.writesPC = true;
    func.fixedJump = false;
    return func;
  }
  generateConds() {
    var cpu = this;
    this.conds = [
      // EQ
      function() {
        return cpu.conditionPassed = cpu.cpsrZ;
      },
      // NE
      function() {
        return cpu.conditionPassed = !cpu.cpsrZ;
      },
      // CS
      function() {
        return cpu.conditionPassed = cpu.cpsrC;
      },
      // CC
      function() {
        return cpu.conditionPassed = !cpu.cpsrC;
      },
      // MI
      function() {
        return cpu.conditionPassed = cpu.cpsrN;
      },
      // PL
      function() {
        return cpu.conditionPassed = !cpu.cpsrN;
      },
      // VS
      function() {
        return cpu.conditionPassed = cpu.cpsrV;
      },
      // VC
      function() {
        return cpu.conditionPassed = !cpu.cpsrV;
      },
      // HI
      function() {
        return cpu.conditionPassed = cpu.cpsrC && !cpu.cpsrZ;
      },
      // LS
      function() {
        return cpu.conditionPassed = !cpu.cpsrC || cpu.cpsrZ;
      },
      // GE
      function() {
        return cpu.conditionPassed = !cpu.cpsrN == !cpu.cpsrV;
      },
      // LT
      function() {
        return cpu.conditionPassed = !cpu.cpsrN != !cpu.cpsrV;
      },
      // GT
      function() {
        return cpu.conditionPassed = !cpu.cpsrZ && !cpu.cpsrN == !cpu.cpsrV;
      },
      // LE
      function() {
        return cpu.conditionPassed = cpu.cpsrZ || !cpu.cpsrN != !cpu.cpsrV;
      },
      // AL
      null,
      null
    ];
  }
  barrelShiftImmediate(shiftType, immediate, rm) {
    var cpu = this;
    var gprs = this.gprs;
    var shiftOp = this.badOp;
    switch (shiftType) {
      case 0:
        if (immediate) {
          shiftOp = function() {
            cpu.shifterOperand = gprs[rm] << immediate;
            cpu.shifterCarryOut = gprs[rm] & 1 << 32 - immediate;
          };
        } else {
          shiftOp = function() {
            cpu.shifterOperand = gprs[rm];
            cpu.shifterCarryOut = cpu.cpsrC;
          };
        }
        break;
      case 32:
        if (immediate) {
          shiftOp = function() {
            cpu.shifterOperand = gprs[rm] >>> immediate;
            cpu.shifterCarryOut = gprs[rm] & 1 << immediate - 1;
          };
        } else {
          shiftOp = function() {
            cpu.shifterOperand = 0;
            cpu.shifterCarryOut = gprs[rm] & 2147483648;
          };
        }
        break;
      case 64:
        if (immediate) {
          shiftOp = function() {
            cpu.shifterOperand = gprs[rm] >> immediate;
            cpu.shifterCarryOut = gprs[rm] & 1 << immediate - 1;
          };
        } else {
          shiftOp = function() {
            cpu.shifterCarryOut = gprs[rm] & 2147483648;
            if (cpu.shifterCarryOut) {
              cpu.shifterOperand = 4294967295;
            } else {
              cpu.shifterOperand = 0;
            }
          };
        }
        break;
      case 96:
        if (immediate) {
          shiftOp = function() {
            cpu.shifterOperand = gprs[rm] >>> immediate | gprs[rm] << 32 - immediate;
            cpu.shifterCarryOut = gprs[rm] & 1 << immediate - 1;
          };
        } else {
          shiftOp = function() {
            cpu.shifterOperand = !!cpu.cpsrC << 31 | gprs[rm] >>> 1;
            cpu.shifterCarryOut = gprs[rm] & 1;
          };
        }
        break;
    }
    return shiftOp;
  }
  compileArm(instruction) {
    var op = this.badOp(instruction);
    var i = instruction & 234881024;
    var cpu = this;
    var gprs = this.gprs;
    var condOp = this.conds[(instruction & 4026531840) >>> 28];
    if ((instruction & 268435440) == 19922704) {
      var rm = instruction & 15;
      op = this.armCompiler.constructBX(rm, condOp);
      op.writesPC = true;
      op.fixedJump = false;
    } else if (!(instruction & 201326592) && (i == 33554432 || (instruction & 144) != 144)) {
      var opcode = instruction & 31457280;
      var s = instruction & 1048576;
      var shiftsRs = false;
      if ((opcode & 25165824) == 16777216 && !s) {
        var r = instruction & 4194304;
        if ((instruction & 11595776) == 2158592) {
          var rm = instruction & 15;
          var immediate = instruction & 255;
          var rotateImm = (instruction & 3840) >> 7;
          immediate = immediate >>> rotateImm | immediate << 32 - rotateImm;
          op = this.armCompiler.constructMSR(
            rm,
            r,
            instruction,
            immediate,
            condOp
          );
          op.writesPC = false;
        } else if ((instruction & 12517376) == 983040) {
          var rd = (instruction & 61440) >> 12;
          op = this.armCompiler.constructMRS(rd, r, condOp);
          op.writesPC = rd == this.PC;
        }
      } else {
        var rn = (instruction & 983040) >> 16;
        var rd = (instruction & 61440) >> 12;
        var shiftType = instruction & 96;
        var rm = instruction & 15;
        var shiftOp = function() {
          throw "BUG: invalid barrel shifter";
        };
        if (instruction & 33554432) {
          var immediate = instruction & 255;
          var rotate = (instruction & 3840) >> 7;
          if (!rotate) {
            shiftOp = this.armCompiler.constructAddressingMode1Immediate(
              immediate
            );
          } else {
            shiftOp = this.armCompiler.constructAddressingMode1ImmediateRotate(
              immediate,
              rotate
            );
          }
        } else if (instruction & 16) {
          var rs = (instruction & 3840) >> 8;
          shiftsRs = true;
          switch (shiftType) {
            case 0:
              shiftOp = this.armCompiler.constructAddressingMode1LSL(
                rs,
                rm
              );
              break;
            case 32:
              shiftOp = this.armCompiler.constructAddressingMode1LSR(
                rs,
                rm
              );
              break;
            case 64:
              shiftOp = this.armCompiler.constructAddressingMode1ASR(
                rs,
                rm
              );
              break;
            case 96:
              shiftOp = this.armCompiler.constructAddressingMode1ROR(
                rs,
                rm
              );
              break;
          }
        } else {
          var immediate = (instruction & 3968) >> 7;
          shiftOp = this.barrelShiftImmediate(
            shiftType,
            immediate,
            rm
          );
        }
        switch (opcode) {
          case 0:
            if (s) {
              op = this.armCompiler.constructANDS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructAND(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 2097152:
            if (s) {
              op = this.armCompiler.constructEORS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructEOR(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 4194304:
            if (s) {
              op = this.armCompiler.constructSUBS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructSUB(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 6291456:
            if (s) {
              op = this.armCompiler.constructRSBS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructRSB(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 8388608:
            if (s) {
              op = this.armCompiler.constructADDS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructADD(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 10485760:
            if (s) {
              op = this.armCompiler.constructADCS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructADC(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 12582912:
            if (s) {
              op = this.armCompiler.constructSBCS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructSBC(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 14680064:
            if (s) {
              op = this.armCompiler.constructRSCS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructRSC(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 16777216:
            op = this.armCompiler.constructTST(
              rd,
              rn,
              shiftOp,
              condOp
            );
            break;
          case 18874368:
            op = this.armCompiler.constructTEQ(
              rd,
              rn,
              shiftOp,
              condOp
            );
            break;
          case 20971520:
            op = this.armCompiler.constructCMP(
              rd,
              rn,
              shiftOp,
              condOp
            );
            break;
          case 23068672:
            op = this.armCompiler.constructCMN(
              rd,
              rn,
              shiftOp,
              condOp
            );
            break;
          case 25165824:
            if (s) {
              op = this.armCompiler.constructORRS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructORR(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 27262976:
            if (s) {
              op = this.armCompiler.constructMOVS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructMOV(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 29360128:
            if (s) {
              op = this.armCompiler.constructBICS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructBIC(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
          case 31457280:
            if (s) {
              op = this.armCompiler.constructMVNS(
                rd,
                rn,
                shiftOp,
                condOp
              );
            } else {
              op = this.armCompiler.constructMVN(
                rd,
                rn,
                shiftOp,
                condOp
              );
            }
            break;
        }
        op.writesPC = rd == this.PC;
      }
    } else if ((instruction & 263196656) == 16777360) {
      var rm = instruction & 15;
      var rd = instruction >> 12 & 15;
      var rn = instruction >> 16 & 15;
      if (instruction & 4194304) {
        op = this.armCompiler.constructSWPB(rd, rn, rm, condOp);
      } else {
        op = this.armCompiler.constructSWP(rd, rn, rm, condOp);
      }
      op.writesPC = rd == this.PC;
    } else {
      switch (i) {
        case 0:
          if ((instruction & 16777456) == 144) {
            var rd = (instruction & 983040) >> 16;
            var rn = (instruction & 61440) >> 12;
            var rs = (instruction & 3840) >> 8;
            var rm = instruction & 15;
            switch (instruction & 15728640) {
              case 0:
                op = this.armCompiler.constructMUL(
                  rd,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 1048576:
                op = this.armCompiler.constructMULS(
                  rd,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 2097152:
                op = this.armCompiler.constructMLA(
                  rd,
                  rn,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 3145728:
                op = this.armCompiler.constructMLAS(
                  rd,
                  rn,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 8388608:
                op = this.armCompiler.constructUMULL(
                  rd,
                  rn,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 9437184:
                op = this.armCompiler.constructUMULLS(
                  rd,
                  rn,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 10485760:
                op = this.armCompiler.constructUMLAL(
                  rd,
                  rn,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 11534336:
                op = this.armCompiler.constructUMLALS(
                  rd,
                  rn,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 12582912:
                op = this.armCompiler.constructSMULL(
                  rd,
                  rn,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 13631488:
                op = this.armCompiler.constructSMULLS(
                  rd,
                  rn,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 14680064:
                op = this.armCompiler.constructSMLAL(
                  rd,
                  rn,
                  rs,
                  rm,
                  condOp
                );
                break;
              case 15728640:
                op = this.armCompiler.constructSMLALS(
                  rd,
                  rn,
                  rs,
                  rm,
                  condOp
                );
                break;
            }
            op.writesPC = rd == this.PC;
          } else {
            var load = instruction & 1048576;
            var rd = (instruction & 61440) >> 12;
            var hiOffset = (instruction & 3840) >> 4;
            var loOffset = rm = instruction & 15;
            var h = instruction & 32;
            var s = instruction & 64;
            var w = instruction & 2097152;
            var i = instruction & 4194304;
            var address;
            if (i) {
              var immediate = loOffset | hiOffset;
              address = this.armCompiler.constructAddressingMode23Immediate(
                instruction,
                immediate,
                condOp
              );
            } else {
              address = this.armCompiler.constructAddressingMode23Register(
                instruction,
                rm,
                condOp
              );
            }
            address.writesPC = !!w && rn == this.PC;
            if ((instruction & 144) == 144) {
              if (load) {
                if (h) {
                  if (s) {
                    op = this.armCompiler.constructLDRSH(
                      rd,
                      address,
                      condOp
                    );
                  } else {
                    op = this.armCompiler.constructLDRH(
                      rd,
                      address,
                      condOp
                    );
                  }
                } else {
                  if (s) {
                    op = this.armCompiler.constructLDRSB(
                      rd,
                      address,
                      condOp
                    );
                  }
                }
              } else if (!s && h) {
                op = this.armCompiler.constructSTRH(
                  rd,
                  address,
                  condOp
                );
              }
            }
            op.writesPC = rd == this.PC || address.writesPC;
          }
          break;
        case 67108864:
        case 100663296:
          var rd = (instruction & 61440) >> 12;
          var load = instruction & 1048576;
          var b = instruction & 4194304;
          var i = instruction & 33554432;
          var address = function() {
            throw "Unimplemented memory access: 0x" + instruction.toString(16);
          };
          if (~instruction & 16777216) {
            instruction &= 4292870143;
          }
          if (i) {
            var rm = instruction & 15;
            var shiftType = instruction & 96;
            var shiftImmediate = (instruction & 3968) >> 7;
            if (shiftType || shiftImmediate) {
              var shiftOp = this.barrelShiftImmediate(
                shiftType,
                shiftImmediate,
                rm
              );
              address = this.armCompiler.constructAddressingMode2RegisterShifted(
                instruction,
                shiftOp,
                condOp
              );
            } else {
              address = this.armCompiler.constructAddressingMode23Register(
                instruction,
                rm,
                condOp
              );
            }
          } else {
            var offset = instruction & 4095;
            address = this.armCompiler.constructAddressingMode23Immediate(
              instruction,
              offset,
              condOp
            );
          }
          if (load) {
            if (b) {
              op = this.armCompiler.constructLDRB(
                rd,
                address,
                condOp
              );
            } else {
              op = this.armCompiler.constructLDR(
                rd,
                address,
                condOp
              );
            }
          } else {
            if (b) {
              op = this.armCompiler.constructSTRB(
                rd,
                address,
                condOp
              );
            } else {
              op = this.armCompiler.constructSTR(
                rd,
                address,
                condOp
              );
            }
          }
          op.writesPC = rd == this.PC || address.writesPC;
          break;
        case 134217728:
          var load = instruction & 1048576;
          var w = instruction & 2097152;
          var user = instruction & 4194304;
          var u = instruction & 8388608;
          var p = instruction & 16777216;
          var rs = instruction & 65535;
          var rn = (instruction & 983040) >> 16;
          var address;
          var immediate = 0;
          var offset = 0;
          var overlap = false;
          if (u) {
            if (p) {
              immediate = 4;
            }
            for (var m = 1, i = 0; i < 16; m <<= 1, ++i) {
              if (rs & m) {
                if (w && i == rn && !offset) {
                  rs &= ~m;
                  immediate += 4;
                  overlap = true;
                }
                offset += 4;
              }
            }
          } else {
            if (!p) {
              immediate = 4;
            }
            for (var m = 1, i = 0; i < 16; m <<= 1, ++i) {
              if (rs & m) {
                if (w && i == rn && !offset) {
                  rs &= ~m;
                  immediate += 4;
                  overlap = true;
                }
                immediate -= 4;
                offset -= 4;
              }
            }
          }
          if (w) {
            address = this.armCompiler.constructAddressingMode4Writeback(
              immediate,
              offset,
              rn,
              overlap
            );
          } else {
            address = this.armCompiler.constructAddressingMode4(
              immediate,
              rn
            );
          }
          if (load) {
            if (user) {
              op = this.armCompiler.constructLDMS(
                rs,
                address,
                condOp
              );
            } else {
              op = this.armCompiler.constructLDM(
                rs,
                address,
                condOp
              );
            }
            op.writesPC = !!(rs & 1 << 15);
          } else {
            if (user) {
              op = this.armCompiler.constructSTMS(
                rs,
                address,
                condOp
              );
            } else {
              op = this.armCompiler.constructSTM(
                rs,
                address,
                condOp
              );
            }
            op.writesPC = false;
          }
          break;
        case 167772160:
          var immediate = instruction & 16777215;
          if (immediate & 8388608) {
            immediate |= 4278190080;
          }
          immediate <<= 2;
          var link = instruction & 16777216;
          if (link) {
            op = this.armCompiler.constructBL(immediate, condOp);
          } else {
            op = this.armCompiler.constructB(immediate, condOp);
          }
          op.writesPC = true;
          op.fixedJump = true;
          break;
        case 201326592:
          break;
        case 234881024:
          if ((instruction & 251658240) == 251658240) {
            var immediate = instruction & 16777215;
            op = this.armCompiler.constructSWI(immediate, condOp);
            op.writesPC = false;
          }
          break;
        default:
          throw "Bad opcode: 0x" + instruction.toString(16);
      }
    }
    op.execMode = this.MODE_ARM;
    op.fixedJump = op.fixedJump || false;
    return op;
  }
  compileThumb(instruction) {
    var op = this.badOp(instruction & 65535);
    var cpu = this;
    var gprs = this.gprs;
    if ((instruction & 64512) == 16384) {
      var rm = (instruction & 56) >> 3;
      var rd = instruction & 7;
      switch (instruction & 960) {
        case 0:
          op = this.thumbCompiler.constructAND(rd, rm);
          break;
        case 64:
          op = this.thumbCompiler.constructEOR(rd, rm);
          break;
        case 128:
          op = this.thumbCompiler.constructLSL2(rd, rm);
          break;
        case 192:
          op = this.thumbCompiler.constructLSR2(rd, rm);
          break;
        case 256:
          op = this.thumbCompiler.constructASR2(rd, rm);
          break;
        case 320:
          op = this.thumbCompiler.constructADC(rd, rm);
          break;
        case 384:
          op = this.thumbCompiler.constructSBC(rd, rm);
          break;
        case 448:
          op = this.thumbCompiler.constructROR(rd, rm);
          break;
        case 512:
          op = this.thumbCompiler.constructTST(rd, rm);
          break;
        case 576:
          op = this.thumbCompiler.constructNEG(rd, rm);
          break;
        case 640:
          op = this.thumbCompiler.constructCMP2(rd, rm);
          break;
        case 704:
          op = this.thumbCompiler.constructCMN(rd, rm);
          break;
        case 768:
          op = this.thumbCompiler.constructORR(rd, rm);
          break;
        case 832:
          op = this.thumbCompiler.constructMUL(rd, rm);
          break;
        case 896:
          op = this.thumbCompiler.constructBIC(rd, rm);
          break;
        case 960:
          op = this.thumbCompiler.constructMVN(rd, rm);
          break;
      }
      op.writesPC = false;
    } else if ((instruction & 64512) == 17408) {
      var rm = (instruction & 120) >> 3;
      var rn = instruction & 7;
      var h1 = instruction & 128;
      var rd = rn | h1 >> 4;
      switch (instruction & 768) {
        case 0:
          op = this.thumbCompiler.constructADD4(rd, rm);
          op.writesPC = rd == this.PC;
          break;
        case 256:
          op = this.thumbCompiler.constructCMP3(rd, rm);
          op.writesPC = false;
          break;
        case 512:
          op = this.thumbCompiler.constructMOV3(rd, rm);
          op.writesPC = rd == this.PC;
          break;
        case 768:
          op = this.thumbCompiler.constructBX(rd, rm);
          op.writesPC = true;
          op.fixedJump = false;
          break;
      }
    } else if ((instruction & 63488) == 6144) {
      var rm = (instruction & 448) >> 6;
      var rn = (instruction & 56) >> 3;
      var rd = instruction & 7;
      switch (instruction & 1536) {
        case 0:
          op = this.thumbCompiler.constructADD3(rd, rn, rm);
          break;
        case 512:
          op = this.thumbCompiler.constructSUB3(rd, rn, rm);
          break;
        case 1024:
          var immediate = (instruction & 448) >> 6;
          if (immediate) {
            op = this.thumbCompiler.constructADD1(
              rd,
              rn,
              immediate
            );
          } else {
            op = this.thumbCompiler.constructMOV2(rd, rn, rm);
          }
          break;
        case 1536:
          var immediate = (instruction & 448) >> 6;
          op = this.thumbCompiler.constructSUB1(rd, rn, immediate);
          break;
      }
      op.writesPC = false;
    } else if (!(instruction & 57344)) {
      var rd = instruction & 7;
      var rm = (instruction & 56) >> 3;
      var immediate = (instruction & 1984) >> 6;
      switch (instruction & 6144) {
        case 0:
          op = this.thumbCompiler.constructLSL1(rd, rm, immediate);
          break;
        case 2048:
          op = this.thumbCompiler.constructLSR1(rd, rm, immediate);
          break;
        case 4096:
          op = this.thumbCompiler.constructASR1(rd, rm, immediate);
          break;
        case 6144:
          break;
      }
      op.writesPC = false;
    } else if ((instruction & 57344) == 8192) {
      var immediate = instruction & 255;
      var rn = (instruction & 1792) >> 8;
      switch (instruction & 6144) {
        case 0:
          op = this.thumbCompiler.constructMOV1(rn, immediate);
          break;
        case 2048:
          op = this.thumbCompiler.constructCMP1(rn, immediate);
          break;
        case 4096:
          op = this.thumbCompiler.constructADD2(rn, immediate);
          break;
        case 6144:
          op = this.thumbCompiler.constructSUB2(rn, immediate);
          break;
      }
      op.writesPC = false;
    } else if ((instruction & 63488) == 18432) {
      var rd = (instruction & 1792) >> 8;
      var immediate = (instruction & 255) << 2;
      op = this.thumbCompiler.constructLDR3(rd, immediate);
      op.writesPC = false;
    } else if ((instruction & 61440) == 20480) {
      var rd = instruction & 7;
      var rn = (instruction & 56) >> 3;
      var rm = (instruction & 448) >> 6;
      var opcode = instruction & 3584;
      switch (opcode) {
        case 0:
          op = this.thumbCompiler.constructSTR2(rd, rn, rm);
          break;
        case 512:
          op = this.thumbCompiler.constructSTRH2(rd, rn, rm);
          break;
        case 1024:
          op = this.thumbCompiler.constructSTRB2(rd, rn, rm);
          break;
        case 1536:
          op = this.thumbCompiler.constructLDRSB(rd, rn, rm);
          break;
        case 2048:
          op = this.thumbCompiler.constructLDR2(rd, rn, rm);
          break;
        case 2560:
          op = this.thumbCompiler.constructLDRH2(rd, rn, rm);
          break;
        case 3072:
          op = this.thumbCompiler.constructLDRB2(rd, rn, rm);
          break;
        case 3584:
          op = this.thumbCompiler.constructLDRSH(rd, rn, rm);
          break;
      }
      op.writesPC = false;
    } else if ((instruction & 57344) == 24576) {
      var rd = instruction & 7;
      var rn = (instruction & 56) >> 3;
      var immediate = (instruction & 1984) >> 4;
      var b = instruction & 4096;
      if (b) {
        immediate >>= 2;
      }
      var load = instruction & 2048;
      if (load) {
        if (b) {
          op = this.thumbCompiler.constructLDRB1(rd, rn, immediate);
        } else {
          op = this.thumbCompiler.constructLDR1(rd, rn, immediate);
        }
      } else {
        if (b) {
          op = this.thumbCompiler.constructSTRB1(rd, rn, immediate);
        } else {
          op = this.thumbCompiler.constructSTR1(rd, rn, immediate);
        }
      }
      op.writesPC = false;
    } else if ((instruction & 62976) == 46080) {
      var r = !!(instruction & 256);
      var rs = instruction & 255;
      if (instruction & 2048) {
        op = this.thumbCompiler.constructPOP(rs, r);
        op.writesPC = r;
        op.fixedJump = false;
      } else {
        op = this.thumbCompiler.constructPUSH(rs, r);
        op.writesPC = false;
      }
    } else if (instruction & 32768) {
      switch (instruction & 28672) {
        case 0:
          var rd = instruction & 7;
          var rn = (instruction & 56) >> 3;
          var immediate = (instruction & 1984) >> 5;
          if (instruction & 2048) {
            op = this.thumbCompiler.constructLDRH1(
              rd,
              rn,
              immediate
            );
          } else {
            op = this.thumbCompiler.constructSTRH1(
              rd,
              rn,
              immediate
            );
          }
          op.writesPC = false;
          break;
        case 4096:
          var rd = (instruction & 1792) >> 8;
          var immediate = (instruction & 255) << 2;
          var load = instruction & 2048;
          if (load) {
            op = this.thumbCompiler.constructLDR4(rd, immediate);
          } else {
            op = this.thumbCompiler.constructSTR3(rd, immediate);
          }
          op.writesPC = false;
          break;
        case 8192:
          var rd = (instruction & 1792) >> 8;
          var immediate = (instruction & 255) << 2;
          if (instruction & 2048) {
            op = this.thumbCompiler.constructADD6(rd, immediate);
          } else {
            op = this.thumbCompiler.constructADD5(rd, immediate);
          }
          op.writesPC = false;
          break;
        case 12288:
          if (!(instruction & 3840)) {
            var b = instruction & 128;
            var immediate = (instruction & 127) << 2;
            if (b) {
              immediate = -immediate;
            }
            op = this.thumbCompiler.constructADD7(immediate);
            op.writesPC = false;
          }
          break;
        case 16384:
          var rn = (instruction & 1792) >> 8;
          var rs = instruction & 255;
          if (instruction & 2048) {
            op = this.thumbCompiler.constructLDMIA(rn, rs);
          } else {
            op = this.thumbCompiler.constructSTMIA(rn, rs);
          }
          op.writesPC = false;
          break;
        case 20480:
          var cond = (instruction & 3840) >> 8;
          var immediate = instruction & 255;
          if (cond == 15) {
            op = this.thumbCompiler.constructSWI(immediate);
            op.writesPC = false;
          } else {
            if (instruction & 128) {
              immediate |= 4294967040;
            }
            immediate <<= 1;
            var condOp = this.conds[cond];
            op = this.thumbCompiler.constructB1(immediate, condOp);
            op.writesPC = true;
            op.fixedJump = true;
          }
          break;
        case 24576:
        case 28672:
          var immediate = instruction & 2047;
          var h = instruction & 6144;
          switch (h) {
            case 0:
              if (immediate & 1024) {
                immediate |= 4294965248;
              }
              immediate <<= 1;
              op = this.thumbCompiler.constructB2(immediate);
              op.writesPC = true;
              op.fixedJump = true;
              break;
            case 2048:
              break;
            case 4096:
              if (immediate & 1024) {
                immediate |= 4294966272;
              }
              immediate <<= 12;
              op = this.thumbCompiler.constructBL1(immediate);
              op.writesPC = false;
              break;
            case 6144:
              op = this.thumbCompiler.constructBL2(immediate);
              op.writesPC = true;
              op.fixedJump = false;
              break;
          }
          break;
        default:
          this.WARN(
            "Undefined instruction: 0x" + instruction.toString(16)
          );
      }
    } else {
      throw "Bad opcode: 0x" + instruction.toString(16);
    }
    op.execMode = this.MODE_THUMB;
    op.fixedJump = op.fixedJump || false;
    return op;
  }
}
