// ============================================================================
//  HSG·OJ — Problem & Exam Sharing Module + Zero-Dependency Offline SVG QR Code
//  - Pure ISO/IEC 18004 QR Code encoder (Byte mode, EC Level M, Auto V1..V10)
//  - Crisp vector SVG QR + 1-click high-res PNG QR download
//  - 1-click Copy Direct Link, Zalo/Messenger/Classroom Card, & Markdown Text
//  - Supports single Problem (Roadmap & Official Exam) and full 3-problem Exams
// ============================================================================

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ============================================================================
//  1. MINIMAL STANDARDS-COMPLIANT ISO/IEC 18004 QR CODE ENCODER (EC LEVEL M)
//     Versions 1..10 (up to 213 UTF-8 bytes — handles any HSG·OJ URL cleanly)
// ============================================================================
const QR_GF_EXP = new Uint8Array(512);
const QR_GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    QR_GF_EXP[i] = x;
    QR_GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) QR_GF_EXP[i] = QR_GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return (a === 0 || b === 0) ? 0 : QR_GF_EXP[QR_GF_LOG[a] + QR_GF_LOG[b]];
}

function rsGeneratorPoly(ecLen) {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = QR_GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data, ecLen) {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Uint8Array(ecLen);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ res[0];
    for (let j = 0; j < ecLen - 1; j++) res[j] = res[j + 1];
    res[ecLen - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecLen; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return res;
}

// [version]: { totalCw, ecPerBlock, blocks: [[count, dataCw], ...], align: [...] } — EC Level M
const QR_VERSIONS_M = {
  1:  { cap: 14,  ecPer: 10, blocks: [[1, 16]],          align: [] },
  2:  { cap: 26,  ecPer: 16, blocks: [[1, 28]],          align: [6, 18] },
  3:  { cap: 42,  ecPer: 26, blocks: [[1, 44]],          align: [6, 22] },
  4:  { cap: 62,  ecPer: 18, blocks: [[2, 32]],          align: [6, 26] },
  5:  { cap: 84,  ecPer: 24, blocks: [[2, 43]],          align: [6, 30] },
  6:  { cap: 106, ecPer: 16, blocks: [[4, 27]],          align: [6, 34] },
  7:  { cap: 122, ecPer: 18, blocks: [[4, 31]],          align: [6, 22, 38] },
  8:  { cap: 152, ecPer: 22, blocks: [[2, 38], [2, 39]], align: [6, 24, 42] },
  9:  { cap: 180, ecPer: 22, blocks: [[3, 36], [2, 37]], align: [6, 26, 46] },
  10: { cap: 213, ecPer: 26, blocks: [[4, 43], [1, 44]], align: [6, 28, 50] },
};

// Version information BCH(18, 6) for V7..V10
const QR_VERSION_INFO = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

// Format information BCH(15, 5) for EC Level M (00) + mask 0..7, already XORed with 0x5412
const QR_FORMAT_INFO_M = [
  0x5412, 0x5125, 0x5e7c, 0x5b4b,
  0x45f9, 0x40ce, 0x4f97, 0x4aa0,
];

function buildQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text || ''));
  let ver = 1;
  while (ver <= 10 && bytes.length > QR_VERSIONS_M[ver].cap) ver++;
  if (ver > 10) {
    // Gracefully truncate ultra-long strings if ever passed
    return buildQrMatrix(String(text || '').slice(0, 200));
  }

  const spec = QR_VERSIONS_M[ver];
  const totalDataCw = spec.blocks.reduce((s, [cnt, dcw]) => s + cnt * dcw, 0);

  // 1. Encode bit stream (Mode 0100 Byte + char count + bytes + terminator + pad)
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4);
  pushBits(bytes.length, ver <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);
  const maxBits = totalDataCw * 8;
  pushBits(0, Math.min(4, maxBits - bits.length));
  while (bits.length % 8 !== 0) bits.push(0);

  const dataCw = new Uint8Array(totalDataCw);
  for (let i = 0; i < bits.length / 8; i++) {
    let v = 0;
    for (let b = 0; b < 8; b++) v = (v << 1) | bits[i * 8 + b];
    dataCw[i] = v;
  }
  const padBytes = [0xec, 0x11];
  for (let i = bits.length / 8, pi = 0; i < totalDataCw; i++, pi ^= 1) {
    dataCw[i] = padBytes[pi];
  }

  // 2. Split into blocks & compute Reed-Solomon EC codewords
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (const [cnt, dcw] of spec.blocks) {
    for (let i = 0; i < cnt; i++) {
      const blk = dataCw.slice(offset, offset + dcw);
      offset += dcw;
      dataBlocks.push(blk);
      ecBlocks.push(rsEncode(blk, spec.ecPer));
    }
  }

  // 3. Interleave data & EC codewords into final bit sequence
  const finalCw = [];
  const maxDataLen = Math.max(...dataBlocks.map(b => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const b of dataBlocks) if (i < b.length) finalCw.push(b[i]);
  }
  for (let i = 0; i < spec.ecPer; i++) {
    for (const e of ecBlocks) finalCw.push(e[i]);
  }
  const streamBits = [];
  for (const cw of finalCw) {
    for (let b = 7; b >= 0; b--) streamBits.push((cw >>> b) & 1);
  }

  // 4. Construct module grid + function reservation mask
  const size = ver * 4 + 17;
  const grid = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setMod = (r, c, dark) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      grid[r][c] = dark ? 1 : 0;
      isFunc[r][c] = 1;
    }
  };

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr, c = c0 + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark = inOuter && (
          dr === 0 || dr === 6 || dc === 0 || dc === 6 ||
          (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)
        );
        setMod(r, c, dark);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setMod(6, i, i % 2 === 0);
    setMod(i, 6, i % 2 === 0);
  }

  // Alignment patterns
  const align = spec.align;
  for (let i = 0; i < align.length; i++) {
    for (let j = 0; j < align.length; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) continue;
      const cr = align[i], cc = align[j];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setMod(cr + dr, cc + dc, dist !== 1);
        }
      }
    }
  }

  // Dark module & reserve format info areas
  setMod(size - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
  }
  for (let i = size - 8; i < size; i++) {
    isFunc[8][i] = 1;
    isFunc[i][8] = 1;
  }

  // Version info for V7+
  if (ver >= 7 && QR_VERSION_INFO[ver]) {
    const vi = QR_VERSION_INFO[ver];
    for (let i = 0; i < 18; i++) {
      const bit = ((vi >>> i) & 1) === 1;
      const a = Math.floor(i / 3);
      const b = size - 11 + (i % 3);
      setMod(a, b, bit);
      setMod(b, a, bit);
    }
  }

  // 5. Place data bits in upward/downward 2-col zigzag
  let bitIdx = 0;
  let upward = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let step = 0; step < size; step++) {
      const r = upward ? (size - 1 - step) : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!isFunc[r][c]) {
          grid[r][c] = bitIdx < streamBits.length ? streamBits[bitIdx++] : 0;
        }
      }
    }
    upward = !upward;
  }

  // 6. Evaluate all 8 masks & pick lowest penalty
  const maskFns = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2 + (r * c) % 3) === 0,
    (r, c) => (((r * c) % 2 + (r * c) % 3) % 2) === 0,
    (r, c) => (((r + c) % 2 + (r * c) % 3) % 2) === 0,
  ];

  const writeFormat = (mat, maskId) => {
    const bits15 = QR_FORMAT_INFO_M[maskId];
    const bit = (i) => (bits15 >>> i) & 1;
    // Around top-left
    for (let i = 0; i <= 5; i++) mat[8][i] = bit(14 - i);
    mat[8][7] = bit(8);
    mat[8][8] = bit(7);
    mat[7][8] = bit(6);
    for (let i = 0; i <= 5; i++) mat[5 - i][8] = bit(5 - i);
    // Bottom-left & top-right
    for (let i = 0; i <= 6; i++) mat[size - 1 - i][8] = bit(14 - i);
    for (let i = 0; i <= 7; i++) mat[8][size - 8 + i] = bit(7 - i);
  };

  const scorePenalty = (mat) => {
    let score = 0;
    // Rule 1: Runs of >=5 same color
    for (let r = 0; r < size; r++) {
      let runC = mat[r][0], runLen = 1;
      for (let c = 1; c < size; c++) {
        if (mat[r][c] === runC) {
          runLen++;
          if (runLen === 5) score += 3;
          else if (runLen > 5) score += 1;
        } else {
          runC = mat[r][c];
          runLen = 1;
        }
      }
    }
    for (let c = 0; c < size; c++) {
      let runC = mat[0][c], runLen = 1;
      for (let r = 1; r < size; r++) {
        if (mat[r][c] === runC) {
          runLen++;
          if (runLen === 5) score += 3;
          else if (runLen > 5) score += 1;
        } else {
          runC = mat[r][c];
          runLen = 1;
        }
      }
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const v = mat[r][c];
        if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) score += 3;
      }
    }
    // Rule 4: Balance
    let dark = 0;
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) dark += mat[r][c];
    const pct = (dark * 100) / (size * size);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  };

  let bestMat = null;
  let bestScore = Infinity;
  for (let m = 0; m < 8; m++) {
    const fn = maskFns[m];
    const cand = grid.map((row, r) => {
      const nr = new Uint8Array(size);
      for (let c = 0; c < size; c++) {
        nr[c] = isFunc[r][c] ? row[c] : (fn(r, c) ? (row[c] ^ 1) : row[c]);
      }
      return nr;
    });
    writeFormat(cand, m);
    const pen = scorePenalty(cand);
    if (pen < bestScore) {
      bestScore = pen;
      bestMat = cand;
    }
  }
  return bestMat;
}

