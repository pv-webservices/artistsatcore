/** Vercel Function behind the admin panel (/admin/). Settings: ADMIN_USERS, SESSION_SECRET, GITHUB_TOKEN, GITHUB_REPO, GITHUB_BRANCH. */
import { createAdminHandler } from '../server/admin/handler.mjs';
import { createGithubStore } from '../server/admin/github-store.mjs';

const { env } = process;
const handle = createAdminHandler({
  env,
  createStore: () => createGithubStore({ token: env.GITHUB_TOKEN, repo: env.GITHUB_REPO, branch: env.GITHUB_BRANCH || 'main' }),
});

export const GET = handle;
export const POST = handle;
