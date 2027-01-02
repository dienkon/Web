// ============================================================================
//  HSG Online Judge Local Server (Node.js built-in HTTP, zero dependencies)
//  - Serves the HSGJudge Web App (index.html, app.js, styles.css, data/)
//  - Runs real local C++17 grading via Downloads\Bo_5_De_HSG_Tin_THPT\JudgeTool_Cpp17\judge.exe
//  - Supports Run Sample / Custom Input (POST /api/run) and Full Subtask Submit (POST /api/submit)
//  - Persists submission history & live class leaderboard in data/submissions.json
// ============================================================================

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFile, execFileSync } = require('child_process');

const PORT = Number(process.env.PORT || 3456);
const WEB_DIR = __dirname;
const DATA_DIR = path.join(WEB_DIR, 'data');
const SUBS_DB_PATH = path.join(DATA_DIR, 'submissions.json');

// Locate Bo_5_De_HSG_Tin_THPT exam bundle (env override or D:\Dowloads path)
const DEFAULT_BUNDLE = 'D:\\Dowloads\\Bo_5_De_HSG_Tin_THPT';
const BUNDLE_DIR = process.env.HSG_BUNDLE_DIR || DEFAULT_BUNDLE;
const JUDGE_EXE = path.join(BUNDLE_DIR, 'JudgeTool_Cpp17', 'judge.exe');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.pdf': 'application/pdf',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
};

function readSubmissionsDb() {
  try {
    if (fs.existsSync(SUBS_DB_PATH)) {
      return JSON.parse(fs.readFileSync(SUBS_DB_PATH, 'utf8'));
    }
  } catch (_) {}
  return [];
}

function saveSubmissionsDb(list) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SUBS_DB_PATH, JSON.stringify(list, null, 2), 'utf8');
}

const ALLOWED_ORIGINS = new Set([
  `http://localhost:${PORT}`,
  `http://127.0.0.1:${PORT}`,
  'https://dienkon.github.io',
]);

function getCorsHeaders(req) {
  const origin = req.headers.origin;
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'same-origin',
    'Vary': 'Origin',
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Methods'] = 'GET, POST, DELETE, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return headers;
}

function isOriginAllowed(req) {
  const origin = req.headers.origin;
  if (!origin) return true; // Same-origin direct request / curl
  return ALLOWED_ORIGINS.has(origin);
}

function sendJson(req, res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    ...getCorsHeaders(req),
  });
  res.end(body);
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 2 * 1024 * 1024) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sanitizeId(str) {
  return String(str || '').replace(/[^A-Za-z0-9_]/g, '');
}

const ALLOWED_CPP_STDS = new Set(['c++98', 'c++11', 'c++14', 'c++17', 'c++20']);
function normalizeCppStd(raw) {
  const clean = String(raw || '').trim().toLowerCase();
  return ALLOWED_CPP_STDS.has(clean) ? clean : 'c++17';
}

function cleanGccLog(raw, codeId) {
  return String(raw || '')
    .replace(/\x1B(?:\[[0-?]*[ -/]*[@-~]|\][^\x07\x1B]*(?:\x07|\x1B\\)|[@-Z\\-_])/g, '')
    .replace(/\x1B/g, '')
    .replace(/\r\n?/g, '\n')
    .replace(/[A-Za-z]:\\[^\n:]*?\\([A-Za-z0-9_]+\.cpp)/g, '$1')
    .replace(/<source>/g, `${codeId || 'main'}.cpp`)
    .trim();
}

