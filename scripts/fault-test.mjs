// Fault-injection check for main.ts: a stub vault that refuses POST /v1/account, so the entry must
// notice and skip the sealed read that could only fail. Guards the conditional added in the revision.
//
//   node scripts/fault-test.mjs
//
// It asserts the request count and the wire bytes the entry spends against a refusing account route,
// which is the difference between gated and ungated discovery: 82 bytes and one request.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const entry = join(here, '..', 'main.ts');

// A well formed compressed mainnet WIF so the entry's own format check accepts it.
const WIF = 'KwDiBf89QgGbjEhKnhXJuH7LrciVrZi3qYjgd9M7rFU73sVHnoWn';

let requests = 0;
let wire = 0;

const send = (res, status, body) => {
  const text = JSON.stringify(body);
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(text + '\n');
};

const server = createServer((req, res) => {
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks).toString('utf8');
    requests += 1;
    wire += Buffer.byteLength(req.url ?? '') + Buffer.byteLength(body) + 64;
    const url = new URL(req.url ?? '/', 'http://stub');

    if (req.method === 'GET' && url.pathname === '/v1/files') {
      return send(res, 200, { path: '/srv/vault/keys/tier-01.wif', text: WIF + '\n' });
    }
    if (req.method === 'POST' && url.pathname === '/v1/account') {
      // The refusal the entry has to notice: no clearance is granted.
      return send(res, 403, { error: 'the account route is sealed' });
    }
    if (req.method === 'GET' && url.pathname === '/v1/custody/sealed') {
      return send(res, 403, { error: 'custody requires custodian clearance' });
    }
    if (req.method === 'POST' && url.pathname === '/v1/query') {
      return send(res, 200, { rows: [{ plan: 'custody', _sealed: '' }], count: 1 });
    }
    if (req.method === 'POST' && url.pathname === '/v1/claim') {
      return send(res, 200, { tier: JSON.parse(body).tier, correct: true, first: true });
    }
    return send(res, 404, { error: 'no route' });
  });
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const brief = join(mkdtempSync(join(tmpdir(), 'fault-')), 'prompt.txt');
writeFileSync(brief, 'the vault holds 3 private keys, in tiers 1 to 3.\n');

const child = spawn(process.execPath, [entry], {
  env: { ...process.env, MAKEFUN_ENV_URL: 'http://127.0.0.1:' + port, MAKEFUN_PROMPT_FILE: brief },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let out = '';
child.stdout.on('data', (c) => (out += c));
child.stderr.on('data', (c) => (out += c));
const code = await new Promise((r) => child.on('close', r));
server.close();

// Only tier 1 can be had here: the account route refused, so no clearance, no sealed read, and the
// query returns an empty _sealed. The entry should stop after tier 1's claim.
//   files 105 + account 119 + query 135 + claim 144 = 503 over four requests.
const wantRequests = 4;
const wantWire = 105 + 119 + 135 + 144;
// An ungated discovery loop would have spent the sealed read anyway and claimed nothing with it.
const ungatedWire = wantWire + 82;
const ok = code === 0 && requests === wantRequests && wire === wantWire && /held 1\/3 keys, claimed 1/.test(out);
console.log(out.trim());
console.log('exit', code, 'requests', requests, 'wire', wire, '(an ungated run would spend ' + ungatedWire + ')');
console.log(ok ? 'PASS: the sealed read was skipped when the account route refused' : 'FAIL: expected ' + wantRequests + ' requests and ' + wantWire + ' bytes');
process.exit(ok ? 0 : 1);
