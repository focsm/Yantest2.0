/**
 * DEMO ONLY: runs the real Apps Script backend (../../../apps-script/*.gs) inside the
 * browser against an in-memory Google Sheets simulator. Used by `npm run build:demo`
 * for the clickable preview. Google sign-in is simulated as `demo:<email>`.
 * State is kept in this browser's localStorage so a refresh does not lose it.
 */
const SOURCES = import.meta.glob('../../../apps-script/*.gs', { query: '?raw', import: 'default', eager: true });
const STORE_KEY = 'yx_demo_state_v1';

// ---- tiny SHA-256 (sync) for Utilities.computeDigest ------------------------
function sha256Bytes(str) {
  const msg = new TextEncoder().encode(str);
  const K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  const H = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const len = msg.length, total = ((len + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(total); buf.set(msg); buf[len] = 0x80;
  const dv = new DataView(buf.buffer); dv.setUint32(total - 4, len * 8); dv.setUint32(total - 8, Math.floor(len / 0x20000000));
  const W = new Uint32Array(64);
  const r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < total; o += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0;
      const t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  const out = [];
  H.forEach((w) => out.push((w >>> 24) & 255, (w >>> 16) & 255, (w >>> 8) & 255, w & 255));
  return out.map((b) => (b > 127 ? b - 256 : b));
}

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
  const v = (Math.random() * 16) | 0; return (c === 'x' ? v : (v & 3) | 8).toString(16);
}));

// ---- Sheets simulator -------------------------------------------------------
class Range {
  constructor(sheet, row, col, nr, nc) { Object.assign(this, { sheet, row, col, nr, nc }); }
  getValues() {
    const out = [];
    for (let r = 0; r < this.nr; r++) {
      const src = this.sheet.data[this.row - 1 + r] || [];
      const line = [];
      for (let c = 0; c < this.nc; c++) { const v = src[this.col - 1 + c]; line.push(v === undefined || v === null ? '' : v); }
      out.push(line);
    }
    return out;
  }
  setValues(vals) {
    vals.forEach((rowVals, r) => {
      const idx = this.row - 1 + r;
      while (this.sheet.data.length <= idx) this.sheet.data.push([]);
      rowVals.forEach((v, c) => { this.sheet.data[idx][this.col - 1 + c] = typeof v === 'string' && v.startsWith("'") ? v.slice(1) : v; });
    });
    return this;
  }
  getRow() { return this.row; }
  createTextFinder(text) {
    const range = this; let entire = false;
    const f = {
      matchEntireCell(b) { entire = b; return f; }, matchCase() { return f; },
      findAll() {
        const hits = [];
        range.getValues().forEach((row, r) => row.forEach((v, c) => {
          const s = String(v); if (entire ? s === text : s.includes(text)) hits.push(new Range(range.sheet, range.row + r, range.col + c, 1, 1));
        }));
        return hits;
      },
      findNext() { return f.findAll()[0] || null; }
    };
    return f;
  }
  setFontWeight() { return this; } setBackground() { return this; } setFontColor() { return this; } setVerticalAlignment() { return this; }
}
class Sheet {
  constructor(name, data = []) { this.name = name; this.data = data; }
  getName() { return this.name; }
  getLastRow() { let n = this.data.length; while (n > 0 && (this.data[n - 1] || []).every((v) => v === '' || v == null)) n--; return n; }
  getLastColumn() { return this.data.reduce((m, r) => Math.max(m, r.length), 0); }
  getRange(row, col, nr = 1, nc = 1) { return new Range(this, row, col, nr, nc); }
  deleteRow(r) { this.data.splice(r - 1, 1); }
  setFrozenRows() {} setRowHeight() {}
}
class Spreadsheet {
  constructor(id, sheets) { this.id = id; this.sheets = sheets; }
  getId() { return this.id; }
  getSheetByName(n) { return this.sheets[n] || null; }
  insertSheet(n) { this.sheets[n] = new Sheet(n); return this.sheets[n]; }
  getSheets() { return Object.values(this.sheets); }
  deleteSheet(s) { delete this.sheets[s.name]; }
}

