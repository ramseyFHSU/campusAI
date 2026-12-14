import { apiBase } from '../api/axios';

/**
 * Turn a stored media path into a URL the browser can load.
 * Uploads are stored as "/uploads/<file>" and served by the API; older
 * records may hold a full http(s) URL. Anything else is ignored.
 */
export function mediaUrl(path) {
  if (typeof path !== 'string' || !path) return '';
  if (path.startsWith('/uploads/')) return `${apiBase}${path}`;
  if (/^https?:\/\//i.test(path)) return path;
  return '';
}

/** Only http(s) links may be rendered as clickable hrefs. */
export function safeExternalUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : '';
}
