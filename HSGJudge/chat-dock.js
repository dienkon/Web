// ============================================================================
//  HSG·OJ — Compact Online Dock & Messenger/Zalo-Style Realtime Chat Hub
//  - Ultra-compact collapsed pill ("● N Online 💬") — zero screen bloat
//  - Expandable 3-tab hub:
//      1. Online: Featured/representative users first (with "Xem thêm"), live
//         activity details, 1-click jump to problem or 1-on-1 private chat
//      2. Chat Thế giới: Persistent RTDB public chat with history pagination,
//         reactions, reply, recall, rich problem/map/code cards & images
//      3. Tin nhắn (1-on-1 DM): Strictly private persistent 2-person threads,
//         real-time unread badges, online friends strip & user directory search
//  - Messenger / Zalo media UX:
//      * Paste images directly via Ctrl+V (screenshots, copied photos)
//      * Pick multiple images from device or Drag & Drop right onto chat
//      * Smart Canvas WebP/JPEG compression + permanent IndexedDB media cache
//      * 1-click Skill Map snapshot image ("Ảnh Bản đồ Kỹ năng") & Problem cards
//      * Full-screen Image Lightbox (Zoom, Prev/Next, Copy, Download, Esc)
// ============================================================================

import {
  subscribeWorldChat,
  fetchOlderWorldChat,
  sendWorldChatMessage,
  deleteWorldChatMessage,
  toggleWorldChatReaction,
  subscribeUserDmInbox,
  subscribeDmRoom,
  fetchOlderDmMessages,
  markDmRoomRead,
  sendDmMessage,
  deleteDmMessage,
  toggleDmReaction,
  fetchChatMedia,
  getCachedChatMediaSync,
  fetchChatDirectoryUsers,
  makeDmRoomId,
} from './firebase-client.js?v=20270101c';
import {
  getCompetitiveTier,
  renderRankCrestSvg,
  renderCostumedAvatarSvg,
  resolveUserTitle,
  resolveUserBanner,
  buildBannerStyleAttr,
  renderVipTitlePillHtml,
} from './rank-showcase.js?v=20270101d';
import { renderBrandEmblemSvg } from './brand-assets.js?v=20270101c';

const STORAGE_WORLD_SEEN_KEY = 'hsgoj_world_chat_seen_ts_v1';
const FEATURED_ONLINE_LIMIT = 6;
const CHAT_PAGE_SIZE = 40;
const MAX_PENDING_IMAGES = 4;

const REACTION_DEFS = [
  { key: 'like', emoji: '👍', label: 'Thích' },
  { key: 'heart', emoji: '❤️', label: 'Yêu thích' },
  { key: 'haha', emoji: '😂', label: 'Haha' },
  { key: 'fire', emoji: '🔥', label: 'Cháy quá' },
  { key: 'wow', emoji: '😮', label: 'Wow' },
];

const QUICK_EMOJIS = [
  '😀', '😂', '🥹', '😎', '🤩', '🤔', '😭', '🤯',
  '👍', '👎', '👏', '🙌', '🤝', '🙏', '💪', '🫡',
  '❤️', '🔥', '⚡', '🏆', '🥇', '🎯', '💻', '🧠',
  '✅', '❌', '⚠️', '🚀', '📚', '🗺️', '🧩', '🎉',
];

let ctx = null;
let dockEl = null;
let lightboxEl = null;

const ui = {
  open: false,
  wide: false,
  tab: 'online',             // 'online' | 'world' | 'dm'
  onlineFilter: 'featured',  // 'featured' | 'coding' | 'all'
  onlineSearch: '',
  dmSearch: '',
  // World Chat state
  worldSubscribed: false,
  worldLiveMsgs: [],
  worldOlderMsgs: [],
  worldHasMore: true,
  worldLoadingOlder: false,
  worldError: '',
  worldLastSeenTs: Number(localStorage.getItem(STORAGE_WORLD_SEEN_KEY) || 0),
  worldLatestTs: 0,
  unsubWorld: null,
  unsubWorldPeek: null,
  // DM Inbox & Active Room state
  dmInbox: [],
  dmInboxError: '',
  unsubDmInbox: null,
  activeDmPartner: null,     // { uid, username, displayName, avatarColor, totalPoints, solvedCount }
  dmLiveMsgs: [],
  dmOlderMsgs: [],
  dmHasMore: true,
  dmLoadingOlder: false,
  dmError: '',
  unsubDmRoom: null,
  directoryUsers: [],
  directoryLoaded: false,
  // Composer state (preserved across presence re-renders!)
  pendingImages: [],         // [{ id, dataUrl, w, h, sizeKB }]
  pendingAttach: null,       // { type: 'problem'|'map'|'code', label, data }
  replyTo: null,             // { msgId, displayName, preview }
  sending: false,
  emojiOpen: false,
  attachMenuOpen: false,
  codeModalOpen: false,
  senderPopoverMsgId: null,
  // Lightbox state
  lightboxOpen: false,
  lightboxImages: [],        // [{ dataUrl, caption }]
  lightboxIdx: 0,
  lightboxZoomed: false,
  // Scroll helper
  hasUnseenBelow: false,
};

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getEl(id) {
  return document.getElementById(id);
}