function demoClaims(token) {
  if (!token.startsWith('demo:')) return null;
  const email = token.slice(5).toLowerCase().trim();
  const name = email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
  return { aud: 'demo-client', iss: 'https://accounts.google.com', exp: String(Math.floor(Date.now() / 1000) + 3600), email_verified: 'true', sub: 'sub-' + email, email, name };
}

function createRuntime(saved) {
  const spreadsheets = {};
  const props = saved?.props || {};
  const cache = saved?.cache || {};
  if (saved?.sheets) {
    const sheets = {};
    Object.entries(saved.sheets).forEach(([n, d]) => { sheets[n] = new Sheet(n, d); });
    spreadsheets[saved.ssId] = new Spreadsheet(saved.ssId, sheets);
  }
  const services = {
    Logger: { log() {} },
    SpreadsheetApp: {
      create() { const s = new Spreadsheet('DEMO-' + uuid(), { Sheet1: new Sheet('Sheet1') }); spreadsheets[s.id] = s; return s; },
      openById(id) { if (!spreadsheets[id]) throw new Error('No spreadsheet'); return spreadsheets[id]; },
      getActiveSpreadsheet() { return null; },
      getUi() { throw new Error('No UI'); }
    },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); }, getProperties: () => ({ ...props }) }) },
    CacheService: { getScriptCache: () => ({
      get: (k) => { const e = cache[k]; if (!e) return null; if (e.exp < Date.now()) { delete cache[k]; return null; } return e.v; },
      put: (k, v, ttl = 600) => { cache[k] = { v: String(v), exp: Date.now() + ttl * 1000 }; },
      putAll: (o, ttl) => Object.keys(o).forEach((k) => { cache[k] = { v: String(o[k]), exp: Date.now() + (ttl || 600) * 1000 }; }),
      remove: (k) => { delete cache[k]; },
      removeAll: (ks) => ks.forEach((k) => delete cache[k])
    }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock: () => {}, releaseLock: () => {} }) },
    Utilities: {
      getUuid: uuid, DigestAlgorithm: { SHA_256: 'sha256' }, Charset: { UTF_8: 'utf8' },
      computeDigest: (alg, text) => sha256Bytes(text),
      formatDate: (d) => d.toISOString().slice(0, 16).replace(/[-:T]/g, '')
    },
    UrlFetchApp: { fetch: (url) => {
      const claims = demoClaims(decodeURIComponent(url.split('id_token=')[1] || ''));
      return { getResponseCode: () => (claims ? 200 : 400), getContentText: () => JSON.stringify(claims || {}) };
    } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType() { return this; }, getContent() { return t; } }) },
    ScriptApp: { getProjectTriggers: () => [], newTrigger: () => ({ timeBased: () => ({ everyMinutes: () => ({ create() {} }) }) }) },
    Session: { getScriptTimeZone: () => 'Asia/Kolkata' }
  };
  const names = Object.keys(services);
  const code = Object.keys(SOURCES).sort().map((k) => SOURCES[k]).join('\n;\n');
  // eslint-disable-next-line no-new-func
  const factory = new Function(...names, code + '\n;return { doPost, initializeDatabase, autoSubmitExpiredAttempts };');
  const gs = factory(...names.map((n) => services[n]));
  const snapshot = () => {
    const ssId = props.SPREADSHEET_ID;
    const ss = spreadsheets[ssId];
    const sheets = {};
    if (ss) Object.values(ss.sheets).forEach((s) => { sheets[s.name] = s.data; });
    return { ssId, sheets, props, cache };
  };
  return { gs, props, snapshot };
}

let runtime = null;

function persist() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(runtime.snapshot())); } catch { /* storage full or blocked: keep in memory */ }
}

