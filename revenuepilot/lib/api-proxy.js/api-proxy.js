import { checkBotId } from 'botid/server';

const API_BASE = (process.env.REVENUEPILOT_API_URL || process.env.VITE_API_URL || '').replace(/\/+$/, '');
const ALLOWED_METHODS = new Set(['GET', 'POST', 'PATCH', 'DELETE']);
const GUARDED_METHODS = new Set(['POST', 'PATCH', 'DELETE']);

export async function proxyFastApi(req, res, upstreamPath) {
  const method = (req.method || 'GET').toUpperCase();
  if (!ALLOWED_METHODS.has(method)) {
    res.setHeader('Allow', 'GET, POST, PATCH, DELETE');
    return res.status(405).json({ detail: 'Method not allowed' });
  }
  if (GUARDED_METHODS.has(method)) {
    try {
      const { isBot } = await checkBotId();
      if (isBot) return res.status(403).json({ detail: 'Request blocked by BotID' });
    } catch (error) {
      console.error('BotID verification failed:', error);
      return res.status(503).json({ detail: 'Bot verification unavailable. Please retry.' });
    }
  }
  if (!API_BASE) {
    return res.status(500).json({ detail: 'Missing upstream API URL. Set VITE_API_URL in Vercel project settings.' });
  }
  try {
    const incoming = new URL(req.url || '/', 'https://revenuepilot.invalid');
    const headers = { accept: req.headers.accept || 'application/json' };
    if (req.headers['content-type']) headers['content-type'] = req.headers['content-type'];
    const options = { method, headers };
    if (method !== 'GET' && req.body !== undefined) {
      options.body = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    }
    const upstream = await fetch(API_BASE + upstreamPath + incoming.search, options);
    const contentType = upstream.headers.get('content-type');
    if (contentType) res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-store');
    const payload = await upstream.text();
    return res.status(upstream.status).send(payload);
  } catch (error) {
    console.error('RevenuePilot API proxy error:', error);
    return res.status(502).json({ detail: 'Could not reach the RevenuePilot API.' });
  }
}