export function generateQrSvg(text, { sizePx = 176, fg = '#0f172a', bg = '#ffffff', quiet = 3 } = {}) {
  const mat = buildQrMatrix(text);
  const n = mat.length;
  const full = n + quiet * 2;
  const parts = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (mat[r][c]) {
        parts.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${full} ${full}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" role="img" aria-label="Mã QR chia sẻ">
    <rect width="${full}" height="${full}" fill="${bg}"/>
    <path d="${parts.join('')}" fill="${fg}"/>
  </svg>`;
}

function downloadQrPng(svgStr, fileName = 'HSGOJ_QR.png', titleCaption = '') {
  const img = new Image();
  const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  img.onload = () => {
    const pad = 28;
    const capH = titleCaption ? 34 : 0;
    const qrSize = 420;
    const canvas = document.createElement('canvas');
    canvas.width = qrSize + pad * 2;
    canvas.height = qrSize + pad * 2 + capH;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, pad, pad, qrSize, qrSize);
    if (titleCaption) {
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 16px "Segoe UI", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(titleCaption.slice(0, 48), canvas.width / 2, qrSize + pad + 24);
    }
    URL.revokeObjectURL(url);
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = fileName.replace(/[^a-zA-Z0-9._-]+/g, '_');
    document.body.appendChild(a);
    a.click();
    setTimeout(() => a.remove(), 200);
  };
  img.src = url;
}

// ============================================================================
//  2. HTML -> CLEAN READABLE MARKDOWN / TEXT SUMMARY CONVERTER
// ============================================================================
function htmlToPlainText(html) {
  const tmp = document.createElement('div');
  tmp.innerHTML = String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ');
  return (tmp.textContent || tmp.innerText || '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildProblemMarkdownSummary(prob, displayCode, shareUrl) {
  const lines = [];
  lines.push(`# ${prob.name} (${displayCode})`);
  if (prob.sourceExam) lines.push(`> 📜 Nguồn đề: ${prob.sourceExam}`);
  lines.push(`- **Độ khó / Rate:** ${prob.rating ? `Rate ${prob.rating} (${prob.tier || ''})` : (prob.diffLabel || 'HSG THPT')} · **Điểm:** ${prob.points} (${prob.testCount || 20} test)`);
  lines.push(`- **Giới hạn:** Thời gian ${prob.timeLimit || '1.0 giây'} · Bộ nhớ ${prob.memLimit || prob.memoryLimit || '256 MB'}`);
  lines.push(`- **Link làm bài & chấm tự động C++17:** ${shareUrl}`);
  lines.push('');
  lines.push('## Đề bài');
  lines.push(htmlToPlainText(prob.statementHtml));
  lines.push('');
  lines.push(`## Dữ liệu vào (${displayCode}.INP)`);
  lines.push(htmlToPlainText(prob.inputHtml));
  lines.push('');
  lines.push(`## Kết quả ra (${displayCode}.OUT)`);
  lines.push(htmlToPlainText(prob.outputHtml));
  if (Array.isArray(prob.samples) && prob.samples.length) {
    lines.push('');
    lines.push('## Ví dụ minh họa');
    prob.samples.forEach((s, i) => {
      lines.push(`**Ví dụ ${i + 1}:**`);
      lines.push('```text');
      lines.push(`// ${displayCode}.INP`);
      lines.push(String(s.inp || '').trim());
      lines.push(`// ${displayCode}.OUT`);
      lines.push(String(s.out || '').trim());
      lines.push('```');
    });
  }
  if (Array.isArray(prob.subtasksTable) && prob.subtasksTable.length) {
    lines.push('');
    lines.push('## Ràng buộc & Subtask');
    for (const row of prob.subtasksTable) {
      const [s, pct, lim] = Array.isArray(row) ? row : [row.sub, row.pct, row.limit];
      lines.push(`- **${s}** (${pct}): ${htmlToPlainText(lim)}`);
    }
  }
  return lines.join('\n');
}

function buildProblemChatInvite(prob, displayCode, shareUrl) {
  const parts = [
    `📘 [HSG·OJ] Thử sức bài: ${prob.name} (${displayCode})`,
  ];
  if (prob.sourceExam) parts.push(`📜 ${prob.sourceExam}`);
  const meta = [];
  if (prob.rating) meta.push(`Rate ${prob.rating}`);
  else if (prob.diffLabel) meta.push(prob.diffLabel);
  if (Array.isArray(prob.tags) && prob.tags.length) meta.push(prob.tags.slice(0, 3).join(', '));
  if (meta.length) parts.push(`🎯 ${meta.join(' · ')}`);
  parts.push(`💻 Code C++17 & chấm 20 test trực tiếp tại:\n${shareUrl}`);
  return parts.join('\n');
}

// ============================================================================
//  3. INTERACTIVE SHARE MODAL (PROBLEM OR FULL EXAM)
// ============================================================================
function ensureShareModalBackdrop() {
  let backdrop = document.getElementById('shareEntityBackdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'shareEntityBackdrop';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.remove('open');
    });
  }
  return backdrop;
}

