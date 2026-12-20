import { spawnSync } from 'node:child_process';
const r = spawnSync('python3', ['proxy_live.py'], { encoding: 'utf8', timeout: 200000, maxBuffer: 8 * 1024 * 1024, env: { ...process.env, DUR: '75', REPEAT: '2', TESTN: '500' } });
console.log('PROXYLIVE rc=' + r.status + ' ' + (r.stdout || '').slice(-500) + ' ' + (r.stderr || '').slice(-200));