// Run C++ code with custom input (for instant "Chạy thử" button; supports C++98/11/14/17/20)
function runCustomSample({ probCode, fileCode, code, customInput, cppStd }) {
  return new Promise((resolve) => {
    const rawId = sanitizeId(probCode) || 'MAIN';
    const codeId = sanitizeId(fileCode) || rawId;
    const stdFlag = normalizeCppStd(cppStd);
    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hsg_web_run_'));
    const srcPath = path.join(workDir, `${codeId}.cpp`);
    const exePath = path.join(workDir, `${codeId}.exe`);
    const inpPath = path.join(workDir, `${codeId}.INP`);
    const outPath = path.join(workDir, `${codeId}.OUT`);
    const altInpPath = rawId !== codeId ? path.join(workDir, `${rawId}.INP`) : '';
    const altOutPath = rawId !== codeId ? path.join(workDir, `${rawId}.OUT`) : '';

    fs.writeFileSync(srcPath, code, 'utf8');
    fs.writeFileSync(inpPath, customInput || '', 'utf8');
    if (altInpPath) fs.writeFileSync(altInpPath, customInput || '', 'utf8');

    const cleanup = () => {
      try { fs.rmSync(workDir, { recursive: true, force: true }); } catch (_) {}
    };

    // 1. Compile
    execFile('g++', [`-std=${stdFlag}`, '-O2', '-pipe', '-fdiagnostics-color=never', srcPath, '-o', exePath], {
      cwd: workDir,
      timeout: 15000,
      maxBuffer: 1024 * 1024,
    }, (compErr, compOut, compStderr) => {
      if (compErr || !fs.existsSync(exePath)) {
        cleanup();
        return resolve({
          ok: false,
          status: 'CE',
          cppStd: stdFlag,
          compileLog: cleanGccLog(compStderr || compOut || (compErr && compErr.message) || 'Compilation Error', codeId).slice(0, 4000),
          output: '',
          timeMs: 0,
        });
      }

      // 2. Run with stdin piped AND <PROB>.INP present in cwd
      const t0 = Date.now();
      const child = execFile(exePath, [], {
        cwd: workDir,
        timeout: 2000,
        maxBuffer: 2 * 1024 * 1024,
      }, (runErr, stdout, stderr) => {
        const timeMs = Date.now() - t0;
        let output = '';
        if (fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
          output = fs.readFileSync(outPath, 'utf8');
        } else if (altOutPath && fs.existsSync(altOutPath) && fs.statSync(altOutPath).size > 0) {
          output = fs.readFileSync(altOutPath, 'utf8');
        } else {
          output = stdout || '';
        }

        let status = 'OK';
        let detail = '';
        if (runErr) {
          if (runErr.killed || runErr.signal === 'SIGTERM') {
            status = 'TLE';
            detail = 'Quá thời gian chạy thử (2000 ms)';
          } else {
            status = 'RTE';
            detail = `Lỗi thực thi (exit code: ${runErr.code ?? 'crash'})`;
          }
        }
        cleanup();
        resolve({
          ok: status === 'OK',
          status,
          cppStd: stdFlag,
          detail,
          output: output.slice(0, 64000),
          stderr: (stderr || '').slice(0, 4000),
          timeMs,
        });
      });

      if (child.stdin) {
        child.stdin.on('error', () => {});
        child.stdin.end(customInput || '');
      }
    });
  });
}

function compareTokensServer(expected, actual) {
  const e = String(expected || '').trim().split(/\s+/).filter(Boolean);
  const a = String(actual || '').trim().split(/\s+/).filter(Boolean);
  if (e.length !== a.length) return { ok: false, detail: `Số lượng giá trị khác nhau (kỳ vọng ${e.length}, nhận ${a.length})` };
  for (let i = 0; i < e.length; i++) {
    if (e[i] !== a[i]) return { ok: false, detail: `Sai tại vị trí #${i + 1}: kỳ vọng "${e[i].slice(0, 32)}", nhận "${a[i].slice(0, 32)}"` };
  }
  return { ok: true, detail: 'Chính xác' };
}