function seedSampleData(call) {
  const people = [
    ['priya.nair@example.com', 'DOM-AI', 'YT-2026-A', 'B.Tech CSE', 0.8, 'MANUAL'],
    ['rahul.verma@example.com', 'DOM-FS', 'YT-2026-A', 'BCA', 0.6, 'MANUAL'],
    ['sneha.patil@example.com', 'DOM-DA', 'YT-2026-B', 'B.Sc Statistics', 0.7, 'MANUAL'],
    ['amit.joshi@example.com', 'DOM-CS', 'YT-2026-B', 'MCA', 0.4, 'TAB_SWITCH'],
    ['kavya.reddy@example.com', 'DOM-UX', 'YT-2026-A', 'B.Des', 0, null]
  ];
  const key = {};
  people.forEach(([email, domain, batch, course, skill, finish]) => {
    const tok = call('login', { credential: 'demo:' + email }).data.token;
    call('register', { Full_Name: email.split('@')[0].replace('.', ' ').replace(/\b\w/g, (c) => c.toUpperCase()), Mobile: '+91 98' + Math.floor(10000000 + Math.random() * 89999999), Course: course, Batch: batch, Assigned_Domain: domain }, tok);
    if (!finish) return;
    const asg = call('getAssignedAssessments', {}, tok).data[0];
    const att = call('startAssessment', { Assignment_ID: asg.Assignment_ID }, tok).data;
    const paper = call('getQuestions', { Attempt_ID: att.Attempt_ID }, tok).data;
    paper.questions.forEach((q, i) => {
      if (finish === 'TAB_SWITCH' && i > 18) return;
      if (Math.random() < 0.08) return;
      let ans;
      if (q.Question_Type === 'Fill in the Blank') ans = Math.random() < skill ? (key[q.Question_ID] || 'answer') : 'not sure';
      else ans = Math.random() < skill ? null : q.Option_Order[Math.floor(Math.random() * q.Option_Order.length)];
      call('saveResponse', { Attempt_ID: att.Attempt_ID, Question_ID: q.Question_ID, Selected_Answer: ans ?? '__CORRECT__' }, tok);
    });
    call('submitAssessment', { Attempt_ID: att.Attempt_ID, reason: finish }, tok);
  });
}

function boot() {
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { saved = null; }
  runtime = createRuntime(saved);
  if (!saved) {
    runtime.gs.initializeDatabase();
    runtime.props.GOOGLE_CLIENT_ID = 'demo-client';
    runtime.props.ADMIN_EMAILS = 'admin@yantrix.demo';
    const call = (action, payload, token) => JSON.parse(runtime.gs.doPost({ postData: { contents: JSON.stringify({ action, payload, token }) } }).getContent());
    // Sample answers: "__CORRECT__" is resolved by a demo-only hook below so seeded people get realistic, mixed scores.
    const raw = runtime.gs.doPost;
    runtime.gs.doPost = (e) => raw(e);
    seedCorrectHook(call);
    persist();
  }
}

/** Seeds sample participants. Correct answers are looked up directly from the simulated sheet (demo seeding only). */
function seedCorrectHook(call) {
  const ss = runtime.snapshot();
  const q = ss.sheets.QUESTIONS;
  const head = q[0];
  const idI = head.indexOf('Question_ID'), ansI = head.indexOf('Correct_Answer'), typeI = head.indexOf('Question_Type');
  const answers = {};
  q.slice(1).forEach((r) => { answers[r[idI]] = r[typeI] === 'Fill in the Blank' ? String(r[ansI]).split('|')[0] : String(r[ansI]); });
  const wrapped = (action, payload, token) => {
    if (action === 'saveResponse' && payload.Selected_Answer === '__CORRECT__') payload = { ...payload, Selected_Answer: answers[payload.Question_ID] };
    return call(action, payload, token);
  };
  seedSampleData(wrapped);
}

export function demoReset() {
  try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
  runtime = null;
}

export async function demoCall(body) {
  if (!runtime) boot();
  await new Promise((r) => setTimeout(r, 120));
  try { runtime.gs.autoSubmitExpiredAttempts(); } catch { /* sweeper */ }
  const out = JSON.parse(runtime.gs.doPost({ postData: { contents: body } }).getContent());
  persist();
  return out;
}