async function copyTextReliable(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (_) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      return true;
    } catch (__) {
      return false;
    }
  }
}

export function openShareProblemModal({ prob, displayCode = '', onToast = null } = {}) {
  if (!prob) return;
  const backdrop = ensureShareModalBackdrop();
  const codeShown = displayCode || prob.alias || prob.code;
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const shareUrl = `${baseUrl}#/problem/${encodeURIComponent(codeShown)}`;
  const qrSvg = generateQrSvg(shareUrl, { sizePx: 174 });
  const chatMsg = buildProblemChatInvite(prob, codeShown, shareUrl);
  const mdText = buildProblemMarkdownSummary(prob, codeShown, shareUrl);
  const canNativeShare = typeof navigator.share === 'function';

  backdrop.innerHTML = `
    <div class="modal share-modal" style="width:min(650px, 96vw);">
      <div class="modal-hdr">
        <div>
          <h3 style="margin:0;color:var(--text-strong);font-size:16.5px;">🔗 Chia Sẻ Đề Bài HSG·OJ</h3>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
            Gửi link, quét mã QR trực tiếp hoặc sao chép tin nhắn gửi Zalo / Messenger / Google Classroom.
          </div>
        </div>
        <button type="button" class="btn btn-sm" id="btnCloseShareModal">✕</button>
      </div>

      <div class="share-hero-card">
        <div class="share-hero-left">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
            <span class="prob-alias-pill mono">${esc(codeShown)}</span>
            ${prob.rating ? `<span class="rate-pill ${prob.tierClass || 'tier-basic'}" style="font-size:11px;padding:1.5px 7px;"><span class="elo">Rate ${prob.rating}</span></span>` : ''}
            <span class="tag-chip mono">${prob.testCount || 20} tests · ${prob.points}đ</span>
          </div>
          <div class="share-prob-title">${esc(prob.name)}</div>
          ${prob.sourceExam ? `<div class="share-source-cite">📜 ${esc(prob.sourceExam)}</div>` : ''}
          <div class="share-link-box">
            <input id="shareLinkInput" class="input mono share-link-inp" type="text" readonly value="${esc(shareUrl)}" />
            <button type="button" id="btnShareCopyLink" class="btn btn-primary btn-sm">📋 Copy Link</button>
          </div>
          <div class="share-actions-grid">
            <button type="button" id="btnShareCopyChat" class="btn btn-sm btn-soft">💬 Copy tin Zalo / Lớp</button>
            <button type="button" id="btnShareCopyMd" class="btn btn-sm">📝 Copy đề (Markdown)</button>
            ${canNativeShare ? `<button type="button" id="btnShareNative" class="btn btn-sm">📱 Chia sẻ thiết bị...</button>` : ''}
          </div>
        </div>
        <div class="share-qr-col">
          <div class="share-qr-frame">${qrSvg}</div>
          <div class="share-qr-cap">Quét QR để mở bài ngay</div>
          <button type="button" id="btnShareDlQr" class="btn btn-sm" style="width:100%;justify-content:center;">⬇ Tải ảnh QR (.png)</button>
        </div>
      </div>

      <details class="share-preview-details">
        <summary>👁 Xem trước mẫu tin nhắn gửi lớp học / Zalo</summary>
        <pre class="share-preview-pre">${esc(chatMsg)}</pre>
      </details>
    </div>`;

  backdrop.querySelector('#btnCloseShareModal')?.addEventListener('click', () => backdrop.classList.remove('open'));
  backdrop.querySelector('#shareLinkInput')?.addEventListener('focus', (e) => e.target.select());

  backdrop.querySelector('#btnShareCopyLink')?.addEventListener('click', async () => {
    const ok = await copyTextReliable(shareUrl);
    onToast?.(ok ? `🔗 Đã sao chép link bài ${codeShown}!` : '⚠ Không sao chép được link', ok ? 'ok' : 'warn', 2000);
  });
  backdrop.querySelector('#btnShareCopyChat')?.addEventListener('click', async () => {
    const ok = await copyTextReliable(chatMsg);
    onToast?.(ok ? `💬 Đã sao chép tin nhắn mời giải bài ${codeShown}!` : '⚠ Lỗi sao chép', ok ? 'ok' : 'warn', 2200);
  });
  backdrop.querySelector('#btnShareCopyMd')?.addEventListener('click', async () => {
    const ok = await copyTextReliable(mdText);
    onToast?.(ok ? `📝 Đã sao chép toàn văn đề ${codeShown} (Markdown)!` : '⚠ Lỗi sao chép', ok ? 'ok' : 'warn', 2200);
  });
  backdrop.querySelector('#btnShareDlQr')?.addEventListener('click', () => {
    downloadQrPng(qrSvg, `HSGOJ_QR_${codeShown}.png`, `${codeShown} — ${prob.name}`);
    onToast?.(`⬇ Đang tải ảnh QR bài ${codeShown}...`, 'ok', 1800);
  });
  backdrop.querySelector('#btnShareNative')?.addEventListener('click', async () => {
    try {
      await navigator.share({
        title: `${codeShown} — ${prob.name} | HSG·OJ`,
        text: chatMsg,
        url: shareUrl,
      });
    } catch (_) {}
  });

  backdrop.classList.add('open');
}

