// Startup file for cPanel > Setup Node.js App. cPanel loads it with require(), so it is CommonJS.
import('./server/admin/node-server.mjs')
  .then(({ start }) => start())
  .catch((err) => { console.error('admin api did not start:', err); process.exit(1); });
