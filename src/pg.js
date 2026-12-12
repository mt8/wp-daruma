// Daruma: 公式 WordPress Playground（playground.wordpress.net）で最新の WordPress を動かす
import { startPlaygroundWeb } from '@wp-playground/client';

const REMOTE = 'https://playground.wordpress.net/remote.html';
let client = null, root = '/wordpress', site = '';

// Playground が足すファイル（素の WordPress に無いもの）。置き場所が変わっても隠れるよう、名前で判定する
const HIDDEN = [
  /(^|\/)\./,                                   // ドットファイル（.default_theme など）
  /^wp-content\/database(\/|$)/,
  /(^|\/)db\.php$/,
  /(^|\/)mu-plugins\//,
  /(^|\/)sqlite-database-integration\//,
  /(^|\/)wordpress-remote-asset-paths$/,
  /(^|\/)playground[^/]*$/i,
  /^wp-content\/fonts\//,
  /^wp-content\/(upgrade|uploads)\//,
];
export const hidden = (p) => HIDDEN.some((re) => re.test(p));

const LIST = (dir) => `<?php
$d = ${JSON.stringify(dir)};
$it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($d, FilesystemIterator::SKIP_DOTS));
$o = [];
foreach ($it as $f) { if ($f->isFile()) $o[] = [substr($f->getPathname(), strlen($d) + 1), $f->getSize()]; }
echo json_encode($o);`;

const txt = (r) => (typeof r.text === 'string' ? r.text : new TextDecoder().decode(r.bytes || new Uint8Array()));
const hdr = (r, k) => ((r.headers || {})[k] || (r.headers || {})[k.toLowerCase()] || [])[0] || '';

function classify(r, kind) {
  const status = r.httpStatusCode;
  const text = txt(r);
  const body = text.replace(/<!--[\s\S]*?-->/g, '').trim();
  const loc = hdr(r, 'location');
  const title = (text.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const fatal = /critical error on this website|技術的な問題が発生|<b>Fatal error<\/b>|Fatal error:|Error establishing a database connection|Parse error/i.test(text);
  let dead = false, why = '';
  if (status >= 500) { dead = true; why = `HTTP ${status}`; }
  else if (fatal) { dead = true; why = 'Fatal error'; }
  else if (status >= 300 && status < 400 && /install\.php|setup-config\.php/.test(loc)) { dead = true; why = 'インストール画面に戻った'; }
  else if (kind === 'top' && status >= 400) { dead = true; why = `HTTP ${status}`; }
  else if (status === 200 && body.length === 0) { dead = true; why = '真っ白（空のHTML）'; }
  else if (status === 200 && kind === 'top' && !/<body/i.test(text)) { dead = true; why = 'HTMLになっていない'; }
  return { status, dead, why, title: title.replace(/&#8211;|&#8212;/g, '–').replace(/&#[0-9]+;/g, '').trim(), location: loc, html: (kind === 'top' || dead) ? text.slice(0, 400000) : undefined, err: dead ? text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500) : '' };
}

async function req(url, opts = {}) {
  try { return await client.request({ url, ...opts }); }
  catch (e) { return { httpStatusCode: 500, headers: {}, text: 'PHP例外: ' + String((e && e.message) || e) }; }
}
const rel = (loc) => { try { const u = new URL(loc, site + '/'); return u.href.startsWith(site) ? u.href.slice(site.length) || '/' : null; } catch (e) { return null; } };
async function login() {
  await req('/wp-login.php', { method: 'POST', body: { log: 'admin', pwd: 'password', rememberme: 'forever' } });
}
// 同じサイト内のリダイレクトを3回までたどる。ログイン画面へ飛んだら1回だけログインし直す
async function follow(path, kind) {
  let r = await req(path), relogged = false;
  for (let i = 0; i < 4; i++) {
    const s = r.httpStatusCode;
    if (s < 300 || s >= 400) break;
    const loc = hdr(r, 'location');
    if (/install\.php|setup-config\.php/.test(loc)) break;
    const next = rel(loc);
    if (!next) break;
    if (kind === 'admin' && /wp-login\.php/.test(next)) { if (relogged) break; relogged = true; await login(); r = await req(path); continue; }
    r = await req(next);
  }
  return r;
}
async function judge(path) {
  const top = classify(await follow(path || '/', 'top'), 'top');
  const admin = classify(await follow('/wp-admin/', 'admin'), 'admin');
  if (admin.status >= 300 && admin.status < 400 && !admin.dead) { admin.dead = true; admin.why = '管理画面に入れない'; }
  return { top, admin };
}

function withTimeout(p, ms, msg) {
  let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(msg)), ms); })]).finally(() => clearTimeout(t));
}

export const backend = {
  async boot({ iframe, onStage, timeoutMsg }) {
    client = null;
    const blueprint = await (await fetch('blueprint.json', { cache: 'no-cache' })).json();
    onStage && onStage('pg');
    client = await withTimeout(startPlaygroundWeb({ iframe, remoteUrl: REMOTE, blueprint, disableProgressBar: true }), 180000, timeoutMsg || 'timeout');
    await client.isReady();
    root = (await client.documentRoot) || '/wordpress';
    site = String(await client.absoluteUrl).replace(/\/$/, '');
    await login();
    const raw = JSON.parse(txt(await client.run({ code: LIST(root) })));
    const files = raw.filter(([p]) => !hidden(p));
    const state = await judge('/');
    return { files, state, site };
  },
  async remove({ paths }) {
    const gone = [];
    for (const p of paths) { if (hidden(p) || p.includes('..')) continue; try { await client.unlink(root + '/' + p); gone.push(p); } catch (e) {} }
    return { gone, state: await judge('/') };
  },
  async show(path) { if (client) { try { await client.goTo(path); } catch (e) {} } },
  async page({ path }) { return classify(await follow(path, 'top'), 'top'); },
  async asset({ path }) {
    const r = await req(path);
    const b = r.bytes ? new Uint8Array(r.bytes) : new TextEncoder().encode(txt(r));
    return { status: r.httpStatusCode, type: hdr(r, 'content-type'), bytes: b };
  },
};