function formatChatTime(ts) {
  const n = Number(ts || 0);
  if (!n) return '';
  const d = new Date(n);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function formatRelativeTime(ts) {
  const n = Number(ts || 0);
  if (!n) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - n) / 1000));
  if (diffSec < 45) return 'Vừa xong';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}p`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}g`;
  const d = new Date(n);
  const now = new Date();
  if (d.getFullYear() === now.getFullYear()) {
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function formatDateDivider(ts) {
  const d = new Date(Number(ts || 0));
  const now = new Date();
  const dayStart = (dt) => new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime();
  const diffDays = Math.round((dayStart(now) - dayStart(d)) / 86400000);
  if (diffDays === 0) return 'Hôm nay';
  if (diffDays === 1) return 'Hôm qua';
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function formatMessageTextHtml(rawText) {
  const safe = esc(rawText || '');
  // Format inline `code` spans first
  const withCode = safe.replace(/`([^`\n]{1,120})`/g, '<code class="cd-inline-code">$1</code>');
  // Linkify http(s) URLs cleanly
  const withLinks = withCode.replace(
    /(https?:\/\/[^\s<>"']+)/g,
    (url) => `<a href="${url}" target="_blank" rel="noopener noreferrer" class="cd-msg-link">${url}</a>`
  );
  return withLinks.replace(/\n/g, '<br/>');
}

function formatPresenceActionText(u) {
  const dc = u.probCode ? ctx.getProbDisplayCode(u.probCode) : '';
  if (u.state === 'submitting' && dc) return `🚀 Đang nộp ${dc}`;
  if (u.state === 'exam') return `🛡 ${u.activity || 'Đang thi thật'}`;
  if (u.state === 'coding' && dc) return `💻 Đang làm ${dc}`;
  if (u.state === 'standings') return '🏆 Đang xem BXH';
  return u.activity || 'Đang trực tuyến';
}

function getCurrentSenderInfo() {
  const user = ctx?.getUser?.();
  if (!user || !user.uid) return null;
  const pub = ctx?.getMyPublicProfile?.() || {};
  const stats = ctx?.getMyStats?.() || { totalPoints: 0, solvedCount: 0, avatarColor: '#2563eb' };
  return {
    uid: user.uid,
    username: user.username || pub.username || 'student',
    displayName: pub.displayName || user.displayName || user.username || 'Thí sinh',
    avatarColor: stats.avatarColor || pub.avatarColor || '#2563eb',
    totalPoints: Number(stats.totalPoints || 0),
    solvedCount: Number(stats.solvedCount || 0),
    role: ctx?.isAdmin?.() ? 'admin' : (user.role || 'student'),
  };
}

function getMergedMessages(olderList, liveList) {
  const byId = new Map();
  for (const m of (olderList || [])) byId.set(m.id, m);
  for (const m of (liveList || [])) byId.set(m.id, m);
  const arr = Array.from(byId.values());
  arr.sort((a, b) => (Number(a.ts || 0) - Number(b.ts || 0)) || String(a.id).localeCompare(String(b.id)));
  return arr;
}

function toCloudinaryThumbUrl(url, width = 560) {
  const s = String(url || '');
  if (!s.startsWith('https://res.cloudinary.com/') || !s.includes('/image/upload/')) return s;
  if (s.includes('/image/upload/f_auto')) return s;
  return s.replace('/image/upload/', `/image/upload/f_auto,q_auto,w_${width},c_limit/`);
}

function toCloudinaryFullUrl(url) {
  const s = String(url || '');
  if (!s.startsWith('https://res.cloudinary.com/') || !s.includes('/image/upload/')) return s;
  if (s.includes('/image/upload/f_auto')) return s;
  return s.replace('/image/upload/', '/image/upload/f_auto,q_auto/');
}

function extractMsgMediaList(msg) {
  if (msg.mediaMeta) {
    try {
      const arr = JSON.parse(msg.mediaMeta);
      if (Array.isArray(arr) && arr.length) return arr.filter(x => x && (x.url || x.id));
    } catch (_) {}
  }
  const out = [];
  if (msg.imageUrls && typeof msg.imageUrls === 'object') {
    Object.entries(msg.imageUrls)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .forEach(([, url]) => {
        if (typeof url === 'string' && url.startsWith('https://res.cloudinary.com/')) {
          out.push({ url, w: 0, h: 0 });
        }
      });
  }
  if (msg.mediaIds && typeof msg.mediaIds === 'object') {
    Object.entries(msg.mediaIds)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .forEach(([, id]) => {
        if (id) out.push({ id, w: 0, h: 0 });
      });
  }
  return out;
}

function getMessagePreviewText(msg) {
  if (msg.text) return msg.text.replace(/\s+/g, ' ').slice(0, 100);
  if (extractMsgMediaList(msg).length) return '📷 Ảnh';
  if (msg.attachType === 'problem') return '🧩 Chia sẻ bài tập';
  if (msg.attachType === 'map') return '🗺 Bản đồ Kỹ năng';
  if (msg.attachType === 'code') return '💻 Đoạn code C++';
  return 'Tin nhắn';
}

function getDmUnreadCount() {
  return ui.dmInbox.reduce((acc, t) => acc + (t.unread ? 1 : 0), 0);
}

function hasWorldUnread() {
  return ui.worldLatestTs > 0 && ui.worldLatestTs > ui.worldLastSeenTs && !(ui.open && ui.tab === 'world');
}

function markWorldSeen(ts = null) {
  const next = Math.max(ui.worldLastSeenTs, Number(ts || ui.worldLatestTs || Date.now()));
  if (next > ui.worldLastSeenTs) {
    ui.worldLastSeenTs = next;
    try { localStorage.setItem(STORAGE_WORLD_SEEN_KEY, String(next)); } catch (_) {}
  }
}

// --------------------- Smart Image Compression (Paste / Pick / Drop) ---------------------
async function compressImageFile(file) {
  if (!file || !(file.type || '').startsWith('image/')) {
    throw new Error('Tệp không phải là hình ảnh hợp lệ.');
  }
  // Keep small animated GIFs intact!
  if (file.type === 'image/gif' && file.size <= 220 * 1024) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Không đọc được ảnh GIF.'));
      reader.readAsDataURL(file);
    });
    if (dataUrl.length <= 360000) {
      const dims = await getImageDimensions(dataUrl);
      return {
        id: 'tmp_' + Math.random().toString(36).slice(2, 9),
        dataUrl,
        w: dims.w || 400,
        h: dims.h || 300,
        sizeKB: Math.round((dataUrl.length * 0.75) / 1024),
      };
    }
  }

  const objUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Không thể giải mã hình ảnh.'));
      el.src = objUrl;
    });

    const natW = img.naturalWidth || img.width || 800;
    const natH = img.naturalHeight || img.height || 600;
    const canvas = document.createElement('canvas');
    const c2d = canvas.getContext('2d');

    const tryEncode = (maxEdge, quality, mime) => {
      const scale = Math.min(1, maxEdge / Math.max(natW, natH));
      const w = Math.max(1, Math.round(natW * scale));
      const h = Math.max(1, Math.round(natH * scale));
      canvas.width = w;
      canvas.height = h;
      c2d.fillStyle = '#ffffff';
      c2d.fillRect(0, 0, w, h);
      c2d.imageSmoothingEnabled = true;
      c2d.imageSmoothingQuality = 'high';
      c2d.drawImage(img, 0, 0, w, h);
      const url = canvas.toDataURL(mime, quality);
      return { url, w, h };
    };

    // Detect WebP encoder support
    canvas.width = 4;
    canvas.height = 4;
    const supportsWebp = canvas.toDataURL('image/webp', 0.8).startsWith('data:image/webp');
    const mime = supportsWebp ? 'image/webp' : 'image/jpeg';

    const attempts = [
      [1280, 0.84],
      [1120, 0.76],
      [960, 0.68],
      [800, 0.58],
      [640, 0.50],
    ];
    let best = null;
    for (const [edge, q] of attempts) {
      const res = tryEncode(edge, q, mime);
      best = res;
      if (res.url.length <= 255000) break;
    }
    if (!best || best.url.length > 365000) {
      throw new Error('Ảnh quá lớn, không thể nén xuống dưới giới hạn hệ thống.');
    }
    return {
      id: 'tmp_' + Math.random().toString(36).slice(2, 9),
      dataUrl: best.url,
      w: best.w,
      h: best.h,
      sizeKB: Math.max(1, Math.round((best.url.length * 0.75) / 1024)),
    };
  } finally {
    URL.revokeObjectURL(objUrl);
  }
}

function getImageDimensions(dataUrl) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 400, h: img.naturalHeight || 300 });
    img.onerror = () => resolve({ w: 400, h: 300 });
    img.src = dataUrl;
  });
}

// --------------------- Skill Map Visual Snapshot Generator ("Gửi ảnh Bản đồ") ---------------------
function generateSkillMapSnapshotImage() {
  const summary = ctx?.getSkillMapSummary?.();
  if (!summary) return null;
  const sender = getCurrentSenderInfo();
  const W = 900;
  const H = 520;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');

  // Rich dark esports blueprint backdrop
  const bgGrad = g.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(0.55, '#1e293b');
  bgGrad.addColorStop(1, '#172554');
  g.fillStyle = bgGrad;
  g.fillRect(0, 0, W, H);

  // Subtle blueprint dot grid
  g.fillStyle = 'rgba(148, 163, 184, 0.14)';
  for (let x = 24; x < W; x += 28) {
    for (let y = 24; y < H; y += 28) {
      g.fillRect(x, y, 2, 2);
    }
  }

  // Header bar
  g.fillStyle = 'rgba(255, 255, 255, 0.06)';
  roundRectPath(g, 24, 20, W - 48, 72, 16);
  g.fill();
  g.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  g.lineWidth = 1.2;
  g.stroke();

  g.fillStyle = '#38bdf8';
  g.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  g.fillText('HSG·OJ · BẢN ĐỒ KỸ NĂNG THUẬT TOÁN C++17', 44, 46);

  g.fillStyle = '#ffffff';
  g.font = 'bold 21px "Segoe UI", system-ui, sans-serif';
  const ownerLabel = sender ? `${sender.displayName} (@${sender.username})` : 'Hành trình HSG Tin Học';
  g.fillText(ownerLabel, 44, 74);

  // KPI badge on right of header
  const overallPct = summary.totalProblems > 0
    ? Math.round((summary.totalSolved / summary.totalProblems) * 100)
    : 0;
  g.fillStyle = 'rgba(16, 185, 129, 0.22)';
  roundRectPath(g, W - 244, 34, 200, 44, 12);
  g.fill();
  g.strokeStyle = 'rgba(52, 211, 153, 0.55)';
  g.stroke();
  g.fillStyle = '#6ee7b7';
  g.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(`${summary.totalSolved}/${summary.totalProblems} AC (${overallPct}%)`, W - 144, 62);
  g.textAlign = 'left';

  // Render topic skill cards in a neat 4x4 grid
  const topics = (summary.topics || []).slice(0, 16);
  const cols = 4;
  const gapX = 14;
  const gapY = 12;
  const startX = 24;
  const startY = 110;
  const cardW = (W - 48 - gapX * (cols - 1)) / cols;
  const cardH = 88;

  topics.forEach((t, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);

    const isMastered = t.pct >= 75 && t.total > 0;
    const isStarted = t.ac > 0;
    g.fillStyle = isMastered
      ? 'rgba(16, 185, 129, 0.16)'
      : (isStarted ? 'rgba(59, 130, 246, 0.15)' : 'rgba(15, 23, 42, 0.55)');
    roundRectPath(g, x, y, cardW, cardH, 12);
    g.fill();
    g.strokeStyle = isMastered
      ? 'rgba(52, 211, 153, 0.65)'
      : (isStarted ? 'rgba(96, 165, 250, 0.55)' : 'rgba(148, 163, 184, 0.22)');
    g.lineWidth = 1.2;
    g.stroke();

    // Title
    g.fillStyle = '#f8fafc';
    g.font = 'bold 12.5px "Segoe UI", system-ui, sans-serif';
    const titleStr = `${t.icon || '📘'} ${t.shortTitle || t.title}`.slice(0, 24);
    g.fillText(titleStr, x + 11, y + 26);

    // Status pill
    g.fillStyle = isMastered ? '#6ee7b7' : (isStarted ? '#93c5fd' : '#94a3b8');
    g.font = '600 11px "Segoe UI", system-ui, sans-serif';
    g.fillText(`${t.ac}/${t.total} bài · ${t.pct}%`, x + 11, y + 48);

    // Progress bar
    g.fillStyle = 'rgba(255, 255, 255, 0.12)';
    roundRectPath(g, x + 11, y + 62, cardW - 22, 8, 4);
    g.fill();
    if (t.pct > 0) {
      g.fillStyle = isMastered ? '#10b981' : (t.color || '#3b82f6');
      const fillW = Math.max(8, ((cardW - 22) * Math.min(100, t.pct)) / 100);
      roundRectPath(g, x + 11, y + 62, fillW, 8, 4);
      g.fill();
    }
  });

  // Footer note
  g.fillStyle = 'rgba(148, 163, 184, 0.78)';
  g.font = '11.5px "Segoe UI", system-ui, sans-serif';
  g.fillText(
    `Đã làm chủ ${summary.masteredTopics}/${summary.readyTopics} chuyên đề · Tạo từ HSG·OJ Skill Map`,
    28,
    H - 12
  );

  const supportsWebp = canvas.toDataURL('image/webp', 0.85).startsWith('data:image/webp');
  const dataUrl = canvas.toDataURL(supportsWebp ? 'image/webp' : 'image/jpeg', 0.86);
  return {
    id: 'map_' + Math.random().toString(36).slice(2, 9),
    dataUrl,
    w: W,
    h: H,
    sizeKB: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
  };
}

function roundRectPath(g, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

// --------------------- Carbon/Ray.so-Style C++17 Code Card Image Generator ---------------------
const CPP_KEYWORDS = new Set([
  'alignas', 'auto', 'bool', 'break', 'case', 'catch', 'char', 'class', 'const', 'constexpr',
  'continue', 'default', 'delete', 'do', 'double', 'else', 'enum', 'explicit', 'extern', 'false',
  'float', 'for', 'friend', 'goto', 'if', 'inline', 'int', 'long', 'namespace', 'new', 'nullptr',
  'operator', 'private', 'protected', 'public', 'return', 'short', 'signed', 'sizeof', 'static',
  'struct', 'switch', 'template', 'this', 'throw', 'true', 'try', 'typedef', 'typename', 'union',
  'unsigned', 'using', 'virtual', 'void', 'volatile', 'while',
]);

const CPP_TYPES_STD = new Set([
  'std', 'cin', 'cout', 'cerr', 'endl', 'string', 'vector', 'pair', 'map', 'unordered_map',
  'set', 'unordered_set', 'multiset', 'queue', 'deque', 'stack', 'priority_queue', 'array',
  'bitset', 'tuple', 'ios', 'ios_base', 'sort', 'stable_sort', 'reverse', 'lower_bound',
  'upper_bound', 'binary_search', 'min', 'max', 'swap', 'abs', 'gcd', 'lcm', 'memset', 'fill',
  'push_back', 'emplace_back', 'pop_back', 'begin', 'end', 'size', 'empty', 'front', 'back',
  'first', 'second', 'll', 'ull', 'pii', 'pll', 'vi', 'vll', 'int64_t', 'uint64_t', 'size_t',
  'main', 'freopen', 'stdin', 'stdout', 'printf', 'scanf', 'getline', 'sqrt', 'pow',
]);

function tokenizeCppLine(line) {
  const tokens = [];
  let i = 0;
  const n = line.length;
  if (/^\s*#/.test(line)) {
    return [{ text: line, color: '#c084fc' }];
  }
  while (i < n) {
    // Line comment
    if (line[i] === '/' && line[i + 1] === '/') {
      tokens.push({ text: line.slice(i), color: '#64748b', italic: true });
      break;
    }
    // String / char literal
    if (line[i] === '"' || line[i] === "'") {
      const q = line[i];
      let j = i + 1;
      while (j < n && line[j] !== q) {
        if (line[j] === '\\') j++;
        j++;
      }
      j = Math.min(n, j + 1);
      tokens.push({ text: line.slice(i, j), color: '#86efac' });
      i = j;
      continue;
    }
    // Number literal
    if (/[0-9]/.test(line[i]) && (i === 0 || !/[A-Za-z0-9_]/.test(line[i - 1]))) {
      let j = i + 1;
      while (j < n && /[0-9a-fA-FxXeE._uUlL]/.test(line[j])) j++;
      tokens.push({ text: line.slice(i, j), color: '#fbbf24' });
      i = j;
      continue;
    }
    // Identifier / keyword
    if (/[A-Za-z_]/.test(line[i])) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_]/.test(line[j])) j++;
      const word = line.slice(i, j);
      let color = '#e2e8f0';
      if (CPP_KEYWORDS.has(word)) color = '#f472b6';
      else if (CPP_TYPES_STD.has(word)) color = '#38bdf8';
      else if (line[j] === '(') color = '#93c5fd';
      tokens.push({ text: word, color });
      i = j;
      continue;
    }
    // Operator / punctuation
    let j = i + 1;
    while (j < n && !/[A-Za-z0-9_"'/]/.test(line[j])) j++;
    tokens.push({ text: line.slice(i, j), color: '#94a3b8' });
    i = j;
  }
  return tokens;
}

function generateCppCodeCardImage(rawCode, meta = {}) {
  const cleanCode = String(rawCode || '').replace(/\r\n/g, '\n').replace(/\t/g, '    ');
  const allLines = cleanCode.split('\n');
  while (allLines.length > 1 && !allLines[allLines.length - 1].trim()) allLines.pop();

  const maxLines = 30;
  const shownLines = allLines.slice(0, maxLines).map(l => (l.length > 82 ? l.slice(0, 81) + '…' : l));
  const truncatedCount = Math.max(0, allLines.length - maxLines);

  const sender = getCurrentSenderInfo();
  const titleText = String(meta.title || (meta.displayCode ? `${meta.displayCode}.cpp` : 'solution.cpp')).slice(0, 44);
  const badgeText = String(meta.badge || 'C++17 · GCC -O2').slice(0, 28);
  const authorText = sender ? `@${sender.username}` : 'HSG·OJ';

  const padOuter = 26;
  const winHeaderH = 44;
  const lineH = 22;
  const codePadY = 16;
  const extraFootH = truncatedCount > 0 ? 28 : 10;
  const W = 940;
  const winH = winHeaderH + codePadY * 2 + Math.max(4, shownLines.length) * lineH + extraFootH;
  const H = Math.min(920, padOuter * 2 + winH);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');

  // Vibrant esports gradient frame
  const frameGrad = g.createLinearGradient(0, 0, W, H);
  frameGrad.addColorStop(0, '#0ea5e9');
  frameGrad.addColorStop(0.48, '#4f46e5');
  frameGrad.addColorStop(1, '#9333ea');
  g.fillStyle = frameGrad;
  g.fillRect(0, 0, W, H);

  // Subtle decorative highlight glow
  const glow = g.createRadialGradient(W * 0.85, H * 0.15, 20, W * 0.85, H * 0.15, 360);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);

  // Dark Tokyo-Night editor window with shadow
  const wx = padOuter;
  const wy = padOuter;
  const ww = W - padOuter * 2;
  const wh = H - padOuter * 2;

  g.save();
  g.shadowColor = 'rgba(2, 6, 23, 0.58)';
  g.shadowBlur = 28;
  g.shadowOffsetY = 12;
  g.fillStyle = '#0f172a';
  roundRectPath(g, wx, wy, ww, wh, 16);
  g.fill();
  g.restore();

  g.strokeStyle = 'rgba(148, 163, 184, 0.26)';
  g.lineWidth = 1.4;
  roundRectPath(g, wx, wy, ww, wh, 16);
  g.stroke();

  // Window Header Bar
  g.save();
  roundRectPath(g, wx, wy, ww, wh, 16);
  g.clip();
  g.fillStyle = '#1e293b';
  g.fillRect(wx, wy, ww, winHeaderH);
  g.fillStyle = 'rgba(148, 163, 184, 0.18)';
  g.fillRect(wx, wy + winHeaderH, ww, 1);

  // macOS traffic lights
  const dots = ['#ef4444', '#f59e0b', '#22c55e'];
  dots.forEach((c, idx) => {
    g.beginPath();
    g.arc(wx + 22 + idx * 19, wy + winHeaderH / 2, 6, 0, Math.PI * 2);
    g.fillStyle = c;
    g.fill();
  });

  // Title centered
  g.fillStyle = '#f8fafc';
  g.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
  g.textAlign = 'center';
  g.fillText(`${titleText}  ·  ${authorText}`, wx + ww / 2, wy + 27);
  g.textAlign = 'left';

  // Right status pill
  g.font = 'bold 11.5px "Segoe UI", system-ui, sans-serif';
  const pillW = Math.min(200, Math.max(96, g.measureText(badgeText).width + 22));
  const pillX = wx + ww - pillW - 14;
  const pillY = wy + 10;
  g.fillStyle = meta.badgeTone === 'ac'
    ? 'rgba(16, 185, 129, 0.24)'
    : (meta.badgeTone === 'partial' ? 'rgba(245, 158, 11, 0.24)' : 'rgba(56, 189, 248, 0.2)');
  roundRectPath(g, pillX, pillY, pillW, 24, 999);
  g.fill();
  g.strokeStyle = meta.badgeTone === 'ac'
    ? 'rgba(52, 211, 153, 0.6)'
    : (meta.badgeTone === 'partial' ? 'rgba(251, 191, 36, 0.6)' : 'rgba(56, 189, 248, 0.5)');
  g.lineWidth = 1;
  g.stroke();
  g.fillStyle = meta.badgeTone === 'ac' ? '#6ee7b7' : (meta.badgeTone === 'partial' ? '#fde68a' : '#7dd3fc');
  g.textAlign = 'center';
  g.fillText(badgeText, pillX + pillW / 2, pillY + 16);
  g.textAlign = 'left';

  // Render Syntax-Highlighted Code Lines
  const gutterX = wx + 18;
  const codeStartX = wx + 62;
  const firstLineY = wy + winHeaderH + codePadY + 14;

  // Subtle gutter divider
  g.fillStyle = 'rgba(148, 163, 184, 0.12)';
  g.fillRect(wx + 50, wy + winHeaderH + 8, 1, wh - winHeaderH - 16);

  shownLines.forEach((line, idx) => {
    const y = firstLineY + idx * lineH;
    // Line number
    g.fillStyle = '#475569';
    g.font = '13px Consolas, "Cascadia Code", ui-monospace, monospace';
    g.textAlign = 'right';
    g.fillText(String(idx + 1), gutterX + 24, y);
    g.textAlign = 'left';

    // Syntax tokens
    let curX = codeStartX;
    const tokens = tokenizeCppLine(line);
    for (const tk of tokens) {
      g.font = `${tk.italic ? 'italic ' : ''}14px Consolas, "Cascadia Code", ui-monospace, monospace`;
      g.fillStyle = tk.color;
      g.fillText(tk.text, curX, y);
      curX += g.measureText(tk.text).width;
      if (curX > wx + ww - 18) break;
    }
  });

  if (truncatedCount > 0) {
    g.fillStyle = '#94a3b8';
    g.font = 'italic 12px "Segoe UI", system-ui, sans-serif';
    g.fillText(`... còn ${truncatedCount} dòng nữa (bấm nút Copy ngay bên dưới để lấy trọn mã nguồn)`, codeStartX, wy + wh - 14);
  }
  g.restore();

  const supportsWebp = canvas.toDataURL('image/webp', 0.88).startsWith('data:image/webp');
  const dataUrl = canvas.toDataURL(supportsWebp ? 'image/webp' : 'image/png', 0.9);
  return {
    id: 'codeimg_' + Math.random().toString(36).slice(2, 9),
    dataUrl,
    w: W,
    h: H,
    sizeKB: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
  };
}

// --------------------- Visual Olympiad Problem Poster Card Generator ---------------------
function generateProblemPosterImage(prob) {
  if (!prob || !prob.code) return null;
  const sender = getCurrentSenderInfo();
  const W = 820;
  const H = 260;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext('2d');

  // Rich esports dark-blue poster backdrop
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.55, '#1e1b4b');
  bg.addColorStop(1, '#1d4ed8');
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  // Subtle decorative glowing orb
  const orb = g.createRadialGradient(W - 110, 65, 10, W - 110, 65, 220);
  orb.addColorStop(0, 'rgba(56, 189, 248, 0.34)');
  orb.addColorStop(1, 'rgba(56, 189, 248, 0)');
  g.fillStyle = orb;
  g.fillRect(0, 0, W, H);

  // Inner card border
  g.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  g.lineWidth = 1.5;
  roundRectPath(g, 16, 16, W - 32, H - 32, 18);
  g.stroke();

  // Top kicker + Code badge
  const dispCode = String(prob.displayCode || prob.code);
  g.fillStyle = 'rgba(56, 189, 248, 0.22)';
  g.font = 'bold 15px Consolas, ui-monospace, monospace';
  const codePillW = Math.max(100, g.measureText(dispCode).width + 28);
  roundRectPath(g, 38, 36, codePillW, 32, 10);
  g.fill();
  g.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  g.stroke();
  g.fillStyle = '#7dd3fc';
  g.fillText(dispCode, 52, 57);

  g.fillStyle = '#cbd5e1';
  g.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  const metaLine = [prob.subtitle, prob.rating ? `Rate ${prob.rating}` : '', prob.maxPoints ? `🏆 ${prob.maxPoints}đ` : ''].filter(Boolean).join('  ·  ');
  g.fillText(metaLine || 'HSG·OJ C++17', 50 + codePillW, 57);

  // Main Problem Title
  g.fillStyle = '#ffffff';
  g.font = 'bold 28px "Segoe UI", system-ui, sans-serif';
  const rawTitle = String(prob.name || dispCode);
  const titleLine = rawTitle.length > 42 ? rawTitle.slice(0, 41) + '…' : rawTitle;
  g.fillText(titleLine, 38, 126);

  // Progress / status badge
  let stLabel = '💻 Đang chinh phục bài này';
  let stBg = 'rgba(59, 130, 246, 0.24)';
  let stCol = '#93c5fd';
  if (prob.isAc) {
    stLabel = `✅ Đã đạt AC trọn vẹn (${prob.maxPoints || 0}/${prob.maxPoints || 0}đ)`;
    stBg = 'rgba(16, 185, 129, 0.26)';
    stCol = '#6ee7b7';
  } else if (typeof prob.bestScore === 'number' && prob.bestScore > 0) {
    const pct = prob.maxPoints > 0 ? Math.round((prob.bestScore / prob.maxPoints) * 100) : 0;
    stLabel = `🎯 Đang đạt ${prob.bestScore}/${prob.maxPoints}đ (${pct}% Subtask)`;
    stBg = 'rgba(245, 158, 11, 0.26)';
    stCol = '#fde68a';
  }
  g.font = 'bold 14.5px "Segoe UI", system-ui, sans-serif';
  const stW = Math.min(W - 80, g.measureText(stLabel).width + 32);
  g.fillStyle = stBg;
  roundRectPath(g, 38, 152, stW, 34, 10);
  g.fill();
  g.fillStyle = stCol;
  g.fillText(stLabel, 54, 174);

  // Footer
  g.fillStyle = 'rgba(203, 213, 225, 0.8)';
  g.font = '13px "Segoe UI", system-ui, sans-serif';
  g.fillText(
    `Chia sẻ bởi ${sender ? sender.displayName : 'Thí sinh HSG·OJ'}  ·  Bấm vào thẻ bên dưới để mở đề & đua cùng!`,
    38,
    H - 34
  );

  const supportsWebp = canvas.toDataURL('image/webp', 0.86).startsWith('data:image/webp');
  const dataUrl = canvas.toDataURL(supportsWebp ? 'image/webp' : 'image/jpeg', 0.88);
  return {
    id: 'probimg_' + Math.random().toString(36).slice(2, 9),
    dataUrl,
    w: W,
    h: H,
    sizeKB: Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)),
  };
}

// --------------------- Mount Persistent Shell (Never Nukes Textarea!) ---------------------
function mountShell() {
  dockEl = getEl('onlinePresenceDock');
  if (!dockEl) return;

  dockEl.innerHTML = `
    <div class="cd-hub" id="chatDockHub" role="dialog" aria-label="Online và Trò chuyện">
      <!-- TOP HUB HEADER -->
      <div class="cd-hdr">
        <div class="cd-hdr-left">
          ${renderBrandEmblemSvg(22, 'cd-hdr-logo')}
          <span class="od-live-dot"></span>
          <strong class="cd-hdr-title" id="cdHdrTitle">HSG·OJ Chat VIP</strong>
        </div>
        <div class="cd-hdr-actions">
          <button type="button" class="cd-icon-btn cd-armory-quick" id="cdBtnArmory" title="Đổi Danh Hiệu Chat &amp; Banner VIP">👑</button>
          <button type="button" class="cd-icon-btn" id="cdBtnWide" title="Mở rộng / Thu gọn khung">⤢</button>
          <button type="button" class="cd-icon-btn" id="cdBtnClose" title="Thu gọn (Esc)">✕</button>
        </div>
      </div>

      <!-- 3-TAB BAR -->
      <div class="cd-tabs" role="tablist">
        <button type="button" class="cd-tab active" data-cd-tab="online" role="tab">
          <span class="cd-tab-ic">🟢</span>
          <span>Online</span>
          <span class="cd-tab-pill" id="cdTabOnlineCount">0</span>
        </button>
        <button type="button" class="cd-tab" data-cd-tab="world" role="tab">
          <span class="cd-tab-ic">🌍</span>
          <span>Thế giới</span>
          <span class="cd-tab-dot" id="cdTabWorldDot" style="display:none;"></span>
        </button>
        <button type="button" class="cd-tab" data-cd-tab="dm" role="tab">
          <span class="cd-tab-ic">💬</span>
          <span>Tin nhắn</span>
          <span class="cd-tab-badge" id="cdTabDmUnread" style="display:none;">0</span>
        </button>
      </div>

      <!-- BODY PANELS -->
      <div class="cd-body" id="cdBody">
        <!-- PANE 1: ONLINE DIRECTORY -->
        <section class="cd-pane active" id="cdPaneOnline">
          <div class="cd-online-bar">
            <div class="od-filter-seg">
              <button type="button" class="od-fbtn active" data-cd-online-filter="featured">Tiêu biểu</button>
              <button type="button" class="od-fbtn" data-cd-online-filter="coding" id="cdOnlineCodeBtn">Code (0)</button>
              <button type="button" class="od-fbtn" data-cd-online-filter="all">Tất cả</button>
            </div>
            <input type="search" id="cdOnlineSearch" class="cd-mini-search" placeholder="Tìm nhanh..." style="display:none;" />
          </div>
          <div class="cd-online-list" id="cdOnlineList"></div>
          <div class="cd-online-foot">
            <button type="button" class="cd-quick-chat-cta" id="cdQuickWorldBtn">
              <span>🌍 Vào Chat Thế Giới</span>
              <span class="cd-cta-arrow">→</span>
            </button>
            <button type="button" class="cd-quick-dm-cta" id="cdQuickDmBtn" title="Mở hộp thư 1-1">💬 1-1</button>
          </div>
        </section>

        <!-- PANE 2: DM INBOX LIST (Shown when tab==='dm' && !activeDmPartner) -->
        <section class="cd-pane" id="cdPaneDmInbox">
          <div class="cd-dm-search-wrap">
            <input type="search" id="cdDmSearchInput" class="cd-dm-search" placeholder="🔍 Tìm bạn online hoặc tên tài khoản để nhắn riêng..." />
          </div>
          <div class="cd-dm-online-strip" id="cdDmOnlineStrip"></div>
          <div class="cd-dm-threads" id="cdDmThreads"></div>
        </section>

        <!-- PANE 3: ACTIVE CHAT ROOM (Used for BOTH World Chat & Active 1-on-1 DM!) -->
        <section class="cd-pane cd-chat-pane" id="cdPaneChat">
          <!-- Sub-header (World banner OR DM Partner bar) -->
          <div class="cd-room-hdr" id="cdRoomHdr"></div>

          <!-- Messages Feed -->
          <div class="cd-messages-wrap" id="cdMessagesWrap">
            <div class="cd-load-older-wrap" id="cdLoadOlderWrap" style="display:none;">
              <button type="button" class="cd-load-older-btn" id="cdBtnLoadOlder">↑ Tải tin nhắn cũ hơn</button>
            </div>
            <div class="cd-messages-list" id="cdMessagesList"></div>
          </div>

          <button type="button" class="cd-new-below-btn" id="cdBtnNewBelow" style="display:none;">↓ Tin nhắn mới</button>

          <!-- Drag & Drop Image Overlay -->
          <div class="cd-drop-overlay" id="cdDropOverlay">
            <div class="cd-drop-box">
              <div style="font-size:28px;">📷</div>
              <strong>Thả ảnh vào đây để gửi ngay</strong>
              <span>Hỗ trợ PNG, JPG, WebP, GIF (tối đa 4 ảnh)</span>
            </div>
          </div>

          <!-- Reply Preview Banner -->
          <div class="cd-reply-bar" id="cdReplyBar" style="display:none;">
            <div class="cd-reply-bar-info">
              <span class="cd-reply-bar-lbl" id="cdReplyLabel">Đang trả lời...</span>
              <span class="cd-reply-bar-txt" id="cdReplyPreview"></span>
            </div>
            <button type="button" class="cd-mini-x" id="cdBtnClearReply" title="Hủy trả lời">✕</button>
          </div>

          <!-- Pending Images & Rich Attachment Preview Strip -->
          <div class="cd-pending-strip" id="cdPendingStrip" style="display:none;"></div>

          <!-- Context Quick-Send Strip (1-Click Send Current Problem / Live Code Card / Map) -->
          <div class="cd-quick-strip" id="cdQuickStrip" style="display:none;"></div>

          <!-- Popovers above composer (Emoji / Attach / Code snippet) -->
          <div class="cd-float-pop cd-emoji-pop" id="cdEmojiPop" style="display:none;">
            <div class="cd-emoji-grid">
              ${QUICK_EMOJIS.map(e => `<button type="button" class="cd-emoji-btn" data-cd-emoji="${e}">${e}</button>`).join('')}
            </div>
          </div>

          <div class="cd-float-pop cd-attach-pop" id="cdAttachPop" style="display:none;">
            <button type="button" class="cd-attach-opt" data-cd-attach="live_code">
              <span class="cd-att-ic">⚡</span>
              <span><strong>Gửi nhanh code đang viết (kèm ảnh đẹp)</strong><small>Tạo thẻ ảnh C++17 màu đẹp + nút Copy</small></span>
            </button>
            <button type="button" class="cd-attach-opt" data-cd-attach="problem">
              <span class="cd-att-ic">🧩</span>
              <span><strong>Gửi nhanh bài đang làm (kèm ảnh thẻ)</strong><small>Ảnh bài tập đẹp + bấm mở làm cùng</small></span>
            </button>
            <button type="button" class="cd-attach-opt" data-cd-attach="image">
              <span class="cd-att-ic">🖼️</span>
              <span><strong>Chọn ảnh từ máy (Cloudinary)</strong><small>Hoặc Ctrl+V dán ảnh trực tiếp</small></span>
            </button>
            <button type="button" class="cd-attach-opt" data-cd-attach="map_image">
              <span class="cd-att-ic">🗺️</span>
              <span><strong>Gửi ảnh Bản đồ Kỹ năng</strong><small>Chụp ảnh tiến độ 16 chuyên đề của bạn</small></span>
            </button>
            <button type="button" class="cd-attach-opt" data-cd-attach="code">
              <span class="cd-att-ic">💻</span>
              <span><strong>Tự dán đoạn code C++</strong><small>Kèm ảnh code đẹp + khung copy</small></span>
            </button>
          </div>

          <div class="cd-float-pop cd-code-pop" id="cdCodePop" style="display:none;">
            <div class="cd-code-pop-hdr">
              <strong>💻 Chèn đoạn code C++</strong>
              <button type="button" class="cd-mini-x" id="cdBtnCloseCodePop">✕</button>
            </div>
            <input type="text" id="cdCodeTitleInput" class="cd-code-title-in" maxlength="60" placeholder="Tiêu đề ngắn (vd: DP Knapsack O(N*W))..." />
            <textarea id="cdCodeBodyInput" class="cd-code-body-in" rows="5" placeholder="Dán đoạn code C++ ngắn vào đây..."></textarea>
            <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:6px;">
              <button type="button" class="btn btn-sm" id="cdBtnCancelCode">Hủy</button>
              <button type="button" class="btn btn-sm btn-primary" id="cdBtnConfirmCode">Đính kèm code</button>
            </div>
          </div>

          <!-- Composer Bar (Authenticated) -->
          <div class="cd-composer" id="cdComposer">
            <input type="file" id="cdFileInput" accept="image/*" multiple hidden />
            <div class="cd-comp-tools">
              <button type="button" class="cd-tool-btn" id="cdBtnPickImage" title="Gửi ảnh từ máy (hoặc Ctrl+V dán ảnh)">📷</button>
              <button type="button" class="cd-tool-btn" id="cdBtnAttachMenu" title="Đính kèm ảnh Bản đồ, Bài tập, Code">➕</button>
              <button type="button" class="cd-tool-btn" id="cdBtnEmoji" title="Biểu tượng cảm xúc">😊</button>
            </div>
            <textarea
              id="cdTextarea"
              class="cd-textarea"
              rows="1"
              maxlength="1500"
              placeholder="Nhắn tin hoặc Ctrl+V dán ảnh..."
              aria-label="Nhập tin nhắn"
            ></textarea>
            <button type="button" class="cd-send-btn" id="cdBtnSend" title="Gửi (Enter)">➤</button>
          </div>

          <!-- Guest Lock Prompt (Unauthenticated) -->
          <div class="cd-guest-composer" id="cdGuestComposer" style="display:none;">
            <span>🔑 Đăng nhập để trò chuyện, gửi ảnh &amp; nhắn tin riêng</span>
            <button type="button" class="btn btn-sm btn-primary" id="cdBtnGuestLogin">Đăng nhập</button>
          </div>
        </section>
      </div>
    </div>

    <!-- ULTRA-COMPACT COLLAPSED ONLINE PILL -->
    <button
      type="button"
      id="btnToggleOnlineDock"
      class="od-pill-btn od-pill-compact"
      title="Xem ai đang online, Chat Thế giới &amp; Nhắn tin 1-1"
      aria-expanded="false"
    >
      <span class="od-live-dot"></span>
      <span class="od-pill-count" id="odPillCount">0 Online</span>
      <span class="od-pill-unread" id="odPillUnread" style="display:none;">0</span>
      <span class="od-pill-chat-ic" aria-hidden="true">💬</span>
    </button>`;

  // Mount global image lightbox outside dock (at body root so it sits cleanly above everything)
  lightboxEl = getEl('chatImageLightbox');
  if (!lightboxEl) {
    lightboxEl = document.createElement('div');
    lightboxEl.id = 'chatImageLightbox';
    lightboxEl.className = 'cd-lightbox';
    lightboxEl.innerHTML = `
      <div class="cd-lb-bar">
        <span class="cd-lb-counter" id="cdLbCounter"></span>
        <div class="cd-lb-actions">
          <button type="button" class="cd-lb-btn" id="cdLbZoom" title="Phóng to / Thu gọn">🔍 Phóng to</button>
          <button type="button" class="cd-lb-btn" id="cdLbCopy" title="Sao chép ảnh">📋 Sao chép</button>
          <button type="button" class="cd-lb-btn" id="cdLbDownload" title="Tải ảnh xuống">⬇ Tải ảnh</button>
          <button type="button" class="cd-lb-btn cd-lb-close" id="cdLbClose" title="Đóng (Esc)">✕</button>
        </div>
      </div>
      <div class="cd-lb-stage" id="cdLbStage">
        <button type="button" class="cd-lb-nav prev" id="cdLbPrev" title="Ảnh trước">‹</button>
        <img id="cdLbImg" class="cd-lb-img" alt="Xem ảnh phóng to" />
        <button type="button" class="cd-lb-nav next" id="cdLbNext" title="Ảnh kế tiếp">›</button>
      </div>`;
    document.body.appendChild(lightboxEl);
  }

  bindShellEvents();
}

// --------------------- Event Binding (Bound ONCE) ---------------------
function bindShellEvents() {
  getEl('btnToggleOnlineDock')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (ui.open) closeChatDockPanel();
    else openChatDockPanel(ui.tab);
  });

  getEl('cdBtnClose')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeChatDockPanel();
  });

  getEl('cdBtnWide')?.addEventListener('click', (e) => {
    e.stopPropagation();
    ui.wide = !ui.wide;
    getEl('chatDockHub')?.classList.toggle('is-wide', ui.wide);
    const btn = getEl('cdBtnWide');
    if (btn) btn.textContent = ui.wide ? '⤡' : '⤢';
  });

  getEl('cdBtnArmory')?.addEventListener('click', (e) => {
    e.stopPropagation();
    ctx?.openArmory?.('titles');
  });

  // Tab switchers
  dockEl.querySelectorAll('[data-cd-tab]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      switchHubTab(btn.dataset.cdTab);
    });
  });

  // Online filter buttons
  dockEl.querySelectorAll('[data-cd-online-filter]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      ui.onlineFilter = btn.dataset.cdOnlineFilter;
      renderOnlineTab();
    });
  });

  getEl('cdOnlineSearch')?.addEventListener('input', (e) => {
    ui.onlineSearch = e.target.value || '';
    renderOnlineTab();
  });

  getEl('cdQuickWorldBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    switchHubTab('world');
  });

  getEl('cdQuickDmBtn')?.addEventListener('click', (e) => {
    e.stopPropagation();
    switchHubTab('dm');
  });

  getEl('cdDmSearchInput')?.addEventListener('input', (e) => {
    ui.dmSearch = e.target.value || '';
    if (ui.dmSearch.trim() && !ui.directoryLoaded) {
      ensureDirectoryLoaded();
    }
    renderDmInbox();
  });

  // Delegated clicks inside Online list
  getEl('cdOnlineList')?.addEventListener('click', (e) => {
    const expandBtn = e.target.closest('[data-cd-expand-online]');
    if (expandBtn) {
      e.stopPropagation();
      ui.onlineFilter = 'all';
      renderOnlineTab();
      return;
    }
    const chatBtn = e.target.closest('[data-cd-start-dm-uid]');
    if (chatBtn) {
      e.stopPropagation();
      e.preventDefault();
      const targetUid = chatBtn.dataset.cdStartDmUid;
      const found = ctx.getOnlineByUidMap().get(targetUid);
      if (found) openDirectChatWithUser(found);
      return;
    }
    const authBtn = e.target.closest('[data-cd-open-auth]');
    if (authBtn) {
      e.stopPropagation();
      ctx?.openAuth?.();
    }
  });

  // Delegated clicks inside DM Inbox (online strip + threads + search matches)
  getEl('cdPaneDmInbox')?.addEventListener('click', (e) => {
    const item = e.target.closest('[data-cd-dm-uid]');
    if (item) {
      e.stopPropagation();
      const uid = item.dataset.cdDmUid;
      openDmByUid(uid, {
        uid,
        username: item.dataset.cdDmUsername || 'student',
        displayName: item.dataset.cdDmName || item.dataset.cdDmUsername || 'Thí sinh',
        avatarColor: item.dataset.cdDmColor || '#2563eb',
        totalPoints: Number(item.dataset.cdDmPts || 0),
        solvedCount: Number(item.dataset.cdDmSolved || 0),
      });
      return;
    }
    const authBtn = e.target.closest('[data-cd-open-auth]');
    if (authBtn) {
      e.stopPropagation();
      ctx?.openAuth?.();
    }
  });

  // Room header back button (DM -> inbox)
  getEl('cdRoomHdr')?.addEventListener('click', (e) => {
    const backBtn = e.target.closest('#cdBtnDmBack');
    if (backBtn) {
      e.stopPropagation();
      leaveActiveDmRoom();
      renderHubLayout();
      renderDmInbox();
    }
  });

  // Load older messages button
  getEl('cdBtnLoadOlder')?.addEventListener('click', (e) => {
    e.stopPropagation();
    loadOlderActiveMessages();
  });

  // Scroll tracking on message feed
  const wrap = getEl('cdMessagesWrap');
  wrap?.addEventListener('scroll', () => {
    if (isNearBottom(wrap)) {
      ui.hasUnseenBelow = false;
      const nb = getEl('cdBtnNewBelow');
      if (nb) nb.style.display = 'none';
    }
  });

  getEl('cdBtnNewBelow')?.addEventListener('click', () => {
    scrollMessagesToBottom(true);
    ui.hasUnseenBelow = false;
    const nb = getEl('cdBtnNewBelow');
    if (nb) nb.style.display = 'none';
  });

  // Delegated clicks inside Messages List (image lightbox, reactions, reply, recall, sender DM, copy code)
  getEl('cdMessagesList')?.addEventListener('click', async (e) => {
    // 1. Click image -> open lightbox
    const imgEl = e.target.closest('[data-cd-img-msg]');
    if (imgEl) {
      e.stopPropagation();
      openMessageImageLightbox(imgEl.dataset.cdImgMsg, Number(imgEl.dataset.cdImgIdx || 0));
      return;
    }

    // 2. React to message
    const reactBtn = e.target.closest('[data-cd-react-msg]');
    if (reactBtn) {
      e.stopPropagation();
      handleToggleReaction(reactBtn.dataset.cdReactMsg, reactBtn.dataset.cdReactKey);
      return;
    }

    // 3. Reply to message
    const replyBtn = e.target.closest('[data-cd-reply-msg]');
    if (replyBtn) {
      e.stopPropagation();
      handleStartReply(replyBtn.dataset.cdReplyMsg);
      return;
    }

    // 4. Recall/Delete message
    const delBtn = e.target.closest('[data-cd-del-msg]');
    if (delBtn) {
      e.stopPropagation();
      handleDeleteMessage(delBtn.dataset.cdDelMsg);
      return;
    }

    // 5. Direct message sender from World Chat
    const dmSenderBtn = e.target.closest('[data-cd-msg-dm-uid]');
    if (dmSenderBtn) {
      e.stopPropagation();
      const target = {
        uid: dmSenderBtn.dataset.cdMsgDmUid,
        username: dmSenderBtn.dataset.cdMsgDmUsername,
        displayName: dmSenderBtn.dataset.cdMsgDmName,
        avatarColor: dmSenderBtn.dataset.cdMsgDmColor,
        totalPoints: Number(dmSenderBtn.dataset.cdMsgDmPts || 0),
        solvedCount: Number(dmSenderBtn.dataset.cdMsgDmSolved || 0),
      };
      openDirectChatWithUser(target);
      return;
    }

    // 6. Copy code attachment
    const copyCodeBtn = e.target.closest('[data-cd-copy-code]');
    if (copyCodeBtn) {
      e.stopPropagation();
      const msgId = copyCodeBtn.dataset.cdCopyCode;
      const msg = getActiveMessages().find(m => m.id === msgId);
      if (msg?.attachJson) {
        try {
          const parsed = JSON.parse(msg.attachJson);
          await navigator.clipboard?.writeText(parsed.code || '');
          ctx?.showToast?.('📋 Đã sao chép đoạn code C++!', 'ok', 1800);
        } catch (_) {}
      }
      return;
    }
  });

  // Composer controls
  const textarea = getEl('cdTextarea');
  const fileInput = getEl('cdFileInput');

  textarea?.addEventListener('input', () => {
    autoResizeTextarea(textarea);
  });

  textarea?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      handleSendActiveMessage();
    }
  });

  // Ctrl+V direct image paste (Messenger & Zalo style!) — works on textarea AND anywhere inside open chat pane
  const handleImagePasteEvent = async (e) => {
    if (!ui.open || !isInActiveChatRoom()) return;
    const sender = getCurrentSenderInfo();
    if (!sender) return;
    const cb = e.clipboardData;
    if (!cb) return;
    const imgFiles = [];
    if (cb.items && cb.items.length) {
      for (const item of Array.from(cb.items)) {
        if (item.kind === 'file' && item.type && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) imgFiles.push(f);
        }
      }
    }
    if (!imgFiles.length && cb.files && cb.files.length) {
      for (const f of Array.from(cb.files)) {
        if (f.type && f.type.startsWith('image/')) imgFiles.push(f);
      }
    }
    if (!imgFiles.length) return; // Let normal text paste proceed untouched!
    e.preventDefault();
    await queueImageFiles(imgFiles);
    textarea?.focus();
  };

  textarea?.addEventListener('paste', handleImagePasteEvent);
  getEl('cdPaneChat')?.addEventListener('paste', (e) => {
    if (e.target === textarea) return; // already handled above
    handleImagePasteEvent(e);
  });

  // File picker
  getEl('cdBtnPickImage')?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeComposerPopovers();
    fileInput?.click();
  });

  fileInput?.addEventListener('change', async () => {
    const files = Array.from(fileInput.files || []);
    fileInput.value = '';
    if (files.length) {
      await queueImageFiles(files);
      textarea?.focus();
    }
  });

  // Drag & drop images onto chat pane
  const chatPane = getEl('cdPaneChat');
  const dropOverlay = getEl('cdDropOverlay');
  let dragDepth = 0;
  chatPane?.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    dragDepth++;
    dropOverlay?.classList.add('active');
  });
  chatPane?.addEventListener('dragover', (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
  });
  chatPane?.addEventListener('dragleave', () => {
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay?.classList.remove('active');
  });
  chatPane?.addEventListener('drop', async (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay?.classList.remove('active');
    const files = Array.from(e.dataTransfer?.files || []).filter(f => (f.type || '').startsWith('image/'));
    if (files.length) {
      await queueImageFiles(files);
      textarea?.focus();
    }
  });

  // Attach menu
  getEl('cdBtnAttachMenu')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !ui.attachMenuOpen;
    closeComposerPopovers();
    ui.attachMenuOpen = next;
    renderComposerPopovers();
  });

  getEl('cdAttachPop')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const opt = e.target.closest('[data-cd-attach]');
    if (!opt) return;
    const action = opt.dataset.cdAttach;
    closeComposerPopovers();
    if (action === 'image') {
      fileInput?.click();
    } else if (action === 'live_code') {
      attachLiveEditorCodeCard();
    } else if (action === 'map_image') {
      attachSkillMapSnapshotAndCard();
    } else if (action === 'problem') {
      attachCurrentProblemCard();
    } else if (action === 'code') {
      ui.codeModalOpen = true;
      renderComposerPopovers();
      getEl('cdCodeBodyInput')?.focus();
    }
  });

  // Quick-Send Context Bar clicks (1-click Send Current Problem / Live Code Card / Map)
  getEl('cdQuickStrip')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const btn = e.target.closest('[data-cd-quick]');
    if (!btn) return;
    const act = btn.dataset.cdQuick;
    closeComposerPopovers();
    if (act === 'problem') attachCurrentProblemCard();
    else if (act === 'live_code') attachLiveEditorCodeCard();
    else if (act === 'map') attachSkillMapSnapshotAndCard();
    else if (act === 'code_modal') {
      ui.codeModalOpen = true;
      renderComposerPopovers();
      getEl('cdCodeBodyInput')?.focus();
    }
  });

  // Code snippet mini popover
  getEl('cdBtnCloseCodePop')?.addEventListener('click', () => {
    ui.codeModalOpen = false;
    renderComposerPopovers();
  });
  getEl('cdBtnCancelCode')?.addEventListener('click', () => {
    ui.codeModalOpen = false;
    renderComposerPopovers();
  });
  getEl('cdBtnConfirmCode')?.addEventListener('click', () => {
    const title = String(getEl('cdCodeTitleInput')?.value || '').trim().slice(0, 60) || 'Đoạn code C++17';
    const code = String(getEl('cdCodeBodyInput')?.value || '').replace(/\r\n/g, '\n').trim().slice(0, 3000);
    if (!code) {
      ctx?.showToast?.('Vui lòng dán đoạn code trước khi đính kèm.', 'info', 1800);
      return;
    }
    try {
      const cardImg = generateCppCodeCardImage(code, { title, badge: 'C++17 · Snippet' });
      if (cardImg) {
        if (ui.pendingImages.length < MAX_PENDING_IMAGES) ui.pendingImages.push(cardImg);
        else ui.pendingImages[ui.pendingImages.length - 1] = cardImg;
      }
    } catch (_) {}
    ui.pendingAttach = {
      type: 'code',
      label: `💻 ${title}`,
      data: { title, code },
    };
    if (getEl('cdCodeTitleInput')) getEl('cdCodeTitleInput').value = '';
    if (getEl('cdCodeBodyInput')) getEl('cdCodeBodyInput').value = '';
    ui.codeModalOpen = false;
    renderComposerPopovers();
    renderPendingStrip();
    textarea?.focus();
  });

  // Emoji popover
  getEl('cdBtnEmoji')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const next = !ui.emojiOpen;
    closeComposerPopovers();
    ui.emojiOpen = next;
    renderComposerPopovers();
  });

  getEl('cdEmojiPop')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const btn = e.target.closest('[data-cd-emoji]');
    if (!btn || !textarea) return;
    insertAtCursor(textarea, btn.dataset.cdEmoji);
    autoResizeTextarea(textarea);
    textarea.focus();
  });

  // Pending strip removals
  getEl('cdPendingStrip')?.addEventListener('click', (e) => {
    const rmImg = e.target.closest('[data-cd-rm-img]');
    if (rmImg) {
      e.stopPropagation();
      ui.pendingImages = ui.pendingImages.filter(x => x.id !== rmImg.dataset.cdRmImg);
      renderPendingStrip();
      return;
    }
    const rmAtt = e.target.closest('[data-cd-rm-attach]');
    if (rmAtt) {
      e.stopPropagation();
      ui.pendingAttach = null;
      renderPendingStrip();
    }
  });

  getEl('cdBtnClearReply')?.addEventListener('click', () => {
    ui.replyTo = null;
    renderReplyBar();
  });

  getEl('cdBtnSend')?.addEventListener('click', () => {
    handleSendActiveMessage();
  });

  getEl('cdBtnGuestLogin')?.addEventListener('click', () => {
    ctx?.openAuth?.();
  });

  // Close small composer popovers when clicking elsewhere inside hub
  getEl('chatDockHub')?.addEventListener('click', (e) => {
    if (!e.target.closest('.cd-float-pop') && !e.target.closest('#cdBtnEmoji') && !e.target.closest('#cdBtnAttachMenu')) {
      if (ui.emojiOpen || ui.attachMenuOpen) {
        ui.emojiOpen = false;
        ui.attachMenuOpen = false;
        renderComposerPopovers();
      }
    }
  });

  // Lightbox controls
  getEl('cdLbClose')?.addEventListener('click', closeLightbox);
  getEl('cdLbStage')?.addEventListener('click', (e) => {
    if (e.target === getEl('cdLbStage')) closeLightbox();
  });
  getEl('cdLbImg')?.addEventListener('click', (e) => {
    e.stopPropagation();
    ui.lightboxZoomed = !ui.lightboxZoomed;
    renderLightbox();
  });
  getEl('cdLbZoom')?.addEventListener('click', (e) => {
    e.stopPropagation();
    ui.lightboxZoomed = !ui.lightboxZoomed;
    renderLightbox();
  });
  getEl('cdLbPrev')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (ui.lightboxImages.length > 1) {
      ui.lightboxIdx = (ui.lightboxIdx - 1 + ui.lightboxImages.length) % ui.lightboxImages.length;
      ui.lightboxZoomed = false;
      renderLightbox();
    }
  });
  getEl('cdLbNext')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (ui.lightboxImages.length > 1) {
      ui.lightboxIdx = (ui.lightboxIdx + 1) % ui.lightboxImages.length;
      ui.lightboxZoomed = false;
      renderLightbox();
    }
  });
  getEl('cdLbDownload')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    const cur = ui.lightboxImages[ui.lightboxIdx];
    if (!cur?.dataUrl) return;
    if (cur.dataUrl.startsWith('http')) {
      try {
        const res = await fetch(cur.dataUrl);
        const blob = await res.blob();
        const objUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = objUrl;
        a.download = `hsgoj-chat-${Date.now()}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(objUrl), 4000);
        return;
      } catch (_) {
        window.open(cur.dataUrl, '_blank', 'noopener');
        return;
      }
    }
    const ext = cur.dataUrl.includes('image/webp') ? 'webp'
      : (cur.dataUrl.includes('image/png') ? 'png' : (cur.dataUrl.includes('image/gif') ? 'gif' : 'jpg'));
    const a = document.createElement('a');
    a.href = cur.dataUrl;
    a.download = `hsgoj-chat-${Date.now()}.${ext}`;
    a.click();
  });
  getEl('cdLbCopy')?.addEventListener('click', async (e) => {
    e.stopPropagation();
    const cur = ui.lightboxImages[ui.lightboxIdx];
    if (!cur?.dataUrl) return;
    try {
      if (navigator.clipboard && window.ClipboardItem) {
        // Convert to PNG blob for universal clipboard support
        const pngBlob = await dataUrlToPngBlob(cur.dataUrl);
        await navigator.clipboard.write([new window.ClipboardItem({ 'image/png': pngBlob })]);
        ctx?.showToast?.('📋 Đã sao chép ảnh vào clipboard!', 'ok', 1800);
        return;
      }
    } catch (_) {}
    ctx?.showToast?.('Trình duyệt không hỗ trợ copy ảnh trực tiếp — hãy dùng nút Tải ảnh.', 'info', 2200);
  });
}

