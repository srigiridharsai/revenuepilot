import { proxyFastApi } from '../lib/api-proxy.js';

export default function handler(req, res) {
  const pathname = new URL(req.url || '/', 'https://revenuepilot.invalid').pathname;
  const parts = pathname.split('/').filter(Boolean);
  if (parts[0] !== 'api') return res.status(404).json({ detail: 'Not found' });
  const resource = parts[1];
  if (!['leads', 'tasks'].includes(resource)) return res.status(404).json({ detail: 'Not found' });
  if (parts.length !== 2 && parts.length !== 3) return res.status(404).json({ detail: 'Not found' });
  const id = parts[2];
  if (id && !Number.isSafeInteger(Number(id))) return res.status(404).json({ detail: 'Not found' });
  const target = id ? '/api/' + resource + '/' + id : '/api/' + resource;
  return proxyFastApi(req, res, target);
}
