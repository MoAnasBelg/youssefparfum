// Shared helpers for the ITTAR WordPress build. Node 18+ (global fetch). No npm packages.
// Reads WP_SITE, WP_USER and WP_APP_PASSWORD from the environment. Never prints the password.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const here = (p) => new URL('../' + p, import.meta.url);
export const readText = (p) => readFileSync(here(p), 'utf8').replace(/\r\n/g, '\n');
export const readJSON = (p) => JSON.parse(readText(p));
export const writeJSON = (p, v) => writeFileSync(here(p), JSON.stringify(v, null, 2) + '\n');
export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
export const log = (...a) => console.log(...a);
export function stop(msg) { console.log('\nSTOP: ' + msg + '\n'); process.exit(10); }

const SITE = (process.env.WP_SITE || '').replace(/\/+$/, '');
const USER = process.env.WP_USER || '';
const PASS = process.env.WP_APP_PASSWORD || '';
export function site() {
  if (!SITE || !USER || !PASS) stop('Set WP_SITE, WP_USER and WP_APP_PASSWORD in this terminal first (see the prompt).');
  if (!/^https:\/\//i.test(SITE)) stop(`WP_SITE must start with https:// (got "${SITE}"). Plain http sites, including local http sites, are not supported.`);
  return SITE;
}
const auth = () => 'Basic ' + Buffer.from(`${USER}:${PASS}`).toString('base64');

export async function wp(method, route, body, { allowError = false, headers = {} } = {}) {
  const r = await fetch(`${site()}/wp-json/${route.replace(/^\//, '')}`, {
    method, headers: { Authorization: auth(), Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text(); let j; try { j = JSON.parse(text); } catch (e) { j = text; }
  if (!r.ok && !allowError) {
    if (r.status === 401 || r.status === 403) stop(`WordPress refused the request (${r.status}) for ${route}. Check WP_USER is an administrator and the Application Password is correct.`);
    throw new Error(`${method} ${route} -> ${r.status}: ${typeof j === 'string' ? j.slice(0, 300) : JSON.stringify(j).slice(0, 300)}`);
  }
  return r.ok ? j : { __error: r.status, body: j };
}

// UiChemy "execute" ability (UiChemy 5.8+). Values travel as base64 JSON so no quoting can break the script.
export const arg = (v) => `json_decode(base64_decode('${Buffer.from(JSON.stringify(v)).toString('base64')}'), true)`;
export async function uichemy(code) {
  const j = await wp('POST', 'wp-abilities/v1/abilities/uichemy-composer/execute/run', { input: { code } }, { headers: { 'X-UiChemy-Builder': 'composer' } });
  if (j && j.error) throw new Error('UiChemy: ' + (j.error.message || JSON.stringify(j.error)).slice(0, 500));
  return j.result;
}
export async function ensureUiChemy() {
  const plugins = await wp('GET', 'wp/v2/plugins?_fields=plugin,status,version');
  const p = plugins.find((x) => x.plugin === 'uichemy/uichemy');
  if (!p) { await wp('POST', 'wp/v2/plugins', { slug: 'uichemy', status: 'active' }); log('installed and activated UiChemy'); }
  else if (!/active/.test(p.status)) { await wp('POST', `wp/v2/plugins/${encodeURIComponent('uichemy/uichemy')}`, { status: 'active' }); log('activated UiChemy', p.version); }
  else log('UiChemy', p.version, 'active');
  const a = await wp('GET', 'wp-abilities/v1/abilities/uichemy-composer/execute', undefined, { allowError: true });
  if (!a || a.__error || a.name !== 'uichemy-composer/execute') stop('This build needs UiChemy 5.8 or newer (its "execute" ability is missing). Update UiChemy in Plugins, then run again.');
  const c = await uichemy('return count(Page::list(per_page: 1)["pages"] ?? []);').catch((e) => ({ err: e.message }));
  if (c && c.err) stop('UiChemy is installed but its build tools did not answer: ' + c.err);
}
export async function hasCodeFiles() {
  try { await uichemy('return CodeFile::list();'); return true; }
  catch (e) { if (/There is no class|Unknown class|not available/i.test(e.message)) return false; throw e; }
}
export async function uploadMedia(filename, buf, mime) {
  const r = await fetch(`${site()}/wp-json/wp/v2/media`, { method: 'POST', headers: { Authorization: auth(), 'Content-Type': mime, 'Content-Disposition': `attachment; filename="${filename}"` }, body: buf });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`media upload ${filename} -> ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
  return j;
}
export async function putToSlot(slot, filename, buf, extra = '') {
  const [h, ...v] = slot.request_header.split(':');
  const r = await fetch(`${slot.slot_url}&filename=${encodeURIComponent(filename)}${extra}`, { method: 'PUT', headers: { [h.trim()]: v.join(':').trim() }, body: buf });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`upload ${filename} -> ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
  return j;
}
export async function fetchBytes(url) { const r = await fetch(url, { headers: { 'Cache-Control': 'no-cache' } }); if (!r.ok) throw new Error(`GET ${url} -> ${r.status}`); return Buffer.from(await r.arrayBuffer()); }
