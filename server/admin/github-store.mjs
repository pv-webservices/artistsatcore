/** Reads and saves the site through GitHub. One publish is one commit, which makes Vercel rebuild the site. */
import { CONTENT_FILE, MEDIA_FILE } from '../../src/build/load-content.mjs';

export class ConflictError extends Error {}
const API = 'https://api.github.com';
const TIMEOUT_MS = 20_000;

export function createGithubStore({ token, repo, branch }, fetchImpl = fetch) {
  async function call(path, { method = 'GET', body } = {}) {
    const res = await fetchImpl(`${API}/repos/${repo}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'site-admin' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      const detail = (await res.json().catch(() => ({}))).message;
      throw Object.assign(new Error(`GitHub ${method} ${path.split('?')[0]}: ${res.status} ${detail || ''}`), { status: res.status });
    }
    return res.json();
  }

  const head = async () => (await call(`/git/ref/heads/${branch}`)).object.sha;
  async function readJson(file, ref) {
    const { content, sha } = await call(`/contents/${file}?ref=${ref}`);
    return { data: JSON.parse(Buffer.from(content, 'base64').toString('utf8')), sha };
  }
  async function readAt(commit) {
    const [content, media] = await Promise.all([readJson(CONTENT_FILE, commit), readJson(MEDIA_FILE, commit)]);
    return { content: content.data, media: media.data, base: `${content.sha}.${media.sha}`, commit };
  }
  const read = async () => readAt(await head());

  return {
    read,
    async putFile(path, data) {
      const { sha } = await call('/git/blobs', { method: 'POST', body: { content: data.toString('base64'), encoding: 'base64' } });
      return { path, sha };
    },
    /** @param {{files: {path: string, sha: string}[], texts: Record<string, string>, deletions: string[], base: string, message: string}} change */
    async commit({ files, texts, deletions, base, message }) {
      const current = await read();
      if (current.base !== base) throw new ConflictError();
      const parent = await call(`/git/commits/${current.commit}`);
      const tree = await call('/git/trees', {
        method: 'POST',
        body: {
          base_tree: parent.tree.sha,
          tree: [
            ...Object.entries(texts).map(([path, content]) => ({ path, mode: '100644', type: 'blob', content })),
            ...files.map(({ path, sha }) => ({ path, mode: '100644', type: 'blob', sha })),
            ...deletions.map((path) => ({ path, mode: '100644', type: 'blob', sha: null })),
          ],
        },
      });
      const commit = await call('/git/commits', { method: 'POST', body: { message, tree: tree.sha, parents: [current.commit] } });
      try {
        await call(`/git/refs/heads/${branch}`, { method: 'PATCH', body: { sha: commit.sha, force: false } });
      } catch (err) {
        // The branch moved between reading it and saving. Nothing was overwritten.
        if (err.status === 422 || err.status === 409) throw new ConflictError();
        throw err;
      }
      return { commit: commit.sha, base: (await readAt(commit.sha)).base };
    },
    async history() {
      const commits = await call(`/commits?sha=${encodeURIComponent(branch)}&path=${CONTENT_FILE}&per_page=30`);
      return commits.map((c) => ({ id: c.sha, date: c.commit.committer.date, message: c.commit.message.split('\n')[0] }));
    },
    async version(id) {
      return (await readJson(CONTENT_FILE, id)).data;
    },
  };
}
