/** Runs the admin API as an ordinary Node server, for hosts without Vercel Functions (cPanel > Setup Node.js App). */
import { createServer } from 'node:http';
import { createAdminHandler } from './handler.mjs';
import { createGithubStore } from './github-store.mjs';

const MAX_BODY = 5_000_000; // a little over the handler's own limit, which gives the friendlier message

/** The last forwarded address is the one our web server added. Earlier ones can be made up by the visitor. */
const clientIp = (req) => String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim() || req.socket.remoteAddress || 'unknown';

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function toRequest(req, body) {
  const headers = new Headers(Object.entries(req.headers).filter(([, v]) => typeof v === 'string'));
  headers.set('x-real-ip', clientIp(req));
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  return new Request(new URL(req.url, 'http://localhost'), { method: req.method, headers, body: hasBody ? body : undefined });
}

/** @param {(request: Request) => Promise<Response>} handle */
export function createAdminServer(handle) {
  return createServer(async (req, res) => {
    try {
      const body = await readBody(req);
      if (!body) {
        res.writeHead(413, { 'Content-Type': 'application/json', Connection: 'close' }).end('{"error":"This is too large to send."}');
        return;
      }
      const response = await handle(toRequest(req, body));
      res.writeHead(response.status, Object.fromEntries(response.headers));
      res.end(Buffer.from(await response.arrayBuffer()));
    } catch (err) {
      console.error('admin server:', err);
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end('{"error":"Something went wrong on our side."}');
    }
  });
}

export function start(env = process.env) {
  const createStore = () => createGithubStore({ token: env.GITHUB_TOKEN, repo: env.GITHUB_REPO, branch: env.GITHUB_BRANCH || 'main' });
  return createAdminServer(createAdminHandler({ env, createStore })).listen(env.PORT || 3000);
}
