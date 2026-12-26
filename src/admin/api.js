/** Calls to the admin API, and shrinking pictures before they are sent. */

export class ApiError extends Error {
  constructor(status, data) {
    super(data.error || 'Something went wrong. Try again.');
    this.status = status;
    this.data = data;
  }
}

async function call(action, { method = 'GET', params = {}, json, body } = {}) {
  const query = new URLSearchParams({ action, ...params });
  let res;
  try {
    res = await fetch(`/api/admin/?${query}`, {
      method,
      headers: { 'X-Admin': '1', 'Content-Type': json ? 'application/json' : 'application/octet-stream' },
      body: json ? JSON.stringify(json) : body,
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError(0, { error: 'No connection. Check your internet, then try again.' });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

export const login = (email, password) => call('login', { method: 'POST', json: { email, password } });
export const logout = () => call('logout', { method: 'POST' });
export const loadContent = () => call('content');
export const loadHistory = () => call('history');
export const loadVersion = (id) => call('version', { params: { id } });
export const publish = (change) => call('publish', { method: 'POST', json: change });

const MAX_BYTES = 4_000_000;
const MAX_EDGE = 2400;
const SENDABLE = new Set(['image/jpeg', 'image/png', 'image/webp']);

async function decode(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } catch {
    throw new ApiError(0, { error: 'This file could not be opened as a picture. Use a JPG or PNG.' });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Photos over the server's limit are scaled down here. SVG logos are drawn to PNG, so no SVG ever reaches the server. */
async function shrink(file, isPhoto) {
  if (SENDABLE.has(file.type) && file.size <= MAX_BYTES) return file;
  const img = await decode(file);
  const [w, h] = [img.naturalWidth || 1200, img.naturalHeight || 1200];
  const isVector = file.type === 'image/svg+xml';
  const edge = isPhoto ? MAX_EDGE : 1600;
  const scale = isVector ? edge / Math.max(w, h) : Math.min(1, edge / Math.max(w, h));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(w * scale), height: Math.round(h * scale) });
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => { canvas.toBlob(resolve, isPhoto ? 'image/jpeg' : 'image/png', 0.9); });
  if (!blob || blob.size > MAX_BYTES) throw new ApiError(0, { error: 'This picture is too large. Save a smaller copy and try again.' });
  return blob;
}

export async function uploadImage(file, kind) {
  const body = await shrink(file, ['photo', 'cover', 'share'].includes(kind));
  return call('upload', { method: 'POST', params: { kind, name: file.name }, body });
}