function dataUrlToPngBlob(srcUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || img.width;
      c.height = img.naturalHeight || img.height;
      c.getContext('2d').drawImage(img, 0, 0);
      c.toBlob((blob) => blob ? resolve(blob) : reject(new Error('blob_fail')), 'image/png');
    };
    img.onerror = reject;
    img.src = srcUrl;
  });
}

function insertAtCursor(el, str) {
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? el.value.length;
  el.value = el.value.slice(0, start) + str + el.value.slice(end);
  const pos = start + str.length;
  el.setSelectionRange(pos, pos);
}

function autoResizeTextarea(el) {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = Math.min(104, Math.max(34, el.scrollHeight)) + 'px';
}

function closeComposerPopovers() {
  ui.emojiOpen = false;
  ui.attachMenuOpen = false;
  ui.codeModalOpen = false;
  renderComposerPopovers();
}

function renderComposerPopovers() {
  const ep = getEl('cdEmojiPop');
  const ap = getEl('cdAttachPop');
  const cp = getEl('cdCodePop');
  if (ep) ep.style.display = ui.emojiOpen ? 'block' : 'none';
  if (ap) ap.style.display = ui.attachMenuOpen ? 'block' : 'none';
  if (cp) cp.style.display = ui.codeModalOpen ? 'block' : 'none';
}