export function openShareExamModal({ exam, onToast = null } = {}) {
  if (!exam) return;
  const backdrop = ensureShareModalBackdrop();
  const baseUrl = `${window.location.origin}${window.location.pathname}`;
  const firstCode = exam.problems?.[0]?.code || '';
  const shareUrl = firstCode ? `${baseUrl}#/problem/${encodeURIComponent(firstCode)}` : `${baseUrl}#/contests`;
  const qrSvg = generateQrSvg(shareUrl, { sizePx: 174 });

  const probLines = (exam.problems || []).map((p, i) => `  ${i + 1}. ${p.name} (${p.alias || p.code} · ${p.points}đ)`).join('\n');
  const chatMsg = [
    `🏆 [HSG·OJ] ${exam.title} (180 phút · 20 điểm · 60 test)`,
    probLines,
    `💻 Vào làm bài & chấm tự động C++17 ngay:\n${shareUrl}`,
  ].join('\n');

  backdrop.innerHTML = `
    <div class="modal share-modal" style="width:min(650px, 96vw);">
      <div class="modal-hdr">
        <div>
          <h3 style="margin:0;color:var(--text-strong);font-size:16.5px;">🔗 Chia Sẻ Trọn Bộ Kỳ Thi</h3>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
            Chia sẻ nhanh đề thi chuẩn 3 bài tới học sinh hoặc nhóm luyện đội tuyển HSG.
          </div>
        </div>
        <button type="button" class="btn btn-sm" id="btnCloseShareModal">✕</button>
      </div>

      <div class="share-hero-card">
        <div class="share-hero-left">
          <div class="share-prob-title">${esc(exam.title)}</div>
          <div style="font-size:12.2px;color:var(--text-muted);margin:4px 0 8px 0;">
            ${(exam.problems || []).map((p, i) => `<div>• <strong>Bài ${i + 1}:</strong> ${esc(p.name)} (<span class="mono">${esc(p.alias || p.code)}</span>)</div>`).join('')}
          </div>
          <div class="share-link-box">
            <input id="shareLinkInput" class="input mono share-link-inp" type="text" readonly value="${esc(shareUrl)}" />
            <button type="button" id="btnShareCopyLink" class="btn btn-primary btn-sm">📋 Copy Link</button>
          </div>
          <div class="share-actions-grid">
            <button type="button" id="btnShareCopyChat" class="btn btn-sm btn-soft">💬 Copy thông báo gửi lớp</button>
          </div>
        </div>
        <div class="share-qr-col">
          <div class="share-qr-frame">${qrSvg}</div>
          <div class="share-qr-cap">Quét QR mở đề ngay</div>
          <button type="button" id="btnShareDlQr" class="btn btn-sm" style="width:100%;justify-content:center;">⬇ Tải ảnh QR (.png)</button>
        </div>
      </div>

      <details class="share-preview-details" open>
        <summary>👁 Mẫu tin nhắn gửi nhóm lớp</summary>
        <pre class="share-preview-pre">${esc(chatMsg)}</pre>
      </details>
    </div>`;

  backdrop.querySelector('#btnCloseShareModal')?.addEventListener('click', () => backdrop.classList.remove('open'));
  backdrop.querySelector('#shareLinkInput')?.addEventListener('focus', (e) => e.target.select());
  backdrop.querySelector('#btnShareCopyLink')?.addEventListener('click', async () => {
    const ok = await copyTextReliable(shareUrl);
    onToast?.(ok ? `🔗 Đã sao chép link ${exam.title}!` : '⚠ Lỗi sao chép', ok ? 'ok' : 'warn', 2000);
  });
  backdrop.querySelector('#btnShareCopyChat')?.addEventListener('click', async () => {
    const ok = await copyTextReliable(chatMsg);
    onToast?.(ok ? `💬 Đã sao chép tin nhắn chia sẻ ${exam.title}!` : '⚠ Lỗi sao chép', ok ? 'ok' : 'warn', 2200);
  });
  backdrop.querySelector('#btnShareDlQr')?.addEventListener('click', () => {
    downloadQrPng(qrSvg, `HSGOJ_QR_${exam.id || 'Exam'}.png`, exam.title);
    onToast?.('⬇ Đang tải ảnh QR kỳ thi...', 'ok', 1800);
  });

  backdrop.classList.add('open');
}
