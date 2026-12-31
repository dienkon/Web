// ============================================================================
//  HSG·OJ — Client-Side A4 Problem & Exam PDF Exporter (Offline KaTeX Ready)
//  - Works on BOTH Cloud (GitHub Pages) & Local Judge for all 782+ problems
//  - Supports single problem, full 3-problem HSG Exam, and Virtual Contests
//  - Interactive A4 Preview Modal with toggles (Subtasks, Explanations, Notes)
//  - Clean vector Print-to-PDF via isolated iframe with zero UI chrome
// ============================================================================

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function cleanBackticks(html) {
  return String(html || '').replace(/`([^`\n]+)`/g, '<code class="pdf-inline">$1</code>');
}

function renderMathSafe(el) {
  if (!el || typeof window.renderMathInElement !== 'function') return;
  try {
    window.renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
      ],
      throwOnError: false,
    });
  } catch (_) {}
}

function buildSingleProblemSheetHtml(prob, idx, opts = {}) {
  const showSubtasks = opts.showSubtasks !== false;
  const showSampleNote = opts.showSampleNote !== false;
  const showScratchLines = Boolean(opts.showScratchLines);
  const isMulti = Boolean(opts.isMulti);
  const testCount = prob.testCount || 20;
  const memLim = prob.memLimit || prob.memoryLimit || '256 MB';
  const timeLim = prob.timeLimit || '1,0 giây';

  const inputBody = String(prob.inputHtml || '').trim().startsWith('<')
    ? cleanBackticks(prob.inputHtml)
    : `<ul>${cleanBackticks(prob.inputHtml)}</ul>`;
  const outputBody = String(prob.outputHtml || '').trim().startsWith('<')
    ? cleanBackticks(prob.outputHtml)
    : `<ul>${cleanBackticks(prob.outputHtml)}</ul>`;

  const subRows = (prob.subtasksTable || []).map(row => {
    const [s, pct, lim] = Array.isArray(row) ? row : [row.sub, row.pct, row.limit];
    return `<tr><td class="pdf-sub-col"><strong>${esc(s)}</strong></td><td class="pdf-pct-col">${esc(pct)}</td><td>${cleanBackticks(lim)}</td></tr>`;
  }).join('');

  const dispCode = prob.alias || prob.code;
  const samplesRows = (prob.samples || []).map((s, si) => `
    <div class="pdf-sample-block">
      <div class="pdf-sample-cap">Ví dụ ${si + 1}</div>
      <table class="pdf-sample-tbl">
        <thead>
          <tr>
            <th>${esc(dispCode)}.INP</th>
            <th>${esc(dispCode)}.OUT</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td><pre>${esc(s.inp)}</pre></td>
            <td><pre>${esc(s.out)}</pre></td>
          </tr>
        </tbody>
      </table>
    </div>`).join('');

  const titlePrefix = isMulti
    ? `BÀI ${idx + 1}. `
    : (prob.isRoadmap ? `CHUYÊN ĐỀ · ` : `BÀI ${idx + 1}. `);

  return `
    <article class="pdf-problem-block${idx > 0 ? ' pdf-page-break' : ''}">
      <div class="pdf-prob-header">
        <div class="pdf-prob-title">${titlePrefix}${esc(String(prob.name || '').toUpperCase())} <span class="pdf-prob-code">(${esc(dispCode)})</span></div>
        ${prob.sourceExam ? `<div class="pdf-prob-source">Nguồn đề: ${esc(prob.sourceExam)}</div>` : ''}
        <div class="pdf-prob-meta-bar">
          <span><strong>Tệp chương trình:</strong> ${esc(dispCode)}.CPP</span>
          <span><strong>Dữ liệu vào:</strong> ${esc(dispCode)}.INP</span>
          <span><strong>Kết quả ra:</strong> ${esc(dispCode)}.OUT</span>
          <span><strong>Thời gian:</strong> ${esc(timeLim)}</span>
          <span><strong>Bộ nhớ:</strong> ${esc(memLim)}</span>
          <span><strong>Điểm:</strong> ${esc(prob.points)} (${testCount} test)</span>
        </div>
      </div>

      <div class="pdf-section-body">${cleanBackticks(prob.statementHtml)}</div>

      <div class="pdf-sec-title">1. Dữ liệu vào (${esc(dispCode)}.INP)</div>
      <div class="pdf-section-body">${inputBody}</div>

      <div class="pdf-sec-title">2. Kết quả ra (${esc(dispCode)}.OUT)</div>
      <div class="pdf-section-body">${outputBody}</div>

      ${samplesRows ? `
        <div class="pdf-sec-title">3. Ví dụ minh họa</div>
        ${samplesRows}
      ` : ''}

      ${(showSampleNote && prob.sampleNoteHtml) ? `
        <div class="pdf-note-box">
          <div class="pdf-note-title">Giải thích ví dụ</div>
          <div>${cleanBackticks(prob.sampleNoteHtml)}</div>
        </div>
      ` : ''}

      ${(showSubtasks && subRows) ? `
        <div class="pdf-sec-title">4. Ràng buộc &amp; Chia Subtask (Tổng ${testCount} bộ test)</div>
        <table class="pdf-sub-tbl">
          <thead>
            <tr>
              <th style="width:18%;">Subtask</th>
              <th style="width:24%;">Tỷ lệ điểm</th>
              <th>Giới hạn dữ liệu</th>
            </tr>
          </thead>
          <tbody>${subRows}</tbody>
        </table>
      ` : ''}

      ${showScratchLines ? `
        <div class="pdf-scratch-box">
          <div class="pdf-scratch-hdr">Ghi chú / Phác thảo thuật toán &amp; Độ phức tạp:</div>
          <div class="pdf-scratch-line"></div>
          <div class="pdf-scratch-line"></div>
          <div class="pdf-scratch-line"></div>
          <div class="pdf-scratch-line"></div>
          <div class="pdf-scratch-line"></div>
        </div>
      ` : ''}
    </article>`;
}

function buildExamDocumentBodyHtml({ title, subtitle, durationText, problems, opts }) {
  const isMulti = problems.length > 1;
  const totalPts = problems.reduce((acc, p) => {
    const n = parseFloat(String(p.points || 0).replace(',', '.'));
    return acc + (Number.isFinite(n) ? n : 0);
  }, 0);
  const dateStr = new Date().toLocaleDateString('vi-VN');

  const probSummaryRow = isMulti
    ? `<table class="pdf-overview-tbl">
        <thead>
          <tr>
            <th>STT</th>
            <th>Tên bài</th>
            <th>File vào / ra</th>
            <th>Giới hạn thời gian</th>
            <th>Điểm tối đa</th>
          </tr>
        </thead>
        <tbody>
          ${problems.map((p, i) => {
            const dc = p.alias || p.code;
            return `
            <tr>
              <td style="text-align:center;font-weight:700;">Bài ${i + 1}</td>
              <td><strong>${esc(p.name)}</strong> (${esc(dc)})</td>
              <td class="pdf-mono">${esc(dc)}.INP / ${esc(dc)}.OUT</td>
              <td style="text-align:center;">${esc(p.timeLimit || '1,0 giây')}</td>
              <td style="text-align:center;font-weight:700;">${esc(p.points)}</td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`
    : '';

  return `
    <div class="pdf-sheet-root">
      <header class="pdf-masthead">
        <div class="pdf-mh-left">
          <div class="pdf-mh-org">HỆ THỐNG LUYỆN THI HSG·OJ</div>
          <div class="pdf-mh-sub">TIN HỌC THPT · NGÔN NGỮ C++17</div>
          <div class="pdf-mh-rule"></div>
        </div>
        <div class="pdf-mh-right">
          <div class="pdf-mh-title">${esc(title || 'ĐỀ LUYỆN THI HỌC SINH GIỎI TIN HỌC')}</div>
          <div class="pdf-mh-meta">
            ${durationText ? `Thời gian làm bài: <strong>${esc(durationText)}</strong>` : 'Đề luyện tập tự do'}
            ${isMulti ? ` · Tổng điểm: <strong>${totalPts.toFixed(1).replace('.', ',')}</strong>` : ''}
          </div>
          ${subtitle ? `<div class="pdf-mh-theme">${esc(subtitle)}</div>` : ''}
        </div>
      </header>

      ${probSummaryRow}

      <div class="pdf-problems-wrap">
        ${problems.map((p, i) => buildSingleProblemSheetHtml(p, i, { ...opts, isMulti })).join('')}
      </div>

      <footer class="pdf-footer">
        <span>— HẾT —</span>
        <span>Xuất từ HSG·OJ (${dateStr}) · Chúc thí sinh làm bài đạt kết quả cao!</span>
      </footer>
    </div>`;
}

function getPrintSheetCss() {
  return `
    @page {
      size: A4 portrait;
      margin: 14mm 15mm 15mm 15mm;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #111827;
      font-family: "Times New Roman", "Cambria", "Noto Serif", Georgia, serif;
      font-size: 11.5pt;
      line-height: 1.52;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .pdf-sheet-root {
      width: 100%;
      color: #111827;
    }
    .pdf-masthead {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      border-bottom: 2px solid #111827;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .pdf-mh-left {
      flex: 0 0 38%;
      text-align: center;
    }
    .pdf-mh-org {
      font-size: 10.5pt;
      font-weight: 700;
      letter-spacing: 0.4px;
    }
    .pdf-mh-sub {
      font-size: 9.5pt;
      font-weight: 700;
      color: #374151;
      margin-top: 2px;
    }
    .pdf-mh-rule {
      width: 48%;
      height: 1.2px;
      background: #111827;
      margin: 5px auto 0;
    }
    .pdf-mh-right {
      flex: 1 1 auto;
      text-align: center;
    }
    .pdf-mh-title {
      font-size: 12.5pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .pdf-mh-meta {
      font-size: 10.2pt;
      margin-top: 3px;
      color: #1f2937;
    }
    .pdf-mh-theme {
      font-size: 9.5pt;
      font-style: italic;
      color: #4b5563;
      margin-top: 2px;
    }
    .pdf-overview-tbl {
      width: 100%;
      border-collapse: collapse;
      margin: 0 0 16px 0;
      font-size: 10pt;
    }
    .pdf-overview-tbl th, .pdf-overview-tbl td {
      border: 1px solid #374151;
      padding: 5px 8px;
    }
    .pdf-overview-tbl th {
      background: #f3f4f6;
      font-weight: 700;
      text-align: center;
    }
    .pdf-page-break {
      page-break-before: always;
      break-before: page;
    }
    .pdf-prob-header {
      margin-bottom: 10px;
      border-left: 3.5px solid #1d4ed8;
      padding: 4px 0 4px 10px;
      background: #f8fafc;
    }
    .pdf-prob-title {
      font-size: 13pt;
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 4px;
    }
    .pdf-prob-code {
      font-family: "Consolas", "Courier New", monospace;
      color: #1d4ed8;
      font-size: 12pt;
    }
    .pdf-prob-source {
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 9.2pt;
      font-style: italic;
      font-weight: 600;
      color: #92400e;
      margin-bottom: 4px;
    }
    .pdf-prob-meta-bar {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 14px;
      font-size: 9.6pt;
      color: #334155;
      font-family: "Segoe UI", Arial, sans-serif;
    }
    .pdf-sec-title {
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 10.5pt;
      font-weight: 700;
      color: #0f172a;
      margin: 12px 0 5px 0;
      text-transform: uppercase;
      letter-spacing: 0.25px;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 2px;
      break-after: avoid;
    }
    .pdf-section-body p {
      margin: 0 0 6px 0;
      text-align: justify;
    }
    .pdf-section-body ul, .pdf-section-body ol {
      margin: 3px 0 7px 0;
      padding-left: 22px;
    }
    .pdf-section-body li {
      margin-bottom: 3px;
    }
    .pdf-inline, code.inline, code {
      font-family: "Consolas", "Courier New", monospace;
      font-size: 9.8pt;
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 3px;
      padding: 0 4px;
      color: #0f172a;
    }
    .pdf-mono {
      font-family: "Consolas", "Courier New", monospace;
      font-size: 9.5pt;
    }
    .pdf-sample-block {
      margin-bottom: 9px;
      break-inside: avoid;
    }
    .pdf-sample-cap {
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 9.3pt;
      font-weight: 700;
      color: #334155;
      margin-bottom: 3px;
    }
    .pdf-sample-tbl {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    .pdf-sample-tbl th, .pdf-sample-tbl td {
      border: 1px solid #334155;
      vertical-align: top;
      padding: 5px 8px;
    }
    .pdf-sample-tbl th {
      background: #f1f5f9;
      font-family: "Consolas", "Courier New", monospace;
      font-size: 9.6pt;
      text-align: left;
    }
    .pdf-sample-tbl pre {
      margin: 0;
      font-family: "Consolas", "Courier New", monospace;
      font-size: 9.8pt;
      line-height: 1.4;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .pdf-note-box {
      margin: 8px 0;
      padding: 7px 10px;
      border: 1px solid #93c5fd;
      border-left: 3px solid #2563eb;
      background: #eff6ff;
      border-radius: 4px;
      font-size: 10.5pt;
      break-inside: avoid;
    }
    .pdf-note-title {
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 9.5pt;
      font-weight: 700;
      color: #1d4ed8;
      margin-bottom: 3px;
    }
    .pdf-note-box p { margin: 0 0 3px 0; }
    .pdf-sub-tbl {
      width: 100%;
      border-collapse: collapse;
      font-size: 10.2pt;
      margin-top: 4px;
      break-inside: avoid;
    }
    .pdf-sub-tbl th, .pdf-sub-tbl td {
      border: 1px solid #475569;
      padding: 5px 8px;
      text-align: left;
    }
    .pdf-sub-tbl th {
      background: #f1f5f9;
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 9.5pt;
    }
    .pdf-scratch-box {
      margin-top: 14px;
      padding: 8px 10px 10px;
      border: 1px dashed #94a3b8;
      border-radius: 4px;
      break-inside: avoid;
    }
    .pdf-scratch-hdr {
      font-family: "Segoe UI", Arial, sans-serif;
      font-size: 9.2pt;
      font-weight: 700;
      color: #475569;
      margin-bottom: 8px;
    }
    .pdf-scratch-line {
      height: 22px;
      border-bottom: 1px dotted #cbd5e1;
    }
    .pdf-footer {
      margin-top: 18px;
      padding-top: 8px;
      border-top: 1px solid #cbd5e1;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
      font-size: 9.2pt;
      color: #4b5563;
      font-family: "Segoe UI", Arial, sans-serif;
    }
    .pdf-footer span:first-child {
      font-weight: 700;
      letter-spacing: 2px;
      color: #111827;
    }
    .katex { font-size: 1.04em !important; }
  `;
}

function triggerPrintIframe(renderedHtml, docTitle) {
  const katexCssUrl = new URL('./vendor/katex/katex.min.css', window.location.href).href;
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '210mm';
  iframe.style.height = '297mm';
  iframe.style.border = '0';
  iframe.style.opacity = '0';
  iframe.style.pointerEvents = 'none';
  iframe.style.zIndex = '-1';
  document.body.appendChild(iframe);

  const prevTitle = document.title;
  const safeDocTitle = String(docTitle || 'De_HSG_OJ').replace(/[\\/:*?"<>|]+/g, '_');

  const cleanup = () => {
    document.title = prevTitle;
    setTimeout(() => { try { iframe.remove(); } catch (_) {} }, 600);
  };

  const doc = iframe.contentDocument || iframe.contentWindow.document;
  doc.open();
  doc.write(`<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>${esc(safeDocTitle)}</title>
  <link rel="stylesheet" href="${esc(katexCssUrl)}" />
  <style>${getPrintSheetCss()}</style>
</head>
<body>${renderedHtml}</body>
</html>`);
  doc.close();

  const startPrint = () => {
    try {
      document.title = safeDocTitle;
      iframe.contentWindow.focus();
      iframe.contentWindow.addEventListener('afterprint', cleanup, { once: true });
      iframe.contentWindow.print();
      setTimeout(cleanup, 12000);
    } catch (_) {
      cleanup();
    }
  };

  // Wait for KaTeX stylesheet & fonts in iframe to settle before invoking Print-to-PDF
  const katexLink = doc.querySelector('link[rel="stylesheet"]');
  let fired = false;
  const fireOnce = () => {
    if (fired) return;
    fired = true;
    const fontsReady = doc.fonts?.ready ? doc.fonts.ready.catch(() => {}) : Promise.resolve();
    fontsReady.then(() => setTimeout(startPrint, 120));
  };
  if (katexLink) {
    katexLink.addEventListener('load', fireOnce, { once: true });
    katexLink.addEventListener('error', fireOnce, { once: true });
  }
  setTimeout(fireOnce, 650);
}

/**
 * Opens an interactive A4 Preview & Export-to-PDF modal.
 * @param {object} config
 *   - mode: 'single' | 'exam'
 *   - singleProb: problem object (when triggered from a Problem page)
 *   - singleIdx: index of singleProb within exam
 *   - examTitle: string (title for full exam)
 *   - examSubtitle: string
 *   - examDuration: string
 *   - examProblems: array of full problem objects (optional for 'single', required for 'exam')
 *   - fileBaseName: string (e.g. 'De_HSG_CHIA3')
 *   - onToast: function
 */
export function openProblemPdfModal({
  mode = 'single',
  singleProb = null,
  singleIdx = 0,
  examTitle = '',
  examSubtitle = '',
  examDuration = '180 phút',
  examProblems = [],
  fileBaseName = 'HSGOJ_DeBai',
  onToast = null,
} = {}) {
  let backdrop = document.getElementById('problemPdfBackdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'problemPdfBackdrop';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.remove('open');
    });
  }

  const canSwitchScope = Boolean(singleProb && Array.isArray(examProblems) && examProblems.length > 1);
  let scope = (mode === 'exam' && examProblems.length > 0) ? 'exam' : 'single';
  const opts = {
    showSubtasks: true,
    showSampleNote: true,
    showScratchLines: false,
  };

  const getActivePayload = () => {
    if (scope === 'exam' && examProblems.length > 0) {
      return {
        title: examTitle || 'ĐỀ LUYỆN THI HSG TIN HỌC THPT',
        subtitle: examSubtitle || '',
        durationText: examDuration || '180 phút',
        problems: examProblems,
        docName: `${fileBaseName}_Full`,
      };
    }
    const p = singleProb || examProblems[0];
    const dc = p?.alias || p?.code || 'DeBai';
    return {
      title: examTitle || (p?.isRoadmap ? `CHUYÊN ĐỀ LỘ TRÌNH HSG · ${p.lesson || ''}` : 'ĐỀ BÀI LUYỆN THI HSG TIN HỌC THPT'),
      subtitle: p?.sourceExam || (p?.isRoadmap ? `${p.tier || ''} · Rate ${p.rating || ''}` : (examSubtitle || p?.coreTopic || '')),
      durationText: p?.isRoadmap ? '' : (examDuration || '180 phút'),
      problems: p ? [p] : [],
      docName: `HSGOJ_${dc}`,
    };
  };

  const renderModal = () => {
    const payload = getActivePayload();
    const sheetHtml = buildExamDocumentBodyHtml({
      title: payload.title,
      subtitle: payload.subtitle,
      durationText: payload.durationText,
      problems: payload.problems,
      opts,
    });

    backdrop.innerHTML = `
      <div class="modal modal-wide pdf-export-modal">
        <div class="modal-hdr">
          <div>
            <h3 style="margin:0;color:var(--text-strong);font-size:16px;">📄 Xuất Đề Bài Ra File PDF (Chuẩn A4 · KaTeX)</h3>
            <div style="font-size:12px;color:var(--text-muted);margin-top:2px;">
              Trong hộp thoại in, chọn <strong>Lưu dưới dạng PDF (Save as PDF)</strong> để tải tệp PDF sắc nét với công thức toán học chuẩn.
            </div>
          </div>
          <button type="button" class="btn btn-sm" id="btnClosePdfModal">✕</button>
        </div>

        <div class="pdf-toolbar-bar">
          <div class="pdf-toolbar-opts">
            ${canSwitchScope ? `
              <div class="pdf-scope-seg" role="group">
                <button type="button" class="pdf-seg-btn ${scope === 'single' ? 'active' : ''}" data-pdf-scope="single">📄 Bài ${esc(singleProb.alias || singleProb.code)}</button>
                <button type="button" class="pdf-seg-btn ${scope === 'exam' ? 'active' : ''}" data-pdf-scope="exam">📚 Trọn bộ (${examProblems.length} bài)</button>
              </div>
            ` : ''}
            <label class="pdf-chk-pill">
              <input type="checkbox" id="chkPdfSubtasks" ${opts.showSubtasks ? 'checked' : ''} />
              <span>Bảng Subtask</span>
            </label>
            <label class="pdf-chk-pill">
              <input type="checkbox" id="chkPdfSampleNote" ${opts.showSampleNote ? 'checked' : ''} />
              <span>Giải thích VD</span>
            </label>
            <label class="pdf-chk-pill">
              <input type="checkbox" id="chkPdfScratch" ${opts.showScratchLines ? 'checked' : ''} />
              <span>Khung dòng kẻ nháp</span>
            </label>
          </div>
          <button type="button" id="btnDoExportPdf" class="btn btn-primary btn-sm">🖨 Lưu thành PDF / In A4</button>
        </div>

        <div class="pdf-preview-stage">
          <style id="pdfPreviewInlineStyle">${getPrintSheetCss().replace(/@page\s*\{[\s\S]*?\}/g, '').replace(/\*\s*\{[\s\S]*?\}/g, '').replace(/body\s*\{[\s\S]*?\}/g, '')}</style>
          <div id="pdfPreviewPaper" class="pdf-a4-paper">${sheetHtml}</div>
        </div>
      </div>`;

    const paperEl = backdrop.querySelector('#pdfPreviewPaper');
    renderMathSafe(paperEl);

    backdrop.querySelector('#btnClosePdfModal')?.addEventListener('click', () => backdrop.classList.remove('open'));
    backdrop.querySelectorAll('[data-pdf-scope]').forEach(btn => {
      btn.addEventListener('click', () => {
        scope = btn.dataset.pdfScope;
        renderModal();
      });
    });
    backdrop.querySelector('#chkPdfSubtasks')?.addEventListener('change', (e) => {
      opts.showSubtasks = e.target.checked;
      renderModal();
    });
    backdrop.querySelector('#chkPdfSampleNote')?.addEventListener('change', (e) => {
      opts.showSampleNote = e.target.checked;
      renderModal();
    });
    backdrop.querySelector('#chkPdfScratch')?.addEventListener('change', (e) => {
      opts.showScratchLines = e.target.checked;
      renderModal();
    });
    backdrop.querySelector('#btnDoExportPdf')?.addEventListener('click', () => {
      const htmlWithRenderedMath = paperEl ? paperEl.innerHTML : sheetHtml;
      onToast?.('📄 Đang chuẩn bị trang A4 — chọn "Lưu dưới dạng PDF" trong cửa sổ in!', 'ok', 2800);
      triggerPrintIframe(htmlWithRenderedMath, payload.docName);
    });
  };

  renderModal();
  backdrop.classList.add('open');
}
