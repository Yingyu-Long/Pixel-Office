/* ========================================================================= */
export const MiniQR = (() => {
  // GF(256) exp & log tables (primitive polynomial 0x11d)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenPoly(ecLen) {
    let poly = [1];
    for (let i = 0; i < ecLen; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenPoly(ecLen);
    const rem = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ rem[0];
      for (let j = 0; j < ecLen - 1; j++) rem[j] = rem[j + 1];
      rem[ecLen - 1] = 0;
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) {
          rem[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return rem;
  }

  // Version 1–6 specifications at Error Correction Level M (format EC indicator = 00)
  const VERSIONS_M = [
    null,
    { ver: 1, size: 21, dataBytes: 16, blocks: 1, ecPerBlock: 10, align: [] },
    { ver: 2, size: 25, dataBytes: 28, blocks: 1, ecPerBlock: 16, align: [6, 18] },
    { ver: 3, size: 29, dataBytes: 44, blocks: 1, ecPerBlock: 26, align: [6, 22] },
    { ver: 4, size: 33, dataBytes: 64, blocks: 2, ecPerBlock: 18, align: [6, 26] },
    { ver: 5, size: 37, dataBytes: 86, blocks: 2, ecPerBlock: 24, align: [6, 30] },
    { ver: 6, size: 41, dataBytes: 108, blocks: 4, ecPerBlock: 16, align: [6, 34] }
  ];

  function toUtf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const out = [];
    for (let i = 0; i < str.length; i++) out.push(str.charCodeAt(i) & 0xff);
    return out;
  }

  function buildCodewords(bytes, spec) {
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    // Byte mode indicator (0100) + 8-bit character count (for versions 1-9)
    pushBits(0b0100, 4);
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = spec.dataBytes * 8;
    // Terminator (up to 4 zero bits)
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);
    // Pad to byte boundary
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
      dataCw.push(byte);
    }
    // Alternating pad codewords 0xEC, 0x11
    let padToggle = 0;
    while (dataCw.length < spec.dataBytes) {
      dataCw.push(padToggle === 0 ? 0xec : 0x11);
      padToggle ^= 1;
    }

    // Split into equal blocks (all V1-V6 Level M versions have equal block sizes)
    const blockDataLen = spec.dataBytes / spec.blocks;
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < spec.blocks; b++) {
      const slice = dataCw.slice(b * blockDataLen, (b + 1) * blockDataLen);
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, spec.ecPerBlock));
    }

    // Interleave data codewords, then EC codewords
    const finalCw = [];
    for (let i = 0; i < blockDataLen; i++) {
      for (let b = 0; b < spec.blocks; b++) finalCw.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < spec.ecPerBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) finalCw.push(ecBlocks[b][i]);
    }
    return finalCw;
  }

  function computeFormatBits(mask) {
    // EC Level M indicator = 00
    const data = (0b00 << 3) | (mask & 0b111);
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) {
      if ((rem >> i) & 1) rem ^= 0x537 << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function maskPredicate(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function penaltyScore(grid, size) {
    let score = 0;
    // 1. Consecutive runs in rows & cols
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 1; c < size; c++) {
        if (grid[r][c] === grid[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }
    for (let c = 0; c < size; c++) {
      let run = 1;
      for (let r = 1; r < size; r++) {
        if (grid[r][c] === grid[r - 1][c]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
      }
    }
    // 2. 2x2 uniform blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = grid[r][c];
        if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
          score += 3;
        }
      }
    }
    // 3. Dark ratio balance
    let dark = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) if (grid[r][c]) dark++;
    }
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function encode(text) {
    const bytes = toUtf8Bytes(String(text || 'http://localhost:3000'));
    let spec = null;
    for (let v = 1; v <= 6; v++) {
      if (bytes.length <= VERSIONS_M[v].dataBytes - 2) {
        spec = VERSIONS_M[v];
        break;
      }
    }
    if (!spec) {
      // Truncate gracefully if an unusually long URL (>106 bytes) was passed
      spec = VERSIONS_M[6];
      bytes.length = spec.dataBytes - 2;
    }

    const size = spec.size;
    const base = Array.from({ length: size }, () => new Uint8Array(size));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

    const setFunc = (r, c, val) => {
      if (r < 0 || r >= size || c < 0 || c >= size) return;
      base[r][c] = val ? 1 : 0;
      isFunc[r][c] = 1;
    };

    // 1. Finder patterns + 1-module white separators
    const placeFinder = (tr, tc) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const r = tr + dr;
          const c = tc + dc;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const dark =
            inOuter &&
            (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
          setFunc(r, c, dark);
        }
      }
    };
    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    // 2. Timing patterns
    for (let i = 8; i < size - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // 3. Alignment pattern (Versions 2–6)
    if (spec.align.length > 0) {
      const centers = spec.align;
      for (const ar of centers) {
        for (const ac of centers) {
          if (isFunc[ar][ac]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
              setFunc(ar + dr, ac + dc, dark);
            }
          }
        }
      }
    }

    // 4. Reserve Format Info slots + fixed Dark Module
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunc(8, i, 0);
        setFunc(i, 8, 0);
      }
    }
    for (let i = 0; i < 8; i++) {
      setFunc(8, size - 1 - i, 0);
      setFunc(size - 1 - i, 8, 0);
    }
    setFunc(size - 8, 8, 1); // Fixed dark module (4*ver + 9, 8)

    // 5. Place interleaved data + EC bits in standard upward/downward zigzag
    const codewords = buildCodewords(bytes, spec);
    const totalBits = codewords.length * 8;
    let bitIdx = 0;
    let up = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--; // Skip vertical timing column
      for (let step = 0; step < size; step++) {
        const row = up ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (isFunc[row][c]) continue;
          let bit = 0;
          if (bitIdx < totalBits) {
            bit = (codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1;
            bitIdx++;
          }
          base[row][c] = bit;
        }
      }
      up = !up;
    }

    // 6. Pick optimal mask (0..7) and stamp BCH(15,5) format bits
    let bestGrid = null;
    let bestScore = Infinity;

    for (let mask = 0; mask < 8; mask++) {
      const grid = Array.from({ length: size }, (_, r) => {
        const row = new Uint8Array(size);
        for (let c = 0; c < size; c++) {
          row[c] = isFunc[r][c] ? base[r][c] : base[r][c] ^ (maskPredicate(mask, r, c) ? 1 : 0);
        }
        return row;
      });

      const fmt = computeFormatBits(mask);
      const bitAt = (i) => (fmt >> i) & 1;

      // Copy 1 (top-left)
      const c1 = [
        [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8],
        [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]
      ];
      for (let i = 0; i < 15; i++) {
        grid[c1[i][0]][c1[i][1]] = bitAt(14 - i);
      }

      // Copy 2 (bottom-left & top-right)
      for (let i = 0; i < 7; i++) {
        grid[size - 1 - i][8] = bitAt(14 - i);
      }
      for (let i = 0; i < 8; i++) {
        grid[8][size - 8 + i] = bitAt(7 - i);
      }

      const sc = penaltyScore(grid, size);
      if (sc < bestScore) {
        bestScore = sc;
        bestGrid = grid;
      }
    }

    return { size, modules: bestGrid };
  }

  function renderToCanvas(canvas, text) {
    const { size, modules } = encode(text);
    const quiet = 4; // ISO standard 4-module white quiet zone
    const total = size + quiet * 2;
    const scale = Math.max(3, Math.floor(160 / total));
    const pxSize = total * scale;
    canvas.width = pxSize;
    canvas.height = pxSize;

    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pxSize, pxSize);
    ctx.fillStyle = '#0f172a';

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules[r][c]) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
  }

  return { encode, renderToCanvas };
})();
