import { proxyFastApi } from '../lib/api-proxy.js';

export default function handler(req, res) {
  const pathname = new URL(req.url || '/', 'https://revenuepilot.invalid').pathname;
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length !== 2 && segments.length !== 3) {
    return res.status(404).json({ detail: 'Not found' });
  }
  const id = segments[2];
  if (id && Number.isNaN(Number(id))) return res.status(404).json({ detail: 'Not found' });
  const resource = segments[1];
  const target = id ? '/api/' + resource + '/' + id : '/api/' + resource;
  return proxyFastApi(req, res, target);
}
