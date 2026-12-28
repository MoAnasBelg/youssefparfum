// Builds the ITTAR store as ONE native UiChemy page on your WordPress site.
// Usage: node wp/build.mjs [--slug ittar] [--front-page]
//   --slug        page address (default "ittar" -> /ittar/)
//   --front-page  also make it the site's home page (only if the owner asked for that)
// 1. checks the source, installs/activates UiChemy if missing
// 2. uploads photos, film and fonts to YOUR Media Library (reuses identical copies) and checks the served bytes
// 3. stores dist/ittar.css and dist/ittar-app.js (UiChemy code files on UiChemy Pro; otherwise the Media
//    Library; if WordPress refuses .css/.js uploads, base64 .txt copies that a tiny loader decodes)
// 4. creates or updates the native page with the blank canvas template and reads every code part back
// Writes wp/build-report.json. Safe to run again.
import { readFileSync, readdirSync } from 'node:fs';
import { wp, uichemy, arg, ensureUiChemy, hasCodeFiles, uploadMedia, site, log, stop, readText, readJSON, writeJSON, sha256, putToSlot, fetchBytes, here } from './wp.mjs';

const flag = (n) => { const i = process.argv.indexOf(n); return i > -1 ? (process.argv[i + 1] || '') : null; };
const SLUG = (flag('--slug') || 'ittar').replace(/[^a-z0-9-]/g, '');
const FRONT = process.argv.includes('--front-page');
const TITLE = 'ITTAR | Attar Store';
const FONTS = ['Fraunces-Variable.woff2', 'Fraunces-Variable-ext.woff2', 'Figtree-Variable.woff2', 'Figtree-Variable-ext.woff2'];

let finished = false;
process.on('beforeExit', () => { if (!finished) { console.log('\nSTOP: the build ended before it finished (a request never answered). Run the same command again; finished steps are reused.\n'); process.exitCode = 10; } });

