class ARMCoreArm {
  constructor(cpu) {
    this.cpu = cpu;
    this.addressingMode23Immediate = [
      // 000x0
      function(rn, offset, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn];
          if (!condOp || condOp()) {
            gprs[rn] -= offset;
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      // 000xW
      null,
      null,
      null,
      // 00Ux0
      function(rn, offset, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn];
          if (!condOp || condOp()) {
            gprs[rn] += offset;
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      // 00UxW
      null,
      null,
      null,
      // 0P0x0
      function(rn, offset, condOp) {
        var gprs = cpu.gprs;
        var addr;
        var address = function() {
          return addr = gprs[rn] - offset;
        };
        address.writesPC = false;
        return address;
      },
      // 0P0xW
      function(rn, offset, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn] - offset;
          if (!condOp || condOp()) {
            gprs[rn] = addr;
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      null,
      null,
      // 0PUx0
      function(rn, offset, condOp) {
        var gprs = cpu.gprs;
        var addr;
        var address = function() {
          return addr = gprs[rn] + offset;
        };
        address.writesPC = false;
        return address;
      },
      // 0PUxW
      function(rn, offset, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn] + offset;
          if (!condOp || condOp()) {
            gprs[rn] = addr;
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      null,
      null
    ];
    this.addressingMode23Register = [
      // I00x0
      function(rn, rm, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn];
          if (!condOp || condOp()) {
            gprs[rn] -= gprs[rm];
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      // I00xW
      null,
      null,
      null,
      // I0Ux0
      function(rn, rm, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn];
          if (!condOp || condOp()) {
            gprs[rn] += gprs[rm];
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      // I0UxW
      null,
      null,
      null,
      // IP0x0
      function(rn, rm, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          return gprs[rn] - gprs[rm];
        };
        address.writesPC = false;
        return address;
      },
      // IP0xW
      function(rn, rm, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn] - gprs[rm];
          if (!condOp || condOp()) {
            gprs[rn] = addr;
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      null,
      null,
      // IPUx0
      function(rn, rm, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn] + gprs[rm];
          return addr;
        };
        address.writesPC = false;
        return address;
      },
      // IPUxW
      function(rn, rm, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn] + gprs[rm];
          if (!condOp || condOp()) {
            gprs[rn] = addr;
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      null,
      null
    ];
    this.addressingMode2RegisterShifted = [
      // I00x0
      function(rn, shiftOp, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn];
          if (!condOp || condOp()) {
            shiftOp();
            gprs[rn] -= cpu.shifterOperand;
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      // I00xW
      null,
      null,
      null,
      // I0Ux0
      function(rn, shiftOp, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          var addr = gprs[rn];
          if (!condOp || condOp()) {
            shiftOp();
            gprs[rn] += cpu.shifterOperand;
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      // I0UxW
      null,
      null,
      null,
      // IP0x0
      function(rn, shiftOp, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          shiftOp();
          return gprs[rn] - cpu.shifterOperand;
        };
        address.writesPC = false;
        return address;
      },
      // IP0xW
      function(rn, shiftOp, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          shiftOp();
          var addr = gprs[rn] - cpu.shifterOperand;
          if (!condOp || condOp()) {
            gprs[rn] = addr;
          }
          return addr;
        };
        address.writesPC = rn == cpu.PC;
        return address;
      },
      null,
      null,
      // IPUx0
      function(rn, shiftOp, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          shiftOp();
          return gprs[rn] + cpu.shifterOperand;
        };
        address.writesPC = false;
        return address;
      },
      // IPUxW
      function(rn, shiftOp, condOp) {
        var gprs = cpu.gprs;
        var address = function() {
          shiftOp();
          var addr = gprs[rn] + cpu.shifterOperand;
          if (!condOp || condOp()) {
            gprs[rn] = addr;
          }
          return addr;
        };
        address.writePC = rn == cpu.PC;
        return address;
      },
      null,
      null
    ];
  }
  constructAddressingMode1ASR(rs, rm) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      ++cpu.cycles;
      var shift = gprs[rs];
      if (rs == cpu.PC) {
        shift += 4;
      }
      shift &= 255;
      var shiftVal = gprs[rm];
      if (rm == cpu.PC) {
        shiftVal += 4;
      }
      if (shift == 0) {
        cpu.shifterOperand = shiftVal;
        cpu.shifterCarryOut = cpu.cpsrC;
      } else if (shift < 32) {
        cpu.shifterOperand = shiftVal >> shift;
        cpu.shifterCarryOut = shiftVal & 1 << shift - 1;
      } else if (gprs[rm] >> 31) {
        cpu.shifterOperand = 4294967295;
        cpu.shifterCarryOut = 2147483648;
      } else {
        cpu.shifterOperand = 0;
        cpu.shifterCarryOut = 0;
      }
    };
  }
  constructAddressingMode1Immediate(immediate) {
    var cpu = this.cpu;
    return function() {
      cpu.shifterOperand = immediate;
      cpu.shifterCarryOut = cpu.cpsrC;
    };
  }
  constructAddressingMode1ImmediateRotate(immediate, rotate) {
    var cpu = this.cpu;
    return function() {
      cpu.shifterOperand = immediate >>> rotate | immediate << 32 - rotate;
      cpu.shifterCarryOut = cpu.shifterOperand >> 31;
    };
  }
  constructAddressingMode1LSL(rs, rm) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      ++cpu.cycles;
      var shift = gprs[rs];
      if (rs == cpu.PC) {
        shift += 4;
      }
      shift &= 255;
      var shiftVal = gprs[rm];
      if (rm == cpu.PC) {
        shiftVal += 4;
      }
      if (shift == 0) {
        cpu.shifterOperand = shiftVal;
        cpu.shifterCarryOut = cpu.cpsrC;
      } else if (shift < 32) {
        cpu.shifterOperand = shiftVal << shift;
        cpu.shifterCarryOut = shiftVal & 1 << 32 - shift;
      } else if (shift == 32) {
        cpu.shifterOperand = 0;
        cpu.shifterCarryOut = shiftVal & 1;
      } else {
        cpu.shifterOperand = 0;
        cpu.shifterCarryOut = 0;
      }
    };
  }
  constructAddressingMode1LSR(rs, rm) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      ++cpu.cycles;
      var shift = gprs[rs];
      if (rs == cpu.PC) {
        shift += 4;
      }
      shift &= 255;
      var shiftVal = gprs[rm];
      if (rm == cpu.PC) {
        shiftVal += 4;
      }
      if (shift == 0) {
        cpu.shifterOperand = shiftVal;
        cpu.shifterCarryOut = cpu.cpsrC;
      } else if (shift < 32) {
        cpu.shifterOperand = shiftVal >>> shift;
        cpu.shifterCarryOut = shiftVal & 1 << shift - 1;
      } else if (shift == 32) {
        cpu.shifterOperand = 0;
        cpu.shifterCarryOut = shiftVal >> 31;
      } else {
        cpu.shifterOperand = 0;
        cpu.shifterCarryOut = 0;
      }
    };
  }
  constructAddressingMode1ROR(rs, rm) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      ++cpu.cycles;
      var shift = gprs[rs];
      if (rs == cpu.PC) {
        shift += 4;
      }
      shift &= 255;
      var shiftVal = gprs[rm];
      if (rm == cpu.PC) {
        shiftVal += 4;
      }
      var rotate = shift & 31;
      if (shift == 0) {
        cpu.shifterOperand = shiftVal;
        cpu.shifterCarryOut = cpu.cpsrC;
      } else if (rotate) {
        cpu.shifterOperand = gprs[rm] >>> rotate | gprs[rm] << 32 - rotate;
        cpu.shifterCarryOut = shiftVal & 1 << rotate - 1;
      } else {
        cpu.shifterOperand = shiftVal;
        cpu.shifterCarryOut = shiftVal >> 31;
      }
    };
  }
  constructAddressingMode23Immediate(instruction, immediate, condOp) {
    var rn = (instruction & 983040) >> 16;
    return this.addressingMode23Immediate[(instruction & 27262976) >> 21](
      rn,
      immediate,
      condOp
    );
  }
  constructAddressingMode23Register(instruction, rm, condOp) {
    var rn = (instruction & 983040) >> 16;
    return this.addressingMode23Register[(instruction & 27262976) >> 21](
      rn,
      rm,
      condOp
    );
  }
  constructAddressingMode2RegisterShifted(instruction, shiftOp, condOp) {
    var rn = (instruction & 983040) >> 16;
    return this.addressingMode2RegisterShifted[(instruction & 27262976) >> 21](rn, shiftOp, condOp);
  }
  constructAddressingMode4(immediate, rn) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      var addr = gprs[rn] + immediate;
      return addr;
    };
  }
  constructAddressingMode4Writeback(immediate, offset, rn, overlap) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function(writeInitial) {
      var addr = gprs[rn] + immediate;
      if (writeInitial && overlap) {
        cpu.mmu.store32(gprs[rn] + immediate - 4, gprs[rn]);
      }
      gprs[rn] += offset;
      return addr;
    };
  }
  constructADC(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var shifterOperand = (cpu.shifterOperand >>> 0) + !!cpu.cpsrC;
      gprs[rd] = (gprs[rn] >>> 0) + shifterOperand;
    };
  }
  constructADCS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var shifterOperand = (cpu.shifterOperand >>> 0) + !!cpu.cpsrC;
      var d = (gprs[rn] >>> 0) + shifterOperand;
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = d >> 31;
        cpu.cpsrZ = !(d & 4294967295);
        cpu.cpsrC = d > 4294967295;
        cpu.cpsrV = gprs[rn] >> 31 == shifterOperand >> 31 && gprs[rn] >> 31 != d >> 31 && shifterOperand >> 31 != d >> 31;
      }
      gprs[rd] = d;
    };
  }
  constructADD(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = (gprs[rn] >>> 0) + (cpu.shifterOperand >>> 0);
    };
  }
  constructADDS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var d = (gprs[rn] >>> 0) + (cpu.shifterOperand >>> 0);
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = d >> 31;
        cpu.cpsrZ = !(d & 4294967295);
        cpu.cpsrC = d > 4294967295;
        cpu.cpsrV = gprs[rn] >> 31 == cpu.shifterOperand >> 31 && gprs[rn] >> 31 != d >> 31 && cpu.shifterOperand >> 31 != d >> 31;
      }
      gprs[rd] = d;
    };
  }
  constructAND(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = gprs[rn] & cpu.shifterOperand;
    };
  }
  constructANDS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = gprs[rn] & cpu.shifterOperand;
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = gprs[rd] >> 31;
        cpu.cpsrZ = !(gprs[rd] & 4294967295);
        cpu.cpsrC = cpu.shifterCarryOut;
      }
    };
  }
  constructB(immediate, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      if (condOp && !condOp()) {
        cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
        return;
      }
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      gprs[cpu.PC] += immediate;
    };
  }
  constructBIC(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = gprs[rn] & ~cpu.shifterOperand;
    };
  }
  constructBICS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = gprs[rn] & ~cpu.shifterOperand;
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = gprs[rd] >> 31;
        cpu.cpsrZ = !(gprs[rd] & 4294967295);
        cpu.cpsrC = cpu.shifterCarryOut;
      }
    };
  }
  constructBL(immediate, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      if (condOp && !condOp()) {
        cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
        return;
      }
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      gprs[cpu.LR] = gprs[cpu.PC] - 4;
      gprs[cpu.PC] += immediate;
    };
  }
  constructBX(rm, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      if (condOp && !condOp()) {
        cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
        return;
      }
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      cpu.switchExecMode(gprs[rm] & 1);
      gprs[cpu.PC] = gprs[rm] & 4294967294;
    };
  }
  constructCMN(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var aluOut = (gprs[rn] >>> 0) + (cpu.shifterOperand >>> 0);
      cpu.cpsrN = aluOut >> 31;
      cpu.cpsrZ = !(aluOut & 4294967295);
      cpu.cpsrC = aluOut > 4294967295;
      cpu.cpsrV = gprs[rn] >> 31 == cpu.shifterOperand >> 31 && gprs[rn] >> 31 != aluOut >> 31 && cpu.shifterOperand >> 31 != aluOut >> 31;
    };
  }
  constructCMP(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var aluOut = gprs[rn] - cpu.shifterOperand;
      cpu.cpsrN = aluOut >> 31;
      cpu.cpsrZ = !(aluOut & 4294967295);
      cpu.cpsrC = gprs[rn] >>> 0 >= cpu.shifterOperand >>> 0;
      cpu.cpsrV = gprs[rn] >> 31 != cpu.shifterOperand >> 31 && gprs[rn] >> 31 != aluOut >> 31;
    };
  }
  constructEOR(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = gprs[rn] ^ cpu.shifterOperand;
    };
  }
  constructEORS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = gprs[rn] ^ cpu.shifterOperand;
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = gprs[rd] >> 31;
        cpu.cpsrZ = !(gprs[rd] & 4294967295);
        cpu.cpsrC = cpu.shifterCarryOut;
      }
    };
  }
  constructLDM(rs, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    var mmu = cpu.mmu;
    return function() {
      mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      var addr = address(false);
      var total = 0;
      var m, i;
      for (m = rs, i = 0; m; m >>= 1, ++i) {
        if (m & 1) {
          gprs[i] = mmu.load32(addr & 4294967292);
          addr += 4;
          ++total;
        }
      }
      mmu.waitMulti32(addr, total);
      ++cpu.cycles;
    };
  }
  constructLDMS(rs, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    var mmu = cpu.mmu;
    return function() {
      mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      var addr = address(false);
      var total = 0;
      var mode = cpu.mode;
      cpu.switchMode(cpu.MODE_SYSTEM);
      var m, i;
      for (m = rs, i = 0; m; m >>= 1, ++i) {
        if (m & 1) {
          gprs[i] = mmu.load32(addr & 4294967292);
          addr += 4;
          ++total;
        }
      }
      cpu.switchMode(mode);
      mmu.waitMulti32(addr, total);
      ++cpu.cycles;
    };
  }
  constructLDR(rd, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      var addr = address();
      gprs[rd] = cpu.mmu.load32(addr);
      cpu.mmu.wait32(addr);
      ++cpu.cycles;
    };
  }
  constructLDRB(rd, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      var addr = address();
      gprs[rd] = cpu.mmu.loadU8(addr);
      cpu.mmu.wait(addr);
      ++cpu.cycles;
    };
  }
  constructLDRH(rd, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      var addr = address();
      gprs[rd] = cpu.mmu.loadU16(addr);
      cpu.mmu.wait(addr);
      ++cpu.cycles;
    };
  }
  constructLDRSB(rd, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      var addr = address();
      gprs[rd] = cpu.mmu.load8(addr);
      cpu.mmu.wait(addr);
      ++cpu.cycles;
    };
  }
  constructLDRSH(rd, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      var addr = address();
      gprs[rd] = cpu.mmu.load16(addr);
      cpu.mmu.wait(addr);
      ++cpu.cycles;
    };
  }
  constructMLA(rd, rn, rs, rm, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      ++cpu.cycles;
      cpu.mmu.waitMul(rs);
      if (gprs[rm] & 4294901760 && gprs[rs] & 4294901760) {
        var hi = (gprs[rm] & 4294901760) * gprs[rs] & 4294967295;
        var lo = (gprs[rm] & 65535) * gprs[rs] & 4294967295;
        gprs[rd] = hi + lo + gprs[rn] & 4294967295;
      } else {
        gprs[rd] = gprs[rm] * gprs[rs] + gprs[rn];
      }
    };
  }
  constructMLAS(rd, rn, rs, rm, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      ++cpu.cycles;
      cpu.mmu.waitMul(rs);
      if (gprs[rm] & 4294901760 && gprs[rs] & 4294901760) {
        var hi = (gprs[rm] & 4294901760) * gprs[rs] & 4294967295;
        var lo = (gprs[rm] & 65535) * gprs[rs] & 4294967295;
        gprs[rd] = hi + lo + gprs[rn] & 4294967295;
      } else {
        gprs[rd] = gprs[rm] * gprs[rs] + gprs[rn];
      }
      cpu.cpsrN = gprs[rd] >> 31;
      cpu.cpsrZ = !(gprs[rd] & 4294967295);
    };
  }
  constructMOV(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = cpu.shifterOperand;
    };
  }
  constructMOVS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = cpu.shifterOperand;
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = gprs[rd] >> 31;
        cpu.cpsrZ = !(gprs[rd] & 4294967295);
        cpu.cpsrC = cpu.shifterCarryOut;
      }
    };
  }
  constructMRS(rd, r, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      if (r) {
        gprs[rd] = cpu.spsr;
      } else {
        gprs[rd] = cpu.packCPSR();
      }
    };
  }
  constructMSR(rm, r, instruction, immediate, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    var c = instruction & 65536;
    var f = instruction & 524288;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      var operand;
      if (instruction & 33554432) {
        operand = immediate;
      } else {
        operand = gprs[rm];
      }
      var mask = (c ? 255 : 0) | //(x ? 0x0000FF00 : 0x00000000) | // Irrelevant on ARMv4T
      //(s ? 0x00FF0000 : 0x00000000) | // Irrelevant on ARMv4T
      (f ? 4278190080 : 0);
      if (r) {
        mask &= cpu.USER_MASK | cpu.PRIV_MASK | cpu.STATE_MASK;
        cpu.spsr = cpu.spsr & ~mask | operand & mask | 16;
      } else {
        if (mask & cpu.USER_MASK) {
          cpu.cpsrN = operand >> 31;
          cpu.cpsrZ = operand & 1073741824;
          cpu.cpsrC = operand & 536870912;
          cpu.cpsrV = operand & 268435456;
        }
        if (cpu.mode != cpu.MODE_USER && mask & cpu.PRIV_MASK) {
          cpu.switchMode(operand & 15 | 16);
          cpu.cpsrI = operand & 128;
          cpu.cpsrF = operand & 64;
        }
      }
    };
  }
  constructMUL(rd, rs, rm, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      cpu.mmu.waitMul(gprs[rs]);
      if (gprs[rm] & 4294901760 && gprs[rs] & 4294901760) {
        var hi = (gprs[rm] & 4294901760) * gprs[rs] | 0;
        var lo = (gprs[rm] & 65535) * gprs[rs] | 0;
        gprs[rd] = hi + lo;
      } else {
        gprs[rd] = gprs[rm] * gprs[rs];
      }
    };
  }
  constructMULS(rd, rs, rm, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      cpu.mmu.waitMul(gprs[rs]);
      if (gprs[rm] & 4294901760 && gprs[rs] & 4294901760) {
        var hi = (gprs[rm] & 4294901760) * gprs[rs] | 0;
        var lo = (gprs[rm] & 65535) * gprs[rs] | 0;
        gprs[rd] = hi + lo;
      } else {
        gprs[rd] = gprs[rm] * gprs[rs];
      }
      cpu.cpsrN = gprs[rd] >> 31;
      cpu.cpsrZ = !(gprs[rd] & 4294967295);
    };
  }
  constructMVN(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = ~cpu.shifterOperand;
    };
  }
  constructMVNS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = ~cpu.shifterOperand;
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = gprs[rd] >> 31;
        cpu.cpsrZ = !(gprs[rd] & 4294967295);
        cpu.cpsrC = cpu.shifterCarryOut;
      }
    };
  }
  constructORR(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = gprs[rn] | cpu.shifterOperand;
    };
  }
  constructORRS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = gprs[rn] | cpu.shifterOperand;
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = gprs[rd] >> 31;
        cpu.cpsrZ = !(gprs[rd] & 4294967295);
        cpu.cpsrC = cpu.shifterCarryOut;
      }
    };
  }
  constructRSB(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = cpu.shifterOperand - gprs[rn];
    };
  }
  constructRSBS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var d = cpu.shifterOperand - gprs[rn];
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = d >> 31;
        cpu.cpsrZ = !(d & 4294967295);
        cpu.cpsrC = cpu.shifterOperand >>> 0 >= gprs[rn] >>> 0;
        cpu.cpsrV = cpu.shifterOperand >> 31 != gprs[rn] >> 31 && cpu.shifterOperand >> 31 != d >> 31;
      }
      gprs[rd] = d;
    };
  }
  constructRSC(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var n = (gprs[rn] >>> 0) + !cpu.cpsrC;
      gprs[rd] = (cpu.shifterOperand >>> 0) - n;
    };
  }
  constructRSCS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var n = (gprs[rn] >>> 0) + !cpu.cpsrC;
      var d = (cpu.shifterOperand >>> 0) - n;
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = d >> 31;
        cpu.cpsrZ = !(d & 4294967295);
        cpu.cpsrC = cpu.shifterOperand >>> 0 >= n >>> 0;
        cpu.cpsrV = cpu.shifterOperand >> 31 != n >> 31 && cpu.shifterOperand >> 31 != d >> 31;
      }
      gprs[rd] = d;
    };
  }
  constructSBC(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var shifterOperand = (cpu.shifterOperand >>> 0) + !cpu.cpsrC;
      gprs[rd] = (gprs[rn] >>> 0) - shifterOperand;
    };
  }
  constructSBCS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var shifterOperand = (cpu.shifterOperand >>> 0) + !cpu.cpsrC;
      var d = (gprs[rn] >>> 0) - shifterOperand;
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = d >> 31;
        cpu.cpsrZ = !(d & 4294967295);
        cpu.cpsrC = gprs[rn] >>> 0 >= shifterOperand >>> 0;
        cpu.cpsrV = gprs[rn] >> 31 != shifterOperand >> 31 && gprs[rn] >> 31 != d >> 31;
      }
      gprs[rd] = d;
    };
  }
  constructSMLAL(rd, rn, rs, rm, condOp) {
    var cpu = this.cpu;
    var SHIFT_32 = 1 / 4294967296;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      cpu.cycles += 2;
      cpu.mmu.waitMul(rs);
      var hi = (gprs[rm] & 4294901760) * gprs[rs];
      var lo = (gprs[rm] & 65535) * gprs[rs];
      var carry = (gprs[rn] >>> 0) + hi + lo;
      gprs[rn] = carry;
      gprs[rd] += Math.floor(carry * SHIFT_32);
    };
  }
  constructSMLALS(rd, rn, rs, rm, condOp) {
    var cpu = this.cpu;
    var SHIFT_32 = 1 / 4294967296;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      cpu.cycles += 2;
      cpu.mmu.waitMul(rs);
      var hi = (gprs[rm] & 4294901760) * gprs[rs];
      var lo = (gprs[rm] & 65535) * gprs[rs];
      var carry = (gprs[rn] >>> 0) + hi + lo;
      gprs[rn] = carry;
      gprs[rd] += Math.floor(carry * SHIFT_32);
      cpu.cpsrN = gprs[rd] >> 31;
      cpu.cpsrZ = !(gprs[rd] & 4294967295 || gprs[rn] & 4294967295);
    };
  }
  constructSMULL(rd, rn, rs, rm, condOp) {
    var cpu = this.cpu;
    var SHIFT_32 = 1 / 4294967296;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      ++cpu.cycles;
      cpu.mmu.waitMul(gprs[rs]);
      var hi = ((gprs[rm] & 4294901760) >> 0) * (gprs[rs] >> 0);
      var lo = ((gprs[rm] & 65535) >> 0) * (gprs[rs] >> 0);
      gprs[rn] = (hi & 4294967295) + (lo & 4294967295) & 4294967295;
      gprs[rd] = Math.floor(hi * SHIFT_32 + lo * SHIFT_32);
    };
  }
  constructSMULLS(rd, rn, rs, rm, condOp) {
    var cpu = this.cpu;
    var SHIFT_32 = 1 / 4294967296;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      ++cpu.cycles;
      cpu.mmu.waitMul(gprs[rs]);
      var hi = ((gprs[rm] & 4294901760) >> 0) * (gprs[rs] >> 0);
      var lo = ((gprs[rm] & 65535) >> 0) * (gprs[rs] >> 0);
      gprs[rn] = (hi & 4294967295) + (lo & 4294967295) & 4294967295;
      gprs[rd] = Math.floor(hi * SHIFT_32 + lo * SHIFT_32);
      cpu.cpsrN = gprs[rd] >> 31;
      cpu.cpsrZ = !(gprs[rd] & 4294967295 || gprs[rn] & 4294967295);
    };
  }
  constructSTM(rs, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    var mmu = cpu.mmu;
    return function() {
      if (condOp && !condOp()) {
        mmu.waitPrefetch32(gprs[cpu.PC]);
        return;
      }
      mmu.wait32(gprs[cpu.PC]);
      var addr = address(true);
      var total = 0;
      var m, i;
      for (m = rs, i = 0; m; m >>= 1, ++i) {
        if (m & 1) {
          mmu.store32(addr, gprs[i]);
          addr += 4;
          ++total;
        }
      }
      mmu.waitMulti32(addr, total);
    };
  }
  constructSTMS(rs, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    var mmu = cpu.mmu;
    return function() {
      if (condOp && !condOp()) {
        mmu.waitPrefetch32(gprs[cpu.PC]);
        return;
      }
      mmu.wait32(gprs[cpu.PC]);
      var mode = cpu.mode;
      var addr = address(true);
      var total = 0;
      var m, i;
      cpu.switchMode(cpu.MODE_SYSTEM);
      for (m = rs, i = 0; m; m >>= 1, ++i) {
        if (m & 1) {
          mmu.store32(addr, gprs[i]);
          addr += 4;
          ++total;
        }
      }
      cpu.switchMode(mode);
      mmu.waitMulti32(addr, total);
    };
  }
  constructSTR(rd, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      if (condOp && !condOp()) {
        cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
        return;
      }
      var addr = address();
      cpu.mmu.store32(addr, gprs[rd]);
      cpu.mmu.wait32(addr);
      cpu.mmu.wait32(gprs[cpu.PC]);
    };
  }
  constructSTRB(rd, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      if (condOp && !condOp()) {
        cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
        return;
      }
      var addr = address();
      cpu.mmu.store8(addr, gprs[rd]);
      cpu.mmu.wait(addr);
      cpu.mmu.wait32(gprs[cpu.PC]);
    };
  }
  constructSTRH(rd, address, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      if (condOp && !condOp()) {
        cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
        return;
      }
      var addr = address();
      cpu.mmu.store16(addr, gprs[rd]);
      cpu.mmu.wait(addr);
      cpu.mmu.wait32(gprs[cpu.PC]);
    };
  }
  constructSUB(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      gprs[rd] = gprs[rn] - cpu.shifterOperand;
    };
  }
  constructSUBS(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var d = gprs[rn] - cpu.shifterOperand;
      if (rd == cpu.PC && cpu.hasSPSR()) {
        cpu.unpackCPSR(cpu.spsr);
      } else {
        cpu.cpsrN = d >> 31;
        cpu.cpsrZ = !(d & 4294967295);
        cpu.cpsrC = gprs[rn] >>> 0 >= cpu.shifterOperand >>> 0;
        cpu.cpsrV = gprs[rn] >> 31 != cpu.shifterOperand >> 31 && gprs[rn] >> 31 != d >> 31;
      }
      gprs[rd] = d;
    };
  }
  constructSWI(immediate, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      if (condOp && !condOp()) {
        cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
        return;
      }
      cpu.irq.swi32(immediate);
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
    };
  }
  constructSWP(rd, rn, rm, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      cpu.mmu.wait32(gprs[rn]);
      cpu.mmu.wait32(gprs[rn]);
      var d = cpu.mmu.load32(gprs[rn]);
      cpu.mmu.store32(gprs[rn], gprs[rm]);
      gprs[rd] = d;
      ++cpu.cycles;
    };
  }
  constructSWPB(rd, rn, rm, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      cpu.mmu.wait(gprs[rn]);
      cpu.mmu.wait(gprs[rn]);
      var d = cpu.mmu.load8(gprs[rn]);
      cpu.mmu.store8(gprs[rn], gprs[rm]);
      gprs[rd] = d;
      ++cpu.cycles;
    };
  }
  constructTEQ(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var aluOut = gprs[rn] ^ cpu.shifterOperand;
      cpu.cpsrN = aluOut >> 31;
      cpu.cpsrZ = !(aluOut & 4294967295);
      cpu.cpsrC = cpu.shifterCarryOut;
    };
  }
  constructTST(rd, rn, shiftOp, condOp) {
    var cpu = this.cpu;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      shiftOp();
      var aluOut = gprs[rn] & cpu.shifterOperand;
      cpu.cpsrN = aluOut >> 31;
      cpu.cpsrZ = !(aluOut & 4294967295);
      cpu.cpsrC = cpu.shifterCarryOut;
    };
  }
  constructUMLAL(rd, rn, rs, rm, condOp) {
    var cpu = this.cpu;
    var SHIFT_32 = 1 / 4294967296;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      cpu.cycles += 2;
      cpu.mmu.waitMul(rs);
      var hi = ((gprs[rm] & 4294901760) >>> 0) * (gprs[rs] >>> 0);
      var lo = (gprs[rm] & 65535) * (gprs[rs] >>> 0);
      var carry = (gprs[rn] >>> 0) + hi + lo;
      gprs[rn] = carry;
      gprs[rd] += carry * SHIFT_32;
    };
  }
  constructUMLALS(rd, rn, rs, rm, condOp) {
    var cpu = this.cpu;
    var SHIFT_32 = 1 / 4294967296;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      cpu.cycles += 2;
      cpu.mmu.waitMul(rs);
      var hi = ((gprs[rm] & 4294901760) >>> 0) * (gprs[rs] >>> 0);
      var lo = (gprs[rm] & 65535) * (gprs[rs] >>> 0);
      var carry = (gprs[rn] >>> 0) + hi + lo;
      gprs[rn] = carry;
      gprs[rd] += carry * SHIFT_32;
      cpu.cpsrN = gprs[rd] >> 31;
      cpu.cpsrZ = !(gprs[rd] & 4294967295 || gprs[rn] & 4294967295);
    };
  }
  constructUMULL(rd, rn, rs, rm, condOp) {
    var cpu = this.cpu;
    var SHIFT_32 = 1 / 4294967296;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      ++cpu.cycles;
      cpu.mmu.waitMul(gprs[rs]);
      var hi = ((gprs[rm] & 4294901760) >>> 0) * (gprs[rs] >>> 0);
      var lo = ((gprs[rm] & 65535) >>> 0) * (gprs[rs] >>> 0);
      gprs[rn] = (hi & 4294967295) + (lo & 4294967295) & 4294967295;
      gprs[rd] = hi * SHIFT_32 + lo * SHIFT_32 >>> 0;
    };
  }
  constructUMULLS(rd, rn, rs, rm, condOp) {
    var cpu = this.cpu;
    var SHIFT_32 = 1 / 4294967296;
    var gprs = cpu.gprs;
    return function() {
      cpu.mmu.waitPrefetch32(gprs[cpu.PC]);
      if (condOp && !condOp()) {
        return;
      }
      ++cpu.cycles;
      cpu.mmu.waitMul(gprs[rs]);
      var hi = ((gprs[rm] & 4294901760) >>> 0) * (gprs[rs] >>> 0);
      var lo = ((gprs[rm] & 65535) >>> 0) * (gprs[rs] >>> 0);
      gprs[rn] = (hi & 4294967295) + (lo & 4294967295) & 4294967295;
      gprs[rd] = hi * SHIFT_32 + lo * SHIFT_32 >>> 0;
      cpu.cpsrN = gprs[rd] >> 31;
      cpu.cpsrZ = !(gprs[rd] & 4294967295 || gprs[rn] & 4294967295);
    };
  }
}