// Run full Subtask judge for a JSON test suite (supports both V2 per-lesson bundles L01..L99.json and legacy single-file suites)
const _lessonBundleCache = new Map();
function loadRoadmapSuite(cleanProb) {
  const rmDir = path.join(DATA_DIR, 'roadmap_tests');
  const m = /^B(\d{2})_(\d{2})$/.exec(cleanProb);
  if (m) {
    const lessonFile = path.normalize(path.join(rmDir, `L${m[1]}.json`));
    if (lessonFile.startsWith(rmDir) && fs.existsSync(lessonFile)) {
      const mtime = fs.statSync(lessonFile).mtimeMs;
      let cached = _lessonBundleCache.get(lessonFile);
      if (!cached || cached.mtime !== mtime) {
        cached = { mtime, data: JSON.parse(fs.readFileSync(lessonFile, 'utf8')) };
        _lessonBundleCache.set(lessonFile, cached);
      }
      const suite = cached.data?.problems?.[cleanProb];
      if (suite) return suite;
    }
  }
  const suitePath = path.normalize(path.join(rmDir, `${cleanProb}.json`));
  if (suitePath.startsWith(rmDir) && fs.existsSync(suitePath)) {
    return JSON.parse(fs.readFileSync(suitePath, 'utf8'));
  }
  return null;
}

function loadOfficialCloudSuite(cleanProb) {
  const ctDir = path.join(DATA_DIR, 'cloud_tests');
  const suitePath = path.normalize(path.join(ctDir, `${cleanProb}.json`));
  if (suitePath.startsWith(ctDir) && fs.existsSync(suitePath)) {
    return JSON.parse(fs.readFileSync(suitePath, 'utf8'));
  }
  return null;
}

