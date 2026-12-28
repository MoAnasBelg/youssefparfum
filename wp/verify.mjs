// Automatic checks as a logged-out visitor (no login cookies). Usage: node wp/verify.mjs
import { readFileSync } from 'node:fs';
import { site, log, readJSON, writeJSON, sha256, fetchBytes, here, readText } from './wp.mjs';

async function main() {
  site();
  const b = readJSON('wp/build-report.json');
  const out = { at: new Date().toISOString(), checks: {} };
  const ok = (k, v, note = '') => { out.checks[k] = v ? 'pass' : 'FAIL' + (note ? ': ' + note : ''); log((v ? 'PASS ' : 'FAIL ') + k + (note && !v ? ' - ' + note : '')); };
  const r = await fetch(b.page.link + (b.page.link.includes('?') ? '&' : '?') + 'verify=' + Date.now());
  const html = await r.text();
  ok('page returns 200', r.status === 200, String(r.status));
  ok('page has no admin bar (logged-out view)', !html.includes('id="wpadminbar"'));
  ok('page has the app root', html.includes('id="app"'));
  ok('page carries the asset map', html.includes('ITTAR_ASSET_MAP'));
  ok('page loads the app script', html.includes(b.js.url));
  const fontUrls = Object.entries(b.media).filter(([k]) => k.startsWith('assets/fonts/')).map(([, u]) => u);
  const cssWant = Buffer.from(readText('dist/ittar.css').replace(/\{\{FONT:([^}]+)\}\}/g, (m, f) => b.media['assets/fonts/' + f]));
  const decode = (buf, kind) => kind === 'media-library-base64' ? Buffer.from(buf.toString('utf8').trim(), 'base64') : buf;
  ok('served stylesheet matches dist/ittar.css', sha256(decode(await fetchBytes(b.css.url), b.css.kind)) === sha256(cssWant));
  ok('served app script matches dist/ittar-app.js', sha256(decode(await fetchBytes(b.js.url), b.js.kind)) === sha256(readFileSync(here('dist/ittar-app.js'))));
  let bad = 0;
  for (const [src, url] of Object.entries(b.media)) { try { if (sha256(await fetchBytes(url)) !== sha256(readFileSync(here(src)))) bad++; } catch (e) { bad++; } }
  ok(`all ${Object.keys(b.media).length} media files are served byte for byte`, bad === 0, bad + ' differ or are missing');
  ok('four font files uploaded', fontUrls.length === 4);
  writeJSON('wp/verify-report.json', out);
  const failed = Object.values(out.checks).filter((x) => x !== 'pass').length;
  log(failed ? `\n${failed} check(s) failed.` : '\nAll automatic checks passed. Now do the browser checks in the prompt.');
  process.exit(failed ? 10 : 0);
}
main().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
