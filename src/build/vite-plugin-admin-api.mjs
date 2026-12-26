/** Runs the admin API inside `npm run dev`, saving to the project files instead of GitHub. Logins come from .env.local. */
import { loadEnv } from 'vite';

const toRequest = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  return new Request(new URL(req.originalUrl, 'http://localhost'), {
    method: req.method,
    headers: Object.entries(req.headers).filter(([, v]) => typeof v === 'string'),
    body: hasBody ? Buffer.concat(chunks) : undefined,
  });
};

export default function adminDevApi() {
  return {
    name: 'aac-admin-api',
    apply: 'serve',
    configureServer(server) {
      const { root, mode } = server.config;
      const env = loadEnv(mode, root, ['ADMIN_', 'SESSION_']);
      let handle = null;
      server.middlewares.use('/api/admin', async (req, res, next) => {
        try {
          if (!handle) {
            const [{ createAdminHandler }, { createLocalStore }] = await Promise.all([
              server.ssrLoadModule('/server/admin/handler.mjs'), server.ssrLoadModule('/server/admin/local-store.mjs'),
            ]);
            handle = createAdminHandler({ env, secure: false, createStore: () => createLocalStore(root) });
          }
          const response = await handle(await toRequest(req));
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (err) {
          next(err);
        }
      });
    },
  };
}