function runSuiteJudge({ probCode, fileCode, studentName, code, scoreMode, cppStd, strictFileIO, suiteOverride, examIdOverride }) {
  return new Promise((resolve, reject) => {
    const cleanProb = sanitizeId(probCode);
    const ioCode = sanitizeId(fileCode) || cleanProb;
    const stdFlag = normalizeCppStd(cppStd);
    const suite = suiteOverride || loadRoadmapSuite(cleanProb);
    if (!suite) {
      return reject(new Error(`Không tìm thấy bộ test cho bài ${cleanProb}`));
    }
    const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hsg_roadmap_judge_'));
    const srcPath = path.join(workDir, `${ioCode}.cpp`);
    const exePath = path.join(workDir, `${ioCode}.exe`);
    const inpPath = path.join(workDir, `${ioCode}.INP`);
    const outPath = path.join(workDir, `${ioCode}.OUT`);
    const altInpPath = cleanProb !== ioCode ? path.join(workDir, `${cleanProb}.INP`) : '';
    const altOutPath = cleanProb !== ioCode ? path.join(workDir, `${cleanProb}.OUT`) : '';
    fs.writeFileSync(srcPath, code, 'utf8');

    const cleanup = () => {
      try { fs.rmSync(workDir, { recursive: true, force: true }); } catch (_) {}
    };

    execFile('g++', [`-std=${stdFlag}`, '-O2', '-pipe', '-fdiagnostics-color=never', srcPath, '-o', exePath], {
      cwd: workDir,
      timeout: 20000,
      maxBuffer: 2 * 1024 * 1024,
    }, async (compErr, compOut, compStderr) => {
      try {
        let ceLog = '';
        const testResults = [];
        if (compErr || !fs.existsSync(exePath)) {
          ceLog = cleanGccLog(compStderr || compOut || (compErr && compErr.message) || 'Compilation Error', ioCode).slice(0, 4000);
        } else {
          for (const t of suite.tests) {
            try { fs.unlinkSync(outPath); } catch (_) {}
            if (altOutPath) { try { fs.unlinkSync(altOutPath); } catch (_) {} }
            fs.writeFileSync(inpPath, t.inp, 'utf8');
            if (altInpPath) fs.writeFileSync(altInpPath, t.inp, 'utf8');
            const r = await new Promise((resOne) => {
              const t0 = Date.now();
              const child = execFile(exePath, [], {
                cwd: workDir,
                timeout: 1500,
                maxBuffer: 4 * 1024 * 1024,
              }, (runErr, stdout) => {
                const elapsed = Date.now() - t0;
                let actual = '';
                let hasFileOut = false;
                if (fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
                  actual = fs.readFileSync(outPath, 'utf8');
                  hasFileOut = true;
                } else if (altOutPath && fs.existsSync(altOutPath) && fs.statSync(altOutPath).size > 0) {
                  actual = fs.readFileSync(altOutPath, 'utf8');
                  hasFileOut = true;
                } else if (!strictFileIO) {
                  actual = stdout || '';
                }
                if (runErr) {
                  if (runErr.killed || runErr.signal === 'SIGTERM') {
                    return resOne({ name: t.name, verdict: 'TLE', cpuMs: elapsed, wallMs: elapsed, peakMB: 0, detail: 'Quá giới hạn thời gian (1500 ms)' });
                  }
                  return resOne({ name: t.name, verdict: 'RTE', cpuMs: elapsed, wallMs: elapsed, peakMB: 0, detail: `Lỗi thực thi (exit ${runErr.code ?? 'crash'})` });
                }
                if (strictFileIO && !hasFileOut) {
                  return resOne({ name: t.name, verdict: 'NO_OUT', cpuMs: elapsed, wallMs: elapsed, peakMB: 0, detail: `Chưa ghi tệp ${ioCode}.OUT (Strict File I/O)` });
                }
                const cmp = compareTokensServer(t.out, actual);
                resOne({ name: t.name, verdict: cmp.ok ? 'AC' : 'WA', cpuMs: elapsed, wallMs: elapsed, peakMB: 0, detail: cmp.detail });
              });
              if (child.stdin) {
                child.stdin.on('error', () => {});
                child.stdin.end(strictFileIO ? '' : (t.inp || ''));
              }
            });
            testResults.push(r);
          }
        }

        let earnedTotal = 0;
        let acTotal = 0;
        let maxCpu = 0;
        const foundNonAc = new Set();
        const mode = scoreMode === 'subtask' ? 'subtask' : 'test';
        const subtaskResults = suite.subtasks.map(sd => {
          const stTests = [];
          let stAc = 0;
          suite.tests.forEach((t, ti) => {
            if (t.sub === sd.prefix) {
              const tr = ceLog ? { name: t.name, verdict: 'CE', cpuMs: 0, wallMs: 0, peakMB: 0, detail: 'CE' } : testResults[ti];
              stTests.push(tr);
              if (tr.verdict === 'AC') { stAc++; acTotal++; }
              else foundNonAc.add(tr.verdict);
              if (tr.cpuMs > maxCpu) maxCpu = tr.cpuMs;
            }
          });
          let stPts = 0;
          if (!ceLog && stTests.length > 0) {
            stPts = mode === 'subtask'
              ? (stAc === stTests.length ? sd.points : 0)
              : Number((sd.points * (stAc / stTests.length)).toFixed(2));
          }
          earnedTotal += stPts;
          return { name: sd.name, maxPoints: sd.points, earnedPoints: stPts, acCount: stAc, totalCount: stTests.length, tests: stTests };
        });

        let overall = ceLog ? 'CE' : 'AC';
        let failVerdict = '';
        if (!ceLog) {
          for (const p of ['RTE', 'MLE', 'TLE', 'WA', 'NO_OUT']) {
            if (foundNonAc.has(p)) { failVerdict = p; break; }
          }
          if (acTotal === suite.tests.length && suite.tests.length > 0) {
            overall = 'AC';
            earnedTotal = Number(suite.maxPoints);
          } else if (earnedTotal > 0) {
            overall = 'PARTIAL';
          } else if (failVerdict) {
            overall = failVerdict;
          }
        }
        const finalEarned = Math.min(Number(suite.maxPoints), Number(earnedTotal.toFixed(2)));

        cleanup();
        resolve({
          id: 'SUB_' + Date.now().toString(36).toUpperCase() + '_' + Math.random().toString(36).slice(2, 6).toUpperCase(),
          timestamp: new Date().toISOString(),
          studentName: String(studentName || 'Thí sinh').trim() || 'Thí sinh',
          examId: examIdOverride || `CH${String(suite.chapter || 1).padStart(2, '0')}`,
          probCode: cleanProb,
          cppStd: stdFlag,
          scoreMode: mode,
          earnedPoints: finalEarned,
          maxPoints: Number(suite.maxPoints),
          verdict: overall,
          acTests: acTotal,
          totalTests: suite.tests.length,
          maxCpuMs: maxCpu,
          maxMemMB: 0,
          code,
          problem: {
            code: cleanProb,
            title: cleanProb,
            status: ceLog ? 'CE' : 'OK',
            failVerdict,
            earnedPoints: finalEarned,
            maxPoints: Number(suite.maxPoints),
            compileLog: ceLog,
            subtasks: subtaskResults,
          },
        });
      } catch (e) {
        cleanup();
        reject(e);
      }
    });
  });
}

