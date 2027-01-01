import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// GitHub says which repository it is building, so the site's address follows a
// new name or a copy under somebody else's account.
const repo = process.env.GITHUB_REPOSITORY ?? 'bell-kevin/expense-tracker';
const [owner, name] = repo.split('/');
const address = `https://${owner}.github.io/${name}/`;

// The page may only talk to its own address, so no expense can leave it.
const POLICY = "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'; object-src 'none'";

function page(): Plugin {
  return {
    name: 'page',
    transformIndexHtml: (html, { bundle }) => html.replaceAll('%ADDRESS%', address).replace('<meta charset="UTF-8" />', (m) => (bundle ? `${m}\n    <meta http-equiv="Content-Security-Policy" content="${POLICY}" />` : m)),
  };
}

/** Writes sw.js, which lists every file of the build for use with no signal. */
function offlineCopy(): Plugin {
  return {
    name: 'offline-copy',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const hash = createHash('sha256');
      const files: string[] = [];
      const add = (file: string, content: string | Uint8Array) => {
        files.push(file);
        hash.update(file).update(content);
      };
      for (const file of Object.keys(bundle).sort()) {
        const item = bundle[file]!;
        add(file, item.type === 'chunk' ? item.code : item.source);
      }
      for (const file of readdirSync('public').sort()) if (file !== 'preview.png') add(file, readFileSync(`public/${file}`));
      if (!files.includes('index.html')) this.error('index.html is missing from the offline copy');
      const worker = readFileSync('src/sw.js', 'utf8');
      hash.update(worker);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: worker.replace('__VERSION__', hash.digest('hex').slice(0, 12)).replace("['__FILES__']", JSON.stringify(files.map((f) => `./${f}`))),
      });
    },
  };
}

export default defineConfig({
  // Relative addresses, so the built site works from any folder.
  base: './',
  plugins: [react(), page(), offlineCopy()],
  build: { target: ['es2022', 'safari16.4'], assetsInlineLimit: 0 },
  define: { __REPO__: JSON.stringify(repo) },
});