function isInActiveChatRoom() {
  return ui.tab === 'world' || (ui.tab === 'dm' && Boolean(ui.activeDmPartner));
}

function isNearBottom(el) {
  if (!el) return true;
  return el.scrollHeight - el.scrollTop - el.clientHeight < 95;
}

function scrollMessagesToBottom(smooth = false) {
  const wrap = getEl('cdMessagesWrap');
  if (!wrap) return;
  requestAnimationFrame(() => {
    wrap.scrollTo({
      top: wrap.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
  });
}

// --------------------- Image & Attachment Helpers ---------------------
async function queueImageFiles(files) {
  const roomLeft = MAX_PENDING_IMAGES - ui.pendingImages.length;
  if (roomLeft <= 0) {
    ctx?.showToast?.(`Tối đa ${MAX_PENDING_IMAGES} ảnh mỗi lần gửi.`, 'info', 2000);
    return;
  }
  const toProcess = files.slice(0, roomLeft);
  if (files.length > roomLeft) {
    ctx?.showToast?.(`Chỉ nhận thêm ${roomLeft} ảnh (tối đa ${MAX_PENDING_IMAGES} ảnh/tin).`, 'info', 2000);
  }
  for (const file of toProcess) {
    try {
      const compressed = await compressImageFile(file);
      ui.pendingImages.push(compressed);
      renderPendingStrip();
    } catch (err) {
      ctx?.showToast?.(err?.message || 'Không thể xử lý ảnh này.', 'err', 2600);
    }
  }
}

function attachSkillMapSnapshotAndCard() {
  const summary = ctx?.getSkillMapSummary?.();
  if (!summary) {
    ctx?.showToast?.('Chưa tải xong dữ liệu Bản đồ Kỹ năng.', 'info', 2000);
    return;
  }
  try {
    const snap = generateSkillMapSnapshotImage();
    if (snap) {
      if (ui.pendingImages.length < MAX_PENDING_IMAGES) {
        ui.pendingImages.push(snap);
      } else {
        ui.pendingImages[ui.pendingImages.length - 1] = snap;
      }
    }
  } catch (_) {}

  ui.pendingAttach = {
    type: 'map',
    label: `🗺 Bản đồ Kỹ năng (${summary.totalSolved}/${summary.totalProblems} AC)`,
    data: {
      totalSolved: summary.totalSolved,
      totalProblems: summary.totalProblems,
      masteredTopics: summary.masteredTopics,
      readyTopics: summary.readyTopics,
      topicTitle: summary.activeTopicTitle || 'Lộ trình 16 Chuyên đề',
    },
  };
  renderPendingStrip();
  ctx?.showToast?.('🗺 Đã đính kèm ảnh & thẻ Bản đồ Kỹ năng!', 'ok', 1800);
  getEl('cdTextarea')?.focus();
}

function attachCurrentProblemCard() {
  const cur = ctx?.getCurrentProblem?.();
  if (!cur || !cur.code) {
    ctx?.showToast?.('Hãy mở một bài tập bất kỳ để chia sẻ nhanh bài đang làm!', 'info', 2400);
    return;
  }
  try {
    const poster = generateProblemPosterImage(cur);
    if (poster) {
      if (ui.pendingImages.length < MAX_PENDING_IMAGES) ui.pendingImages.push(poster);
      else ui.pendingImages[ui.pendingImages.length - 1] = poster;
    }
  } catch (_) {}

  ui.pendingAttach = {
    type: 'problem',
    label: `🧩 ${cur.displayCode || cur.code}${cur.name ? ` · ${cur.name}` : ''}`,
    data: {
      code: cur.code,
      displayCode: cur.displayCode || cur.code,
      name: String(cur.name || '').slice(0, 80),
      subtitle: String(cur.subtitle || '').slice(0, 60),
      maxPoints: Number(cur.maxPoints || 0),
      bestScore: typeof cur.bestScore === 'number' ? cur.bestScore : null,
      isAc: Boolean(cur.isAc),
    },
  };
  renderPendingStrip();
  ctx?.showToast?.(`🧩 Đã đính kèm thẻ & ảnh bài ${cur.displayCode || cur.code}! Nhấn Enter để gửi.`, 'ok', 2000);
  getEl('cdTextarea')?.focus();
}

function attachLiveEditorCodeCard() {
  const cur = ctx?.getCurrentProblem?.();
  const liveCode = String(ctx?.getCurrentCode?.() || '').replace(/\r\n/g, '\n').trim();
  if (!liveCode) {
    ctx?.showToast?.('Mở một bài tập và viết code trong trình soạn thảo để gửi nhanh!', 'info', 2400);
    return;
  }
  const dispCode = cur?.displayCode || cur?.code || 'main';
  const lv = ctx?.getLastVerdict?.();
  let badge = 'C++17 · Đang code';
  let badgeTone = 'info';
  if (cur?.isAc) {
    badge = `AC · ${cur.maxPoints || ''}đ`;
    badgeTone = 'ac';
  } else if (lv && cur && lv.probCode === cur.code) {
    badge = `${lv.verdict} · ${Number(lv.earnedPoints || 0).toFixed(1)}/${Number(lv.maxPoints || 0).toFixed(0)}đ`;
    badgeTone = lv.verdict === 'AC' ? 'ac' : (Number(lv.earnedPoints || 0) > 0 ? 'partial' : 'info');
  } else if (typeof cur?.bestScore === 'number' && cur.bestScore > 0) {
    badge = `PARTIAL · ${cur.bestScore}/${cur.maxPoints}đ`;
    badgeTone = 'partial';
  }

  try {
    const codeImg = generateCppCodeCardImage(liveCode, {
      title: `${dispCode}.cpp`,
      displayCode: dispCode,
      badge,
      badgeTone,
    });
    if (codeImg) {
      if (ui.pendingImages.length < MAX_PENDING_IMAGES) ui.pendingImages.push(codeImg);
      else ui.pendingImages[ui.pendingImages.length - 1] = codeImg;
    }
  } catch (_) {}

  const title = cur ? `${dispCode}.cpp${cur.name ? ` · ${cur.name}` : ''}`.slice(0, 60) : 'Code C++17 đang viết';
  ui.pendingAttach = {
    type: 'code',
    label: `💻 ${title}`,
    data: {
      title,
      probCode: cur?.code || '',
      displayCode: dispCode,
      badge,
      code: liveCode.slice(0, 3200),
    },
  };
  renderPendingStrip();
  ctx?.showToast?.(`💻 Đã tạo ảnh code ${dispCode}.cpp đẹp kèm nút Copy! Nhấn Enter để gửi.`, 'ok', 2200);
  getEl('cdTextarea')?.focus();
}

function renderQuickStrip() {
  const strip = getEl('cdQuickStrip');
  if (!strip) return;
  const isAuthed = Boolean(ctx?.getUser?.()?.uid);
  if (!isAuthed || !isInActiveChatRoom()) {
    strip.style.display = 'none';
    return;
  }
  const cur = ctx?.getCurrentProblem?.();
  strip.style.display = 'flex';
  if (cur && cur.code) {
    const dc = esc(cur.displayCode || cur.code);
    strip.innerHTML = `
      <button type="button" class="cd-qchip is-prob" data-cd-quick="problem" title="Gửi nhanh thẻ & ảnh bài ${dc} đang làm">🧩 Gửi bài ${dc}</button>
      <button type="button" class="cd-qchip is-code" data-cd-quick="live_code" title="Chụp ảnh code C++17 đang viết cực đẹp kèm nút Copy">💻 Gửi code đang viết</button>
      <button type="button" class="cd-qchip" data-cd-quick="map" title="Gửi ảnh Bản đồ Kỹ năng">🗺 Bản đồ</button>`;
  } else {
    strip.innerHTML = `
      <button type="button" class="cd-qchip" data-cd-quick="map" title="Chụp & gửi ảnh Bản đồ Kỹ năng">🗺 Ảnh Bản đồ</button>
      <button type="button" class="cd-qchip" data-cd-quick="code_modal" title="Tạo ảnh code C++17 đẹp để chia sẻ">💻 Gửi ảnh code C++</button>`;
  }
}

function renderPendingStrip() {
  const strip = getEl('cdPendingStrip');
  if (!strip) return;
  if (!ui.pendingImages.length && !ui.pendingAttach) {
    strip.style.display = 'none';
    strip.innerHTML = '';
    return;
  }
  strip.style.display = 'flex';
  const imgsHtml = ui.pendingImages.map(img => `
    <div class="cd-pend-img-wrap">
      <img src="${img.dataUrl}" class="cd-pend-thumb" alt="Ảnh sắp gửi" />
      <span class="cd-pend-size">${img.sizeKB}KB</span>
      <button type="button" class="cd-pend-rm" data-cd-rm-img="${esc(img.id)}" title="Bỏ ảnh">✕</button>
    </div>`).join('');

  const attHtml = ui.pendingAttach ? `
    <div class="cd-pend-att-chip">
      <span>${esc(ui.pendingAttach.label)}</span>
      <button type="button" class="cd-mini-x" data-cd-rm-attach="1" title="Bỏ đính kèm">✕</button>
    </div>` : '';

  strip.innerHTML = `${imgsHtml}${attHtml}`;
}

function renderReplyBar() {
  const bar = getEl('cdReplyBar');
  if (!bar) return;
  if (!ui.replyTo) {
    bar.style.display = 'none';
    return;
  }
  bar.style.display = 'flex';
  const lbl = getEl('cdReplyLabel');
  const pre = getEl('cdReplyPreview');
  if (lbl) lbl.textContent = `↩ Đang trả lời ${ui.replyTo.displayName}`;
  if (pre) pre.textContent = ui.replyTo.preview;
}

// --------------------- Subscriptions Management ---------------------
function ensureWorldPeekSubscription() {
  if (ui.unsubWorldPeek || ui.unsubWorld) return;
  ui.unsubWorldPeek = subscribeWorldChat(1, (msgs, meta) => {
    if (!meta?.ok) return;
    if (msgs.length) {
      const latest = Number(msgs[msgs.length - 1].ts || 0);
      if (latest > ui.worldLatestTs) {
        ui.worldLatestTs = latest;
        // Initialize lastSeenTs on very first visit so old messages don't fake-badge new visitors
        if (ui.worldLastSeenTs === 0) {
          markWorldSeen(latest);
        }
        updatePillAndBadges();
      }
    }
  });
}

function ensureWorldChatSubscription() {
  if (ui.unsubWorld) return;
  if (ui.unsubWorldPeek) {
    try { ui.unsubWorldPeek(); } catch (_) {}
    ui.unsubWorldPeek = null;
  }
  ui.worldSubscribed = true;
  ui.unsubWorld = subscribeWorldChat(CHAT_PAGE_SIZE, (msgs, meta) => {
    if (!meta?.ok) {
      ui.worldError = meta?.error || 'Không thể kết nối Chat Thế Giới.';
      if (ui.tab === 'world') renderActiveChatMessages(false);
      return;
    }
    ui.worldError = '';
    const prevLastId = ui.worldLiveMsgs[ui.worldLiveMsgs.length - 1]?.id || '';
    const wasNearBottom = isNearBottom(getEl('cdMessagesWrap'));
    ui.worldLiveMsgs = msgs;
    if (msgs.length < CHAT_PAGE_SIZE && ui.worldOlderMsgs.length === 0) {
      ui.worldHasMore = false;
    }
    const latest = msgs.length ? Number(msgs[msgs.length - 1].ts || 0) : 0;
    if (latest > ui.worldLatestTs) ui.worldLatestTs = latest;
    if (ui.open && ui.tab === 'world' && latest) {
      markWorldSeen(latest);
    }
    updatePillAndBadges();
    if (ui.open && ui.tab === 'world') {
      const newLastId = msgs[msgs.length - 1]?.id || '';
      const arrivedNew = Boolean(newLastId && newLastId !== prevLastId);
      renderActiveChatMessages(wasNearBottom || !prevLastId);
      if (arrivedNew && !wasNearBottom) {
        ui.hasUnseenBelow = true;
        const nb = getEl('cdBtnNewBelow');
        if (nb) nb.style.display = 'inline-flex';
      }
    }
  });
}

function syncDmInboxSubscription() {
  if (ui.unsubDmInbox) {
    try { ui.unsubDmInbox(); } catch (_) {}
    ui.unsubDmInbox = null;
  }
  const user = ctx?.getUser?.();
  if (!user || !user.uid) {
    ui.dmInbox = [];
    ui.dmInboxError = '';
    leaveActiveDmRoom();
    updatePillAndBadges();
    return;
  }
  ui.unsubDmInbox = subscribeUserDmInbox(user.uid, (threads, meta) => {
    if (!meta?.ok) {
      ui.dmInboxError = meta?.error || 'Không thể tải hộp thư tin nhắn.';
      ui.dmInbox = [];
    } else {
      ui.dmInboxError = '';
      ui.dmInbox = threads;
    }
    updatePillAndBadges();
    if (ui.open && ui.tab === 'dm' && !ui.activeDmPartner) {
      renderDmInbox();
    }
    // If active DM partner received a new message while open, mark read immediately
    if (ui.open && ui.tab === 'dm' && ui.activeDmPartner) {
      const match = ui.dmInbox.find(t => t.partnerUid === ui.activeDmPartner.uid);
      if (match && match.unread) {
        markDmRoomRead(user.uid, ui.activeDmPartner.uid, match.lastTs);
      }
    }
  });
}

function leaveActiveDmRoom() {
  if (ui.unsubDmRoom) {
    try { ui.unsubDmRoom(); } catch (_) {}
    ui.unsubDmRoom = null;
  }
  ui.activeDmPartner = null;
  ui.dmLiveMsgs = [];
  ui.dmOlderMsgs = [];
  ui.dmHasMore = true;
  ui.dmLoadingOlder = false;
  ui.dmError = '';
  ui.replyTo = null;
  ui.hasUnseenBelow = false;
  renderReplyBar();
}

function openDmByUid(partnerUid, fallbackPartner) {
  const me = ctx?.getUser?.();
  if (!me || !me.uid) {
    ctx?.openAuth?.();
    ctx?.showToast?.('🔑 Đăng nhập để nhắn tin riêng 1-1 với bạn bè!', 'info', 2400);
    return;
  }
  if (!partnerUid || partnerUid === me.uid) {
    ctx?.showToast?.('Bạn không thể tự nhắn tin với chính mình.', 'info', 1800);
    return;
  }
  const onlineMatch = ctx.getOnlineByUidMap().get(partnerUid);
  const inboxMatch = ui.dmInbox.find(t => t.partnerUid === partnerUid);
  const partner = {
    uid: partnerUid,
    username: onlineMatch?.username || fallbackPartner?.username || inboxMatch?.partnerUsername || 'student',
    displayName: onlineMatch?.displayName || fallbackPartner?.displayName || inboxMatch?.partnerDisplayName || 'Thí sinh',
    avatarColor: onlineMatch?.avatarColor || fallbackPartner?.avatarColor || inboxMatch?.partnerAvatarColor || '#2563eb',
    totalPoints: Number(onlineMatch?.totalPoints ?? fallbackPartner?.totalPoints ?? inboxMatch?.partnerTotalPoints ?? 0),
    solvedCount: Number(onlineMatch?.solvedCount ?? fallbackPartner?.solvedCount ?? inboxMatch?.partnerSolvedCount ?? 0),
  };

  // Unsubscribe previous DM room if switching partner
  if (ui.unsubDmRoom) {
    try { ui.unsubDmRoom(); } catch (_) {}
    ui.unsubDmRoom = null;
  }
  ui.activeDmPartner = partner;
  ui.dmLiveMsgs = [];
  ui.dmOlderMsgs = [];
  ui.dmHasMore = true;
  ui.dmLoadingOlder = false;
  ui.dmError = '';
  ui.replyTo = null;
  ui.hasUnseenBelow = false;
  ui.tab = 'dm';
  ui.open = true;

  renderReplyBar();
  renderHubLayout();
  renderActiveRoomHeader();
  renderActiveChatMessages(true);

  markDmRoomRead(me.uid, partner.uid);

  ui.unsubDmRoom = subscribeDmRoom(me.uid, partner.uid, CHAT_PAGE_SIZE, (msgs, meta) => {
    if (!ui.activeDmPartner || ui.activeDmPartner.uid !== partner.uid) return;
    if (!meta?.ok) {
      ui.dmError = meta?.error || 'Không thể tải hội thoại riêng.';
      renderActiveChatMessages(false);
      return;
    }
    ui.dmError = '';
    const prevLastId = ui.dmLiveMsgs[ui.dmLiveMsgs.length - 1]?.id || '';
    const wasNearBottom = isNearBottom(getEl('cdMessagesWrap'));
    ui.dmLiveMsgs = msgs;
    if (msgs.length < CHAT_PAGE_SIZE && ui.dmOlderMsgs.length === 0) {
      ui.dmHasMore = false;
    }
    const latestTs = msgs.length ? Number(msgs[msgs.length - 1].ts || 0) : 0;
    if (ui.open && ui.tab === 'dm' && latestTs) {
      markDmRoomRead(me.uid, partner.uid, latestTs);
    }
    const newLastId = msgs[msgs.length - 1]?.id || '';
    const arrivedNew = Boolean(newLastId && newLastId !== prevLastId);
    renderActiveChatMessages(wasNearBottom || !prevLastId);
    if (arrivedNew && !wasNearBottom) {
      ui.hasUnseenBelow = true;
      const nb = getEl('cdBtnNewBelow');
      if (nb) nb.style.display = 'inline-flex';
    }
  });

  requestAnimationFrame(() => getEl('cdTextarea')?.focus());
}

async function ensureDirectoryLoaded() {
  if (ui.directoryLoaded) return;
  ui.directoryLoaded = true;
  try {
    ui.directoryUsers = await fetchChatDirectoryUsers(false);
    if (ui.open && ui.tab === 'dm' && !ui.activeDmPartner) {
      renderDmInbox();
    }
  } catch (_) {
    ui.directoryLoaded = false;
  }
}

// --------------------- Active Chat Actions (Send / Older / React / Delete) ---------------------
function getActiveMessages() {
  if (ui.tab === 'world') return getMergedMessages(ui.worldOlderMsgs, ui.worldLiveMsgs);
  if (ui.tab === 'dm' && ui.activeDmPartner) return getMergedMessages(ui.dmOlderMsgs, ui.dmLiveMsgs);
  return [];
}

function getActiveMediaScope() {
  if (ui.tab === 'world') return { scope: 'world', dmRoomId: '' };
  const me = ctx?.getUser?.();
  if (ui.tab === 'dm' && me?.uid && ui.activeDmPartner?.uid) {
    const roomId = makeDmRoomId(me.uid, ui.activeDmPartner.uid);
    return { scope: `dm:${roomId}`, dmRoomId: roomId };
  }
  return { scope: 'world', dmRoomId: '' };
}

async function loadOlderActiveMessages() {
  const wrap = getEl('cdMessagesWrap');
  const prevHeight = wrap ? wrap.scrollHeight : 0;
  const prevTop = wrap ? wrap.scrollTop : 0;

  if (ui.tab === 'world') {
    if (ui.worldLoadingOlder || !ui.worldHasMore) return;
    const all = getActiveMessages();
    if (!all.length) return;
    ui.worldLoadingOlder = true;
    renderLoadOlderButton();
    try {
      const older = await fetchOlderWorldChat(all[0].ts, 30);
      if (older.length < 30) ui.worldHasMore = false;
      ui.worldOlderMsgs = [...older, ...ui.worldOlderMsgs];
    } catch (_) {
      ctx?.showToast?.('Không tải được tin nhắn cũ hơn.', 'err', 2000);
    } finally {
      ui.worldLoadingOlder = false;
      renderActiveChatMessages(false);
      if (wrap) wrap.scrollTop = prevTop + (wrap.scrollHeight - prevHeight);
    }
  } else if (ui.tab === 'dm' && ui.activeDmPartner) {
    const me = ctx?.getUser?.();
    if (!me?.uid || ui.dmLoadingOlder || !ui.dmHasMore) return;
    const all = getActiveMessages();
    if (!all.length) return;
    ui.dmLoadingOlder = true;
    renderLoadOlderButton();
    try {
      const older = await fetchOlderDmMessages(me.uid, ui.activeDmPartner.uid, all[0].ts, 30);
      if (older.length < 30) ui.dmHasMore = false;
      ui.dmOlderMsgs = [...older, ...ui.dmOlderMsgs];
    } catch (_) {
      ctx?.showToast?.('Không tải được tin nhắn cũ hơn.', 'err', 2000);
    } finally {
      ui.dmLoadingOlder = false;
      renderActiveChatMessages(false);
      if (wrap) wrap.scrollTop = prevTop + (wrap.scrollHeight - prevHeight);
    }
  }
}

async function handleSendActiveMessage() {
  if (ui.sending) return;
  const sender = getCurrentSenderInfo();
  if (!sender) {
    ctx?.openAuth?.();
    return;
  }
  const textarea = getEl('cdTextarea');
  const text = String(textarea?.value || '').trim();
  const images = ui.pendingImages.slice();
  const attach = ui.pendingAttach ? { type: ui.pendingAttach.type, data: ui.pendingAttach.data } : null;
  const replyTo = ui.replyTo ? { ...ui.replyTo } : null;

  if (!text && !images.length && !attach) return;

  ui.sending = true;
  const sendBtn = getEl('cdBtnSend');
  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.textContent = '…';
  }

  try {
    if (ui.tab === 'world') {
      await sendWorldChatMessage(sender, { text, images, attach, replyTo });
      markWorldSeen(Date.now());
    } else if (ui.tab === 'dm' && ui.activeDmPartner) {
      await sendDmMessage(sender, ui.activeDmPartner, { text, images, attach, replyTo });
    } else {
      return;
    }

    if (textarea) {
      textarea.value = '';
      autoResizeTextarea(textarea);
    }
    ui.pendingImages = [];
    ui.pendingAttach = null;
    ui.replyTo = null;
    closeComposerPopovers();
    renderPendingStrip();
    renderReplyBar();
    scrollMessagesToBottom(true);
    textarea?.focus();
  } catch (err) {
    const raw = String(err?.code || err?.message || '');
    if (raw.toLowerCase().includes('permission')) {
      ctx?.showToast?.('⚠ RTDB Chat Rules chưa được kích hoạt hoặc bị từ chối quyền.', 'err', 3200);
    } else {
      ctx?.showToast?.(err?.message || 'Gửi tin nhắn thất bại.', 'err', 2600);
    }
  } finally {
    ui.sending = false;
    if (sendBtn) {
      sendBtn.disabled = false;
      sendBtn.textContent = '➤';
    }
  }
}

async function handleToggleReaction(msgId, emojiKey) {
  const me = ctx?.getUser?.();
  if (!me?.uid) {
    ctx?.openAuth?.();
    return;
  }
  const msg = getActiveMessages().find(m => m.id === msgId);
  if (!msg) return;
  const active = Boolean(msg.reactions?.[emojiKey]?.[me.uid]);
  try {
    if (ui.tab === 'world') {
      await toggleWorldChatReaction(msgId, me.uid, emojiKey, active);
    } else if (ui.tab === 'dm' && ui.activeDmPartner) {
      await toggleDmReaction(me.uid, ui.activeDmPartner.uid, msgId, me.uid, emojiKey, active);
    }
  } catch (_) {}
}

function handleStartReply(msgId) {
  const msg = getActiveMessages().find(m => m.id === msgId);
  if (!msg) return;
  ui.replyTo = {
    msgId: msg.id,
    displayName: msg.displayName || msg.username || 'Thí sinh',
    preview: getMessagePreviewText(msg),
  };
  renderReplyBar();
  getEl('cdTextarea')?.focus();
}

async function handleDeleteMessage(msgId) {
  const me = ctx?.getUser?.();
  if (!me?.uid) return;
  const msg = getActiveMessages().find(m => m.id === msgId);
  if (!msg) return;
  const canDel = msg.uid === me.uid || (ui.tab === 'world' && ctx?.isAdmin?.());
  if (!canDel) return;
  const mediaIds = extractMsgMediaList(msg).map(m => m.id);
  try {
    if (ui.tab === 'world') {
      await deleteWorldChatMessage(msgId, mediaIds);
      ui.worldOlderMsgs = ui.worldOlderMsgs.filter(m => m.id !== msgId);
    } else if (ui.tab === 'dm' && ui.activeDmPartner) {
      await deleteDmMessage(me.uid, ui.activeDmPartner.uid, msgId, mediaIds);
      ui.dmOlderMsgs = ui.dmOlderMsgs.filter(m => m.id !== msgId);
    }
    ctx?.showToast?.('🗑 Đã thu hồi tin nhắn.', 'info', 1600);
  } catch (_) {
    ctx?.showToast?.('Không thể thu hồi tin nhắn này.', 'err', 2000);
  }
}

// --------------------- Surgical UI Rendering ---------------------
function updatePillAndBadges() {
  const list = ctx?.getOnlineUsers?.() || [];
  const dmUnread = getDmUnreadCount();
  const worldUnread = hasWorldUnread();
  const totalUnread = dmUnread + (worldUnread ? 1 : 0);

  const pillCount = getEl('odPillCount');
  if (pillCount) pillCount.textContent = `${list.length} Online`;

  const pillUnread = getEl('odPillUnread');
  if (pillUnread) {
    if (totalUnread > 0) {
      pillUnread.style.display = 'inline-flex';
      pillUnread.textContent = dmUnread > 0 ? (dmUnread > 9 ? '9+' : String(dmUnread)) : '•';
    } else {
      pillUnread.style.display = 'none';
    }
  }

  const tabOnlineCount = getEl('cdTabOnlineCount');
  if (tabOnlineCount) tabOnlineCount.textContent = String(list.length);

  const tabWorldDot = getEl('cdTabWorldDot');
  if (tabWorldDot) tabWorldDot.style.display = worldUnread ? 'inline-block' : 'none';

  const tabDmUnread = getEl('cdTabDmUnread');
  if (tabDmUnread) {
    if (dmUnread > 0) {
      tabDmUnread.style.display = 'inline-flex';
      tabDmUnread.textContent = dmUnread > 9 ? '9+' : String(dmUnread);
    } else {
      tabDmUnread.style.display = 'none';
    }
  }

  const pillBtn = getEl('btnToggleOnlineDock');
  if (pillBtn) {
    pillBtn.classList.toggle('is-open', ui.open);
    pillBtn.classList.toggle('has-unread', totalUnread > 0 && !ui.open);
    pillBtn.setAttribute('aria-expanded', ui.open ? 'true' : 'false');
  }
}

function renderHubLayout() {
  const hub = getEl('chatDockHub');
  if (!hub) return;
  hub.classList.toggle('open', ui.open);
  hub.classList.toggle('is-wide', ui.wide);

  dockEl.querySelectorAll('[data-cd-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cdTab === ui.tab);
  });

  const pOnline = getEl('cdPaneOnline');
  const pDmInbox = getEl('cdPaneDmInbox');
  const pChat = getEl('cdPaneChat');
  const inChatRoom = isInActiveChatRoom();

  pOnline?.classList.toggle('active', ui.tab === 'online');
  pDmInbox?.classList.toggle('active', ui.tab === 'dm' && !ui.activeDmPartner);
  pChat?.classList.toggle('active', inChatRoom);

  const hdrTitle = getEl('cdHdrTitle');
  if (hdrTitle) {
    const list = ctx?.getOnlineUsers?.() || [];
    if (ui.tab === 'online') hdrTitle.textContent = `Trực tuyến (${list.length})`;
    else if (ui.tab === 'world') hdrTitle.textContent = 'Chat Thế Giới · HSG·OJ';
    else if (ui.activeDmPartner) hdrTitle.textContent = `Nhắn riêng · ${ui.activeDmPartner.displayName}`;
    else hdrTitle.textContent = 'Tin nhắn riêng (1-1)';
  }

  // Composer auth state
  const isAuthed = Boolean(ctx?.getUser?.()?.uid);
  const comp = getEl('cdComposer');
  const guest = getEl('cdGuestComposer');
  if (comp) comp.style.display = isAuthed ? 'flex' : 'none';
  if (guest) guest.style.display = isAuthed ? 'none' : 'flex';
  renderQuickStrip();

  updatePillAndBadges();
}