async function main() {
  const SITE = site();
  const manifest = readJSON('dist/manifest.json');
  for (const f of ['dist/ittar-app.js', 'dist/ittar.css']) if (sha256(readFileSync(here(f))) !== manifest[f].sha256) stop(`${f} does not match dist/manifest.json. Re-extract the source ZIP (do not edit dist/ by hand).`);
  await ensureUiChemy();
  const report = { site: SITE, at: new Date().toISOString(), slug: SLUG, media: {}, codeReadback: {} };

  // 1. media: every photo, the rain film and the four fonts
  const files = [
    ...readdirSync(here('assets/img')).filter((f) => f.endsWith('.webp')).sort().map((f) => ['assets/img/' + f, 'ittar-' + f]),
    ['assets/notes/cut-spice.webp', 'ittar-notes-cut-spice.webp'],
    ['assets/video/splash.mp4', 'ittar-splash.mp4'],
    ...FONTS.map((f) => ['assets/fonts/' + f, 'ittar-' + f]),
  ];
  let slot = null;
  for (const [src, name] of files) {
    const buf = readFileSync(here(src));
    const found = await wp('GET', `wp/v2/media?search=${encodeURIComponent(name.replace(/\.[a-z0-9]+$/, ''))}&per_page=20&_fields=id,source_url`);
    let url = null;
    for (const m of found) { try { if (sha256(await fetchBytes(m.source_url)) === sha256(buf)) { url = m.source_url; break; } } catch (e) { } }
    if (!url) {
      slot = slot || await uichemy('return Media::requestUpload(ttl_minutes: 30);');
      let up;
      try { up = await putToSlot(slot, name, buf, '&alt=' + encodeURIComponent('ITTAR ' + name.replace(/^ittar-|\.[a-z0-9]+$/g, '').replace(/-/g, ' '))); }
      catch (e) { if (/expired|slot/i.test(e.message)) { slot = await uichemy('return Media::requestUpload(ttl_minutes: 30);'); up = await putToSlot(slot, name, buf); } else throw e; }
      url = up.url;
      if (sha256(await fetchBytes(url)) !== sha256(buf)) stop(`The uploaded ${name} does not match the source file (a CDN or image optimiser may be rewriting it).`);
      log('uploaded', name);
    } else log('reused  ', name);
    report.media[src] = url;
  }

  // 2. stylesheet and app script
  const fontUrl = (f) => report.media['assets/fonts/' + f] || stop('missing font ' + f);
  const cssBuf = Buffer.from(readText('dist/ittar.css').replace(/\{\{FONT:([^}]+)\}\}/g, (m, f) => fontUrl(f)));
  const jsBuf = readFileSync(here('dist/ittar-app.js'));
  const tag10 = sha256(Buffer.concat([cssBuf, jsBuf])).slice(0, 10);
  const store = {};
  if (await hasCodeFiles()) {
    const cslot = await uichemy('return CodeFile::requestUpload(ttl_minutes: 10);');
    for (const [k, buf, name] of [['css', cssBuf, `ittar-${tag10}.css`], ['js', jsBuf, `ittar-app-${tag10}.js`]]) {
      const up = await putToSlot(cslot, name, buf);
      store[k] = { kind: 'uichemy-code-file', name, url: up.url || (up.file && up.file.url), buf };
    }
  } else {
    for (const [k, buf, ext, mime] of [['css', cssBuf, 'css', 'text/css'], ['js', jsBuf, 'js', 'application/javascript']]) {
      const tries = [[`ittar-${k}-${tag10}.${ext}`, buf, mime, 'media-library'], [`ittar-${k}-${tag10}.b64.txt`, Buffer.from(buf.toString('base64')), 'text/plain', 'media-library-base64']];
      for (const [name, b, m, kind] of tries) {
        const found = await wp('GET', `wp/v2/media?search=${encodeURIComponent(name.replace(/\.[a-z0-9.]+$/, ''))}&per_page=10&_fields=id,source_url`);
        let hit = null;
        for (const x of found) { if (!x.source_url.endsWith(name)) continue; try { if (sha256(await fetchBytes(x.source_url)) === sha256(b)) { hit = x; break; } } catch (e) { } }
        let up = hit;
        if (!up) { try { up = await uploadMedia(name, b, m); } catch (e) { log(`note: ${name} not accepted (${e.message.slice(0, 120)}); trying the next format`); continue; } }
        store[k] = { kind, name, url: up.source_url, buf: b };
        break;
      }
      if (!store[k]) stop(`WordPress refused every way of storing the ${k} file (code file, .${ext}, .txt). Check upload permissions for this user.`);
    }
  }
  for (const k of ['css', 'js']) {
    if (sha256(await fetchBytes(store[k].url)) !== sha256(store[k].buf)) stop(`The served ${store[k].name} does not match the source (a cache, CDN or security plugin may be rewriting files).`);
    report[k] = { kind: store[k].kind, name: store[k].name, url: store[k].url };
    log(k, store[k].kind, store[k].name, 'verified');
  }

  // 3. page document
  const amap = {};
  for (const [src, url] of Object.entries(report.media)) if (/^assets\/(img|notes|video)\//.test(src)) amap[src] = url;
  const b64 = store.css.kind === 'media-library-base64' || store.js.kind === 'media-library-base64';
  const cssTag = store.css.kind === 'media-library-base64' ? '' : `<link rel="stylesheet" href="${store.css.url}">`;
  const loader = (u, kind) => kind === 'media-library-base64'
    ? `get(${JSON.stringify(u)})` : `Promise.resolve(null)`;
  const appTag = !b64 ? `<script src="${store.js.url}"></script>`
    : `<script>(function(){var d=new TextDecoder();function get(u){return fetch(u).then(function(r){return r.text()}).then(function(t){var b=atob(t.trim()),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return d.decode(a)})}` +
      `${loader(store.css.url, store.css.kind)}.then(function(c){if(c){var s=document.createElement('style');s.textContent=c;document.head.appendChild(s)}` +
      (store.js.kind === 'media-library-base64' ? `return get(${JSON.stringify(store.js.url)})}).then(function(j){var s=document.createElement('script');s.text=j;document.body.appendChild(s)})` : `var s=document.createElement('script');s.src=${JSON.stringify(store.js.url)};document.body.appendChild(s)})`) + `})();</script>`;
  const head = readText('wp/head.html').trim()
    .replace('{{ASSET_MAP}}', JSON.stringify(amap))
    .replace(/\{\{FONT:([^}]+)\}\}/g, (m, f) => fontUrl(f))
    .replace(/\{\{ASSET:([^}]+)\}\}/g, (m, p) => amap[p] || stop('missing asset ' + p))
    .replace('{{CSS_TAG}}', cssTag);
  const html = readText('wp/page.html').trim();
  const bodyEnd = readText('wp/body-end.html').trim().replace('{{APP_TAG}}', appTag);
  const existing = (await wp('GET', `wp/v2/pages?slug=${SLUG}&status=publish,draft,private&_fields=id,link`))[0];
  let id;
  if (existing) {
    id = existing.id;
    await uichemy(`return Page::setCode(post_id: ${id}, html: ${arg(html)}, css: "", js: "", head_code: ${arg(head)}, body_end_code: ${arg(bodyEnd)}, upload_images: false);`);
    log('updated page', id);
  } else {
    const r = await uichemy(`return Page::create(title: ${arg(TITLE)}, status: "publish", html: ${arg(html)}, css: "", js: "", head_code: ${arg(head)}, body_end_code: ${arg(bodyEnd)}, upload_images: false);`);
    id = r.post_id; log('created page', id);
    if (r.stripped && r.stripped.length) stop('WordPress stripped code from the page (' + r.stripped.join(', ') + '). The user needs the unfiltered_html capability (an administrator on a normal single site).');
  }
  const pg = await wp('POST', `wp/v2/pages/${id}`, { template: 'uichemy-canvas', slug: SLUG, status: 'publish' });
  report.page = { id, link: pg.link, template: pg.template };
  const back = await uichemy(`return Page::getCode(post_id: ${id});`);
  const code = back.code || back;
  for (const [k, v] of Object.entries({ html, head_code: head, body_end_code: bodyEnd })) report.codeReadback[k] = (code[k] ?? '') === v ? 'exact' : 'DIFFERENT';
  if (FRONT) { await uichemy(`return Platform::updateSiteSettings(front_page_id: ${id});`); report.frontPage = true; report.page.link = SITE + '/'; }
  writeJSON('wp/build-report.json', report);
  log(JSON.stringify({ page: report.page, codeReadback: report.codeReadback, css: report.css.kind, js: report.js.kind }, null, 1));
  if (Object.values(report.codeReadback).some((v) => v !== 'exact')) stop('A code part did not read back exactly; see wp/build-report.json.');
  if (pg.template !== 'uichemy-canvas') log('WARN the page template is "' + pg.template + '", not uichemy-canvas: the theme header/footer may show around the store.');
  finished = true;
  log('\nPage built. Next: node wp/verify.mjs');
}
main().catch((e) => { console.error('ERROR', e.message); process.exit(1); });
