// Multi-user load test for the deployed Apps Script web app (Node 18+).
//   node scripts/load-test.mjs <WEB_APP_URL> [users=20] [--register]
// Default = read-only (healthCheck + getPrograms + getDashboards + getSlotAvailability). Safe on live data.
// --register also submits fake students named "LOADTEST ..." (delete those rows afterwards, or run resetForGoLive).
const [url, usersArg, ...flags] = process.argv.slice(2);
if (!url) { console.log('Usage: node scripts/load-test.mjs <WEB_APP_URL> [users] [--register]'); process.exit(1); }
const users = Number(usersArg) || 20;
const doRegister = flags.includes('--register');

async function call(action, payload = {}) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, payload, user: null }) });
    const json = await res.json();
    return { ok: json.success, code: json.code, ms: Date.now() - t0, error: json.error, data: json.data };
  } catch (e) {
    return { ok: false, code: 'NETWORK', ms: Date.now() - t0, error: e.message };
  }
}

async function oneUser(i) {
  const out = [];
  out.push(await call('healthCheck'));
  const progs = await call('getPrograms'); out.push(progs);
  out.push(await call('getDashboards'));
  const code = progs.ok && progs.data?.[0]?.ProgramCode;
  if (code) out.push(await call('getSlotAvailability', { ProgramCode: code }));
  if (doRegister && code) {
    const n = String(Date.now()).slice(-6) + String(i).padStart(2, '0');
    out.push(await call('studentRegisterEnquiry', {
      ProgramCode: code, ProgramInterested: 'LOADTEST', Name: 'LOADTEST ' + n, Mobile: '9' + n.padStart(9, '0').slice(-9),
      Email: `loadtest${n}@example.com`, Gender: 'Male', DOB: '2003-01-01', Qualification: 'B.Com', Stream: 'Commerce',
      College: 'LOADTEST', Address: 'LOADTEST', Source: 'Online', idempotencyKey: 'LT' + n,
    }));
  }
  return out;
}

console.log(`Firing ${users} simulated users at once${doRegister ? ' (with registrations)' : ' (read-only)'} ...`);
const t0 = Date.now();
const all = (await Promise.all(Array.from({ length: users }, (_, i) => oneUser(i)))).flat();
const wall = ((Date.now() - t0) / 1000).toFixed(1);
const ok = all.filter((r) => r.ok).length;
const times = all.map((r) => r.ms).sort((a, b) => a - b);
const pct = (p) => times[Math.min(times.length - 1, Math.floor(times.length * p))];
const codes = {};
all.forEach((r) => { if (!r.ok) codes[r.code + ': ' + (r.error || '')] = (codes[r.code + ': ' + (r.error || '')] || 0) + 1; });
console.log(`Requests: ${all.length}  OK: ${ok}  Failed: ${all.length - ok}  Wall time: ${wall}s`);
console.log(`Latency ms  median ${pct(0.5)}  p90 ${pct(0.9)}  max ${times[times.length - 1]}`);
if (Object.keys(codes).length) console.log('Failures:', codes);
console.log(ok === all.length ? 'PASS - no failures' : 'CHECK - some requests failed (BUSY / throttled responses are expected only above the configured limits)');