function renderOnlineTab() {
  const listEl = getEl('cdOnlineList');
  if (!listEl) return;

  const list = ctx?.getOnlineUsers?.() || [];
  const codingList = list.filter(u => u.state === 'coding' || u.state === 'submitting' || u.state === 'exam');
  const me = ctx?.getUser?.();

  const codeBtn = getEl('cdOnlineCodeBtn');
  if (codeBtn) codeBtn.textContent = `Code (${codingList.length})`;

  dockEl.querySelectorAll('[data-cd-online-filter]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.cdOnlineFilter === ui.onlineFilter);
  });

  const searchInput = getEl('cdOnlineSearch');
  if (searchInput) {
    searchInput.style.display = (list.length > FEATURED_ONLINE_LIMIT || ui.onlineFilter === 'all') ? 'block' : 'none';
  }

  let filtered = ui.onlineFilter === 'coding' ? codingList : list.slice();
  const q = ui.onlineSearch.trim().toLowerCase();
  if (q) {
    filtered = filtered.filter(u =>
      String(u.displayName || '').toLowerCase().includes(q) ||
      String(u.username || '').toLowerCase().includes(q) ||
      String(u.probCode || '').toLowerCase().includes(q)
    );
  }

  // Featured mode ("hiện một số người tiêu biểu thôi, không cần phải hiện hết đâu")
  let hiddenCount = 0;
  if (ui.onlineFilter === 'featured' && !q && filtered.length > FEATURED_ONLINE_LIMIT) {
    hiddenCount = filtered.length - FEATURED_ONLINE_LIMIT;
    filtered = filtered.slice(0, FEATURED_ONLINE_LIMIT);
  }

  if (!filtered.length) {
    listEl.innerHTML = `
      <div class="od-empty">
        ${q
          ? 'Không tìm thấy thí sinh phù hợp.'
          : (ui.onlineFilter === 'coding'
            ? 'Hiện chưa có ai đang mở bài code.'
            : (me ? 'Đang đồng bộ danh sách trực tuyến...' : 'Đăng nhập để hiện trạng thái trực tuyến và nhắn tin cùng bạn bè!'))}
        ${!me ? `<div style="margin-top:10px;"><button type="button" class="btn btn-sm btn-primary" data-cd-open-auth="1">🔑 Đăng nhập ngay</button></div>` : ''}
      </div>`;
    return;
  }

  const rowsHtml = filtered.map(u => {
    const tier = getCompetitiveTier(u.totalPoints, u.solvedCount);
    const isMe = Boolean(me && u.uid === me.uid);
    const canJumpProb = Boolean(u.probCode) && u.state !== 'exam';
    const actLabel = formatPresenceActionText(u);
    return `
      <div class="od-user-row${isMe ? ' is-me' : ''}">
        <a href="#/profile/${encodeURIComponent(u.username)}" class="od-user-av-link" title="Xem hồ sơ ${esc(u.displayName || u.username)}">
          ${renderCostumedAvatarSvg({
            username: u.username,
            avatarColor: u.avatarColor,
            tier,
            size: 34,
            showRankFrame: true,
            isOnline: true,
          })}
        </a>
        <div class="od-user-info">
          <div class="od-user-name-line">
            <a href="#/profile/${encodeURIComponent(u.username)}" class="od-user-name">${esc(u.displayName || u.username)}</a>
            ${isMe ? '<span class="od-me-tag">Bạn</span>' : ''}
            ${renderVipTitlePillHtml(u, tier, { compact: true })}
            ${renderRankCrestSvg(tier, 14, 'od-mini-crest')}
          </div>
          <div class="od-user-act-line">
            ${canJumpProb
              ? `<a href="#/problem/${encodeURIComponent(u.probCode)}" class="od-prob-pill" title="Vào làm cùng bài ${esc(u.probCode)}">
                   <span class="od-act-txt">${esc(actLabel)}</span>
                   <span class="od-race-arrow">⚔</span>
                 </a>`
              : `<span class="od-act-muted">${esc(actLabel)}</span>`}
          </div>
        </div>
        ${!isMe ? `
          <button
            type="button"
            class="cd-row-dm-btn"
            data-cd-start-dm-uid="${esc(u.uid)}"
            title="Nhắn tin riêng với ${esc(u.displayName || u.username)}"
          >💬</button>` : ''}
      </div>`;
  }).join('');

  const expandHtml = hiddenCount > 0 ? `
    <button type="button" class="cd-show-more-online" data-cd-expand-online="1">
      Xem thêm +${hiddenCount} người đang trực tuyến ▾
    </button>` : '';

  listEl.innerHTML = rowsHtml + expandHtml;
}

