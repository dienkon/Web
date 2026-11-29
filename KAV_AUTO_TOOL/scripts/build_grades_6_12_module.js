/**
 * Compiles scripts/grades_6_12_raw.json (724 videos Grades 6-11) + Grade 12 (46 videos)
 * into a compact, zero-bloat shared catalog module:
 *  - src/grades_6_12_videos.js (for Main Full Tool v6.2)
 *  - kav-video-pro/src/video_curriculum.js (for Standalone Video Pro v1.1 PC/Android/iOS)
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'grades_6_12_raw.json'), 'utf8'));
const cur12 = require(path.join(ROOT, 'src', 'curriculum.js'));

const gradeEntries = [];

for (const c of raw.task1_courses || []) {
  if (c.grade === 12) continue;
  const baseUrl = c.url.replace(/\/+$/, '');
  const units = (c.units || []).map((u, idx) => ({
    num: idx + 1,
    slug: u.url.split('/').pop(),
    title: u.title,
    url: u.url
  }));
  const unitSlugToNum = new Map(units.map((u) => [u.slug, u.num]));

  const compactVids = [];
  const seen = new Set();
  for (const row of c.videos_relative_to_course_url || []) {
    const sep = row.indexOf('|');
    if (sep === -1) continue;
    const rel = row.slice(0, sep).trim();
    const title = row.slice(sep + 1).trim();
    if (!rel || seen.has(rel)) continue;
    seen.add(rel);
    const firstSeg = rel.split('/')[0];
    const ch = unitSlugToNum.get(firstSeg) || 1;
    compactVids.push(`${ch}|${rel}|${title}`);
  }

  gradeEntries.push({
    grade: c.grade,
    title: c.title,
    url: baseUrl,
    units,
    compactVids
  });
}

// Add Grade 12 (46 verified videos from src/curriculum.js)
const base12 = 'https://vi.khanacademy.org/math/toan-lop-12-viet-nam';
const g12Units = [
  { num: 1, slug: 'x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt', title: 'Chương 1: Ứng dụng đạo hàm để khảo sát và vẽ đồ thị của hàm số', url: `${base12}/x25f2cdba93ea2a96:ung-dung-dao-ham-de-khao-sat-va-ve-do-thi-cua-ham-so-toan-lop-12-kntt` },
  { num: 2, slug: 'x25f2cdba93ea2a96:vecto-va-he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt', title: 'Chương 2: Vectơ và hệ trục tọa độ trong không gian', url: `${base12}/x25f2cdba93ea2a96:vecto-va-he-truc-toa-do-trong-khong-gian-toan-lop-12-kntt` },
  { num: 3, slug: 'x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt', title: 'Chương 3: Nguyên hàm và tích phân', url: `${base12}/x25f2cdba93ea2a96:nguyen-ham-va-tich-phan-toan-lop-12-kntt` },
  { num: 4, slug: 'x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt', title: 'Chương 4: Xác suất có điều kiện', url: `${base12}/x25f2cdba93ea2a96:xac-suat-co-dieu-kien-toan-lop-12-kntt` }
];
const g12Compact = (cur12.TOAN_12_VIDEOS || []).map((v) => {
  const rel = v.url.replace(base12 + '/', '');
  return `${v.chapter || 1}|${rel}|${v.title}`;
});

gradeEntries.push({
  grade: 12,
  title: 'Toán lớp 12 (Việt Nam)',
  url: base12,
  units: g12Units,
  compactVids: g12Compact
});

gradeEntries.sort((a, b) => a.grade - b.grade);

const moduleCode = `/**
 * KAV Auto Video Catalog — Complete Verified Khan Academy Vietnam Videos for Grades 6 to 12
 * Total: ${gradeEntries.reduce((s, g) => s + g.compactVids.length, 0)} verified real videos across Toán Lớp 6, 7, 8, 9, 10, 11, 12!
 */
