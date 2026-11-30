/**
 * KAV Pro v9.3 — Exact Mathematical Graphie Vector Reconstruction Engine (src/graphie_engine.js)
 *
 * Reconstructs EXACT mathematical curves, vertical/horizontal asymptotes, open/closed circles,
 * unit-circle angles/coordinates, collinear geometry points, and derivative slopes directly from
 * Khan Academy's official Graphie vector files:
 *   - https://cdn.kastatic.org/ka-perseus-graphie/<hash>.svg  (Access-Control-Allow-Origin: *)
 *   - https://cdn.kastatic.org/ka-perseus-graphie/<hash>-data.json (Access-Control-Allow-Origin: *)
 *
 * Works identically in Chrome Extension MAIN/ISOLATED worlds, Userscript, Android WebView, and Node.js!
 */
(function (root) {
  'use strict';

  const GRAPHIE_CDN_BASE = 'https://cdn.kastatic.org/ka-perseus-graphie/';
  const graphieCache = new Map(); // hash -> Promise<ParsedVectorGraph | null>

  function extractGraphieHashes(text) {
    const hashes = [];
    const seen = new Set();
    const s = String(text || '');
    for (const m of s.matchAll(/ka-perseus-graphie\/([a-f0-9]{20,64})/gi)) {
      const h = m[1].toLowerCase();
      if (!seen.has(h)) {
        seen.add(h);
        hashes.push(h);
      }
    }
    return hashes;
  }

  /**
   * Parses Khan Academy Graphie JSONP payload: `svgData<hash>({ range, labels })` or plain JSON.
   */
  function parseGraphieDataJson(rawText) {
    if (!rawText) return null;
    let s = String(rawText).trim();
    const jsonpM = s.match(/^svgData[a-f0-9]+\s*\(([\s\S]*)\)\s*;?\s*$/i);
    if (jsonpM) s = jsonpM[1].trim();
    try {
      const obj = JSON.parse(s);
      if (obj && Array.isArray(obj.range)) return obj;
    } catch (_) {}
    return null;
  }

  function svgArcToSamples(x1, y1, rxIn, ryIn, phiDeg, largeArcFlag, sweepFlag, x2, y2, steps = 12) {
    if (Math.hypot(x2 - x1, y2 - y1) < 1e-6 || rxIn === 0 || ryIn === 0) {
      return { pts: [[x2, y2]], center: null };
    }
    let rx = Math.abs(rxIn);
    let ry = Math.abs(ryIn);
    const phi = ((phiDeg || 0) * Math.PI) / 180;
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);
    const dx2 = (x1 - x2) / 2;
    const dy2 = (y1 - y2) / 2;
    const x1p = cosPhi * dx2 + sinPhi * dy2;
    const y1p = -sinPhi * dx2 + cosPhi * dy2;

    const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
    if (lam > 1) {
      const s = Math.sqrt(lam);
      rx *= s;
      ry *= s;
    }

    const rx2 = rx * rx;
    const ry2 = ry * ry;
    const x1p2 = x1p * x1p;
    const y1p2 = y1p * y1p;
    const num = Math.max(0, rx2 * ry2 - rx2 * y1p2 - ry2 * x1p2);
    const den = rx2 * y1p2 + ry2 * x1p2;
    const sign = Boolean(largeArcFlag) === Boolean(sweepFlag) ? -1 : 1;
    const coef = sign * Math.sqrt(den > 1e-12 ? num / den : 0);
    const cxp = coef * ((rx * y1p) / ry);
    const cyp = coef * (-(ry * x1p) / rx);

    const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
    const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

    const vecAng = (ux, uy, vx, vy) => {
      const dot = ux * vx + uy * vy;
      const len = Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1;
      const cosA = Math.max(-1, Math.min(1, dot / len));
      return (ux * vy - uy * vx < 0 ? -1 : 1) * Math.acos(cosA);
    };

    const theta1 = vecAng(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let dTheta = vecAng((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
    if (!sweepFlag && dTheta > 0) dTheta -= 2 * Math.PI;
    if (sweepFlag && dTheta < 0) dTheta += 2 * Math.PI;

    const pts = [];
    for (let k = 1; k <= steps; k++) {
      const th = theta1 + (dTheta * k) / steps;
      const cosT = Math.cos(th);
      const sinT = Math.sin(th);
      pts.push([
        cx + cosPhi * rx * cosT - sinPhi * ry * sinT,
        cy + sinPhi * rx * cosT + cosPhi * ry * sinT
      ]);
    }
    return {
      pts,
      center: Math.abs(rx - ry) <= Math.max(1, 0.08 * rx) ? { cx, cy, r: (rx + ry) / 2 } : null
    };
  }

  /**
   * Parses SVG path `d` attribute into an array of polylines `[[[x, y], ...], ...]`.
   * Handles M/m, L/l, H/h, V/v, C/c, S/s, Q/q, T/t, A/a (sampled arcs), Z/z and compact numbers like `.5.207` or `1-2`.
   */
  function parseSvgPathToPolylines(dStr, outArcCircles = null) {
    if (!dStr) return [];
    const tokens = String(dStr).match(/[a-zA-Z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g);
    if (!tokens || tokens.length === 0) return [];

    const polylines = [];
    let curPoly = [];
    let idx = 0;
    let cmd = '';
    let cx = 0, cy = 0;
    let sx = 0, sy = 0; // subpath start
    let lastCpX = 0, lastCpY = 0;
    let lastCmd = '';

    const isNum = (tok) => tok !== undefined && !/^[a-zA-Z]$/.test(tok);
    const nextNum = () => (idx < tokens.length ? parseFloat(tokens[idx++]) : 0);

    const flush = () => {
      if (curPoly.length >= 2) polylines.push(curPoly);
      curPoly = [];
    };

    const pushPt = (x, y) => {
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      if (curPoly.length === 0) {
        curPoly.push([x, y]);
      } else {
        const prev = curPoly[curPoly.length - 1];
        if (Math.hypot(x - prev[0], y - prev[1]) > 1e-6) curPoly.push([x, y]);
      }
    };

    const sampleCubic = (x0, y0, x1, y1, x2, y2, x3, y3, steps = 8) => {
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        const u = 1 - t;
        const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
        const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
        pushPt(x, y);
      }
    };

    const sampleQuad = (x0, y0, x1, y1, x2, y2, steps = 6) => {
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        const u = 1 - t;
        const x = u * u * x0 + 2 * u * t * x1 + t * t * x2;
        const y = u * u * y0 + 2 * u * t * y1 + t * t * y2;
        pushPt(x, y);
      }
    };

    while (idx < tokens.length) {
      if (/^[a-zA-Z]$/.test(tokens[idx])) {
        cmd = tokens[idx++];
      } else if (!cmd) {
        break;
      }

      if (cmd === 'M' || cmd === 'm') {
        flush();
        const x = nextNum();
        const y = nextNum();
        cx = cmd === 'm' ? cx + x : x;
        cy = cmd === 'm' ? cy + y : y;
        sx = cx; sy = cy;
        pushPt(cx, cy);
        lastCmd = cmd;
        cmd = cmd === 'm' ? 'l' : 'L';
      } else if (cmd === 'L' || cmd === 'l') {
        while (isNum(tokens[idx])) {
          const x = nextNum();
          const y = nextNum();
          cx = cmd === 'l' ? cx + x : x;
          cy = cmd === 'l' ? cy + y : y;
          pushPt(cx, cy);
        }
        lastCmd = cmd;
      } else if (cmd === 'H' || cmd === 'h') {
        while (isNum(tokens[idx])) {
          const x = nextNum();
          cx = cmd === 'h' ? cx + x : x;
          pushPt(cx, cy);
        }
        lastCmd = cmd;
      } else if (cmd === 'V' || cmd === 'v') {
        while (isNum(tokens[idx])) {
          const y = nextNum();
          cy = cmd === 'v' ? cy + y : y;
          pushPt(cx, cy);
        }
        lastCmd = cmd;
      } else if (cmd === 'C' || cmd === 'c') {
        while (isNum(tokens[idx])) {
          const rel = cmd === 'c';
          const x1 = (rel ? cx : 0) + nextNum();
          const y1 = (rel ? cy : 0) + nextNum();
          const x2 = (rel ? cx : 0) + nextNum();
          const y2 = (rel ? cy : 0) + nextNum();
          const x3 = (rel ? cx : 0) + nextNum();
          const y3 = (rel ? cy : 0) + nextNum();
          sampleCubic(cx, cy, x1, y1, x2, y2, x3, y3);
          lastCpX = x2; lastCpY = y2;
          cx = x3; cy = y3;
        }
        lastCmd = cmd;
      } else if (cmd === 'S' || cmd === 's') {
        while (isNum(tokens[idx])) {
          const rel = cmd === 's';
          const x1 = /[CcSs]/.test(lastCmd) ? 2 * cx - lastCpX : cx;
          const y1 = /[CcSs]/.test(lastCmd) ? 2 * cy - lastCpY : cy;
          const x2 = (rel ? cx : 0) + nextNum();
          const y2 = (rel ? cy : 0) + nextNum();
          const x3 = (rel ? cx : 0) + nextNum();
          const y3 = (rel ? cy : 0) + nextNum();
          sampleCubic(cx, cy, x1, y1, x2, y2, x3, y3);
          lastCpX = x2; lastCpY = y2;
          cx = x3; cy = y3;
          lastCmd = cmd;
        }
      } else if (cmd === 'Q' || cmd === 'q') {
        while (isNum(tokens[idx])) {
          const rel = cmd === 'q';
          const x1 = (rel ? cx : 0) + nextNum();
          const y1 = (rel ? cy : 0) + nextNum();
          const x2 = (rel ? cx : 0) + nextNum();
          const y2 = (rel ? cy : 0) + nextNum();
          sampleQuad(cx, cy, x1, y1, x2, y2);
          lastCpX = x1; lastCpY = y1;
          cx = x2; cy = y2;
        }
        lastCmd = cmd;
      } else if (cmd === 'T' || cmd === 't') {
        while (isNum(tokens[idx])) {
          const rel = cmd === 't';
          const x1 = /[QqTt]/.test(lastCmd) ? 2 * cx - lastCpX : cx;
          const y1 = /[QqTt]/.test(lastCmd) ? 2 * cy - lastCpY : cy;
          const x2 = (rel ? cx : 0) + nextNum();
          const y2 = (rel ? cy : 0) + nextNum();
          sampleQuad(cx, cy, x1, y1, x2, y2);
          lastCpX = x1; lastCpY = y1;
          cx = x2; cy = y2;
          lastCmd = cmd;
        }
      } else if (cmd === 'Z' || cmd === 'z') {
        pushPt(sx, sy);
        cx = sx; cy = sy;
        flush();
        lastCmd = cmd;
      } else if (cmd === 'A' || cmd === 'a') {
        while (isNum(tokens[idx])) {
          const rel = cmd === 'a';
          const rx = nextNum();
          const ry = nextNum();
          const rot = nextNum();
          const largeArc = nextNum();
          const sweep = nextNum();
          const x = (rel ? cx : 0) + nextNum();
          const y = (rel ? cy : 0) + nextNum();
          const arcRes = svgArcToSamples(cx, cy, rx, ry, rot, largeArc, sweep, x, y, 12);
          for (const [apx, apy] of arcRes.pts) pushPt(apx, apy);
          if (outArcCircles && arcRes.center) outArcCircles.push(arcRes.center);
          cx = x; cy = y;
        }
        lastCmd = cmd;
      } else {
        // Unknown command: skip trailing numbers safely
        while (isNum(tokens[idx])) idx++;
      }
    }
    flush();
    return polylines;
  }

  function getAttr(tag, name) {
    const re = new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"|\\b${name}\\s*=\\s*'([^']*)'`, 'i');
    const m = tag.match(re);
    return m ? (m[1] !== undefined ? m[1] : m[2]) : '';
  }

  function getStyleProp(tag, prop) {
    const direct = getAttr(tag, prop);
    if (direct) return direct.trim();
    const style = getAttr(tag, 'style');
    if (!style) return '';
    const m = style.match(new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, 'i'));
    return m ? m[1].trim() : '';
  }

  function isBlackOrGridColor(col) {
    const c = String(col || '').trim().toLowerCase();
    if (!c || c === 'none' || c === 'transparent') return true;
    return /^(?:#000(?:000)?|black|#(?:ccc|ddd|eee|bbb|aaa|999|888|777|666|555|444|333)(?:[0-9a-f]{3})?|gray|grey|rgb\(\s*0\s*,\s*0\s*,\s*0\s*\))$/i.test(c);
  }

  function isWhiteColor(col) {
    const c = String(col || '').trim().toLowerCase();
    return c === '#fff' || c === '#ffffff' || c === 'white' || c === 'rgb(255, 255, 255)' || c === 'rgb(255,255,255)';
  }

  function snapCoord(v, step = 0.25, tol = 0.06) {
    const snapped = Math.round(v / step) * step;
    return Math.abs(v - snapped) <= tol ? snapped : Number(v.toFixed(3));
  }

  function cleanLabelLatex(raw) {
    let s = String(raw || '')
      .replace(/\\color\s*\{[^}]*\}/g, '')
      .replace(/\\(?:blue|red|green|purple|teal|pink|orange|gray|gold|maroon|black|white)[A-G]?\b/gi, '')
      .replace(/\\text\s*\{\s*\}/g, '')
      .replace(/\\(?:small|scriptsize|tiny|large|Large|LARGE|huge|Huge|normalsize|textbf|mathbf|mathrm|mathit|text|llap|rlap|displaystyle)\b/g, '')
      .replace(/\{\s*,\s*\}/g, '.')
      .replace(/\\,/g, '')
      .replace(/~/g, ' ')
      .trim();
    for (let k = 0; k < 4; k++) {
      const next = s.replace(/^\s*\{([\s\S]*)\}\s*$/, '$1').trim();
      if (next === s) break;
      s = next;
    }
    return s;
  }

  /**
   * Core Vector Reconstructor:
   * Combines raw Graphie SVG XML + `-data.json` object into an exact mathematical model:
   *  - fnName, plotRange, range
   *  - branches (array of exact math polylines [[x, y], ...])
   *  - vAsymptotes: [{ x, leftDir, rightDir }] (+1 = +inf, -1 = -inf)
   *  - hAsymptotes: [{ y, side }] ('left' | 'right' | 'both')
   *  - limNegInf, limPosInf (exact finite values or ±Infinity when unambiguous)
   *  - openCircles: [{ x, y }], closedCircles: [{ x, y }]
   *  - unitCircle: { points: { A: { x, y, angleDeg, angleRad }, ... }, thetaPoint, explicitCoords, explicitAngles }
   *  - geometry: { points: [{ name, x, y }], lines: [{ p1, p2 }], linePointsByLabel: { l: ['A', 'M'] } }
   *  - numericLabels: [{ val, x, y }]
   */
  function parseGraphieVector(svgText, dataJsonObj, hash = '') {
    if (!svgText && !dataJsonObj) return null;
    const svg = String(svgText || '');
    const data = typeof dataJsonObj === 'string' ? parseGraphieDataJson(dataJsonObj) : dataJsonObj;
    const range = data?.range;
    if (!Array.isArray(range) || range.length < 2) return null;

    const xMin = Number(range[0][0]);
    const xMax = Number(range[0][1]);
    const yMin = Number(range[1][0]);
    const yMax = Number(range[1][1]);
    const spanX = xMax - xMin;
    const spanY = yMax - yMin;
    if (!Number.isFinite(spanX) || !Number.isFinite(spanY) || spanX <= 0 || spanY <= 0) return null;

    let vbX = 0, vbY = 0, vbW = 0, vbH = 0;
    const vbM = svg.match(/viewBox\s*=\s*"([^"]+)"/i);
    if (vbM) {
      const nums = vbM[1].trim().split(/[\s,]+/).map(Number);
      if (nums.length === 4 && nums.every(Number.isFinite)) {
        [vbX, vbY, vbW, vbH] = nums;
      }
    }
    if (!vbW || !vbH) {
      vbW = parseFloat((svg.match(/\bwidth\s*=\s*"([^"]+)"/i) || [])[1] || '0');
      vbH = parseFloat((svg.match(/\bheight\s*=\s*"([^"]+)"/i) || [])[1] || '0');
    }
    if (!vbW || !vbH) { vbW = 300; vbH = 300; }

    const pxToMath = (px, py) => [
      xMin + ((px - vbX) / vbW) * spanX,
      yMax - ((py - vbY) / vbH) * spanY
    ];

    // Detect inner visible plot clip box (excludes top/right margin reserved for axis labels)
    let plotXMin = xMin, plotXMax = xMax, plotYMin = yMin, plotYMax = yMax;
    const clipM = svg.match(/<clipPath[^>]*>[\s\S]*?<path[^>]*d\s*=\s*"([^"]+)"/i);
    if (clipM) {
      const clipPolys = parseSvgPathToPolylines(clipM[1]);
      if (clipPolys.length > 0 && clipPolys[0].length >= 4) {
        const xs = clipPolys[0].map((p) => pxToMath(p[0], p[1])[0]);
        const ys = clipPolys[0].map((p) => pxToMath(p[0], p[1])[1]);
        plotXMin = Math.min(...xs);
        plotXMax = Math.max(...xs);
        plotYMin = Math.min(...ys);
        plotYMax = Math.max(...ys);
      }
    }

    // 1. Parse all labels from -data.json
    const labels = Array.isArray(data.labels) ? data.labels : [];
    let fnName = '';
    const letterLabels = [];
    const numericLabels = [];
    const coordLabels = [];
    const angleLabels = [];
    const lineLabels = [];
    const allParsedLabels = [];

    for (const lb of labels) {
      const rawContent = String(lb?.content || '').trim();
      const coords = Array.isArray(lb?.coordinates) && lb.coordinates.length >= 2
        ? [Number(lb.coordinates[0]), Number(lb.coordinates[1])]
        : null;
      if (!rawContent || !coords || !coords.every(Number.isFinite)) continue;
      const clean = cleanLabelLatex(rawContent);

      // Parse percentage or numeric value for general/Venn labels
      const pctM = clean.match(/^([+-]?\d+(?:\.\d+)?)\s*\\?%$/);
      let labelNum = NaN;
      let isPercentLabel = false;
      if (pctM) {
        labelNum = Number(pctM[1]);
        isPercentLabel = true;
      } else if (/^[+-]?\d+(?:\.\d+)?$/.test(clean)) {
        labelNum = Number(clean);
      }
      allParsedLabels.push({
        raw: rawContent,
        clean,
        x: coords[0],
        y: coords[1],
        fx: (coords[0] - xMin) / spanX,
        fy: (yMax - coords[1]) / spanY,
        numVal: Number.isFinite(labelNum) ? labelNum : null,
        isPercent: isPercentLabel,
        typesetAsMath: lb?.typesetAsMath !== false
      });

      // Explicit coordinate pair like (-0.99, 0.1) or (0.1; -0.99)
      const pairM = rawContent.replace(/\{\s*,\s*\}/g, '.').match(/\(\s*([+-]?\d+(?:\.\d+)?)\s*[,;]\s*([+-]?\d+(?:\.\d+)?)\s*\)/);
      if (pairM) {
        coordLabels.push({ x: Number(pairM[1]), y: Number(pairM[2]), labelPos: coords, raw: rawContent });
      }
      // Explicit angle label like 165^\circ, \frac{6\pi}{5}, 0^\circ
      if (/\\circ|\\degree|°|\\pi/.test(rawContent) && !/^\\theta$/.test(clean)) {
        angleLabels.push({ raw: rawContent, clean, pos: coords });
      }
      // Line name label like \ell
      if (/^\\ell$/.test(rawContent) || /^\\ell$/.test(clean)) {
        lineLabels.push({ name: 'l', pos: coords });
      }
      // Function name (single lowercase f, g, h, k, p, q or y=h(x) / g(x))
      const fnM = clean.replace(/\s+/g, '').match(/^(?:y=)?([fghkpq])(?:\(x\))?$/);
      if (fnM) {
        fnName = fnM[1];
      }
      // Uppercase point label (A, B, C, ..., U, L, H, I, E, M)
      if (/^[A-Z]$/.test(clean)) {
        letterLabels.push({ name: clean, x: coords[0], y: coords[1] });
      }
      // Pure number, radical (\sqrt{34}, 3\sqrt2, 2\sqrt{5}), or fraction (\frac{3}{2}) label (ignore axis tick marks sitting on x=0 or y=0!)
      const numStr = clean.trim();
      const isAxisTick = Math.abs(coords[0]) < 1e-6 || Math.abs(coords[1]) < 1e-6;
      if (!isAxisTick) {
        let parsedNum = NaN;
        if (/^[+-]?\d+(?:\.\d+)?$/.test(numStr)) {
          parsedNum = Number(numStr);
        } else {
          const radM = numStr.match(/^([+-]?\d*(?:\.\d+)?)\\sqrt\s*(?:\{\s*(\d+(?:\.\d+)?)\s*\}|(\d+))$/);
          const fracM = numStr.match(/^([+-]?)\\(?:d|t)?frac\s*(?:\{\s*(\d+(?:\.\d+)?)\s*\}\s*\{\s*(\d+(?:\.\d+)?)\s*\}|([0-9])([0-9]))$/);
          if (radM) {
            const c = (!radM[1] || radM[1] === '+') ? 1 : (radM[1] === '-' ? -1 : Number(radM[1]));
            const inner = Number(radM[2] !== undefined ? radM[2] : radM[3]);
            parsedNum = c * Math.sqrt(inner);
          } else if (fracM) {
            const fn = Number(fracM[2] !== undefined ? fracM[2] : fracM[4]);
            const fd = Number(fracM[3] !== undefined ? fracM[3] : fracM[5]);
            if (fd > 0) parsedNum = (fracM[1] === '-' ? -1 : 1) * (fn / fd);
          }
        }
        if (Number.isFinite(parsedNum)) {
          numericLabels.push({ val: parsedNum, raw: rawContent, x: coords[0], y: coords[1] });
        }
      }
    }

    // 2. Parse <path>, <ellipse>, <circle>, <rect> from SVG (skip inside <defs> / <clipPath>)
    const svgBody = svg.replace(/<defs>[\s\S]*?<\/defs>/gi, '');
    const orderedDrawTags = svgBody.match(/<(?:path|ellipse|circle|rect)\b[^>]*>/gi) || [];
    const pathTags = orderedDrawTags.filter((t) => /^<path\b/i.test(t));
    const circleTags = orderedDrawTags.filter((t) => /^<(?:ellipse|circle)\b/i.test(t));
    const svgArcCircles = [];
    const paintShapes = [];
    for (const tag of orderedDrawTags) {
      const fill = getStyleProp(tag, 'fill');
      const opacity = parseFloat(getStyleProp(tag, 'opacity') || '1');
      const fillOpacity = parseFloat(getStyleProp(tag, 'fill-opacity') || String(opacity));
      const isWhiteFill = isWhiteColor(fill);
      const isOpaqueShade =
        Boolean(fill && fill !== 'none' && fill !== 'transparent' && !isWhiteFill && !/^#000(?:000)?$|^black$/i.test(fill)) &&
        Math.max(opacity, fillOpacity) >= 0.08;
      if (!isWhiteFill && !isOpaqueShade) continue;

      if (/^<(?:ellipse|circle)\b/i.test(tag)) {
        const cxPx = parseFloat(getAttr(tag, 'cx') || 'NaN');
        const cyPx = parseFloat(getAttr(tag, 'cy') || 'NaN');
        const rxPx = parseFloat(getAttr(tag, 'rx') || getAttr(tag, 'r') || '0');
        const ryPx = parseFloat(getAttr(tag, 'ry') || getAttr(tag, 'r') || '0');
        if (Number.isFinite(cxPx) && Number.isFinite(cyPx) && rxPx > 5 && ryPx > 5) {
          const [mx, my] = pxToMath(cxPx, cyPx);
          paintShapes.push({
            kind: 'ellipse',
            shaded: isOpaqueShade,
            cx: mx,
            cy: my,
            rx: (rxPx / vbW) * spanX,
            ry: (ryPx / vbH) * spanY
          });
        }
      } else if (/^<rect\b/i.test(tag)) {
        const rx0 = parseFloat(getAttr(tag, 'x') || '0');
        const ry0 = parseFloat(getAttr(tag, 'y') || '0');
        const rw = parseFloat(getAttr(tag, 'width') || '0');
        const rh = parseFloat(getAttr(tag, 'height') || '0');
        if (rw > 10 && rh > 10) {
          const [p1x, p1y] = pxToMath(rx0, ry0);
          const [p2x, p2y] = pxToMath(rx0 + rw, ry0 + rh);
          paintShapes.push({
            kind: 'polys',
            shaded: isOpaqueShade,
            polys: [[[p1x, p1y], [p2x, p1y], [p2x, p2y], [p1x, p2y]]]
          });
        }
      } else if (/^<path\b/i.test(tag)) {
        const d = getAttr(tag, 'd');
        if (d) {
          const polys = parseSvgPathToPolylines(d).map((poly) => poly.map(([px, py]) => pxToMath(px, py)));
          if (polys.some((p) => p.length >= 3)) {
            paintShapes.push({ kind: 'polys', shaded: isOpaqueShade, polys });
          }
        }
      }
    }

    const dashedVLines = [];
    const dashedHLines = [];
    const rawCurvePolys = [];
    const blackGeomLines = [];
    const planePolygons = [];
    const shadedPolygons = [];
    const boundaryLines = [];
    const arrowHeads = [];
    const iconShapeBoxes = [];
    const rawLabels = Array.isArray(data.labels)
      ? data.labels.map((lb) => ({
          x: Array.isArray(lb?.coordinates) ? Number(lb.coordinates[0]) : NaN,
          y: Array.isArray(lb?.coordinates) ? Number(lb.coordinates[1]) : NaN,
          content: String(lb?.content || '').trim()
        })).filter((lb) => Number.isFinite(lb.x) && Number.isFinite(lb.y) && lb.content)
      : [];

    for (const tag of pathTags) {
      const d = getAttr(tag, 'd');
      if (!d) continue;
      const stroke = getStyleProp(tag, 'stroke');
      const fill = getStyleProp(tag, 'fill');
      const dash = getStyleProp(tag, 'stroke-dasharray');
      const opacity = parseFloat(getStyleProp(tag, 'opacity') || '1');
      const fillOpacity = parseFloat(getStyleProp(tag, 'fill-opacity') || String(opacity));
      const sw = parseFloat(getStyleProp(tag, 'stroke-width') || '1');
      const tfAttr = getAttr(tag, 'transform');
      const hasTransform = Boolean(tfAttr);

      if (hasTransform) {
        // Capture transformed arrowheads: `rotate(deg cx cy)` OR `translate(px, py)`
        const rotCenterM = tfAttr.match(/rotate\(\s*([+-]?\d+(?:\.\d+)?)\s*[\s,]\s*([+-]?\d+(?:\.\d+)?)\s*[\s,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/i);
        const trM = tfAttr.match(/translate\(\s*([+-]?\d+(?:\.\d+)?)\s*[\s,]\s*([+-]?\d+(?:\.\d+)?)\s*\)/i);
        if (rotCenterM) {
          const [ax, ay] = pxToMath(parseFloat(rotCenterM[2]), parseFloat(rotCenterM[3]));
          arrowHeads.push({ x: ax, y: ay, deg: parseFloat(rotCenterM[1]), stroke, fill });
        } else if (trM) {
          const [ax, ay] = pxToMath(parseFloat(trM[1]), parseFloat(trM[2]));
          const rotM = tfAttr.match(/rotate\(\s*([+-]?\d+(?:\.\d+)?)/i);
          arrowHeads.push({ x: ax, y: ay, deg: rotM ? parseFloat(rotM[1]) : NaN, stroke, fill });
        }
        continue;
      }

      const polys = parseSvgPathToPolylines(d, svgArcCircles).map((poly) => poly.map(([px, py]) => pxToMath(px, py)));
      const isDashed = Boolean(dash && dash !== '0' && dash !== 'none');

      // Capture unrotated tiny chevron or filled-triangle arrowheads (no `transform` attr)
      if (Math.max(opacity, fillOpacity) >= 0.5 && (!isBlackOrGridColor(stroke || fill) || sw >= 2) && polys.length === 1 && polys[0].length >= 3) {
        const poly0 = polys[0];
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const [px, py] of poly0) {
          if (px < minX) minX = px; if (px > maxX) maxX = px;
          if (py < minY) minY = py; if (py > maxY) maxY = py;
        }
        const diag = Math.hypot(maxX - minX, maxY - minY);
        if (diag > 1e-4 && diag < 1.35 && ((!fill || fill === 'none') || poly0.length <= 8)) {
          arrowHeads.push({ x: (minX + maxX) / 2, y: (minY + maxY) / 2, pts: poly0, deg: 0, stroke: stroke || fill, fill });
          continue;
        }
      }

      // Capture shaded inequality half-plane polygons & filled bar-chart rectangles & pictograph icon shapes
      if (fill && fill !== 'none' && !isWhiteColor(fill) && !isBlackOrGridColor(fill) && Math.max(opacity, fillOpacity) >= 0.08) {
        for (const poly of polys) {
          if (poly.length >= 2) {
            let pMinX = Infinity, pMaxX = -Infinity, pMinY = Infinity, pMaxY = -Infinity;
            for (const [px, py] of poly) {
              if (px < pMinX) pMinX = px; if (px > pMaxX) pMaxX = px;
              if (py < pMinY) pMinY = py; if (py > pMaxY) pMaxY = py;
            }
            if ((pMaxX - pMinX) < spanX * 0.65 && (pMaxY - pMinY) < spanY * 0.65 && (pMaxX - pMinX > 1e-4 || pMaxY - pMinY > 1e-4)) {
              iconShapeBoxes.push({ minX: pMinX, maxX: pMaxX, minY: pMinY, maxY: pMaxY, cx: (pMinX + pMaxX) / 2, cy: (pMinY + pMaxY) / 2 });
            }
          }
          if (poly.length >= 3) {
            let area2 = 0;
            for (let k = 0; k < poly.length; k++) {
              const pA = poly[k], pB = poly[(k + 1) % poly.length];
              area2 += pA[0] * pB[1] - pB[0] * pA[1];
            }
            const area = Math.abs(area2) * 0.5;
            if (area > 0.25) {
              shadedPolygons.push({ poly, fill, stroke, isDashed, opacity: Math.min(opacity, fillOpacity), area });
            }
          }
        }
      }

      if (opacity < 0.25) continue; // grid lines (opacity=".1")

      const recordStraightColoredLine = (poly) => {
        if (poly.length < 2) return;
        const p0 = poly[0], p1 = poly[poly.length - 1];
        const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        if (len < 0.35) return;
        let maxDev = 0;
        const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
        for (let k = 1; k < poly.length - 1; k++) {
          const dev = Math.abs(dy * poly[k][0] - dx * poly[k][1] + p1[0] * p0[1] - p1[1] * p0[0]) / len;
          if (dev > maxDev) maxDev = dev;
        }
        if (maxDev < 0.12) {
          boundaryLines.push({ p1: p0, p2: p1, stroke, isDashed, len, sw });
        }
      };

      if (isDashed) {
        for (const poly of polys) {
          if (poly.length < 2) continue;
          if (!isBlackOrGridColor(stroke)) recordStraightColoredLine(poly);
          let minPx = Infinity, maxPx = -Infinity, minPy = Infinity, maxPy = -Infinity;
          for (const [px, py] of poly) {
            if (px < minPx) minPx = px; if (px > maxPx) maxPx = px;
            if (py < minPy) minPy = py; if (py > maxPy) maxPy = py;
          }
          const xSpan = maxPx - minPx;
          const ySpan = maxPy - minPy;
          if (xSpan < 0.08 && ySpan > Math.max(1.2, (plotYMax - plotYMin) * 0.25)) {
            dashedVLines.push(snapCoord((minPx + maxPx) / 2, 0.5, 0.1));
          } else if (ySpan < 0.08 && xSpan > Math.max(1.2, (plotXMax - plotXMin) * 0.25)) {
            dashedHLines.push(snapCoord((minPy + maxPy) / 2, 0.5, 0.1));
          } else if (!isBlackOrGridColor(stroke) && (!fill || fill === 'none') && poly.length >= 3) {
            // Dashed colored piecewise/curved function graph (e.g. dual-curve `y = g(x)` alongside solid `y = f(x)`)!
            rawCurvePolys.push({ poly, stroke, sw, isDashed: true });
          }
        }
        continue;
      }

      if (!isBlackOrGridColor(stroke) && (!fill || fill === 'none')) {
        for (const poly of polys) {
          if (poly.length >= 2) {
            rawCurvePolys.push({ poly, stroke, sw });
            recordStraightColoredLine(poly);
          }
        }
      } else if (isBlackOrGridColor(stroke) && sw >= 1.5 && (!fill || fill === 'none')) {
        // Save closed 4-vertex plane polygons (e.g. `points_lines_and_planes` parallelogram plane) AND straight line segments!
        for (const poly of polys) {
          if (poly.length >= 4) {
            const p0 = poly[0], pLast = poly[poly.length - 1];
            if (Math.hypot(pLast[0] - p0[0], pLast[1] - p0[1]) < 0.15) {
              // Shoelace area check to exclude tiny triangles/arrowheads
              let area2 = 0;
              for (let k = 0; k < poly.length - 1; k++) {
                area2 += poly[k][0] * poly[k + 1][1] - poly[k + 1][0] * poly[k][1];
              }
              if (Math.abs(area2) * 0.5 > 6) {
                planePolygons.push(poly);
                continue;
              }
            }
          }
          if (poly.length >= 2) {
            const p0 = poly[0], p1 = poly[poly.length - 1];
            const len = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
            if (len > 0.35) {
              // Check collinearity: every interior point must lie within 0.08 math units of chord p0->p1
              let maxDev = 0;
              const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
              for (let k = 1; k < poly.length - 1; k++) {
                const dev = Math.abs(dy * poly[k][0] - dx * poly[k][1] + p1[0] * p0[1] - p1[1] * p0[0]) / len;
                if (dev > maxDev) maxDev = dev;
              }
              if (maxDev < 0.08) {
                blackGeomLines.push({ p1: p0, p2: p1, len, sw });
              }
            }
          }
        }
      }
    }

    // 3. Parse circles / ellipses -> open circles, closed dots, big unit circle, AND Venn diagram circles!
    const openCircles = [];
    const closedCircles = [];
    let bigCircleMath = null;
    const largeCircles = [];
    const allSmallDots = [];

    for (const tag of circleTags) {
      const cxPx = parseFloat(getAttr(tag, 'cx') || 'NaN');
      const cyPx = parseFloat(getAttr(tag, 'cy') || 'NaN');
      const rxPx = parseFloat(getAttr(tag, 'rx') || getAttr(tag, 'r') || '0');
      const ryPx = parseFloat(getAttr(tag, 'ry') || getAttr(tag, 'r') || '0');
      if (!Number.isFinite(cxPx) || !Number.isFinite(cyPx) || rxPx <= 0) continue;
      const [mx, my] = pxToMath(cxPx, cyPx);
      const mrX = (rxPx / vbW) * spanX;
      const mrY = (ryPx / vbH) * spanY;
      const fill = getStyleProp(tag, 'fill');
      const stroke = getStyleProp(tag, 'stroke');

      if (rxPx >= 24 && ryPx >= 24) {
        largeCircles.push({
          index: largeCircles.length,
          cx: mx,
          cy: my,
          rx: mrX,
          ry: mrY,
          fx: (cxPx - vbX) / vbW,
          fy: (cyPx - vbY) / vbH,
          frx: rxPx / vbW,
          fry: ryPx / vbH,
          fill,
          stroke
        });
      }
      if (rxPx >= 35 && Math.abs(rxPx - ryPx) <= 3 && (!fill || fill === 'none')) {
        bigCircleMath = { cx: mx, cy: my, rx: mrX, ry: mrY };
        continue;
      }
      if (rxPx <= 12) {
        allSmallDots.push({ x: mx, y: my, fill, stroke });
        if (fill && fill !== 'none' && !isWhiteColor(fill) && !isBlackOrGridColor(fill)) {
          iconShapeBoxes.push({ minX: mx - mrX, maxX: mx + mrX, minY: my - mrY, maxY: my + mrY, cx: mx, cy: my });
        }
        if (isWhiteColor(fill) || fill === 'none') {
          openCircles.push({ x: snapCoord(mx, 0.25, 0.08), y: snapCoord(my, 0.25, 0.08), rawX: mx, rawY: my });
        } else {
          closedCircles.push({ x: snapCoord(mx, 0.25, 0.08), y: snapCoord(my, 0.25, 0.08), rawX: mx, rawY: my });
        }
      }
    }

    // 4. Split function curves at extreme vertical asymptote jumps & compute exact branches + color-mapped curvesByName!
    const branches = [];
    const coloredBranches = [];
    const yClipSpan = Math.max(4, plotYMax - plotYMin);
    const bigJumpThresh = yClipSpan * 1.4;
    const inferredVAs = new Set(dashedVLines);

    for (const item of rawCurvePolys) {
      const poly = item.poly;
      let seg = [];
      for (let i = 0; i < poly.length; i++) {
        const pt = poly[i];
        if (seg.length > 0) {
          const prev = seg[seg.length - 1];
          const dx = Math.abs(pt[0] - prev[0]);
          const dy = Math.abs(pt[1] - prev[1]);
          const crossesHuge = dy > bigJumpThresh && dx < 0.8;
          const flipsSignFarOutside = (prev[1] > plotYMax + 1 && pt[1] < plotYMin - 1) || (prev[1] < plotYMin - 1 && pt[1] > plotYMax + 1);
          if (crossesHuge || flipsSignFarOutside) {
            if (seg.length >= 2) {
              branches.push(seg);
              coloredBranches.push({ pts: seg, stroke: item.stroke || '', isDashed: Boolean(item.isDashed) });
            }
            inferredVAs.add(snapCoord((prev[0] + pt[0]) / 2, 0.5, 0.15));
            seg = [pt];
            continue;
          }
        }
        seg.push(pt);
      }
      if (seg.length >= 2) {
        branches.push(seg);
        coloredBranches.push({ pts: seg, stroke: item.stroke || '', isDashed: Boolean(item.isDashed) });
      }
    }

    // Map named function labels (e.g. `\blueD{y = f(x)}`, `\maroonD{y = g(x)}`) to their exact curve branches!
    const curvesByName = {};
    const classifyHexFamily = (hex) => {
      const h = String(hex || '').trim().toLowerCase();
      if (!h) return '';
      if (/^#(?:11accd|0c7f99|1f77b4|1865f2|29abca|3b82f6|007)/.test(h)) return 'blue';
      if (/^#(?:ca337c|9e034e|e84d39|d92916|cf5044|ed5fa6|aa2f)/.test(h)) return 'maroon';
      if (/^#(?:1fab54|0d923f|15803d|00a60e|74cf70|0d9488)/.test(h)) return 'green';
      if (/^#(?:a75a05|ff9c39|e07d10|f59e0b|cc9900|e89b0c)/.test(h)) return 'gold';
      if (/^#(?:7854ab|9d38bd|7c3aed|6441a5|9059ff)/.test(h)) return 'purple';
      return '';
    };
    const fnLabelEntries = [];
    for (const rl of rawLabels) {
      const colM = rl.content.match(/\\(blue|maroon|pink|red|green|teal|gold|orange|purple)[A-Z]?\s*\{/i);
      const colFam = colM
        ? (/pink|red|maroon/i.test(colM[1]) ? 'maroon' : /teal|green/i.test(colM[1]) ? 'green' : /orange|gold/i.test(colM[1]) ? 'gold' : colM[1].toLowerCase())
        : '';
      const cl = cleanLabelLatex(rl.content).replace(/\s+/g, '');
      const fm = cl.match(/^(?:y=)?([fghkpq])(?:\(x\))?$/);
      if (fm) fnLabelEntries.push({ name: fm[1], colFam, x: rl.x, y: rl.y });
    }
    if (fnLabelEntries.length >= 1 && coloredBranches.length >= 1) {
      const ptToPolyMinDist = (px, py, pts) => {
        let best = Infinity;
        for (let i = 0; i < pts.length; i++) {
          const d = Math.hypot(px - pts[i][0], py - pts[i][1]);
          if (d < best) best = d;
        }
        return best;
      };
      for (const fl of fnLabelEntries) {
        let matched = [];
        if (fl.colFam) {
          matched = coloredBranches.filter((cb) => classifyHexFamily(cb.stroke) === fl.colFam).map((cb) => cb.pts);
        }
        if (matched.length === 0) {
          let bestCb = null, bestD = Infinity;
          for (const cb of coloredBranches) {
            const d = ptToPolyMinDist(fl.x, fl.y, cb.pts);
            if (d < bestD) { bestD = d; bestCb = cb; }
          }
          if (bestCb) matched = [bestCb.pts];
        }
        if (matched.length > 0) curvesByName[fl.name] = matched;
      }
    }

    // Helper: evaluate all branches' y values near x0 (within [xMin, xMax])
    const sampleBranchesAt = (xTarget) => {
      const ys = [];
      for (const br of branches) {
        for (let i = 0; i < br.length - 1; i++) {
          const [x1, y1] = br[i];
          const [x2, y2] = br[i + 1];
          const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
          if (xTarget >= lo - 1e-6 && xTarget <= hi + 1e-6 && Math.abs(x2 - x1) > 1e-7) {
            const t = (xTarget - x1) / (x2 - x1);
            const y = y1 + t * (y2 - y1);
            if (Number.isFinite(y)) ys.push(y);
          }
        }
      }
      return ys;
    };

    // 5. Deduplicate & classify vertical asymptotes (leftDir / rightDir = +1 for +inf, -1 for -inf)
    const vAsymptotes = [];
    const sortedVAs = Array.from(inferredVAs).sort((a, b) => a - b);
    for (const vx of sortedVAs) {
      if (vAsymptotes.some((v) => Math.abs(v.x - vx) < 0.25)) continue;
      // Check curve behavior immediately left and right of vx
      const probeSide = (sign) => {
        const pts = [];
        for (const br of branches) {
          for (const [bx, by] of br) {
            const dist = sign < 0 ? (vx - bx) : (bx - vx);
            if (dist > 0.002 && dist < 0.85) {
              pts.push({ dist, y: by });
            }
          }
        }
        if (pts.length === 0) return 0;
        pts.sort((a, b) => a.dist - b.dist);
        // Nearest points to asymptote determine blow-up sign!
        const closest = pts[0];
        if (closest.y > plotYMax - 0.35) return 1;
        if (closest.y < plotYMin + 0.35) return -1;
        // Check trend from farther to closer
        if (pts.length >= 2) {
          const far = pts[pts.length - 1];
          const slopeMag = Math.abs(closest.y - far.y) / Math.max(0.05, far.dist - closest.dist);
          if (slopeMag > 2.5) return closest.y > far.y ? 1 : -1;
        }
        return 0;
      };
      const leftDir = probeSide(-1);
      const rightDir = probeSide(1);
      // Keep if explicitly dashed OR actually blows up on at least one side
      const isExplicitDashed = dashedVLines.some((dv) => Math.abs(dv - vx) < 0.2);
      if (isExplicitDashed || leftDir !== 0 || rightDir !== 0) {
        vAsymptotes.push({ x: vx, leftDir, rightDir, isDashed: isExplicitDashed });
      }
    }

    // 6. Horizontal asymptotes & end behavior as x -> -inf and x -> +inf
    const uniqHLines = [];
    for (const hy of dashedHLines) {
      if (!uniqHLines.some((u) => Math.abs(u - hy) < 0.2)) uniqHLines.push(hy);
    }

    const probeEndBehavior = (isRight) => {
      const edgeX = isRight ? plotXMax : plotXMin;
      const pts = [];
      for (const br of branches) {
        for (const [bx, by] of br) {
          if (bx >= plotXMin - 0.1 && bx <= plotXMax + 0.1 && by >= plotYMin - 2 && by <= plotYMax + 2) {
            const dEdge = Math.abs(bx - edgeX);
            if (dEdge <= Math.max(0.9, (plotXMax - plotXMin) * 0.14)) {
              pts.push({ dEdge, x: bx, y: by });
            }
          }
        }
      }
      if (pts.length === 0) return { val: null, nearHAsym: null };
      pts.sort((a, b) => a.dEdge - b.dEdge);
      const endY = pts[0].y;
      // Match against explicit dashed horizontal asymptote first!
      let bestH = null, bestHDist = Infinity;
      for (const hy of uniqHLines) {
        const dist = Math.abs(endY - hy);
        if (dist < 0.85 && dist < bestHDist) {
          bestHDist = dist;
          bestH = hy;
        }
      }
      if (bestH !== null) return { val: bestH, nearHAsym: bestH };
      // Check if slope flattens near edge even without dashed line (e.g. y = 0 along x-axis where Graphie draws no red dashed line!)
      if (pts.length >= 2) {
        const pFar = pts[pts.length - 1];
        const dx = Math.abs(pts[0].x - pFar.x);
        const slope = Math.abs(pts[0].y - pFar.y) / Math.max(0.08, dx);
        if (slope < 0.22) {
          const snappedHalf = snapCoord(endY, 0.5, 0.15);
          const nearInt = Math.round(endY);
          const distInt = Math.abs(endY - nearInt);
          const farDistInt = Math.abs(pFar.y - nearInt);
          // Decaying rational/exponential tail approaching an integer asymptote (such as y = 0 at y = 0.25)
          if (distInt <= 0.42 && farDistInt > distInt + 0.015 && (pFar.y - nearInt) * (endY - nearInt) >= 0) {
            return { val: nearInt, nearHAsym: nearInt };
          }
          if (slope < 0.18) return { val: snappedHalf, nearHAsym: Math.abs(snappedHalf - nearInt) < 1e-6 ? nearInt : null };
        }
      }
      return { val: null, nearHAsym: null };
    };

    const leftEnd = probeEndBehavior(false);
    const rightEnd = probeEndBehavior(true);
    const hAsymptotes = [];
    const pushHAsym = (yVal, side) => {
      const existing = hAsymptotes.find((h) => Math.abs(h.y - yVal) < 0.2);
      if (existing) {
        if (existing.side !== side) existing.side = 'both';
      } else {
        hAsymptotes.push({ y: yVal, side });
      }
    };
    for (const hy of uniqHLines) {
      const hitL = leftEnd.nearHAsym !== null && Math.abs(leftEnd.nearHAsym - hy) < 0.2;
      const hitR = rightEnd.nearHAsym !== null && Math.abs(rightEnd.nearHAsym - hy) < 0.2;
      const side = (hitL && hitR) ? 'both' : (hitL ? 'left' : (hitR ? 'right' : 'both'));
      pushHAsym(hy, side);
    }
    // Include implicit horizontal asymptotes detected from flat/decaying end behavior (especially y = 0 on the x-axis!)
    if (leftEnd.nearHAsym !== null) pushHAsym(leftEnd.nearHAsym, 'left');
    if (rightEnd.nearHAsym !== null) pushHAsym(rightEnd.nearHAsym, 'right');

    // 7. Unit Circle Analysis (exact point angles & coordinates!)
    let unitCircle = null;
    const looksLikeUnitCircle =
      (bigCircleMath && Math.abs(bigCircleMath.cx) < 0.15 && Math.abs(bigCircleMath.cy) < 0.15 && Math.abs(bigCircleMath.rx - 1) < 0.15) ||
      (xMin >= -1.8 && xMax <= 2.2 && yMin >= -1.8 && yMax <= 2.2 && allSmallDots.some((d) => Math.abs(Math.hypot(d.x, d.y) - 1) < 0.08));

    if (looksLikeUnitCircle) {
      const circleDots = allSmallDots.filter((d) => Math.abs(Math.hypot(d.x, d.y) - 1) < 0.12);
      const points = {};
      // Pair each uppercase point label (A, B, C, P...) with its nearest dot on the circle (or label coords directly!)
      for (const ll of letterLabels) {
        let bestDot = null, bestD = Infinity;
        for (const d of circleDots) {
          const dist = Math.hypot(d.x - ll.x, d.y - ll.y);
          if (dist < bestD && dist < 0.55) { bestD = dist; bestDot = d; }
        }
        const px = bestDot ? bestDot.x : ll.x;
        const py = bestDot ? bestDot.y : ll.y;
        const r = Math.hypot(px, py);
        if (r > 0.3) {
          const ux = px / r, uy = py / r;
          const angleRad = (Math.atan2(uy, ux) + 2 * Math.PI) % (2 * Math.PI);
          const angleDeg = (angleRad * 180) / Math.PI;
          points[ll.name] = { x: Number(ux.toFixed(4)), y: Number(uy.toFixed(4)), angleDeg: Number(angleDeg.toFixed(2)), angleRad };
        }
      }
      // Single unlabeled dot (e.g., trig-identities-from-reflections-and-rotations showing \theta!)
      let thetaPoint = null;
      if (coordLabels.length > 0) {
        const cl = coordLabels[0];
        const angleRad = (Math.atan2(cl.y, cl.x) + 2 * Math.PI) % (2 * Math.PI);
        thetaPoint = { x: cl.x, y: cl.y, angleDeg: (angleRad * 180) / Math.PI, angleRad };
      } else if (circleDots.length === 1) {
        const d = circleDots[0];
        const r = Math.hypot(d.x, d.y) || 1;
        const ux = d.x / r, uy = d.y / r;
        const angleRad = (Math.atan2(uy, ux) + 2 * Math.PI) % (2 * Math.PI);
        thetaPoint = { x: Number(ux.toFixed(3)), y: Number(uy.toFixed(3)), angleDeg: Number(((angleRad * 180) / Math.PI).toFixed(2)), angleRad };
      }
      unitCircle = {
        points,
        thetaPoint,
        coordLabels,
        angleLabels
      };
    }

    // 8. 2D/3D Geometry Collinearity Analysis (e.g. `points_lines_and_planes`)
    let geometry = null;
    if (letterLabels.length >= 2 && (blackGeomLines.length >= 1 || lineLabels.length >= 1 || planePolygons.length >= 1)) {
      // Pair each uppercase label with its nearest dot (if dots exist)
      const geomPts = letterLabels.map((ll) => {
        let bestDot = null, bestD = Infinity;
        for (const d of allSmallDots) {
          const dist = Math.hypot(d.x - ll.x, d.y - ll.y);
          if (dist < bestD && dist < 1.8) { bestD = dist; bestDot = d; }
        }
        return { name: ll.name, x: bestDot ? bestDot.x : ll.x, y: bestDot ? bestDot.y : ll.y };
      });

      // Merge collinear black segments into full infinite lines
      const ptLineDist = (px, py, a, b) => {
        const dx = b[0] - a[0], dy = b[1] - a[1];
        const L = Math.hypot(dx, dy);
        return L < 1e-6 ? Infinity : Math.abs(dy * px - dx * py + b[0] * a[1] - b[1] * a[0]) / L;
      };

      const linePointsByLabel = {};
      for (const ln of lineLabels) {
        // Find black line closest to label `\ell`
        let bestLine = null, bestDist = Infinity;
        for (const seg of blackGeomLines) {
          const dist = ptLineDist(ln.pos[0], ln.pos[1], seg.p1, seg.p2);
          // Also check proximity to segment endpoints
          const midX = (seg.p1[0] + seg.p2[0]) / 2, midY = (seg.p1[1] + seg.p2[1]) / 2;
          const endMin = Math.min(Math.hypot(ln.pos[0] - seg.p1[0], ln.pos[1] - seg.p1[1]), Math.hypot(ln.pos[0] - seg.p2[0], ln.pos[1] - seg.p2[1]), Math.hypot(ln.pos[0] - midX, ln.pos[1] - midY));
          const score = dist + endMin * 0.15;
          if (score < bestDist) { bestDist = score; bestLine = seg; }
        }
        if (bestLine) {
          const onLine = geomPts
            .filter((p) => ptLineDist(p.x, p.y, bestLine.p1, bestLine.p2) < 0.45)
            .map((p) => p.name);
          if (onLine.length >= 2) linePointsByLabel[ln.name] = onLine;
        }
      }
      // Point-in-polygon check against parallelogram plane polygon -> identifies coplanar points (`planePoints`)!
      const pointInPoly = (px, py, poly) => {
        let inside = false;
        for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
          const xi = poly[i][0], yi = poly[i][1];
          const xj = poly[j][0], yj = poly[j][1];
          const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-12) + xi);
          if (intersect) inside = !inside;
        }
        return inside;
      };
      let planePoints = [];
      if (planePolygons.length > 0) {
        const mainPlane = planePolygons[0];
        planePoints = geomPts.filter((p) => pointInPoly(p.x, p.y, mainPlane)).map((p) => p.name);
      }
      geometry = { points: geomPts, lines: blackGeomLines, linePointsByLabel, planePoints };
    }

    // 8b. Single-Curve Monotonicity & Curvature Analysis (for linear vs exponential models!)
    let curveShape = null;
    if (branches.length === 1 && branches[0].length >= 6 && !looksLikeUnitCircle && vAsymptotes.length === 0) {
      const br = [...branches[0]].sort((a, b) => a[0] - b[0]);
      const p0 = br[0];
      const pMid = br[Math.floor(br.length / 2)];
      const pEnd = br[br.length - 1];
      const dx1 = pMid[0] - p0[0];
      const dx2 = pEnd[0] - pMid[0];
      if (dx1 > 0.25 && dx2 > 0.25) {
        const s1 = (pMid[1] - p0[1]) / dx1;
        const s2 = (pEnd[1] - pMid[1]) / dx2;
        const avgSlope = (pEnd[1] - p0[1]) / (pEnd[0] - p0[0]);
        const slopeRelDiff = Math.abs(s2 - s1) / Math.max(0.25, Math.abs(avgSlope));
        if (slopeRelDiff < 0.06) {
          curveShape = avgSlope > 0.05 ? 'linear_inc' : (avgSlope < -0.05 ? 'linear_dec' : 'constant');
        } else if (avgSlope > 0.05) {
          curveShape = s2 > s1 ? 'exp_growth' : 'concave_down_inc';
        } else if (avgSlope < -0.05) {
          curveShape = s2 > s1 ? 'exp_decay' : 'concave_down_dec';
        }
      }
    }

    // 8c. Geometric Venn Diagram Reconstruction (numeric % Venn AND set-operation shaded Venn!)
    // Fallback for 3-circle Venn diagrams drawn strictly with SVG circular arcs (no <circle>/<ellipse> tags)
    if (largeCircles.length < 2 && svgArcCircles.length >= 3) {
      const clusters = [];
      for (const ac of svgArcCircles) {
        if (ac.r < 18) continue;
        const hit = clusters.find((cl) => Math.hypot(cl.cx - ac.cx, cl.cy - ac.cy) <= 0.12 * ac.r && Math.abs(cl.r - ac.r) <= 0.12 * ac.r);
        if (hit) {
          hit.cx = (hit.cx * hit.count + ac.cx) / (hit.count + 1);
          hit.cy = (hit.cy * hit.count + ac.cy) / (hit.count + 1);
          hit.r = (hit.r * hit.count + ac.r) / (hit.count + 1);
          hit.count++;
        } else {
          clusters.push({ cx: ac.cx, cy: ac.cy, r: ac.r, count: 1 });
        }
      }
      const validClusters = clusters.filter((cl) => cl.count >= 2 && cl.r >= 22);
      if (validClusters.length >= 2 && validClusters.length <= 4) {
        for (const cl of validClusters) {
          const [mx, my] = pxToMath(cl.cx, cl.cy);
          largeCircles.push({
            index: largeCircles.length,
            cx: mx,
            cy: my,
            rx: (cl.r / vbW) * spanX,
            ry: (cl.r / vbH) * spanY,
            fx: (cl.cx - vbX) / vbW,
            fy: (cl.cy - vbY) / vbH,
            frx: cl.r / vbW,
            fry: cl.r / vbH,
            fill: '',
            stroke: '#000'
          });
        }
      }
    }

    let venn = null;
    let vennSetDiagram = null;
    if (largeCircles.length >= 2 && largeCircles.length <= 4 && !looksLikeUnitCircle) {
      const regionLabels = allParsedLabels.filter((l) => l.numVal !== null && l.numVal >= 0);
      const textLabels = allParsedLabels.filter((l) => l.numVal === null && l.clean.length >= 2);
      if (regionLabels.length >= 2) {
        const circles = largeCircles.map((c) => ({ ...c, label: '', domLabel: '' }));
        // Assign each text label to its nearest circle (by distance to circle center / top anchor)
        const usedCircles = new Set();
        for (const tl of textLabels) {
          let bestIdx = -1, bestDist = Infinity;
          for (const c of circles) {
            const dist = Math.hypot((tl.x - c.cx) / Math.max(0.5, c.rx), (tl.y - c.cy) / Math.max(0.5, c.ry));
            if (dist < bestDist) { bestDist = dist; bestIdx = c.index; }
          }
          if (bestIdx !== -1 && (!circles[bestIdx].label || !usedCircles.has(bestIdx))) {
            circles[bestIdx].label = tl.clean;
            usedCircles.add(bestIdx);
          }
        }
        const regions = regionLabels.map((rl) => {
          const memberCircles = [];
          for (const c of circles) {
            const normDist2 = ((rl.x - c.cx) / c.rx) ** 2 + ((rl.y - c.cy) / c.ry) ** 2;
            if (normDist2 <= 1.06) memberCircles.push(c.index);
          }
          return {
            val: rl.numVal,
            isPercent: rl.isPercent,
            raw: rl.raw,
            x: rl.x,
            y: rl.y,
            fx: rl.fx,
            fy: rl.fy,
            circles: memberCircles
          };
        });
        const isPercent = regions.some((r) => r.isPercent);
        const total = regions.reduce((s, r) => s + r.val, 0);
        venn = { circles, regions, isPercent, total };
      }

      // Set-operation shaded Venn diagram reconstruction (no numeric labels: A, B[, C] + shaded masks!)
      const setNameLabels = allParsedLabels.filter(
        (l) => l.numVal === null && l.clean.length >= 1 && l.clean.length <= 4 && !/^(?:u|từ|universe|s)$/i.test(l.clean)
      );
      if (regionLabels.length === 0 && largeCircles.length >= 2 && largeCircles.length <= 3) {
        const circlesSortedBySize = largeCircles
          .map((c) => ({ ...c, label: '', area: c.rx * c.ry }))
          .sort((a, b) => a.area - b.area);
        const usedLabelIdxs = new Set();
        // Assign innermost/smallest circles FIRST so nested A inside B binds cleanly!
        for (const c of circlesSortedBySize) {
          let bestIdx = -1;
          let bestScore = Infinity;
          for (let li = 0; li < setNameLabels.length; li++) {
            if (usedLabelIdxs.has(li)) continue;
            const lb = setNameLabels[li];
            const normR2 = ((lb.x - c.cx) / c.rx) ** 2 + ((lb.y - c.cy) / c.ry) ** 2;
            const insideBonus = normR2 <= 1.05 ? 0 : 10;
            const score = insideBonus + normR2;
            if (score < bestScore) {
              bestScore = score;
              bestIdx = li;
            }
          }
          if (bestIdx !== -1) {
            c.label = setNameLabels[bestIdx].clean;
            usedLabelIdxs.add(bestIdx);
          }
        }
        const labeledCircles = circlesSortedBySize.filter((c) => c.label).sort((a, b) => a.label.localeCompare(b.label));
        const circlesToUse = labeledCircles.length === largeCircles.length ? labeledCircles : circlesSortedBySize.map((c, idx) => ({
          ...c,
          label: c.label || String.fromCharCode(65 + idx)
        }));
        const kCount = circlesToUse.length;
        const evalIsShaded = (gx, gy) => {
          let shaded = false;
          for (const shp of paintShapes) {
            let hit = false;
            if (shp.kind === 'ellipse') {
              hit = ((gx - shp.cx) / shp.rx) ** 2 + ((gy - shp.cy) / shp.ry) ** 2 <= 1.0;
            } else if (shp.kind === 'polys') {
              let crossings = 0;
              for (const p of shp.polys) {
                if (isPointInPolygon([gx, gy], p)) crossings++;
              }
              hit = crossings % 2 === 1;
            }
            if (hit) shaded = shp.shaded;
          }
          return shaded;
        };

        const totalMasks = 1 << kCount;
        const shadedCounts = new Array(totalMasks).fill(0);
        const totalCounts = new Array(totalMasks).fill(0);
        const N = 36;
        for (let ix = 0; ix < N; ix++) {
          const gx = xMin + ((ix + 0.5) / N) * spanX;
          for (let iy = 0; iy < N; iy++) {
            const gy = yMin + ((iy + 0.5) / N) * spanY;
            let mask = 0;
            let nearBoundary = false;
            for (let ci = 0; ci < kCount; ci++) {
              const c = circlesToUse[ci];
              const d2 = ((gx - c.cx) / c.rx) ** 2 + ((gy - c.cy) / c.ry) ** 2;
              if (Math.abs(d2 - 1) < 0.03) {
                nearBoundary = true;
                break;
              }
              if (d2 < 1) mask |= 1 << ci;
            }
            if (nearBoundary) continue;
            totalCounts[mask]++;
            if (evalIsShaded(gx, gy)) shadedCounts[mask]++;
          }
        }
        const existingMasks = [];
        const shadedMasks = [];
        for (let m = 0; m < totalMasks; m++) {
          if (totalCounts[m] >= 2) {
            existingMasks.push(m);
            if (shadedCounts[m] / totalCounts[m] >= 0.55) shadedMasks.push(m);
          }
        }
        vennSetDiagram = {
          labels: circlesToUse.map((c) => c.label),
          circles: circlesToUse.map((c, idx) => ({ label: c.label, bit: 1 << idx, cx: c.cx, cy: c.cy, rx: c.rx, ry: c.ry })),
          existingMasks,
          shadedMasks,
          shadedSetNames: shadedMasks.map((m) => circlesToUse.map((c, idx) => (m & (1 << idx) ? c.label : `~${c.label}`)).join('&'))
        };
      }
    }

    // Build pointCoords compatible with existing solver expectations!
    const pointCoords = {};
    if (unitCircle && unitCircle.points) {
      for (const [nm, pt] of Object.entries(unitCircle.points)) {
        pointCoords[nm] = { angleDeg: pt.angleDeg, rawDeg: pt.angleDeg, x: pt.x, y: pt.y };
      }
    }

    // Pair straight colored AND non-axis black vector lines with nearest arrowhead
    const vectorArrows = [];
    const spanXHalf = Math.max(Math.abs(plotXMin), Math.abs(plotXMax)) || 1;
    const spanYHalf = Math.max(Math.abs(plotYMin), Math.abs(plotYMax)) || 1;
    const isCoordAxisArrow = (b) => {
      const [x1, y1] = b.p1, [x2, y2] = b.p2;
      const onXAxis = Math.abs(y1) < 0.08 && Math.abs(y2) < 0.08;
      const onYAxis = Math.abs(x1) < 0.08 && Math.abs(x2) < 0.08;
      if (!onXAxis && !onYAxis) return false;
      if (onXAxis && (Math.abs(x1) >= 0.78 * spanXHalf || Math.abs(x2) >= 0.78 * spanXHalf)) return true;
      if (onYAxis && (Math.abs(y1) >= 0.78 * spanYHalf || Math.abs(y2) >= 0.78 * spanYHalf)) return true;
      return false;
    };
    const ptToSegDist = (px, py, ax, ay, bx, by) => {
      const abx = bx - ax, aby = by - ay;
      const den = abx * abx + aby * aby;
      if (den < 1e-12) return Math.hypot(px - ax, py - ay);
      const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / den));
      return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
    };
    const arrowCandidateLines = [
      ...boundaryLines,
      ...blackGeomLines
        .filter((b) => (b.sw || 0) >= 1.5 && ((b.sw || 0) >= 2.5 || !isCoordAxisArrow(b)))
        .map((b) => ({ p1: b.p1, p2: b.p2, stroke: '#000', isDashed: false, len: b.len, sw: b.sw }))
    ];
    for (const ln of arrowCandidateLines) {
      if (ln.isDashed) continue;
      let tipAtP2 = true;
      let bestDist = Infinity;
      const lnCol = String(ln.stroke || '').trim().toLowerCase();
      // Pass 1: Match same-color arrowhead FIRST so adjacent differently-colored arrows meeting at a vertex never steal each other's tip!
      const sameColorHeads = lnCol ? arrowHeads.filter((ah) => {
        const ac = String(ah.stroke || ah.fill || '').trim().toLowerCase();
        return ac && ac === lnCol;
      }) : [];
      const headPool = sameColorHeads.length > 0 ? sameColorHeads : arrowHeads;
      for (const ah of headPool) {
        const d1 = Math.hypot(ah.x - ln.p1[0], ah.y - ln.p1[1]);
        const d2 = Math.hypot(ah.x - ln.p2[0], ah.y - ln.p2[1]);
        if (d1 < bestDist && d1 < 0.7) { bestDist = d1; tipAtP2 = false; }
        if (d2 < bestDist && d2 < 0.7) { bestDist = d2; tipAtP2 = true; }
      }
      if (bestDist >= 0.7 && headPool !== arrowHeads) {
        for (const ah of arrowHeads) {
          const d1 = Math.hypot(ah.x - ln.p1[0], ah.y - ln.p1[1]);
          const d2 = Math.hypot(ah.x - ln.p2[0], ah.y - ln.p2[1]);
          if (d1 < bestDist && d1 < 0.7) { bestDist = d1; tipAtP2 = false; }
          if (d2 < bestDist && d2 < 0.7) { bestDist = d2; tipAtP2 = true; }
        }
      }
      if (bestDist < 0.7) {
        const tail = tipAtP2 ? ln.p1 : ln.p2;
        const head = tipAtP2 ? ln.p2 : ln.p1;
        const dx = head[0] - tail[0], dy = head[1] - tail[1];
        const mid = [(tail[0] + head[0]) / 2, (tail[1] + head[1]) / 2];
        // Find nearest vector label in rawLabels: skip angle labels (`30^\circ`) and prioritize explicit `\vec` labels!
        let bestLbl = '';
        let bestScore = Infinity;
        for (const rl of rawLabels) {
          if (/\\circ|\\degree|°/.test(rl.content)) continue;
          const stripped = rl.content
            .replace(/\\(?:small|large|Large|normalsize|text|mathrm|blueE|maroonE|goldE|greenE|purpleE|redE|tealE|blueD|maroonD|goldD|greenD|purpleD|redD|tealD)\b/gi, '')
            .replace(/[{}0-9.\s$+-]/g, '');
          const isExplicitVec = /\\(?:vec|overrightarrow)\b/.test(rl.content);
          if (!isExplicitVec && !/[a-zA-Z]/.test(stripped)) continue;
          const dSeg = ptToSegDist(rl.x, rl.y, tail[0], tail[1], head[0], head[1]);
          const dMid = Math.hypot(rl.x - mid[0], rl.y - mid[1]);
          const score = dSeg * 0.7 + dMid * 0.3 - (isExplicitVec ? 0.85 : 0);
          if (dSeg < 1.8 && score < bestScore) {
            bestScore = score;
            bestLbl = rl.content;
          }
        }
        // Reject pure coordinate axis label (`N`/`E`/`S`/`W`/`x`/`y`) at arrow tip
        if (/^\\text\{[NESW]\}$|^[xy]$/i.test(bestLbl.trim())) continue;
        vectorArrows.push({
          tail,
          head,
          dx,
          dy,
          len: Math.hypot(dx, dy),
          angleDeg: ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360,
          stroke: ln.stroke,
          label: bestLbl
        });
      }
    }

    // Pictograph Legend & Chart Icon Counter (e.g. cheese/apple/book pictographs!)
    let pictographLegend = null;
    for (const rl of rawLabels) {
      const legM = rl.content.replace(/\{,\}/g, '.').match(/^=\s*(\d+(?:\.\d+)?)\b/);
      if (legM && Number.isFinite(Number(legM[1]))) {
        pictographLegend = { unit: Number(legM[1]), raw: rl.content };
        break;
      }
    }
    let pictograph = null;
    if (!pictographLegend && iconShapeBoxes.length >= 2 && rawLabels.length >= 2 && branches.length === 0) {
      // Group non-numeric category labels sharing a common horizontal baseline y
      const catCands = rawLabels.filter((rl) => {
        const cl = cleanLabelLatex(rl.content).trim();
        return cl.length >= 2 && !/^[+-]?\d+(?:\.\d+)?$/.test(cl) && !/<br>|\\vec|\\circ|°|=/i.test(rl.content);
      });
      // Find largest horizontal row of >= 2 labels with similar y (within 0.25)
      let bestRow = [];
      for (const base of catCands) {
        const row = catCands.filter((c) => Math.abs(c.y - base.y) < 0.25).sort((a, b) => a.x - b.x);
        if (row.length > bestRow.length) bestRow = row;
      }
      // Make sure there are NOT numeric tick labels along this same baseline (which would be a dot plot / histogram)
      const numericOnBase = bestRow.length >= 2
        ? rawLabels.filter((rl) => Math.abs(rl.y - bestRow[0].y) < 0.25 && /^[+-]?\d+(?:\.\d+)?$/.test(cleanLabelLatex(rl.content).trim())).length
        : 0;
      if (bestRow.length >= 2 && numericOnBase < 3) {
        const yBase = bestRow[0].y;
        const spacings = [];
        for (let i = 1; i < bestRow.length; i++) spacings.push(bestRow[i].x - bestRow[i - 1].x);
        const colStep = spacings.length > 0 ? Math.min(...spacings) : 1;
        if (colStep > 0.2) {
          const cols = bestRow.map((lbl) => ({ name: cleanLabelLatex(lbl.content), x: lbl.x, boxes: [] }));
          for (const bx of iconShapeBoxes) {
            if (bx.maxY <= yBase + 0.05) continue;
            let bestCi = -1, bestDx = Infinity;
            for (let ci = 0; ci < cols.length; ci++) {
              const dx = Math.abs(bx.cx - cols[ci].x);
              if (dx < colStep * 0.48 && dx < bestDx) { bestDx = dx; bestCi = ci; }
            }
            if (bestCi !== -1) cols[bestCi].boxes.push(bx);
          }
          // Merge overlapping y-intervals within each column to count distinct stacked icons!
          const categories = cols.map((col) => {
            const sorted = [...col.boxes].sort((a, b) => a.minY - b.minY);
            const clusters = [];
            for (const b of sorted) {
              const last = clusters[clusters.length - 1];
              if (last && b.minY <= last.maxY + 0.08) {
                if (b.maxY > last.maxY) last.maxY = b.maxY;
              } else {
                clusters.push({ minY: b.minY, maxY: b.maxY });
              }
            }
            return { name: col.name, x: col.x, count: clusters.length };
          });
          const totalIcons = categories.reduce((s, c) => s + c.count, 0);
          if (totalIcons >= 2 && categories.some((c) => c.count >= 1)) {
            pictograph = { categories, counts: categories.map((c) => c.count) };
          }
        }
      }
    }

    return {
      isVectorGraph: true,
      hash,
      fnName,
      curveShape,
      range: [[xMin, xMax], [yMin, yMax]],
      plotRange: [[plotXMin, plotXMax], [plotYMin, plotYMax]],
      branches,
      coloredBranches,
      curvesByName,
      vAsymptotes,
      hAsymptotes,
      limNegInf: leftEnd.val,
      limPosInf: rightEnd.val,
      openCircles,
      closedCircles,
      bigCircleMath,
      shadedPolygons,
      boundaryLines,
      vectorArrows,
      pictographLegend,
      pictograph,
      rawLabels,
      unitCircle,
      pointCoords,
      geometry,
      venn,
      vennSetDiagram,
      linePoints: geometry?.linePointsByLabel?.l || letterLabels.map((l) => l.name),
      numericLabels,
      letterLabels,
      coordLabels,
      angleLabels
    };
  }

  function isPointInPolygon(pt, poly) {
    if (!Array.isArray(pt) || !Array.isArray(poly) || poly.length < 3) return false;
    const [x, y] = pt;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  /**
   * Queries exact left limit, right limit, point value f(a), and slope f'(a)
   * on a reconstructed ParsedVectorGraph!
   */
  function queryVectorGraphAtX(vg, a) {
    if (!vg || !vg.isVectorGraph || !Number.isFinite(a)) {
      return { leftLim: null, rightLim: null, fVal: null, va: null, matchingOpens: [], slope: NaN };
    }

    const va = (vg.vAsymptotes || []).find((v) => Math.abs(v.x - a) < 0.15) || null;
    let leftLim = null;
    let rightLim = null;
    let fVal = null;

    if (va) {
      if (va.leftDir === 1) leftLim = Infinity;
      else if (va.leftDir === -1) leftLim = -Infinity;
      if (va.rightDir === 1) rightLim = Infinity;
      else if (va.rightDir === -1) rightLim = -Infinity;
    }

    const evalSide = (dirSign) => {
      // Sample progressively closer to x = a from left (dirSign = -1) or right (dirSign = +1)
      const offsets = [0.02, 0.05, 0.1, 0.18, 0.3];
      const samples = [];
      for (const eps of offsets) {
        const xProbe = a + dirSign * eps;
        let bestY = null;
        for (const br of vg.branches || []) {
          for (let i = 0; i < br.length - 1; i++) {
            const [x1, y1] = br[i];
            const [x2, y2] = br[i + 1];
            const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
            if (xProbe >= lo - 1e-6 && xProbe <= hi + 1e-6 && Math.abs(x2 - x1) > 1e-7) {
              const t = (xProbe - x1) / (x2 - x1);
              const y = y1 + t * (y2 - y1);
              if (Number.isFinite(y)) { bestY = y; break; }
            }
          }
          if (bestY !== null) break;
        }
        if (bestY !== null) samples.push({ eps, y: bestY });
      }
      if (samples.length === 0) return null;
      const yClipMax = vg.plotRange ? vg.plotRange[1][1] : 10;
      const yClipMin = vg.plotRange ? vg.plotRange[1][0] : -10;
      if (samples[0].y > yClipMax + 0.8) return Infinity;
      if (samples[0].y < yClipMin - 0.8) return -Infinity;

      // Linear extrapolation from the two closest samples right to x = a (eliminates slope bias!)
      let est = samples[0].y;
      if (samples.length >= 2 && Math.abs(samples[1].eps - samples[0].eps) > 1e-5) {
        const s0 = samples[0], s1 = samples[1];
        const slope = (s1.y - s0.y) / (s1.eps - s0.eps);
        if (Math.abs(slope) < 25) {
          est = s0.y - slope * s0.eps;
        }
      }
      // If an open or closed circle sits right at x = a near est, snap directly to it!
      for (const c of [...(vg.openCircles || []), ...(vg.closedCircles || [])]) {
        if (Math.abs(c.x - a) < 0.15 && Math.abs(c.y - est) < 0.38) {
          return c.y;
        }
      }
      // Preserve fine decimal accuracy (e.g. -3.785 -> -3.8 on approx graph limits) while snapping exact integers/halves!
      return snapCoord(est, 0.5, 0.025);
    };

    if (leftLim === null) leftLim = evalSide(-1);
    if (rightLim === null) rightLim = evalSide(1);

    // Point value f(a)
    const cc = (vg.closedCircles || []).find((c) => Math.abs(c.x - a) < 0.15);
    const matchingOpens = (vg.openCircles || []).filter((c) => Math.abs(c.x - a) < 0.15);
    if (cc) {
      fVal = cc.y;
    } else if (matchingOpens.length === 0 && !va && Number.isFinite(leftLim) && Number.isFinite(rightLim) && Math.abs(leftLim - rightLim) < 0.25) {
      fVal = snapCoord((leftLim + rightLim) / 2, 0.5, 0.025);
    }

    // Derivative slope at x = a (for Ch9 graphs-of-functions-and-their-derivatives!)
    let slope = NaN;
    const evalRawY = (xp) => {
      for (const br of vg.branches || []) {
        for (let i = 0; i < br.length - 1; i++) {
          const [x1, y1] = br[i], [x2, y2] = br[i + 1];
          const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
          if (xp >= lo - 1e-6 && xp <= hi + 1e-6 && Math.abs(x2 - x1) > 1e-7) {
            return y1 + ((xp - x1) / (x2 - x1)) * (y2 - y1);
          }
        }
      }
      return NaN;
    };
    const yl = evalRawY(a - 0.15);
    const yr = evalRawY(a + 0.15);
    if (Number.isFinite(yl) && Number.isFinite(yr)) {
      slope = (yr - yl) / 0.3;
    }

    return { leftLim, rightLim, fVal, va, matchingOpens, slope };
  }

  /**
   * Parses standalone Illustrator/Inkscape CSS-styled vector SVGs (`ka-content-images/*.svg` / `ka-perseus-images/*.svg`)
   * without requiring a `-data.json` sidecar (e.g., Ch4 tip-to-tail vs tail-to-tail triangle rule SVGs).
   */
  function parseContentSvgVector(svgText, src = '') {
    if (!svgText || !/<svg\b/i.test(svgText)) return null;
    const vbM = svgText.match(/viewBox\s*=\s*["']\s*([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)\s+([+-]?\d*\.?\d+)\s*["']/i);
    let vx = 0, vy = 0, vw = 0, vh = 0;
    if (vbM) {
      vx = parseFloat(vbM[1]); vy = parseFloat(vbM[2]); vw = parseFloat(vbM[3]); vh = parseFloat(vbM[4]);
    } else {
      const wM = svgText.match(/\bwidth\s*=\s*["']\s*([+-]?\d*\.?\d+)/i);
      const hM = svgText.match(/\bheight\s*=\s*["']\s*([+-]?\d*\.?\d+)/i);
      if (wM && hM) { vw = parseFloat(wM[1]); vh = parseFloat(hM[1]); }
    }
    if (!(vw > 0 && vh > 0)) return null;

    // Parse CSS rules from `<style>...</style>` supporting comma-separated `.cls-N` selectors
    const clsStyles = {};
    for (const styleM of svgText.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) {
      const css = styleM[1];
      for (const ruleM of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
        const sels = ruleM[1].split(',');
        const body = ruleM[2];
        const props = {};
        for (const decl of body.split(';')) {
          const ci = decl.indexOf(':');
          if (ci === -1) continue;
          const k = decl.slice(0, ci).trim().toLowerCase();
          const v = decl.slice(ci + 1).trim();
          if (k && v) props[k] = v;
        }
        for (const sel of sels) {
          for (const cm of sel.matchAll(/\.([a-zA-Z0-9_-]+)/g)) {
            clsStyles[cm[1]] = { ...(clsStyles[cm[1]] || {}), ...props };
          }
        }
      }
    }

    const resolveSvgProp = (tag, prop) => {
      const inline = getStyleProp(tag, prop);
      if (inline) return inline.toLowerCase();
      const clsAttr = getAttr(tag, 'class');
      if (clsAttr) {
        for (const cn of clsAttr.split(/\s+/).filter(Boolean)) {
          if (clsStyles[cn] && clsStyles[cn][prop] !== undefined) {
            return String(clsStyles[cn][prop]).toLowerCase();
          }
        }
      }
      return '';
    };

    const pxToMath = (px, py) => [
      ((px - vx) / vw) * 10,
      ((vh - (py - vy)) / vw) * 10
    ];

    const bodyNoClip = svgText.replace(/<clipPath\b[^>]*>[\s\S]*?<\/clipPath>/gi, '');
    const shapeTags = bodyNoClip.match(/<(?:path|line|polyline|polygon)\b[^>]*>/gi) || [];
    const shafts = [];
    const heads = [];
    const normColor = (c) => String(c || '').trim().toLowerCase();

    const extractTagShapes = (tag) => {
      const kindM = tag.match(/^<([a-z]+)/i);
      const kind = kindM ? kindM[1].toLowerCase() : '';
      if (kind === 'path') {
        const d = getAttr(tag, 'd');
        if (!d) return [];
        const dTrim = d.trim();
        return parseSvgPathToPolylines(d).map((poly) => ({ poly, closedHint: /z\s*$/i.test(dTrim) }));
      }
      if (kind === 'line') {
        const x1 = parseFloat(getAttr(tag, 'x1'));
        const y1 = parseFloat(getAttr(tag, 'y1'));
        const x2 = parseFloat(getAttr(tag, 'x2'));
        const y2 = parseFloat(getAttr(tag, 'y2'));
        if ([x1, y1, x2, y2].some((v) => !Number.isFinite(v))) return [];
        return [{ poly: [[x1, y1], [x2, y2]], closedHint: false }];
      }
      const ptsRaw = getAttr(tag, 'points');
      const nums = (String(ptsRaw || '').match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/g) || []).map(Number);
      if (nums.length < 4) return [];
      const poly = [];
      for (let i = 0; i + 1 < nums.length; i += 2) {
        if (Number.isFinite(nums[i]) && Number.isFinite(nums[i + 1])) poly.push([nums[i], nums[i + 1]]);
      }
      return poly.length >= 2 ? [{ poly, closedHint: kind === 'polygon' }] : [];
    };

    for (const tag of shapeTags) {
      const shapes = extractTagShapes(tag);
      if (shapes.length === 0) continue;
      const stroke = normColor(resolveSvgProp(tag, 'stroke'));
      const fill = normColor(resolveSvgProp(tag, 'fill'));
      const fillOpacity = parseFloat(resolveSvgProp(tag, 'fill-opacity') || '1');
      const opacity = parseFloat(resolveSvgProp(tag, 'opacity') || '1');
      if (opacity < 0.2) continue;

      for (const { poly, closedHint } of shapes) {
        if (poly.length < 2) continue;
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const [px, py] of poly) {
          if (px < minX) minX = px; if (px > maxX) maxX = px;
          if (py < minY) minY = py; if (py > maxY) maxY = py;
        }
        const diagPx = Math.hypot(maxX - minX, maxY - minY);
        const p0 = poly[0], p1 = poly[poly.length - 1];
        const endDistPx = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        const isClosed = closedHint || endDistPx < 2;

        // Filled small arrowhead polygon (<= 8 vertices, small bounding diag, opaque fill or explicit stroke)
        const headCol = (fill && fill !== 'none' && fillOpacity > 0.2) ? fill : stroke;
        if (diagPx > 2 && diagPx < 28 && headCol && headCol !== 'none' && !isWhiteColor(headCol) && (isClosed ? poly.length <= 8 : poly.length >= 3 && poly.length <= 16)) {
          heads.push({
            pts: poly,
            cx: (minX + maxX) / 2,
            cy: (minY + maxY) / 2,
            color: headCol
          });
          continue;
        }

        // Visible straight shaft segment
        if (!isClosed && stroke && stroke !== 'none' && !isWhiteColor(stroke) && endDistPx >= 15) {
          let maxDev = 0;
          const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
          for (let k = 1; k < poly.length - 1; k++) {
            const dev = Math.abs(dy * poly[k][0] - dx * poly[k][1] + p1[0] * p0[1] - p1[1] * p0[0]) / endDistPx;
            if (dev > maxDev) maxDev = dev;
          }
          if (maxDev < 2.5) {
            shafts.push({ p0, p1, stroke, lenPx: endDistPx });
          }
        }
      }
    }

    const vectorArrows = [];
    for (const sh of shafts) {
      let bestAh = null;
      let bestD = Infinity;
      let tipAtP1 = true;
      for (const ah of heads) {
        if (ah.color && sh.stroke && ah.color !== sh.stroke) continue;
        const d0 = Math.hypot(ah.cx - sh.p0[0], ah.cy - sh.p0[1]);
        const d1 = Math.hypot(ah.cx - sh.p1[0], ah.cy - sh.p1[1]);
        if (d0 < bestD && d0 < 22) { bestD = d0; tipAtP1 = false; bestAh = ah; }
        if (d1 < bestD && d1 < 22) { bestD = d1; tipAtP1 = true; bestAh = ah; }
      }
      if (!bestAh) continue;
      const tailPx = tipAtP1 ? sh.p0 : sh.p1;
      let headPx = tipAtP1 ? sh.p1 : sh.p0;
      let maxTipDist = Math.hypot(headPx[0] - tailPx[0], headPx[1] - tailPx[1]);
      for (const pt of bestAh.pts) {
        const d = Math.hypot(pt[0] - tailPx[0], pt[1] - tailPx[1]);
        if (d > maxTipDist) { maxTipDist = d; headPx = pt; }
      }
      const tail = pxToMath(tailPx[0], tailPx[1]);
      const head = pxToMath(headPx[0], headPx[1]);
      const dx = head[0] - tail[0], dy = head[1] - tail[1];
      vectorArrows.push({
        tail,
        head,
        tailPx,
        headPx,
        dx,
        dy,
        len: Math.hypot(dx, dy),
        angleDeg: ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360,
        stroke: sh.stroke,
        label: ''
      });
    }

    if (!vectorArrows.length) return null;
    return {
      isVectorGraph: true,
      isContentSvg: true,
      hash: src,
      range: [[0, 10], [0, (vh / vw) * 10]],
      plotRange: [[0, 10], [0, (vh / vw) * 10]],
      viewBox: [vx, vy, vw, vh],
      branches: [],
      vAsymptotes: [],
      hAsymptotes: [],
      openCircles: [],
      closedCircles: [],
      shadedPolygons: [],
      boundaryLines: [],
      vectorArrows,
      rawLabels: []
    };
  }

  async function fetchAndParseContentSvg(url, timeoutMs = 4500) {
    const cleanUrl = String(url || '').trim();
    if (!/^https?:\/\/[^/]+\/ka-(?:content|perseus)-images\/.+\.svg/i.test(cleanUrl)) return null;
    if (graphieCache.has(cleanUrl)) return graphieCache.get(cleanUrl);
    const job = (async () => {
      if (typeof fetch !== 'function') return null;
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
      try {
        const svgRes = await fetch(cleanUrl, { signal: ctrl?.signal }).then((r) => (r.ok ? r.text() : '')).catch(() => '');
        return svgRes ? parseContentSvgVector(svgRes, cleanUrl) : null;
      } catch (_) {
        return null;
      } finally {
        if (timer) clearTimeout(timer);
      }
    })();
    graphieCache.set(cleanUrl, job);
    const res = await job;
    if (!res) graphieCache.delete(cleanUrl);
    return res;
  }

  /**
   * Fetches and parses a Graphie diagram from CDN (with in-memory cache).
   * Safe to call in browser MAIN/ISOLATED worlds (`Access-Control-Allow-Origin: *`) and Node.js!
   */
  async function fetchAndParseGraphie(hash, timeoutMs = 4500) {
    const rawStr = String(hash || '').trim();
    if (/^https?:\/\/[^/]+\/ka-(?:content|perseus)-images\/.+\.svg/i.test(rawStr)) {
      return fetchAndParseContentSvg(rawStr, timeoutMs);
    }
    const cleanHash = rawStr.toLowerCase();
    if (!/^[a-f0-9]{20,64}$/.test(cleanHash)) return null;
    if (graphieCache.has(cleanHash)) return graphieCache.get(cleanHash);

    const job = (async () => {
      if (typeof fetch !== 'function') return null;
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
      try {
        const [svgRes, jsonRes] = await Promise.all([
          fetch(`${GRAPHIE_CDN_BASE}${cleanHash}.svg`, { signal: ctrl?.signal }).then((r) => (r.ok ? r.text() : '')).catch(() => ''),
          fetch(`${GRAPHIE_CDN_BASE}${cleanHash}-data.json`, { signal: ctrl?.signal }).then((r) => (r.ok ? r.text() : '')).catch(() => '')
        ]);
        if (!svgRes || !jsonRes) return null;
        return parseGraphieVector(svgRes, jsonRes, cleanHash);
      } catch (_) {
        return null;
      } finally {
        if (timer) clearTimeout(timer);
      }
    })();

    graphieCache.set(cleanHash, job);
    const res = await job;
    if (!res) graphieCache.delete(cleanHash);
    return res;
  }

  /**
   * Produces a concise, exact mathematical summary of a reconstructed VectorGraph
   * so Gemini Multimodal Vision receives BOTH visual images AND exact vector ground truth!
   */
  function summarizeVectorGraphForPrompt(vg, label = '') {
    if (!vg || !vg.isVectorGraph) return '';
    const parts = [];
    const header = [label, vg.fnName ? `hàm ${vg.fnName}(x)` : ''].filter(Boolean).join(' — ');
    if (header) parts.push(`[${header}]`);
    if (Array.isArray(vg.plotRange)) {
      parts.push(`Khung tọa độ: x ∈ [${vg.plotRange[0][0].toFixed(1)}, ${vg.plotRange[0][1].toFixed(1)}], y ∈ [${vg.plotRange[1][0].toFixed(1)}, ${vg.plotRange[1][1].toFixed(1)}]`);
    }
    if (vg.curveShape) {
      const shapeDesc = {
        linear_inc: 'đường thẳng tăng đều (bậc nhất)',
        linear_dec: 'đường thẳng giảm đều (bậc nhất)',
        exp_growth: 'đường cong tăng dốc dần (hàm số mũ tăng)',
        exp_decay: 'đường cong giảm thoai thoải dần (hàm số mũ giảm)',
        concave_down_inc: 'đường cong tăng lõm xuống',
        concave_down_dec: 'đường cong giảm lõm xuống',
        constant: 'đường thẳng nằm ngang'
      }[vg.curveShape] || vg.curveShape;
      parts.push(`Hình dạng đồ thị: ${shapeDesc}`);
    }
    if (vg.vAsymptotes?.length) {
      const vaStr = vg.vAsymptotes
        .map((v) => `x=${v.x} (trái→${v.leftDir > 0 ? '+∞' : v.leftDir < 0 ? '-∞' : '?'}, phải→${v.rightDir > 0 ? '+∞' : v.rightDir < 0 ? '-∞' : '?'})`)
        .join('; ');
      parts.push(`Tiệm cận đứng: ${vaStr}`);
    }
    if (vg.hAsymptotes?.length) {
      parts.push(`Tiệm cận ngang: ${vg.hAsymptotes.map((h) => `y=${h.y} (${h.side})`).join('; ')}`);
    }
    if (vg.limNegInf !== null && vg.limNegInf !== undefined) parts.push(`lim(x→-∞) = ${vg.limNegInf}`);
    if (vg.limPosInf !== null && vg.limPosInf !== undefined) parts.push(`lim(x→+∞) = ${vg.limPosInf}`);
    if (vg.openCircles?.length) {
      parts.push(`Điểm rỗng (○): ${vg.openCircles.map((c) => `(${c.x}, ${c.y})`).join(', ')}`);
    }
    if (vg.closedCircles?.length) {
      parts.push(`Điểm đặc (●): ${vg.closedCircles.map((c) => `(${c.x}, ${c.y})`).join(', ')}`);
    }
    if (vg.unitCircle) {
      const ptEntries = Object.entries(vg.unitCircle.points || {}).map(
        ([k, p]) => `${k}(cos=${p.x}, sin=${p.y}, góc=${p.angleDeg}°)`
      );
      if (ptEntries.length) parts.push(`Đường tròn lượng giác: ${ptEntries.join('; ')}`);
      if (vg.unitCircle.thetaPoint) {
        const tp = vg.unitCircle.thetaPoint;
        parts.push(`Điểm góc θ: (cos θ = ${tp.x}, sin θ = ${tp.y}, góc ≈ ${tp.angleDeg}°)`);
      }
      if (vg.unitCircle.angleLabels?.length) {
        parts.push(`Nhãn góc trên hình: ${vg.unitCircle.angleLabels.map((a) => a.raw).join(', ')}`);
      }
    }
    if (vg.venn && Array.isArray(vg.venn.circles) && vg.venn.circles.length >= 2) {
      const cNames = vg.venn.circles.map((c) => `#${c.index}:${c.domLabel || c.label || '?'}`).join(', ');
      const rDesc = (vg.venn.regions || []).map((r) => `${r.val}${r.isPercent ? '%' : ''}∈[${r.circles.length ? r.circles.join('&') : 'ngoài'}]`).join('; ');
      parts.push(`Biểu đồ Venn (${cNames}): ${rDesc}`);
    }
    if (vg.geometry?.linePointsByLabel && Object.keys(vg.geometry.linePointsByLabel).length) {
      const lp = Object.entries(vg.geometry.linePointsByLabel)
        .map(([ln, pts]) => `đường thẳng ${ln} đi qua các điểm: ${pts.join(', ')}`)
        .join('; ');
      parts.push(`Hình học: ${lp}`);
    }
    return parts.join(' | ');
  }

  function queryNamedCurveAtX(vg, fnName, xVal) {
    if (!vg || !fnName || !vg.curvesByName) return NaN;
    const key = String(fnName).trim();
    const curveBranches = vg.curvesByName[key] || vg.curvesByName[key.toLowerCase()];
    if (!Array.isArray(curveBranches) || curveBranches.length === 0) return NaN;
    for (const br of curveBranches) {
      for (let i = 0; i < br.length - 1; i++) {
        const [x1, y1] = br[i], [x2, y2] = br[i + 1];
        const lo = Math.min(x1, x2), hi = Math.max(x1, x2);
        if (xVal >= lo - 1e-4 && xVal <= hi + 1e-4 && Math.abs(x2 - x1) > 1e-7) {
          const y = y1 + ((xVal - x1) / (x2 - x1)) * (y2 - y1);
          if (Number.isFinite(y)) return snapCoord(y, 0.25, 0.08);
        }
      }
    }
    return NaN;
  }

  const KAVGraphieEngine = {
    extractGraphieHashes,
    parseGraphieDataJson,
    parseSvgPathToPolylines,
    parseGraphieVector,
    parseContentSvgVector,
    isPointInPolygon,
    queryVectorGraphAtX,
    queryNamedCurveAtX,
    fetchAndParseGraphie,
    fetchAndParseContentSvg,
    summarizeVectorGraphForPrompt
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVGraphieEngine;
  }
  root.KAVGraphieEngine = KAVGraphieEngine;
})(typeof window !== 'undefined' ? window : globalThis);