function renderDmInbox() {
  const stripEl = getEl('cdDmOnlineStrip');
  const threadsEl = getEl('cdDmThreads');
  if (!stripEl || !threadsEl) return;

  const me = ctx?.getUser?.();
  if (!me || !me.uid) {
    stripEl.innerHTML = '';
    threadsEl.innerHTML = `
      <div class="od-empty" style="padding:28px 16px;">
        <div style="font-size:28px;margin-bottom:6px;">💬</div>
        <div style="font-weight:700;color:var(--text-strong);margin-bottom:4px;">Tin nhắn riêng 1-1</div>
        <div style="margin-bottom:12px;">Đăng nhập để trò chuyện riêng với bạn bè online — toàn bộ lịch sử và ảnh sẽ tự động lưu giữ giữa hai người.</div>
        <button type="button" class="btn btn-sm btn-primary" data-cd-open-auth="1">🔑 Đăng nhập ngay</button>
      </div>`;
    return;
  }

  const onlineList = (ctx?.getOnlineUsers?.() || []).filter(u => u.uid !== me.uid);
  const onlineMap = ctx.getOnlineByUidMap();

  // Messenger-style "Active Now" horizontal avatar strip
  if (onlineList.length) {
    stripEl.style.display = 'flex';
    stripEl.innerHTML = onlineList.slice(0, 12).map(u => {
      const tier = getCompetitiveTier(u.totalPoints, u.solvedCount);
      const shortName = String(u.displayName || u.username).split(/\s+/).slice(-1)[0];
      return `
        <button
          type="button"
          class="cd-active-chip"
          data-cd-dm-uid="${esc(u.uid)}"
          data-cd-dm-username="${esc(u.username)}"
          data-cd-dm-name="${esc(u.displayName || u.username)}"
          data-cd-dm-color="${esc(u.avatarColor || '#2563eb')}"
          data-cd-dm-pts="${Number(u.totalPoints || 0)}"
          data-cd-dm-solved="${Number(u.solvedCount || 0)}"
          title="Nhắn riêng với ${esc(u.displayName || u.username)}"
        >
          ${renderCostumedAvatarSvg({
            username: u.username,
            avatarColor: u.avatarColor,
            tier,
            size: 36,
            showRankFrame: false,
            isOnline: true,
          })}
          <span>${esc(shortName)}</span>
        </button>`;
    }).join('');
  } else {
    stripEl.style.display = 'none';
    stripEl.innerHTML = '';
  }

  const q = ui.dmSearch.trim().toLowerCase();
  if (q) {
    // Search across online users + saved threads + leaderboard directory
    const candidates = new Map();
    for (const u of onlineList) {
      candidates.set(u.uid, { ...u, isOnline: true });
    }
    for (const t of ui.dmInbox) {
      if (!candidates.has(t.partnerUid)) {
        candidates.set(t.partnerUid, {
          uid: t.partnerUid,
          username: t.partnerUsername,
          displayName: t.partnerDisplayName,
          avatarColor: t.partnerAvatarColor,
          totalPoints: t.partnerTotalPoints,
          solvedCount: t.partnerSolvedCount,
          isOnline: onlineMap.has(t.partnerUid),
        });
      }
    }
    const dirSource = ui.directoryUsers.length ? ui.directoryUsers : (ctx?.getLeaderboard?.() || []);
    for (const u of dirSource) {
      if (u.uid && u.uid !== me.uid && !candidates.has(u.uid)) {
        candidates.set(u.uid, { ...u, isOnline: onlineMap.has(u.uid) });
      }
    }

    const matches = Array.from(candidates.values()).filter(u =>
      String(u.displayName || '').toLowerCase().includes(q) ||
      String(u.username || '').toLowerCase().includes(q)
    ).slice(0, 15);

    if (!matches.length) {
      threadsEl.innerHTML = `<div class="od-empty">Không tìm thấy tài khoản nào khớp "${esc(ui.dmSearch)}".</div>`;
      return;
    }

    threadsEl.innerHTML = `
      <div class="cd-dm-section-lbl">Kết quả tìm kiếm (${matches.length})</div>
      ${matches.map(u => {
        const tier = getCompetitiveTier(u.totalPoints, u.solvedCount);
        const live = onlineMap.get(u.uid);
        return `
          <button
            type="button"
            class="cd-dm-thread-row"
            data-cd-dm-uid="${esc(u.uid)}"
            data-cd-dm-username="${esc(u.username)}"
            data-cd-dm-name="${esc(u.displayName || u.username)}"
            data-cd-dm-color="${esc(u.avatarColor || '#2563eb')}"
            data-cd-dm-pts="${Number(u.totalPoints || 0)}"
            data-cd-dm-solved="${Number(u.solvedCount || 0)}"
          >
            ${renderCostumedAvatarSvg({
              username: u.username,
              avatarColor: u.avatarColor,
              tier,
              size: 38,
              showRankFrame: true,
              isOnline: Boolean(live),
            })}
            <div class="cd-dm-thread-body">
              <div class="cd-dm-thread-top">
                <strong class="cd-dm-thread-name">${esc(u.displayName || u.username)}</strong>
                <span class="cd-dm-thread-time">${live ? '● Online' : '@' + esc(u.username)}</span>
              </div>
              <div class="cd-dm-thread-prev">${live ? esc(formatPresenceActionText(live)) : 'Bấm để bắt đầu trò chuyện 1-1'}</div>
            </div>
          </button>`;
      }).join('')}`;
    return;
  }

  if (ui.dmInboxError) {
    threadsEl.innerHTML = `<div class="od-empty">⚠ ${esc(ui.dmInboxError)}</div>`;
    return;
  }

  if (!ui.dmInbox.length) {
    threadsEl.innerHTML = `
      <div class="od-empty" style="padding:24px 14px;">
        <div style="font-size:26px;margin-bottom:6px;">✨</div>
        <div style="font-weight:700;color:var(--text-strong);margin-bottom:4px;">Chưa có cuộc trò chuyện riêng nào</div>
        <div>Chọn một bạn đang online ở trên hoặc nhập tên vào ô tìm kiếm để nhắn tin 1-1!</div>
      </div>`;
    return;
  }

  threadsEl.innerHTML = `
    <div class="cd-dm-section-lbl">Hội thoại đã lưu (${ui.dmInbox.length})</div>
    ${ui.dmInbox.map(t => {
      const live = onlineMap.get(t.partnerUid);
      const tier = getCompetitiveTier(live?.totalPoints ?? t.partnerTotalPoints, live?.solvedCount ?? t.partnerSolvedCount);
      const prefix = t.lastSenderUid === me.uid ? 'Bạn: ' : '';
      return `
        <button
          type="button"
          class="cd-dm-thread-row${t.unread ? ' is-unread' : ''}"
          data-cd-dm-uid="${esc(t.partnerUid)}"
          data-cd-dm-username="${esc(t.partnerUsername)}"
          data-cd-dm-name="${esc(t.partnerDisplayName)}"
          data-cd-dm-color="${esc(live?.avatarColor || t.partnerAvatarColor)}"
          data-cd-dm-pts="${Number(live?.totalPoints ?? t.partnerTotalPoints ?? 0)}"
          data-cd-dm-solved="${Number(live?.solvedCount ?? t.partnerSolvedCount ?? 0)}"
        >
          ${renderCostumedAvatarSvg({
            username: t.partnerUsername,
            avatarColor: live?.avatarColor || t.partnerAvatarColor,
            tier,
            size: 38,
            showRankFrame: true,
            isOnline: Boolean(live),
          })}
          <div class="cd-dm-thread-body">
            <div class="cd-dm-thread-top">
              <strong class="cd-dm-thread-name">${esc(t.partnerDisplayName)}</strong>
              <span class="cd-dm-thread-time">${esc(formatRelativeTime(t.lastTs))}</span>
            </div>
            <div class="cd-dm-thread-prev-line">
              <span class="cd-dm-thread-prev">${esc(prefix + (t.lastText || 'Tin nhắn mới'))}</span>
              ${t.unread ? '<span class="cd-unread-dot" aria-label="Chưa đọc"></span>' : ''}
            </div>
          </div>
        </button>`;
    }).join('')}`;
}

