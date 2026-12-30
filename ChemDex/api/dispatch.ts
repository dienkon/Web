import arena from '../server/routes/arena';
import route0 from '../server/routes/feedback';
import route1 from '../server/routes/generate-questions';
import route2 from '../server/routes/health';
import route3 from '../server/routes/chemistry/search';
import route4 from '../server/routes/chemistry/structure';
import route5 from '../server/routes/experiment/ai-query';
import route6 from '../server/routes/experiment/mix';
import route7 from '../server/routes/gemini/chain';
import route8 from '../server/routes/gemini/chat';
import route9 from '../server/routes/gemini/community';
import route10 from '../server/routes/gemini/generate';
import route11 from '../server/routes/gemini/verify';
import videoQuiz from '../server/routes/gemini/video-quiz';
import reportReview from '../server/routes/experiment/report-review';

const handlers: Record<string, any> = {
  '/api/arena/room': arena,
  '/api/feedback': route0,
  '/api/report-bug': route0,
  '/api/generate-questions': route1,
  '/api/health': route2,
  '/api/chemistry/search': route3,
  '/api/chemistry/structure': route4,
  '/api/experiment/ai-query': route5,
  '/api/experiment/mix': route6,
  '/api/experiment/report-review': reportReview,
  '/api/gemini/chain': route7,
  '/api/gemini/chat': route8,
  '/api/gemini/community': route9,
  '/api/gemini/generate': route10,
  '/api/gemini/verify': route11,
  '/api/gemini/video-quiz': videoQuiz,
};

const requestWindows = new Map<string, { count: number; until: number }>();

function resolveApiRoute(req: any): string {
  const pathname = new URL(req.url || '/', 'https://chemdex.invalid').pathname.replace(/\/+$/, '');
  if (handlers[pathname]) return pathname;

  const rawQueryRoute = req.query?.__route;
  let routeSuffix = '';
  if (Array.isArray(rawQueryRoute)) {
    routeSuffix = rawQueryRoute.map((seg) => String(seg ?? '').trim()).filter(Boolean).join('/');
  } else if (typeof rawQueryRoute === 'string' && rawQueryRoute.trim()) {
    try {
      routeSuffix = decodeURIComponent(rawQueryRoute);
    } catch {
      routeSuffix = rawQueryRoute;
    }
  }
  const rewritten = routeSuffix ? `/api/${routeSuffix.replace(/^\/+|\/+$/g, '')}` : '';
  if (rewritten && handlers[rewritten]) return rewritten;

  const urlQueryRoute = new URL(req.url || '/', 'https://chemdex.invalid').searchParams.get('__route');
  if (urlQueryRoute) {
    const fromUrl = `/api/${urlQueryRoute.replace(/^\/+|\/+$/g, '')}`;
    if (handlers[fromUrl]) return fromUrl;
  }

  return rewritten || pathname;
}

function isAllowedOrigin(req: any): boolean {
  const origin = req.headers?.origin;
  if (!origin) return true;
  try {
    const originHost = new URL(String(origin)).host.toLowerCase();
    const allowedHosts = new Set<string>();
    const pushHosts = (raw: unknown) => {
      if (!raw) return;
      for (const part of String(raw).split(',')) {
        const trimmed = part.trim().toLowerCase();
        if (trimmed) allowedHosts.add(trimmed);
      }
    };
    pushHosts(req.headers?.host);
    pushHosts(req.headers?.['x-forwarded-host']);
    pushHosts(process.env.VERCEL_URL);
    if (allowedHosts.size === 0) return true;
    if (allowedHosts.has(originHost)) return true;
    // Allow local dev & capacitor/desktop shells when talking to localhost
    if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(originHost)) return true;
    return false;
  } catch {
    return false;
  }
}

export default async function handler(req: any, res: any) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Vary', 'Origin');

  if (req.method === 'OPTIONS') {
    if (req.headers?.origin && isAllowedOrigin(req)) {
      res.setHeader('Access-Control-Allow-Origin', req.headers.origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-User-Api-Key, X-Gemini-Model');
    }
    return res.status(204).end();
  }

  const route = resolveApiRoute(req);
  const selected = handlers[route];
  if (!selected) {
    return res.status(404).json({ error: 'API không tồn tại.', route });
  }

  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ error: 'Nguồn yêu cầu không hợp lệ.' });
  }

  if (route !== '/api/health') {
    const address = String(req.headers?.['x-forwarded-for'] ?? 'local').split(',')[0].trim();
    const now = Date.now();
    const window = requestWindows.get(address);
    if (window && window.until > now && window.count >= (route === '/api/arena/room' ? 600 : 60)) {
      res.setHeader('Retry-After', '60');
      return res.status(429).json({ error: 'Đã đạt giới hạn yêu cầu. Vui lòng thử lại sau.' });
    }
    if (window && window.until > now) window.count++;
    else requestWindows.set(address, { count: 1, until: now + 60000 });
    if (requestWindows.size > 1000) {
      for (const [key, value] of requestWindows) {
        if (value.until < now) requestWindows.delete(key);
      }
    }
  }

  let body = req.body;
  try {
    if (typeof body === 'string') {
      body = body.trim() ? JSON.parse(body) : {};
    }
    const supportsPhoto = route === '/api/gemini/verify' || route === '/api/gemini/community';
    const size = body ? JSON.stringify(body).length : 0;
    const imageSize = supportsPhoto && typeof body?.image === 'string' ? body.image.length : 0;
    if (imageSize > 3000000 || size - imageSize > 48000) {
      return res.status(413).json({ error: 'Yêu cầu vượt quá giới hạn.' });
    }
  } catch {
    return res.status(400).json({ error: 'JSON không hợp lệ.' });
  }
  req.body = body;

  try {
    return await selected(req, res);
  } catch (err: any) {
    console.error(`[api/dispatch] Route ${route} failed:`, err?.message || err);
    return res.status(500).json({ error: 'Không thể xử lý yêu cầu lúc này.' });
  }
}