// Run full official Subtask judge using our compiled C++17 judge.exe --json
function runFullJudge({ examId, probCode, studentName, code, scoreMode, strictFileIO }) {
  return new Promise((resolve, reject) => {
    const cleanExam = sanitizeId(examId);
    const cleanProb = sanitizeId(probCode);
    const examDir = path.join(BUNDLE_DIR, cleanExam);
    if (!fs.existsSync(JUDGE_EXE)) {
      return reject(new Error(`Không tìm thấy judge.exe tại ${JUDGE_EXE}`));
    }
    if (!fs.existsSync(path.join(examDir, 'problemset.cfg'))) {
      return reject(new Error(`Không tìm thấy bộ đề ${cleanExam} tại ${examDir}`));
    }

    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'hsg_web_judge_'));
    const safeStudent = String(studentName || 'ThiSinh').trim().replace(/[\\/:*?"<>|]/g, '_') || 'ThiSinh';
    const stDir = path.join(tmpRoot, safeStudent);
    fs.mkdirSync(stDir, { recursive: true });
    fs.writeFileSync(path.join(stDir, `${cleanProb}.cpp`), code, 'utf8');
    const jsonOutPath = path.join(tmpRoot, 'result.json');

    const args = [
      '--exam', examDir,
      '--submissions', tmpRoot,
      `--student=${safeStudent}`,
      `--problem=${cleanProb}`,
      `--mode=${scoreMode === 'subtask' ? 'subtask' : 'test'}`,
      '--json', jsonOutPath,
    ];
    if (strictFileIO) args.push('--strict-file-io');

    execFile(JUDGE_EXE, args, {
      cwd: tmpRoot,
      timeout: 60000,
      maxBuffer: 4 * 1024 * 1024,
    }, (err, stdout, stderr) => {
      try {
        if (!fs.existsSync(jsonOutPath)) {
          const msg = (stderr || stdout || (err && err.message) || 'Judge không xuất kết quả').trim();
          fs.rmSync(tmpRoot, { recursive: true, force: true });
          return reject(new Error(msg));
        }
        const parsed = JSON.parse(fs.readFileSync(jsonOutPath, 'utf8'));
        fs.rmSync(tmpRoot, { recursive: true, force: true });
        resolve(parsed);
      } catch (e) {
        try { fs.rmSync(tmpRoot, { recursive: true, force: true }); } catch (_) {}
        reject(e);
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (req.method === 'OPTIONS') {
    if (!isOriginAllowed(req)) {
      res.writeHead(403);
      return res.end('Forbidden Origin');
    }
    res.writeHead(204, getCorsHeaders(req));
    return res.end();
  }

  // Enforce strict Origin allowlist on all mutating / code-execution endpoints (prevents drive-by RCE!)
  if (req.method !== 'GET' && !isOriginAllowed(req)) {
    return sendJson(req, res, 403, { error: 'Origin không được phép gọi Local Judge.' });
  }

  // API: Health & Judge capability check
  if (req.method === 'GET' && pathname === '/api/health') {
    const hasJudge = fs.existsSync(JUDGE_EXE);
    let hasGpp = false;
    try { execFileSync('g++', ['--version'], { stdio: 'pipe' }); hasGpp = true; } catch (_) {}
    return sendJson(req, res, 200, {
      ok: true,
      mode: 'local-cpp17',
      hasJudge,
      hasGpp,
      supportedStds: ['c++17', 'c++98', 'c++14', 'c++11'],
      bundleDir: BUNDLE_DIR,
    });
  }

  // API: Run custom/sample input
  if (req.method === 'POST' && pathname === '/api/run') {
    try {
      const body = await parseBody(req);
      if (!body.code || !body.code.trim()) {
        return sendJson(req, res, 400, { error: 'Vui lòng dán hoặc nhập mã nguồn C++ trước khi chạy thử.' });
      }
      if (body.code.length > 65536) {
        return sendJson(req, res, 400, { error: 'Mã nguồn quá lớn (tối đa 64 KB).' });
      }
      const result = await runCustomSample(body);
      return sendJson(req, res, 200, result);
    } catch (e) {
      return sendJson(req, res, 500, { error: e.message });
    }
  }

  // API: Full Subtask Judge for Roadmap Original Problems (15 verified tests)
  if (req.method === 'POST' && pathname === '/api/submit-suite') {
    try {
      const body = await parseBody(req);
      if (!body.probCode || !body.code || !body.code.trim()) {
        return sendJson(req, res, 400, { error: 'Thiếu mã bài hoặc mã nguồn C++.' });
      }
      if (body.code.length > 65536) {
        return sendJson(req, res, 400, { error: 'Mã nguồn quá lớn (tối đa 64 KB).' });
      }
      const record = await runSuiteJudge(body);
      return sendJson(req, res, 200, record);
    } catch (e) {
      return sendJson(req, res, 500, { error: e.message });
    }
  }

  // API: Full Subtask Judge Submission
  if (req.method === 'POST' && pathname === '/api/submit') {
    try {
      const body = await parseBody(req);
      if (!body.examId || !body.probCode || !body.code || !body.code.trim()) {
        return sendJson(req, res, 400, { error: 'Thiếu thông tin đề bài, mã bài hoặc mã nguồn C++.' });
      }
      if (body.code.length > 65536) {
        return sendJson(req, res, 400, { error: 'Mã nguồn quá lớn (tối đa 64 KB).' });
      }
      const stdFlag = normalizeCppStd(body.cppStd);
      if (stdFlag !== 'c++17' || !fs.existsSync(JUDGE_EXE)) {
        const cleanProb = sanitizeId(body.probCode);
        const officialSuite = loadOfficialCloudSuite(cleanProb);
        if (officialSuite) {
          const record = await runSuiteJudge({
            ...body,
            cppStd: stdFlag,
            strictFileIO: Boolean(body.strictFileIO),
            suiteOverride: officialSuite,
            examIdOverride: sanitizeId(body.examId),
          });
          if (body.aiAudit && typeof body.aiAudit === 'object') record.aiAudit = body.aiAudit;
          const db = readSubmissionsDb();
          db.unshift(record);
          if (db.length > 300) db.length = 300;
          saveSubmissionsDb(db);
          return sendJson(req, res, 200, record);
        }
      }
      const judgeData = await runFullJudge(body);
      const student = judgeData.students && judgeData.students[0];
      const problem = student && student.problems && student.problems[0];
      if (!problem) {
        return sendJson(req, res, 500, { error: 'Không nhận được kết quả chấm bài từ judge.exe' });
      }

      // Compute summary verdict (emit PARTIAL when student earns partial subtask/test points!)
      let overallVerdict = 'AC';
      let failVerdict = '';
      let maxCpuMs = 0;
      let maxMemMB = 0;
      let totalTests = 0;
      let acTests = 0;
      if (problem.status === 'CE') {
        overallVerdict = 'CE';
      } else {
        const priority = ['RTE', 'MLE', 'TLE', 'WA', 'NO_OUT'];
        const found = new Set();
        for (const sr of problem.subtasks) {
          totalTests += sr.totalCount;
          acTests += sr.acCount;
          for (const tr of sr.tests) {
            if (tr.cpuMs > maxCpuMs) maxCpuMs = tr.cpuMs;
            if (tr.peakMB > maxMemMB) maxMemMB = tr.peakMB;
            if (tr.verdict !== 'AC') found.add(tr.verdict);
          }
        }
        for (const p of priority) {
          if (found.has(p)) { failVerdict = p; break; }
        }
        if (acTests === totalTests && totalTests > 0) {
          overallVerdict = 'AC';
          problem.earnedPoints = Number(problem.maxPoints);
        } else if (Number(problem.earnedPoints || 0) > 0) {
          overallVerdict = 'PARTIAL';
        } else if (failVerdict) {
          overallVerdict = failVerdict;
        }
        problem.failVerdict = failVerdict;
      }

      const record = {
        id: 'SUB_' + Date.now().toString(36).toUpperCase() + '_' + Math.random().toString(36).slice(2, 6).toUpperCase(),
        timestamp: new Date().toISOString(),
        studentName: String(body.studentName || 'Thí sinh').trim() || 'Thí sinh',
        examId: sanitizeId(body.examId),
        probCode: sanitizeId(body.probCode),
        scoreMode: body.scoreMode === 'subtask' ? 'subtask' : 'test',
        earnedPoints: Number(problem.earnedPoints),
        maxPoints: Number(problem.maxPoints),
        verdict: overallVerdict,
        acTests,
        totalTests,
        maxCpuMs,
        maxMemMB: Number(maxMemMB.toFixed(2)),
        problem,
        code: body.code,
        ...(body.aiAudit && typeof body.aiAudit === 'object' ? { aiAudit: body.aiAudit } : {}),
      };

      const db = readSubmissionsDb();
      db.unshift(record);
      if (db.length > 300) db.length = 300;
      saveSubmissionsDb(db);

      return sendJson(req, res, 200, record);
    } catch (e) {
      return sendJson(req, res, 500, { error: e.message });
    }
  }

  // API: List submissions & compute leaderboard
  if (req.method === 'GET' && pathname === '/api/submissions') {
    const db = readSubmissionsDb();
    return sendJson(req, res, 200, { submissions: db });
  }

  if (req.method === 'DELETE' && pathname === '/api/submissions') {
    saveSubmissionsDb([]);
    return sendJson(req, res, 200, { ok: true });
  }

  // API: Serve ONLY Exam Sheet PDFs publicly (Solution PDFs remain strictly private in D:\Dowloads!)
  const pdfMatch = pathname.match(/^\/api\/pdf\/(De_0[1-5])\/exam$/);
  if (req.method === 'GET' && pdfMatch) {
    const examId = pdfMatch[1];
    const fname = `01_De_Thi_${examId}.pdf`;
    const fullPath = path.join(BUNDLE_DIR, examId, fname);
    if (!fs.existsSync(fullPath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Không tìm thấy file PDF: ' + fname);
    }
    res.writeHead(200, {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${fname}"`,
      ...getCorsHeaders(req),
    });
    return fs.createReadStream(fullPath).pipe(res);
  }

  // Static files inside WEB_DIR
  let relPath = pathname === '/' ? '/index.html' : pathname;
  const safePath = path.normalize(path.join(WEB_DIR, relPath));
  if (!safePath.startsWith(WEB_DIR) || !fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('404 Not Found');
  }
  const ext = path.extname(safePath).toLowerCase();
  const extraHeaders = {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    ...getCorsHeaders(req),
  };
  if (ext === '.html' || ext === '.js' || ext === '.css' || ext === '.json') {
    extraHeaders['Cache-Control'] = 'no-cache, no-store, must-revalidate';
  }
  res.writeHead(200, extraHeaders);
  fs.createReadStream(safePath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('==============================================================');
  console.log(`  HSG ONLINE JUDGE SERVER DANG CHAY TAI: http://localhost:${PORT}`);
  console.log(`  Bo de & Test: ${BUNDLE_DIR}`);
  console.log(`  Judge Engine: ${fs.existsSync(JUDGE_EXE) ? 'SAN SANG (judge.exe)' : 'CHUA TIM THAY judge.exe'}`);
  console.log('==============================================================');
});