function renderActiveRoomHeader() {
  const hdr = getEl('cdRoomHdr');
  if (!hdr) return;

  if (ui.tab === 'world') {
    const onlineCnt = (ctx?.getOnlineUsers?.() || []).length;
    hdr.innerHTML = `
      <div class="cd-room-world-bar">
        <div class="cd-room-world-main">
          <span class="cd-world-globe">🌍</span>
          <div>
            <strong>Kênh Chat Thế Giới VIP</strong>
            <div class="cd-room-sub">${onlineCnt} online · Banner VIP · Ctrl+V ảnh</div>
          </div>
        </div>
        <button type="button" class="btn btn-sm cd-room-cos-btn" data-cd-open-titles="1" title="Chọn Danh hiệu &amp; Banner hiển thị khi chat">👑 Danh hiệu</button>
      </div>`;
    hdr.querySelector('[data-cd-open-titles]')?.addEventListener('click', () => ctx?.openArmory?.('titles'));
    return;
  }

  if (ui.tab === 'dm' && ui.activeDmPartner) {
    const p = ui.activeDmPartner;
    const live = ctx.getOnlineByUidMap().get(p.uid);
    const tier = getCompetitiveTier(live?.totalPoints ?? p.totalPoints, live?.solvedCount ?? p.solvedCount);
    const pBanner = resolveUserBanner({ ...p, avatarColor: live?.avatarColor || p.avatarColor }, tier);
    const subText = live ? formatPresenceActionText(live) : 'Ngoại tuyến · Tin nhắn vẫn được lưu';
    hdr.innerHTML = `
      <div class="cd-room-dm-bar vip-dm-banner ${pBanner.cls}" style="${buildBannerStyleAttr(pBanner)}--dm-bn-grad:${pBanner.grad};--dm-bn-bd:${pBanner.border};">
        <button type="button" class="cd-back-btn" id="cdBtnDmBack" title="Quay lại danh sách tin nhắn">←</button>
        <a href="#/profile/${encodeURIComponent(p.username)}" class="cd-room-dm-ident" title="Xem hồ sơ">
          ${renderCostumedAvatarSvg({
            username: p.username,
            avatarColor: live?.avatarColor || p.avatarColor,
            tier,
            size: 32,
            showRankFrame: true,
            isOnline: Boolean(live),
          })}
          <div style="min-width:0;">
            <div class="cd-room-dm-name" style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span>${esc(p.displayName)}</span>
              ${renderVipTitlePillHtml({ ...p, avatarColor: live?.avatarColor || p.avatarColor }, tier, { compact: true })}
            </div>
            <div class="cd-room-sub${live ? ' is-online' : ''}">${live ? '● ' : ''}${esc(subText)}</div>
          </div>
        </a>
        <a href="#/profile/${encodeURIComponent(p.username)}" class="cd-icon-btn" title="Xem hồ sơ @${esc(p.username)}">👤</a>
      </div>`;
  }
}

function renderLoadOlderButton() {
  const wrap = getEl('cdLoadOlderWrap');
  const btn = getEl('cdBtnLoadOlder');
  if (!wrap || !btn) return;
  const hasMore = ui.tab === 'world' ? ui.worldHasMore : ui.dmHasMore;
  const loading = ui.tab === 'world' ? ui.worldLoadingOlder : ui.dmLoadingOlder;
  const count = getActiveMessages().length;
  wrap.style.display = (hasMore && count >= CHAT_PAGE_SIZE) ? 'flex' : 'none';
  btn.disabled = loading;
  btn.textContent = loading ? 'Đang tải...' : '↑ Tải tin nhắn cũ hơn';
}

function renderAttachmentCardHtml(msg) {
  if (!msg.attachType || !msg.attachJson) return '';
  let data = {};
  try { data = JSON.parse(msg.attachJson); } catch (_) { return ''; }

  if (msg.attachType === 'problem' && data.code) {
    return `
      <a href="#/problem/${encodeURIComponent(data.code)}" class="cd-att-card is-problem">
        <span class="cd-att-card-ic">🧩</span>
        <span class="cd-att-card-body">
          <strong class="mono">${esc(data.displayCode || data.code)}</strong>
          <span>${esc(data.name || 'Mở đề bài HSG·OJ')}</span>
        </span>
        <span class="cd-att-card-go">Mở →</span>
      </a>`;
  }

  if (msg.attachType === 'map') {
    const solved = Number(data.totalSolved || 0);
    const total = Number(data.totalProblems || 0);
    const pct = total > 0 ? Math.round((solved / total) * 100) : 0;
    return `
      <a href="#/map" class="cd-att-card is-map">
        <span class="cd-att-card-ic">🗺️</span>
        <span class="cd-att-card-body">
          <strong>Bản đồ Kỹ năng HSG·OJ</strong>
          <span>${solved}/${total} AC (${pct}%) · ${Number(data.masteredTopics || 0)}/${Number(data.readyTopics || 16)} chuyên đề</span>
        </span>
        <span class="cd-att-card-go">Xem →</span>
      </a>`;
  }

  if (msg.attachType === 'code' && data.code) {
    return `
      <div class="cd-att-code-card">
        <div class="cd-att-code-hdr">
          <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">💻 ${esc(data.title || 'Code C++17')}</span>
          <span style="display:inline-flex;gap:4px;flex-shrink:0;">
            ${data.probCode ? `<a href="#/problem/${encodeURIComponent(data.probCode)}" class="cd-att-copy-btn" style="text-decoration:none;">Mở bài</a>` : ''}
            <button type="button" class="cd-att-copy-btn" data-cd-copy-code="${esc(msg.id)}">📋 Copy</button>
          </span>
        </div>
        <pre class="cd-att-code-pre"><code>${esc(data.code)}</code></pre>
      </div>`;
  }
  return '';
}

