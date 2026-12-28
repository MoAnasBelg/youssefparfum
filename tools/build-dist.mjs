// Builds dist/ittar-app.js (vendor + app, minified, one file) and dist/ittar.css (all stylesheets in order)
// from index.html's own load order, then writes dist/manifest.json with SHA-256 checksums.
// Usage: npm install esbuild@0.24.0 && node tools/build-dist.mjs
// Font URLs in dist/ittar.css are tokens ({{FONT:<file>}}); the WordPress build replaces them with Media Library URLs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { transformSync } from 'esbuild';
const html = readFileSync('index.html', 'utf8');
const css = [...html.matchAll(/<link rel="stylesheet" href="([^"]+)"/g)].map((m) => m[1]);
const js = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
const vendor = (p) => p.startsWith('assets/vendor/');
// vendor UMD files stay as they are; each app file runs in its own scope so top-level names cannot collide
const parts = js.map((p) => {
  const src = readFileSync(p, 'utf8');
  return `/* ${p} */\n` + (vendor(p) ? src : transformSync(`;(function(){\n${src}\n}).call(window);`, { minify: true, target: 'es2020', legalComments: 'none' }).code);
});
const bundleCss = css.map((p) => `/* ${p} */\n` + readFileSync(p, 'utf8').replace(/url\(\.\.\/(?:\.\.\/)?assets\/fonts\/([^)]+)\)/g, 'url({{FONT:$1}})')).join('\n');
mkdirSync('dist', { recursive: true });
writeFileSync('dist/ittar-app.js', parts.join('\n'));
writeFileSync('dist/ittar.css', transformSync(bundleCss, { loader: 'css', minify: true }).code);
const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
const manifest = { built: new Date().toISOString().slice(0, 10), order: { css, js } };
for (const f of ['dist/ittar-app.js', 'dist/ittar.css']) manifest[f] = { bytes: readFileSync(f).length, sha256: sha(f) };
writeFileSync('dist/manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log('dist/ittar-app.js', manifest['dist/ittar-app.js'].bytes, 'dist/ittar.css', manifest['dist/ittar.css'].bytes);