(function (root) {
  'use strict';

  const RAW_GRADES = ${JSON.stringify(gradeEntries)};

  const GRADES_MAP = {};
  const ALL_GRADES_VIDEOS = [];

  for (const g of RAW_GRADES) {
    const videos = g.compactVids.map((row, idx) => {
      const p1 = row.indexOf('|');
      const p2 = row.indexOf('|', p1 + 1);
      const chapter = Number(row.slice(0, p1)) || 1;
      const rel = row.slice(p1 + 1, p2);
      const title = row.slice(p2 + 1);
      const url = g.url + '/' + rel;
      const sm = rel.match(/\\/v\\/([^/?#]+)/);
      return {
        grade: g.grade,
        chapter,
        indexInGrade: idx,
        kind: 'v',
        slug: sm ? sm[1] : rel,
        title,
        url
      };
    });
    GRADES_MAP[g.grade] = {
      grade: g.grade,
      title: g.title,
      url: g.url,
      units: g.units,
      videos
    };
    ALL_GRADES_VIDEOS.push(...videos);
  }

  function detectGradeFromUrl(urlStr) {
    const s = String(urlStr || '').toLowerCase();
    for (let gr = 6; gr <= 12; gr++) {
      if (s.includes('toan-lop-' + gr + '-')) return gr;
    }
    return 12;
  }

  function scanDomVideos() {
    if (typeof document === 'undefined') return [];
    const links = Array.from(
      document.querySelectorAll(
        '[role="group"][aria-label="Danh sách nội dung"] a[href*="/v/"], aside a[href*="/v/"], main a[href*="/v/"]'
      )
    );
    const seen = new Set();
    const out = [];
    for (const a of links) {
      const href = String(a.href || '').split(/[?#]/)[0];
      if (!href || href.includes('en.khanacademy.org')) continue;
      const m = href.match(/\\/v\\/([^/?#]+)/);
      if (!m || seen.has(m[1])) continue;
      const rawTxt = (a.innerText || a.textContent || m[1]).replace(/\\s+/g, ' ').trim();
      if (rawTxt.toLowerCase().includes('nội dung kế tiếp')) continue;
      seen.add(m[1]);
      out.push({
        grade: detectGradeFromUrl(href),
        chapter: 0,
        kind: 'v',
        slug: m[1],
        title: rawTxt || m[1],
        url: href
      });
    }
    return out;
  }

  function getVideosForGrade(grade) {
    const g = GRADES_MAP[Number(grade)];
    return g ? g.videos : GRADES_MAP[12].videos;
  }

  function getVideoPlaylist(scope, currentUrl) {
    const curHref = currentUrl || (typeof location !== 'undefined' ? location.href : '');
    if (scope === 'current_grade_videos') {
      return getVideosForGrade(detectGradeFromUrl(curHref));
    }
    const gradeMatch = String(scope || '').match(/^videos_lop_(\\d+)$/);
    if (gradeMatch) {
      return getVideosForGrade(Number(gradeMatch[1]));
    }
    switch (scope) {
      case 'videos_all_6_12':
        return ALL_GRADES_VIDEOS;
      case 'videos_toan12':
        return getVideosForGrade(12);
      case 'videos_ch1':
        return getVideosForGrade(12).filter((x) => x.chapter === 1);
      case 'videos_ch3':
        return getVideosForGrade(12).filter((x) => x.chapter === 3);
      case 'videos_ch4':
        return getVideosForGrade(12).filter((x) => x.chapter === 4);
      case 'sidebar_videos': {
        const dyn = scanDomVideos();
        return dyn.length > 0 ? dyn : getVideosForGrade(detectGradeFromUrl(curHref));
      }
      default:
        return getVideosForGrade(detectGradeFromUrl(curHref));
    }
  }

  function findVideoIndex(playlist, currentUrl) {
    if (!Array.isArray(playlist) || playlist.length === 0 || !currentUrl) return -1;
    const clean = String(currentUrl).split(/[?#]/)[0];
    const exact = playlist.findIndex((x) => x.url === clean);
    if (exact !== -1) return exact;
    const m = clean.match(/\\/v\\/([^/?#]+)/);
    if (m) return playlist.findIndex((x) => x.slug === m[1]);
    return -1;
  }

  function getNextVideo(scope, currentUrl) {
    const list = getVideoPlaylist(scope, currentUrl);
    if (list.length === 0) return null;
    const idx = findVideoIndex(list, currentUrl);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % list.length;
    return { item: list[nextIdx], index: nextIdx, total: list.length };
  }

  function getCurrentVideoMeta(scope, currentUrl) {
    const effScope = scope === 'single_video' || scope === 'single_current' ? 'current_grade_videos' : scope;
    const list = getVideoPlaylist(effScope, currentUrl);
    let idx = findVideoIndex(list, currentUrl);
    if (idx !== -1) return { item: list[idx], index: idx, total: list.length };

    const dyn = scanDomVideos();
    idx = findVideoIndex(dyn, currentUrl);
    if (idx !== -1) return { item: dyn[idx], index: idx, total: dyn.length };
    return null;
  }

  const KAVVideoCurriculum = {
    COURSE_HOME_URL: GRADES_MAP[12].url,
    DEFAULT_FIRST_VIDEO_URL: GRADES_MAP[12].videos[0].url,
    GRADES_MAP,
    ALL_GRADES_VIDEOS,
    TOAN_12_VIDEOS: GRADES_MAP[12].videos,
    detectGradeFromUrl,
    getVideosForGrade,
    scanDomVideos,
    getVideoPlaylist,
    findVideoIndex,
    getNextVideo,
    getCurrentVideoMeta
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVVideoCurriculum;
  }
  root.KAVVideoCurriculum = KAVVideoCurriculum;
})(typeof globalThis !== 'undefined' ? globalThis : window);
`;

fs.writeFileSync(path.join(ROOT, 'src', 'video_curriculum.js'), moduleCode, 'utf8');
fs.writeFileSync(path.join(ROOT, 'kav-video-pro', 'src', 'video_curriculum.js'), moduleCode, 'utf8');
console.log('[OK] Built unified 770-video Grades 6-12 catalog -> src/video_curriculum.js & kav-video-pro/src/video_curriculum.js');
for (const g of gradeEntries) {
  console.log(`   Lớp ${g.grade}: ${g.compactVids.length} videos (${g.url})`);
}