function renderActiveChatMessages(autoScroll = false) {
  const listEl = getEl('cdMessagesList');
  if (!listEl) return;

  renderLoadOlderButton();

  const errMsg = ui.tab === 'world' ? ui.worldError : ui.dmError;
  if (errMsg) {
    listEl.innerHTML = `<div class="od-empty">⚠ ${esc(errMsg)}</div>`;
    return;
  }

  const msgs = getActiveMessages();
  if (!msgs.length) {
    listEl.innerHTML = `
      <div class="cd-chat-empty">
        <div class="cd-chat-empty-ic">${ui.tab === 'world' ? '🌍' : '👋'}</div>
        <strong>${ui.tab === 'world' ? 'Chào mừng đến Kênh Thế Giới!' : `Bắt đầu trò chuyện với ${esc(ui.activeDmPartner?.displayName || '')}`}</strong>
        <p>Gõ tin nhắn, bấm 📷 chọn ảnh hoặc nhấn <kbd>Ctrl+V</kbd> để dán ảnh ngay như Messenger &amp; Zalo.</p>
      </div>`;
    return;
  }

  const me = ctx?.getUser?.();
  const myUid = me?.uid || '';
  const isAdm = Boolean(ctx?.isAdmin?.());
  const { scope } = getActiveMediaScope();
  const onlineMap = ctx.getOnlineByUidMap();

  const htmlParts = [];
  let prevDateStr = '';
  let prevSenderUid = '';
  let prevTs = 0;

  for (let i = 0; i < msgs.length; i++) {
    const m = msgs[i];
    const dateStr = formatDateDivider(m.ts);
    if (dateStr !== prevDateStr) {
      htmlParts.push(`<div class="cd-date-divider"><span>${esc(dateStr)}</span></div>`);
      prevDateStr = dateStr;
      prevSenderUid = '';
    }

    const isMine = Boolean(myUid && m.uid === myUid);
    const isGrouped = m.uid === prevSenderUid && (Number(m.ts || 0) - prevTs) < 3 * 60 * 1000;
    prevSenderUid = m.uid;
    prevTs = Number(m.ts || 0);

    const tier = getCompetitiveTier(m.totalPoints, m.solvedCount);
    const mediaList = extractMsgMediaList(m);
    const mediaGridCls = mediaList.length === 1 ? 'n1' : (mediaList.length === 2 ? 'n2' : 'nmulti');

    const mediaHtml = mediaList.length ? `
      <div class="cd-msg-media-grid ${mediaGridCls}">
        ${mediaList.map((med, idx) => {
          const ratio = med.w && med.h ? `${med.w} / ${med.h}` : '4 / 3';
          if (med.url && med.url.startsWith('https://res.cloudinary.com/')) {
            const thumb = toCloudinaryThumbUrl(med.url, mediaList.length === 1 ? 640 : 380);
            return `
              <button type="button" class="cd-msg-img-btn" data-cd-img-msg="${esc(m.id)}" data-cd-img-idx="${idx}" title="Bấm để phóng to ảnh">
                <img src="${esc(thumb)}" class="cd-msg-img loaded" alt="Ảnh chat" loading="lazy" />
              </button>`;
          }
          const cached = getCachedChatMediaSync(scope, med.id);
          if (cached?.dataUrl) {
            return `
              <button type="button" class="cd-msg-img-btn" data-cd-img-msg="${esc(m.id)}" data-cd-img-idx="${idx}" title="Bấm để phóng to ảnh">
                <img src="${cached.dataUrl}" class="cd-msg-img loaded" alt="Ảnh chat" loading="lazy" />
              </button>`;
          }
          return `
            <button
              type="button"
              class="cd-msg-img-btn is-loading"
              style="aspect-ratio:${ratio};"
              data-cd-img-msg="${esc(m.id)}"
              data-cd-img-idx="${idx}"
              data-cd-lazy-media="${esc(med.id)}"
              title="Đang tải ảnh..."
            >
              <span class="cd-img-skel">📷</span>
            </button>`;
        }).join('')}
      </div>` : '';

    const replyHtml = m.replyTo ? `
      <div class="cd-msg-quote">
        <strong>↩ ${esc(m.replyTo.displayName)}</strong>
        <span>${esc(m.replyTo.preview)}</span>
      </div>` : '';

    const attachHtml = renderAttachmentCardHtml(m);

    // Reactions summary chips
    const reactionChips = [];
    if (m.reactions && typeof m.reactions === 'object') {
      for (const rdef of REACTION_DEFS) {
        const uidsMap = m.reactions[rdef.key];
        if (!uidsMap || typeof uidsMap !== 'object') continue;
        const cnt = Object.keys(uidsMap).length;
        if (cnt > 0) {
          const mineReacted = Boolean(myUid && uidsMap[myUid]);
          reactionChips.push(`
            <button
              type="button"
              class="cd-react-pill${mineReacted ? ' mine' : ''}"
              data-cd-react-msg="${esc(m.id)}"
              data-cd-react-key="${rdef.key}"
              title="${rdef.label}"
            >${rdef.emoji}<span>${cnt}</span></button>`);
        }
      }
    }

    const isAdmSender = m.role === 'admin';
    const senderTitle = resolveUserTitle(m, tier, { isAdmin: isAdmSender });
    const senderBanner = resolveUserBanner(m, tier, { isAdmin: isAdmSender });
    const canDelete = isMine || (ui.tab === 'world' && isAdm);
    const canDmSender = ui.tab === 'world' && !isMine && Boolean(myUid);

    const avHtml = (!isMine && !isGrouped) ? `
      <div class="cd-msg-av">
        ${canDmSender
          ? `<button type="button" class="cd-av-dm-btn"
               data-cd-msg-dm-uid="${esc(m.uid)}"
               data-cd-msg-dm-username="${esc(m.username)}"
               data-cd-msg-dm-name="${esc(m.displayName)}"
               data-cd-msg-dm-color="${esc(m.avatarColor || '#2563eb')}"
               data-cd-msg-dm-pts="${Number(m.totalPoints || 0)}"
               data-cd-msg-dm-solved="${Number(m.solvedCount || 0)}"
               title="Nhắn tin riêng với ${esc(m.displayName)}"
             >${renderCostumedAvatarSvg({
               username: m.username,
               avatarColor: m.avatarColor,
               tier,
               size: 32,
               showRankFrame: true,
               isOnline: onlineMap.has(m.uid),
             })}</button>`
          : renderCostumedAvatarSvg({
              username: m.username,
              avatarColor: m.avatarColor,
              tier,
              size: 32,
              showRankFrame: true,
              isOnline: onlineMap.has(m.uid),
            })}
      </div>` : (!isMine ? '<div class="cd-msg-av-spacer"></div>' : '');

    const senderHeadHtml = !isGrouped ? `
      <div class="cd-msg-sender cd-vip-nameplate ${senderBanner.cls}${isMine ? ' is-mine-plate' : ''}" style="--np-grad:${senderBanner.grad};--np-bd:${senderBanner.border};--np-glow:${senderBanner.glow};">
        <span class="cd-np-banner-bar" aria-hidden="true">${senderBanner.icon}</span>
        ${!isMine ? `<a href="#/profile/${encodeURIComponent(m.username)}" class="cd-msg-sender-name">${esc(m.displayName || m.username)}</a>` : `<span class="cd-msg-sender-name is-me-lbl">${esc(m.displayName || m.username)}</span>`}
        ${isAdmSender ? '<span class="cd-admin-tag">👑 GV</span>' : ''}
        ${renderVipTitlePillHtml(senderTitle, tier, { compact: true, isAdmin: isAdmSender })}
        ${renderRankCrestSvg(tier, 14, 'od-mini-crest')}
        ${canDmSender ? `
          <button type="button" class="cd-sender-dm-link"
            data-cd-msg-dm-uid="${esc(m.uid)}"
            data-cd-msg-dm-username="${esc(m.username)}"
            data-cd-msg-dm-name="${esc(m.displayName)}"
            data-cd-msg-dm-color="${esc(m.avatarColor || '#2563eb')}"
            data-cd-msg-dm-pts="${Number(m.totalPoints || 0)}"
            data-cd-msg-dm-solved="${Number(m.solvedCount || 0)}"
            title="Nhắn riêng 1-1"
          >💬</button>` : ''}
      </div>` : '';

    const hasText = Boolean(m.text);

    htmlParts.push(`
      <div class="cd-msg-row${isMine ? ' mine' : ' other'}${isGrouped ? ' grouped' : ''}" data-cd-msg-id="${esc(m.id)}">
        ${avHtml}
        <div class="cd-msg-col">
          ${senderHeadHtml}
          <div class="cd-bubble-line">
            <div class="cd-bubble${!hasText && mediaList.length && !attachHtml && !replyHtml ? ' media-only' : ''}">
              ${replyHtml}
              ${hasText ? `<div class="cd-msg-text">${formatMessageTextHtml(m.text)}</div>` : ''}
              ${mediaHtml}
              ${attachHtml}
              <div class="cd-msg-time">${formatChatTime(m.ts)}</div>
            </div>
            ${myUid ? `
              <div class="cd-msg-actions">
                <div class="cd-quick-reacts">
                  ${REACTION_DEFS.map(r => `
                    <button type="button" class="cd-act-ic" data-cd-react-msg="${esc(m.id)}" data-cd-react-key="${r.key}" title="${r.label}">${r.emoji}</button>`).join('')}
                </div>
                <button type="button" class="cd-act-ic" data-cd-reply-msg="${esc(m.id)}" title="Trả lời">↩</button>
                ${canDelete ? `<button type="button" class="cd-act-ic is-del" data-cd-del-msg="${esc(m.id)}" title="Thu hồi tin nhắn">🗑</button>` : ''}
              </div>` : ''}
          </div>
          ${reactionChips.length ? `<div class="cd-react-row">${reactionChips.join('')}</div>` : ''}
        </div>
      </div>`);
  }

  listEl.innerHTML = htmlParts.join('');
  hydrateLazyMediaInDom();

  if (autoScroll) {
    scrollMessagesToBottom(false);
    ui.hasUnseenBelow = false;
    const nb = getEl('cdBtnNewBelow');
    if (nb) nb.style.display = 'none';
  }
}

function hydrateLazyMediaInDom() {
  const listEl = getEl('cdMessagesList');
  if (!listEl) return;
  const { scope, dmRoomId } = getActiveMediaScope();
  const placeholders = listEl.querySelectorAll('[data-cd-lazy-media]');
  placeholders.forEach(btn => {
    const mediaId = btn.dataset.cdLazyMedia;
    if (!mediaId) return;
    fetchChatMedia(scope, mediaId, dmRoomId).then((entry) => {
      if (!btn.isConnected) return;
      btn.removeAttribute('data-cd-lazy-media');
      btn.classList.remove('is-loading');
      btn.style.aspectRatio = '';
      if (entry?.dataUrl) {
        btn.title = 'Bấm để phóng to ảnh';
        btn.innerHTML = `<img src="${entry.dataUrl}" class="cd-msg-img loaded" alt="Ảnh chat" />`;
        if (isNearBottom(getEl('cdMessagesWrap'))) scrollMessagesToBottom(false);
      } else {
        btn.innerHTML = '<span class="cd-img-err">Ảnh không khả dụng</span>';
      }
    }).catch(() => {
      if (btn.isConnected) {
        btn.classList.remove('is-loading');
        btn.innerHTML = '<span class="cd-img-err">Lỗi tải ảnh</span>';
      }
    });
  });
}

// --------------------- Full-Screen Image Lightbox ---------------------
async function openMessageImageLightbox(msgId, startIdx = 0) {
  const msg = getActiveMessages().find(m => m.id === msgId);
  if (!msg) return;
  const mediaList = extractMsgMediaList(msg);
  if (!mediaList.length) return;
  const { scope, dmRoomId } = getActiveMediaScope();
  const resolved = await Promise.all(mediaList.map(async (m) => {
    if (m.url && m.url.startsWith('https://res.cloudinary.com/')) {
      return { dataUrl: toCloudinaryFullUrl(m.url) };
    }
    const entry = getCachedChatMediaSync(scope, m.id) || await fetchChatMedia(scope, m.id, dmRoomId).catch(() => null);
    return entry?.dataUrl ? { dataUrl: entry.dataUrl } : null;
  }));
  const valid = resolved.filter(Boolean);
  if (!valid.length) return;
  ui.lightboxImages = valid;
  ui.lightboxIdx = Math.min(valid.length - 1, Math.max(0, startIdx));
  ui.lightboxZoomed = false;
  ui.lightboxOpen = true;
  renderLightbox();
}

function renderLightbox() {
  if (!lightboxEl) return;
  lightboxEl.classList.toggle('open', ui.lightboxOpen);
  if (!ui.lightboxOpen) return;
  const cur = ui.lightboxImages[ui.lightboxIdx];
  const img = getEl('cdLbImg');
  const cnt = getEl('cdLbCounter');
  const prev = getEl('cdLbPrev');
  const next = getEl('cdLbNext');
  const zoomBtn = getEl('cdLbZoom');
  if (img && cur) {
    img.src = cur.dataUrl;
    img.classList.toggle('zoomed', ui.lightboxZoomed);
  }
  if (cnt) {
    cnt.textContent = ui.lightboxImages.length > 1
      ? `Ảnh ${ui.lightboxIdx + 1} / ${ui.lightboxImages.length}`
      : 'Xem ảnh';
  }
  if (prev) prev.style.display = ui.lightboxImages.length > 1 ? 'inline-flex' : 'none';
  if (next) next.style.display = ui.lightboxImages.length > 1 ? 'inline-flex' : 'none';
  if (zoomBtn) zoomBtn.textContent = ui.lightboxZoomed ? '🔎 Thu vừa' : '🔍 Phóng to';
}

function closeLightbox() {
  ui.lightboxOpen = false;
  ui.lightboxZoomed = false;
  renderLightbox();
}

// --------------------- Tab Navigation & Public Controls ---------------------
function switchHubTab(nextTab) {
  if (!['online', 'world', 'dm'].includes(nextTab)) return;
  if (ui.tab !== nextTab && ui.replyTo) {
    ui.replyTo = null;
    renderReplyBar();
  }
  ui.tab = nextTab;
  closeComposerPopovers();
  renderHubLayout();

  if (nextTab === 'online') {
    renderOnlineTab();
  } else if (nextTab === 'world') {
    ensureWorldChatSubscription();
    markWorldSeen();
    updatePillAndBadges();
    renderActiveRoomHeader();
    renderActiveChatMessages(true);
    renderPendingStrip();
    renderReplyBar();
    requestAnimationFrame(() => getEl('cdTextarea')?.focus());
  } else if (nextTab === 'dm') {
    if (ui.activeDmPartner) {
      const me = ctx?.getUser?.();
      if (me?.uid) markDmRoomRead(me.uid, ui.activeDmPartner.uid);
      renderActiveRoomHeader();
      renderActiveChatMessages(true);
      renderPendingStrip();
      renderReplyBar();
      requestAnimationFrame(() => getEl('cdTextarea')?.focus());
    } else {
      ensureDirectoryLoaded();
      renderDmInbox();
    }
  }
}

export function initChatDock(appCtx) {
  ctx = appCtx;
  mountShell();
  syncChatDockVisibility();
  renderHubLayout();
  renderOnlineTab();
  // Lightweight 1-message watcher so World Chat unread dot stays live with near-zero traffic
  setTimeout(() => ensureWorldPeekSubscription(), 1500);
}

export function syncChatDockVisibility() {
  if (!dockEl) return;
  const hidden = Boolean(ctx?.isHidden?.());
  dockEl.style.display = hidden ? 'none' : 'flex';
  if (hidden && ui.open) {
    ui.open = false;
    closeLightbox();
    renderHubLayout();
  }
}

export function notifyChatDockPresenceChanged() {
  updatePillAndBadges();
  if (!ui.open) return;
  if (ui.tab === 'online') {
    renderOnlineTab();
    const hdrTitle = getEl('cdHdrTitle');
    if (hdrTitle) hdrTitle.textContent = `Trực tuyến (${(ctx?.getOnlineUsers?.() || []).length})`;
  } else if (ui.tab === 'dm' && !ui.activeDmPartner) {
    renderDmInbox();
  } else if (ui.tab === 'dm' && ui.activeDmPartner) {
    renderActiveRoomHeader();
  } else if (ui.tab === 'world') {
    renderActiveRoomHeader();
  }
}

export function notifyChatDockAuthChanged() {
  syncDmInboxSubscription();
  renderHubLayout();
  if (ui.open) {
    if (ui.tab === 'online') renderOnlineTab();
    else if (ui.tab === 'dm' && !ui.activeDmPartner) renderDmInbox();
    else if (isInActiveChatRoom()) renderActiveChatMessages(false);
  }
}

export function notifyChatDockRouteChanged() {
  renderQuickStrip();
}

export function openChatDockPanel(tab = null) {
  if (ctx?.isHidden?.()) return;
  ui.open = true;
  if (tab && ['online', 'world', 'dm'].includes(tab)) {
    switchHubTab(tab);
  } else {
    switchHubTab(ui.tab);
  }
}

export function openDirectChatWithUser(targetUser) {
  if (ctx?.isHidden?.()) return;
  if (!targetUser || !targetUser.uid) {
    ctx?.showToast?.('Không tìm thấy mã tài khoản của thí sinh này.', 'info', 2000);
    return;
  }
  openDmByUid(targetUser.uid, targetUser);
}

export function closeChatDockPanel() {
  if (ui.lightboxOpen) {
    closeLightbox();
    return;
  }
  if (ui.emojiOpen || ui.attachMenuOpen || ui.codeModalOpen) {
    closeComposerPopovers();
    return;
  }
  ui.open = false;
  renderHubLayout();
}

export function isChatDockOpen() {
  return ui.open || ui.lightboxOpen;
}
