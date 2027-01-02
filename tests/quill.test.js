// Browser tests for the timeline's book and quill (writing journal entries) and the book reader.
// Run: node tests/quill.test.js   (needs Playwright: npm i -g playwright && npx playwright install chromium)
// Serves the site and a stand-in for the Apps Script itself, with a made-up sheet, so nothing real is touched.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Playwright is not installed: skipping the quill tests.'); process.exit(0); }

const ROOT = path.join(__dirname, '..'), PASS = 'open sesame';
const KEY = crypto.randomBytes(32), KEY64 = KEY.toString('base64url');
const decrypt = buf => { const d = crypto.createDecipheriv('aes-256-gcm', KEY, buf.subarray(0, 12)); d.setAuthTag(buf.subarray(buf.length - 16)); return Buffer.concat([d.update(buf.subarray(12, buf.length - 16)), d.final()]); };
const encrypt = buf => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KEY, iv); return Buffer.concat([iv, c.update(buf), c.final(), c.getAuthTag()]); };

// ---- the stand-in Apps Script: same requests and answers as tools/journal-apps-script.gs ----
const api = { files: {}, entries: [], actions: [], posts: 0, n: 0, failActions: false };
const apiServer = http.createServer((req, res) => {
  const send = (o, type = 'application/json') => { res.writeHead(200, { 'Content-Type': type, 'Access-Control-Allow-Origin': '*' }); res.end(typeof o === 'string' ? o : JSON.stringify(o)); };
  if (req.method === 'GET') { const f = new URL(req.url, 'http://x').searchParams.get('f'); return send(api.files[f] ? api.files[f].toString('base64') : '{"ok":false}', 'text/plain'); }
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    api.posts++; let d; try { d = JSON.parse(body); } catch (e) { return send({ ok: false, error: 'bad request' }); }
    if (d.token !== PASS) return send({ ok: false, error: 'wrong passphrase' });
    if (d.check) return send({ ok: true });
    if (d.action) { if (api.failActions) return send({ ok: false, error: 'that row is no longer in the sheet' }); api.actions.push(d); return send({ ok: true }); }
    if (d.upload) { const id = 'F' + (++api.n); api.files[id] = Buffer.from(d.upload, 'base64'); return send({ ok: true, id }); }
    if (!String(d.text || '').trim()) return send({ ok: false, error: 'the entry is empty' });
    api.entries.push(d); send({ ok: true, row: 99 });
  });
});

// ---- a made-up sheet ----
const q = s => /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
const csv = rows => rows.map(r => r.map(v => q(String(v ?? ''))).join(',')).join('\n');
const HEAD = ['start', 'end', 'title', 'detail', 'kind', 'status', 'color', 'link', 'photo', 'notes', 'lane', 'open', 'approx', 'layer', 'group', 'rank', 'entry', 'media', 'hidden'];
const row = o => HEAD.map(h => o[h] ?? '');
const LONG = Array.from({ length: 60 }, (_, i) => `Sentence number ${i + 1} of a long diary entry that has to spill across several pages.`).join(' ') + '\n\nThe last paragraph.';
const SHOT = Buffer.from('/9j/fake-jpeg-bytes'), sheets = {};
function sheet({ endpoint = true, key = true, extra = [] } = {}) {
  const rows = [HEAD,
    row({ start: '2007-05-14', title: 'Born', kind: 'event', open: 'yes' }),
    row({ start: '2021-05-14', title: 'Diary · 14th birthday', kind: 'event', layer: 'journal', group: 'Diary 2021', rank: '2', entry: LONG }),
    row({ start: '2021-06-18', title: 'Diary · beach day', kind: 'event', layer: 'journal', group: 'Diary 2021', rank: '2', entry: 'Short entry.', photo: 'enc:drv/S1.S1.bin', media: 'enc:drv/S1.S1.bin' }),
    row({ start: '2026-12-20 13:14', title: 'Journal · Timed', kind: 'event', layer: 'journal', rank: '2', entry: 'At lunch.' }),
    row({ start: '2026-11-01', title: 'Secret thing', kind: 'event', rank: '2', hidden: 'yes' }),
    row({ start: '2026-10-01', title: 'Plain event', kind: 'event', rank: '2' }),
    row({ start: '2016-01-01', end: '2017-03-01', title: 'Casa de Springs', kind: 'era', lane: 'home', color: '#ABCDEF' }),
    row({ start: '2017-03-01', end: '2018-03-01', title: 'Casa de María', kind: 'era', lane: 'home', color: '#ABCDEF' }),
    row({ start: '2023-08', end: '2023-09', title: 'Month thing', detail: 'month only', kind: 'event', rank: '2', group: 'Summer', approx: 'yes', link: 'https://example.com/x' }),
    row({ start: '1943-01-15', title: 'Abuelito born', detail: "Dad's father", kind: 'event', layer: 'relatives', lane: 'dad side' }),
    row({ start: '2020-02-02', title: 'Abuelito died', kind: 'event', layer: 'relatives', lane: 'dad side' }),
    ...extra];
  if (key) rows.push(row({ start: '2026-01-01', title: 'photo key', detail: KEY64 }));
  if (endpoint) rows.push(row({ start: '2026-01-01', title: 'journal endpoint', detail: `http://localhost:${apiServer.address().port}/exec` }));
  const name = 'fx' + Object.keys(sheets).length + '.csv'; sheets[name] = csv(rows); return name;
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const site = http.createServer((req, res) => {
  const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const fx = path.basename(u); if (u.startsWith('/t/') && sheets[fx]) { res.writeHead(200, { 'Content-Type': 'text/csv' }); return res.end(sheets[fx]); }
  let f = path.join(ROOT, u); if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});

let pass = 0, fail = 0;
async function t(name, f) { const t0 = Date.now(); try { await f(); pass++; if (process.env.V) console.log('ok', Date.now() - t0, 'ms', name); } catch (e) { fail++; console.log('FAIL', name, '\n  ', (e.message || e).split('\n').slice(0, 6).join('\n   ')); } }

(async () => {
  await new Promise(r => apiServer.listen(0, r)); await new Promise(r => site.listen(0, r));
  api.files.S1 = encrypt(SHOT);   // a photo already "uploaded", for the reader
  const base = `http://localhost:${site.address().port}/t/`;
  const browser = await chromium.launch();
  const ctx = async (vp = { width: 1280, height: 900 }, init = '') => { const c = await browser.newContext({ viewport: vp }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort()); if (init) await c.addInitScript(init); return c; };
  async function open(src, vp, init) {
    const c = await ctx(vp, init), p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
    await p.goto(base + '?hz=0&src=' + src); await p.waitForFunction(() => document.querySelector('#track .card')); return p;
  }
  const S = await (async () => sheet())();
  const quill = async (vp, init) => { const p = await open(S, vp, init); if (vp && vp.width < 600) { assert.strictEqual(await p.isHidden('#jw'), true, 'phones open the quill from Add'); await p.click('#ad'); await p.click('[data-k=journal]'); } else await p.click('#jw'); await p.waitForSelector('#quill:not([hidden])'); return p; };
  const st = p => p.evaluate(() => ({ text: qText.value, L: qL.value, R: qR.value, nl: qNL.textContent, nr: qNR.textContent, active: document.activeElement.id, caret: document.activeElement.selectionStart, prev: qPrev.disabled, next: qNext.disabled, one: qForm.classList.contains('one') }));
  const typeLong = async p => { await p.click('#qL'); await p.keyboard.insertText(LONG.slice(0, 2000)); await p.keyboard.type(LONG.slice(2000, 2100)); };

  // ---------- the quill button ----------
  await t('the quill only shows when the sheet has a journal endpoint', async () => {
    const a = await open(sheet({ endpoint: false })); assert.strictEqual(await a.isHidden('#jw'), true); await a.context().close();
    const b = await open(S); assert.strictEqual(await b.isVisible('#jw'), true); await b.context().close();
  });
  await t('the endpoint and key rows are not shown as cards', async () => {
    const p = await open(S); const txt = await p.evaluate(() => document.getElementById('track').textContent);
    assert.ok(!/journal endpoint|photo key/i.test(txt)); await p.context().close();
  });
  await t('opens on today with an empty first page', async () => {
    const p = await quill(); const s = await st(p);
    const today = await p.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; });
    assert.strictEqual(await p.inputValue('#qDate'), today); assert.strictEqual(s.text, ''); assert.strictEqual(s.nl, '1'); assert.strictEqual(s.nr, '2');
    assert.strictEqual(s.active, 'qL'); assert.ok(s.prev && s.next); assert.strictEqual(s.one, false); await p.context().close();
  });

  // ---------- typing across pages ----------
  await t('typing fills the left page, spills to the right, then turns to pages 3 and 4', async () => {
    const p = await quill(); await typeLong(p); const s = await st(p);
    assert.strictEqual(s.text, LONG.slice(0, 2100), 'every character kept, none added');
    assert.ok(+s.nl >= 3, 'turned past the first spread'); assert.strictEqual(+s.nr, +s.nl + 1);
    assert.strictEqual(s.prev, false);
    const pages = await p.evaluate(() => { qPrev.click(); qPrev.click(); qPrev.click(); return [qL.value, qR.value, qL.scrollHeight <= qL.clientHeight + 1, qR.scrollHeight <= qR.clientHeight + 1]; });
    assert.ok(pages[0].length > 100 && pages[1].length > 100, 'first spread full'); assert.ok(pages[2] && pages[3], 'no page overflows');
    assert.ok(LONG.startsWith(pages[0] + pages[1]), 'pages are consecutive slices of the text'); await p.context().close();
  });
  await t('pages break between words, not inside one', async () => {
    const p = await quill(); await typeLong(p);
    const ok = await p.evaluate(() => { qPrev.click(); qPrev.click(); qPrev.click(); return /\s$/.test(qL.value) || /^\s/.test(qR.value); });
    assert.ok(ok); await p.context().close();
  });
  await t('the caret stays where you type after the text re-flows', async () => {
    const p = await quill(); await typeLong(p); const s = await st(p);
    const g = await p.evaluate(() => { const ta = document.activeElement; const per = 2, page = (+qNL.textContent - 1) + (ta.id === 'qR' ? 1 : 0); return [ta.selectionStart, page]; });
    assert.strictEqual(s.text.length, 2100); assert.ok(g[0] >= 0);
    await p.keyboard.type('Z'); assert.ok((await st(p)).text.endsWith('Z')); await p.context().close();
  });
  await t('inserting on page 1 pushes words forward onto the next pages', async () => {
    const p = await quill(); await typeLong(p);
    await p.evaluate(() => { qPrev.click(); qPrev.click(); qPrev.click(); qL.focus(); qL.setSelectionRange(0, 0); });
    await p.keyboard.type('INSERTED ');
    const s = await st(p); assert.strictEqual(s.text, 'INSERTED ' + LONG.slice(0, 2100)); assert.ok(s.L.startsWith('INSERTED '));
    assert.strictEqual(s.active, 'qL'); assert.strictEqual(s.caret, 9); await p.context().close();
  });
  await t('Backspace at the top of a page deletes the last character of the page before', async () => {
    const p = await quill(); await typeLong(p);
    await p.evaluate(() => { qPrev.click(); qPrev.click(); qPrev.click(); qR.focus(); qR.setSelectionRange(0, 0); });
    const before = (await st(p)).text, cut = (await st(p)).L.length;
    await p.keyboard.press('Backspace'); const s = await st(p);
    assert.strictEqual(s.text, before.slice(0, cut - 1) + before.slice(cut)); await p.context().close();
  });
  await t('Delete at the end of a page deletes the first character of the next', async () => {
    const p = await quill(); await typeLong(p);
    await p.evaluate(() => { qPrev.click(); qPrev.click(); qPrev.click(); qL.focus(); qL.setSelectionRange(qL.value.length, qL.value.length); });
    const before = (await st(p)).text, cut = (await st(p)).L.length;
    await p.keyboard.press('Delete'); assert.strictEqual((await st(p)).text, before.slice(0, cut) + before.slice(cut + 1)); await p.context().close();
  });
  await t('arrow keys cross from the end of one page to the start of the next and back', async () => {
    const p = await quill(); await typeLong(p);
    await p.evaluate(() => { qPrev.click(); qPrev.click(); qPrev.click(); qL.focus(); qL.setSelectionRange(qL.value.length, qL.value.length); });
    await p.keyboard.press('ArrowRight'); let s = await st(p); assert.strictEqual(s.active, 'qR'); assert.strictEqual(s.caret, 0);
    await p.keyboard.press('ArrowLeft'); s = await st(p); assert.strictEqual(s.active, 'qL'); assert.strictEqual(s.caret, s.L.length - 1); await p.context().close();
  });
  await t('the arrows turn spreads and stop at the ends', async () => {
    const p = await quill(); await typeLong(p);
    const first = await p.evaluate(() => { while (!qPrev.disabled) qPrev.click(); return [qNL.textContent, qPrev.disabled, qNext.disabled]; });
    assert.deepStrictEqual(first, ['1', true, false]);
    const last = await p.evaluate(() => { let n = 0; while (!qNext.disabled && n++ < 50) qNext.click(); return [+qNL.textContent, qNext.disabled]; });
    assert.ok(last[0] >= 3 && last[1]); await p.context().close();
  });
  await t('clicking the blank page after the text puts the caret at the end', async () => {
    const p = await quill(); await p.click('#qL'); await p.keyboard.type('Only a little text.');
    await p.click('#qR'); await p.waitForTimeout(50); const s = await st(p);
    assert.strictEqual(s.active, 'qL'); assert.strictEqual(s.caret, 'Only a little text.'.length); await p.context().close();
  });
  await t('newlines and blank lines survive the page breaks', async () => {
    const p = await quill(); await p.click('#qL'); const txt = 'One\n\n\nTwo\n' + 'line\n'.repeat(60) + 'end';
    await p.keyboard.insertText(txt); assert.strictEqual((await st(p)).text, txt); await p.context().close();
  });
  await t('on a phone it is one page at a time', async () => {
    const p = await quill({ width: 390, height: 800 }); await typeLong(p); const s = await st(p);
    assert.strictEqual(s.one, true); assert.strictEqual(await p.isHidden('.qpage.s2'), true); assert.strictEqual(s.R, '');
    assert.strictEqual(s.text, LONG.slice(0, 2100)); await p.context().close();
  });
  await t('resizing re-flows the pages without losing text', async () => {
    const p = await quill(); await typeLong(p); await p.setViewportSize({ width: 600, height: 800 }); await p.waitForTimeout(100);
    let s = await st(p); assert.strictEqual(s.one, true); assert.strictEqual(s.text, LONG.slice(0, 2100));
    await p.setViewportSize({ width: 1300, height: 900 }); await p.waitForTimeout(100); s = await st(p); assert.strictEqual(s.one, false); assert.strictEqual(s.text, LONG.slice(0, 2100)); await p.context().close();
  });

  // ---------- drafts ----------
  await t('the draft is kept when you close with Done or Escape, and comes back', async () => {
    const p = await quill(); await p.fill('#qTitle', 'Draft title'); await p.click('#qL'); await p.keyboard.type('Draft body');
    await p.click('#qCancel'); assert.strictEqual(await p.isHidden('#quill'), true);
    await p.click('#jw'); assert.strictEqual(await p.inputValue('#qTitle'), 'Draft title'); assert.strictEqual((await st(p)).text, 'Draft body');
    await p.keyboard.press('Escape'); assert.strictEqual(await p.isHidden('#quill'), true);
    await p.reload(); await p.waitForSelector('#track .card'); await p.click('#jw'); assert.strictEqual((await st(p)).text, 'Draft body'); await p.context().close();
  });
  await t('Escape in the quill does not reach the timeline behind it', async () => {
    const p = await quill(); await p.keyboard.press('Escape'); assert.strictEqual(p.errs.length, 0); await p.context().close();
  });

  // ---------- saving ----------
  await t('saving asks for the passphrase first and sends nothing without it', async () => {
    const p = await quill(); const n = api.posts; await p.click('#qL'); await p.keyboard.type('Hello');
    await p.click('#qSave'); assert.strictEqual(await p.isVisible('#qPass'), true); assert.match(await p.textContent('#qMsg'), /passphrase/i); assert.strictEqual(api.posts, n); await p.context().close();
  });
  await t('an empty page is not sent', async () => {
    const p = await quill(undefined, `localStorage.setItem('tl-jtok', ${JSON.stringify(PASS)})`); const n = api.posts;
    await p.click('#qSave'); assert.match(await p.textContent('#qMsg'), /empty/i); assert.strictEqual(api.posts, n); await p.context().close();
  });
  await t('a wrong passphrase is refused, forgotten, and the draft is kept', async () => {
    const p = await quill(undefined, `localStorage.setItem('tl-jtok','old-wrong')`); await p.click('#qL'); await p.keyboard.type('Keep me');
    await p.click('#qSave'); await p.waitForFunction(() => /Not saved/.test(qMsg.textContent));
    assert.match(await p.textContent('#qMsg'), /wrong passphrase/); assert.strictEqual(await p.evaluate(() => localStorage.getItem('tl-jtok')), null);
    assert.strictEqual(await p.isVisible('#qPass'), true); assert.strictEqual(await p.isEnabled('#qSave'), true);
    assert.strictEqual(JSON.parse(await p.evaluate(() => localStorage.getItem('tl-jdraft'))).text, 'Keep me'); await p.context().close();
  });
  await t('the right passphrase saves the entry, remembers the passphrase, and clears the draft', async () => {
    const p = await quill(); const n = api.entries.length;
    await p.fill('#qDate', '2026-12-20'); await p.fill('#qTitle', 'A title'); await p.click('#qL'); await p.keyboard.insertText(LONG.slice(0, 1500));
    await p.fill('#qPass', PASS); await p.click('#qSave'); await p.waitForFunction(() => /Saved/.test(qMsg.textContent));
    const e = api.entries[n]; assert.ok(e); assert.deepStrictEqual({ date: e.date, title: e.title, text: e.text, media: e.media }, { date: '2026-12-20', title: 'A title', text: LONG.slice(0, 1500), media: [] });
    assert.strictEqual(await p.evaluate(() => localStorage.getItem('tl-jtok')), PASS); assert.strictEqual(await p.evaluate(() => localStorage.getItem('tl-jdraft')), null);
    await p.waitForEvent('load', { timeout: 6000 }); await p.context().close();   // reloads to show the new card
  });
  await t('a server that is down keeps the draft and the button usable', async () => {
    const name = 'down.csv'; sheets[name] = sheets[S].replace(/http:\/\/localhost:\d+\/exec/, 'http://localhost:9/exec');
    const p = await open(name, undefined, `localStorage.setItem('tl-jtok', ${JSON.stringify(PASS)})`); await p.click('#jw'); await p.click('#qL'); await p.keyboard.type('Offline words');
    await p.click('#qSave'); await p.waitForFunction(() => /Not saved/.test(qMsg.textContent));
    assert.strictEqual(await p.isEnabled('#qSave'), true); assert.strictEqual(JSON.parse(await p.evaluate(() => localStorage.getItem('tl-jdraft'))).text, 'Offline words'); await p.context().close();
  });

  // ---------- photos and videos ----------
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAACgAAAAeCAIAAADRv8uKAAAAO0lEQVR4Xu3QUQ0AMAyE0K5CqmT+M1lLTXA/PAMknHenEjoRXYYxrsa4GuNqjKsxrsa4GuNqjKsxsdUfxxMBXobM3bIAAAAASUVORK5CYII=', 'base64');
  const VID = crypto.randomBytes(5000);
  await t('without a photo key there is no way to add photos', async () => {
    const p = await open(sheet({ key: false })); await p.click('#jw'); assert.strictEqual(await p.isHidden('#qAddL'), true); await p.context().close();
  });
  await t('picked files show as previews and can be removed', async () => {
    const p = await quill(); await p.setInputFiles('#qFiles', [{ name: 'a.png', mimeType: 'image/png', buffer: PNG }, { name: 'b.mp4', mimeType: 'video/mp4', buffer: VID }]);
    assert.strictEqual(await p.locator('#qThumbs .qt').count(), 2); assert.strictEqual(await p.textContent('#qThumbs .qt:nth-child(2)'), '▶×');
    await p.click('#qThumbs .qt:nth-child(1) button'); assert.strictEqual(await p.locator('#qThumbs .qt').count(), 1); await p.context().close();
  });
  await t('videos over 25 MB are turned away', async () => {
    const p = await quill(); await p.setInputFiles('#qFiles', [{ name: 'big.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(26 * 1024 * 1024) }]);
    assert.strictEqual(await p.locator('#qThumbs .qt').count(), 0); assert.match(await p.textContent('#qMsg'), /25 MB/); await p.context().close();
  });
  await t('photos and videos are locked before upload and the entry lists them', async () => {
    const p = await quill(undefined, `localStorage.setItem('tl-jtok', ${JSON.stringify(PASS)})`); const n = api.entries.length, f0 = api.n;
    await p.setInputFiles('#qFiles', [{ name: 'a.png', mimeType: 'image/png', buffer: PNG }, { name: 'b.mp4', mimeType: 'video/mp4', buffer: VID }]);
    await p.click('#qL'); await p.keyboard.type('With media'); await p.click('#qSave'); await p.waitForFunction(() => /Saved/.test(qMsg.textContent), null, { timeout: 15000 });
    const e = api.entries[n]; assert.strictEqual(e.media.length, 2);
    const [ph, vd] = e.media, m1 = /^enc:drv\/(F\d+)\.(F\d+)\.bin$/.exec(ph), m2 = /^enc:drv\/(F\d+)\.\1\.v\.bin$/.exec(vd);
    assert.ok(m1 && m2, 'paths: ' + e.media.join(', ')); assert.strictEqual(api.n - f0, 3, 'small photo, sharp photo, video');
    const small = decrypt(api.files[m1[1]]), sharp = decrypt(api.files[m1[2]]);
    assert.strictEqual(small.subarray(0, 2).toString('hex'), 'ffd8', 'photos go up as JPEG'); assert.strictEqual(sharp.subarray(0, 2).toString('hex'), 'ffd8');
    assert.ok(!api.files[m2[1]].includes(VID.subarray(0, 64)), 'the stored video is not readable as is');
    assert.ok(decrypt(api.files[m2[1]]).equals(VID), 'the video unlocks back to the exact file');
    await p.waitForEvent('load', { timeout: 6000 }); await p.context().close();
  });
  await t('a failed upload keeps the picked files so the next try sends them', async () => {
    const p = await quill(undefined, `localStorage.setItem('tl-jtok','wrong')`);
    await p.setInputFiles('#qFiles', [{ name: 'a.png', mimeType: 'image/png', buffer: PNG }]); await p.click('#qL'); await p.keyboard.type('x');
    await p.click('#qSave'); await p.waitForFunction(() => /Not saved/.test(qMsg.textContent)); assert.strictEqual(await p.locator('#qThumbs .qt').count(), 1); await p.context().close();
  });

  // ---------- time of day ----------
  await t('the quill starts at the current time and sends it', async () => {
    const p = await quill(undefined, `localStorage.setItem('tl-jtok', ${JSON.stringify(PASS)})`); const tm = await p.inputValue('#qTime');
    assert.match(tm, /^\d{2}:\d{2}$/); const now = new Date(); assert.ok(Math.abs((+tm.slice(0, 2) * 60 + +tm.slice(3)) - (now.getHours() * 60 + now.getMinutes())) <= 2);
    await p.fill('#qTime', '07:45'); await p.click('#qL'); await p.keyboard.type('Morning'); const n = api.entries.length;
    await p.click('#qSave'); await p.waitForFunction(() => /Saved/.test(qMsg.textContent)); assert.strictEqual(api.entries[n].time, '07:45');
    await p.waitForEvent('load', { timeout: 6000 }); await p.context().close();
  });
  await t('the time can be left blank', async () => {
    const p = await quill(undefined, `localStorage.setItem('tl-jtok', ${JSON.stringify(PASS)})`); await p.fill('#qTime', ''); await p.click('#qL'); await p.keyboard.type('Whenever'); const n = api.entries.length;
    await p.click('#qSave'); await p.waitForFunction(() => /Saved/.test(qMsg.textContent)); assert.strictEqual(api.entries[n].time, '');
    await p.waitForEvent('load', { timeout: 6000 }); await p.context().close();
  });
  await t('the time is kept in the draft', async () => {
    const p = await quill(); await p.fill('#qTime', '22:10'); await p.click('#qCancel'); await p.click('#jw'); assert.strictEqual(await p.inputValue('#qTime'), '22:10'); await p.context().close();
  });
  await t('a timed entry shows its time on the card', async () => {
    const p = await open(S); const txt = await p.evaluate(() => [...document.querySelectorAll('#track .card')].map(c => c.textContent).find(t => /Timed/.test(t)) || '');
    assert.match(txt, /Dec 20, 2026 · 1:14 pm/); await p.context().close();
  });

  // ---------- hiding and deleting ----------
  const OWN = `localStorage.setItem('tl-jtok', ${JSON.stringify(PASS)})`;
  const openCard = (p, title) => p.evaluate(t => { const c = [...document.querySelectorAll('#track .card')].find(c => c.querySelector('b') && c.querySelector('b').textContent.includes(t)); c.click(); return !!c; }, title);
  const cardTitles = p => p.evaluate(() => [...document.querySelectorAll('#track .card')].map(c => (c.querySelector('b') || {}).textContent || ''));
  await t('a hidden row stays off the timeline and out of search', async () => {
    const p = await open(S); assert.ok(!(await cardTitles(p)).some(x => /Secret thing/.test(x)));
    assert.strictEqual(await p.evaluate(() => document.body.textContent.includes('Secret thing')), false);
    assert.strictEqual(await p.evaluate(() => hidL.hidden), false, 'the show-hidden switch appears because something is hidden'); await p.context().close();
  });
  await t('without your passphrase on this device there are no hide or delete links', async () => {
    const p = await open(S); await openCard(p, 'Plain event'); assert.strictEqual(await p.locator('.card.open .ownact').count(), 0); await p.context().close();
  });
  await t('hide sends the row’s start and title, then the card disappears', async () => {
    const p = await open(S, undefined, OWN); await openCard(p, 'Journal · Timed'); const n = api.actions.length;
    await p.click('.card.open .ownact[data-act="hide"]'); await p.waitForFunction(() => ![...document.querySelectorAll('#track .card b')].some(b => /Timed/.test(b.textContent)));
    assert.deepStrictEqual(api.actions[n].match, { start: '2026-12-20 13:14', title: 'Journal · Timed' }); assert.strictEqual(api.actions[n].action, 'hide'); await p.context().close();
  });
  await t('show hidden entries brings them back faded, with Unhide', async () => {
    const p = await open(S, undefined, OWN); await p.click('#ky'); await p.check('#hidCb');
    assert.ok((await cardTitles(p)).some(x => /Secret thing/.test(x))); assert.strictEqual(await p.locator('.card.sec').count(), 1);
    await openCard(p, 'Secret thing'); const n = api.actions.length; await p.click('.card.open .ownact[data-act="unhide"]');
    await p.waitForFunction(() => !document.querySelector('.card.sec')); assert.strictEqual(api.actions[n].action, 'unhide');
    await p.reload(); await p.waitForSelector('#track .card'); assert.strictEqual(await p.isChecked('#hidCb'), true, 'the switch is remembered'); await p.context().close();
  });
  await t('delete asks first; Keep backs out without sending anything', async () => {
    const p = await open(S, undefined, OWN); await openCard(p, 'Plain event'); const n = api.actions.length;
    await p.click('.card.open .ownact[data-act="ask"]'); assert.match(await p.textContent('.card.open .own'), /Delete “Plain event” for good\?/);
    await p.click('.card.open .ownact[data-act="no"]'); assert.strictEqual(api.actions.length, n); assert.strictEqual(await p.locator('.card.open .ownact[data-act="ask"]').count(), 1); await p.context().close();
  });
  await t('delete, once confirmed, removes the card', async () => {
    const p = await open(S, undefined, OWN); await openCard(p, 'Plain event'); const n = api.actions.length;
    await p.click('.card.open .ownact[data-act="ask"]'); await p.click('.card.open .ownact[data-act="delete"]');
    await p.waitForFunction(() => ![...document.querySelectorAll('#track .card b')].some(b => /Plain event/.test(b.textContent)));
    assert.deepStrictEqual(api.actions[n], { token: PASS, action: 'delete', match: { start: '2026-10-01', title: 'Plain event' } }); await p.context().close();
  });
  await t('if the sheet refuses, the card stays and says why', async () => {
    api.failActions = true; const p = await open(S, undefined, OWN); await openCard(p, 'Plain event'); await p.click('.card.open .ownact[data-act="hide"]');
    await p.waitForFunction(() => /Not done/.test(document.querySelector('.card.open .own').textContent)); assert.match(await p.textContent('.card.open .own'), /no longer in the sheet/);
    assert.ok((await cardTitles(p)).some(x => /Plain event/.test(x))); api.failActions = false; await p.context().close();
  });
  await t('cards in the sideways view get the same links in their popup', async () => {
    const c = await ctx(undefined, OWN), p = await c.newPage(); await p.goto(base + '?hz=1&src=' + S); await p.waitForTimeout(1500);
    const ok = await p.evaluate(() => { const el = [...document.querySelectorAll('[data-w]')].find(e => /Plain event/.test(e.title || e.textContent)); if (!el) return 'no pill'; el.click(); return document.getElementById('tip').innerHTML.includes('ownact'); });
    assert.strictEqual(ok, true); await c.close();
  });

  // ---------- phones: no sideways slack ----------
  await t('on phones the page never scrolls sideways (that is what made scrolling stutter)', async () => {
    for (const width of [360, 375, 390, 414, 430]) {
      const p = await open(S, { width, height: 844 }, OWN); const sw = await p.evaluate(() => document.documentElement.scrollWidth);
      assert.ok(sw <= width, `${width}px wide phone: page is ${sw}px`); await p.context().close();
    }
  });

  await t('on a touch screen the date bar still catches up once you stop scrolling', async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    const p = await c.newPage(); await p.goto(base + '?hz=0&src=' + S); await p.waitForSelector('#track .card');
    const before = await p.textContent('#ctx');
    await p.evaluate(async () => { for (let i = 0; i < 40; i++) { _tlVS.set(_tlVS.get().VY - 60); await new Promise(r => requestAnimationFrame(r)); } });   // phones slide the timeline themselves, not the page
    await p.waitForTimeout(300); const after = await p.textContent('#ctx');
    assert.notStrictEqual(after, before); assert.ok(/\d{4}/.test(after)); await c.close();
  });

  await t('on a phone the timeline glides under a flick and the page itself never scrolls', async () => {
    const c = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    const p = await c.newPage(); await p.goto(base + '?hz=0&src=' + S); await p.waitForSelector('#track .card');
    const cdp = await c.newCDPSession(p), y0 = (await p.evaluate(() => _tlVS.get())).VY;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 200, y: 300 }] });
    for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 200, y: 300 + i * 30 }] }); await p.waitForTimeout(12); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const y1 = (await p.evaluate(() => _tlVS.get())).VY; await p.waitForTimeout(1500); const y2 = (await p.evaluate(() => _tlVS.get())).VY;
    assert.ok(y1 < y0 - 200, 'follows the finger'); assert.ok(y2 < y1 - 50, 'keeps gliding after the finger lifts');
    assert.strictEqual(await p.evaluate(() => scrollY), 0); await c.close();
  });

  await t('on a phone, love life, the journal and social media are tabs over the card column', async () => {
    const p = await open(S, { width: 390, height: 844 }); assert.strictEqual(await p.locator('#cols [data-sec]').count(), 6);   // you, love, journal, social, music, movies
    await p.evaluate(() => document.querySelector('#cols [data-sec=journal]').click()); await p.waitForTimeout(300);
    const titles = await p.evaluate(() => [...document.querySelectorAll('#track .card b')].map(b => b.textContent));
    assert.ok(titles.length && titles.every(t => /Diary|Journal/.test(t)), titles.join(' | '));
    assert.strictEqual(await p.evaluate(() => localStorage.getItem('tl-phsec')), 'journal');
    await p.evaluate(() => document.querySelector('#cols [data-sec=yours]').click()); await p.waitForTimeout(300);
    assert.ok(!(await p.evaluate(() => [...document.querySelectorAll('#track .card b')].some(b => /Diary/.test(b.textContent))))); await p.context().close();
  });
  await t('on a computer there are no tabs (love and journal have their own columns)', async () => {
    const p = await open(S); assert.strictEqual(await p.locator('#cols [data-sec]').count(), 0); await p.context().close();
  });

  // ---------- adding and editing any row ----------
  const adder = async (init = OWN) => { const p = await open(S, undefined, init); await p.click('#ad'); await p.waitForSelector('#adder:not([hidden])'); return p; };
  const lastAction = () => api.actions[api.actions.length - 1];
  const saveAdder = async (p, n) => { await p.click('#aSave'); await p.waitForFunction(() => /Saved|Not saved/.test(aMsg.textContent), null, { timeout: 8000 }); return api.actions.slice(n); };
  await t('the add button only shows when the journal script is set up', async () => {
    const a = await open(sheet({ endpoint: false })); assert.strictEqual(await a.isHidden('#ad'), true); await a.context().close();
    const b = await open(S); assert.strictEqual(await b.isVisible('#ad'), true); await b.context().close();
  });
  await t('an event: one day, optional time, in the section you pick', async () => {
    const p = await adder(); const n = api.actions.length;
    await p.fill('#aTitle', 'Got my license'); await p.fill('#aDetail', 'Riverhead'); await p.fill('#aStart', '2025-03-04'); await p.fill('#aTime', '10:30'); await p.click('[data-for=aRank] [data-v="1"]'); await p.click('.amore summary'); await p.fill('#aGroup', 'Driving');
    const [a] = await saveAdder(p, n); assert.strictEqual(a.action, 'add');
    assert.deepStrictEqual(a.fields, { start: '2025-03-04 10:30', end: '', title: 'Got my license', detail: 'Riverhead', kind: 'event', lane: '', layer: '', status: 'done', color: a.fields.color, approx: '', rank: '1', group: 'Driving', link: '', notes: '' });
    assert.match(a.fields.color, /^#[0-9A-F]{6}$/); await p.waitForEvent('load', { timeout: 6000 }); await p.context().close();
  });
  await t('History puts it in the world row; Love life and others set the section', async () => {
    const p = await adder(); let n = api.actions.length;
    await p.fill('#aTitle', 'Moon landing'); await p.fill('#aStart', '1969-07-20'); await p.click('[data-for=aLayer] [data-v="world"]');
    let [a] = await saveAdder(p, n); assert.strictEqual(a.fields.layer, 'world'); assert.strictEqual(a.fields.lane, 'world'); await p.context().close();
    const q = await adder(); n = api.actions.length; await q.fill('#aTitle', 'First kiss'); await q.fill('#aStart', '2025-01-01'); await q.click('[data-for=aLayer] [data-v="love"]');
    [a] = await saveAdder(q, n); assert.strictEqual(a.fields.layer, 'love'); assert.strictEqual(a.fields.lane, ''); await q.context().close();
  });
  await t('a time period has an end, or is ongoing', async () => {
    const p = await adder(); let n = api.actions.length; await p.click('[data-k=period]'); assert.strictEqual(await p.isVisible('#aEnd'), true); assert.strictEqual(await p.isVisible('#aTime'), false);
    await p.fill('#aTitle', 'Madrid trip'); await p.fill('#aStart', '2026-12-24'); await p.fill('#aEnd', '2027-01-06');
    let [a] = await saveAdder(p, n); assert.strictEqual(a.fields.end, '2027-01-06'); assert.strictEqual(a.fields.kind, 'event'); assert.strictEqual(a.fields.status, 'done'); await p.context().close();
    const q = await adder(); n = api.actions.length; await q.click('[data-k=period]'); await q.fill('#aTitle', 'Columbia'); await q.fill('#aStart', '2025-08-24'); await q.check('#aOngoing');
    assert.strictEqual(await q.isDisabled('#aEnd'), true); [a] = await saveAdder(q, n); assert.strictEqual(a.fields.end, 'ongoing'); await q.context().close();
  });
  await t('a future date counts as planned on its own; the planned box forces it', async () => {
    const p = await adder(); const n = api.actions.length; await p.fill('#aTitle', 'Graduate'); await p.fill('#aStart', '2029-05-16');
    const [a] = await saveAdder(p, n); assert.strictEqual(a.fields.status, ''); await p.context().close();
    const q = await adder(); const m = api.actions.length; await q.fill('#aTitle', 'Maybe'); await q.fill('#aStart', '2020-01-01'); await q.check('#aPlanned');
    const [b] = await saveAdder(q, m); assert.strictEqual(b.fields.status, 'planned'); await q.context().close();
  });
  await t('a bar goes in the row you pick, takes that row’s usual color, and family rows get the family section', async () => {
    const p = await adder(); let n = api.actions.length; await p.click('[data-k=bar]'); await p.click('[data-for=aLane] [data-v="home"]');
    assert.strictEqual(await p.inputValue('#aColor'), '#abcdef', 'most common color in that row');
    await p.fill('#aTitle', 'New apartment'); await p.fill('#aStart', '2027-06-01'); await p.check('#aOngoing');
    let [a] = await saveAdder(p, n); assert.deepStrictEqual([a.fields.kind, a.fields.lane, a.fields.layer, a.fields.end, a.fields.color], ['era', 'home', '', 'ongoing', '#ABCDEF']); await p.context().close();
    const q = await adder(); n = api.actions.length; await q.click('[data-k=bar]'); await q.click('[data-for=aLane] [data-v="mom"]'); await q.fill('#aTitle', 'Job'); await q.fill('#aStart', '2019-01-01'); await q.fill('#aEnd', '2020-01-01');
    [a] = await saveAdder(q, n); assert.strictEqual(a.fields.layer, 'family'); await q.context().close();
  });
  await t('a color you choose is not overwritten when you change rows', async () => {
    const p = await adder(); await p.click('[data-k=bar]'); await p.evaluate(() => { aColor.value = '#123456'; aColor.dispatchEvent(new Event('input')); });
    await p.click('[data-for=aLane] [data-v="home"]'); assert.strictEqual(await p.inputValue('#aColor'), '#123456'); await p.context().close();
  });
  await t('an event picks a type, and each type has its standard color', async () => {
    const p = await adder(); assert.strictEqual(await p.textContent('#aSwL'), 'Type');
    const names = await p.$$eval('#aSw button', bs => bs.map(b => b.textContent));
    assert.deepStrictEqual(names, ['Milestone', 'Trip or outing', 'Music', 'Honor', 'Armando', 'Mom', 'Dad', 'Bruno']);
    assert.strictEqual(await p.inputValue('#aColor'), '#2c2c2a', 'a plain event starts as a milestone');
    await p.fill('#aTitle', 'Trip to Boston'); assert.strictEqual(await p.inputValue('#aColor'), '#1d9e75', 'a trip is green');
    await p.fill('#aTitle', 'Conan Gray concert'); assert.strictEqual(await p.inputValue('#aColor'), '#d85a30', 'music is orange');
    await p.click('#aSw button:has-text("Mom")'); await p.fill('#aTitle', 'Trip to Tampico'); assert.strictEqual(await p.inputValue('#aColor'), '#d99a1e', 'a type you pick stays');
    await p.click('[data-for=aLayer] [data-v="love"]');
    assert.deepStrictEqual(await p.$$eval('#aSw button', bs => bs.map(b => b.textContent)), ['Love', 'Hard time']);
    await p.context().close();
  });
  await t('a love-life event starts pink', async () => {
    const p = await adder(); await p.click('[data-for=aLayer] [data-v="love"]'); assert.strictEqual(await p.inputValue('#aColor'), '#d4537e'); await p.context().close();
  });
  await t('a person adds “Name born”, and “Name died” when there is a date', async () => {
    const p = await adder(); const n = api.actions.length; await p.click('[data-k=person]');
    assert.strictEqual(await p.textContent('#aTitleL'), 'Name (as you call them)'); await p.fill('#aTitle', 'Tía Rosa'); await p.fill('#aDetail', "Rosa Guzmán · Mom's aunt");
    await p.fill('#aStart', '1950-04-03'); await p.click('[data-for=aSide] [data-v="mom side"]'); await p.fill('#aDied', '2019-09-09');
    const acts = await saveAdder(p, n); assert.strictEqual(acts.length, 2);
    assert.deepStrictEqual([acts[0].fields.title, acts[0].fields.layer, acts[0].fields.lane, acts[0].fields.start], ['Tía Rosa born', 'relatives', 'mom side', '1950-04-03']);
    assert.deepStrictEqual([acts[1].fields.title, acts[1].fields.start, acts[1].fields.lane], ['Tía Rosa died', '2019-09-09', 'mom side']); await p.context().close();
  });
  await t('there is no Dot option (dots are only birthdays)', async () => {
    const p = await adder(); assert.strictEqual(await p.locator('#aForm .akinds [data-k=dot]').count(), 0); assert.strictEqual(await p.locator('#aForm .akinds button').count(), 5); await p.context().close();
  });
  await t('Journal entry opens the book and quill', async () => {
    const p = await adder(); await p.click('[data-k=journal]'); assert.strictEqual(await p.isHidden('#adder'), true); assert.strictEqual(await p.isVisible('#quill'), true); await p.context().close();
  });
  await t('nothing is sent without a title, or with the end before the start', async () => {
    const p = await adder(); const n = api.actions.length; await p.fill('#aTitle', ''); await p.click('#aSave'); assert.strictEqual(api.actions.length, n);
    await p.click('[data-k=period]'); await p.fill('#aTitle', 'Backwards'); await p.fill('#aStart', '2020-05-05'); await p.fill('#aEnd', '2020-01-01'); await p.click('#aSave');
    assert.match(await p.textContent('#aMsg'), /before the start/); assert.strictEqual(api.actions.length, n); await p.context().close();
  });
  await t('without a remembered passphrase it asks first', async () => {
    const p = await adder(''); const n = api.posts; await p.fill('#aTitle', 'x'); await p.click('#aSave');
    assert.strictEqual(await p.isVisible('#aPass'), true); assert.strictEqual(api.posts, n); await p.context().close();
  });
  await t('a photo is locked, uploaded, and set as the row’s photo', async () => {
    const p = await adder(); const n = api.actions.length, f0 = api.n; await p.fill('#aTitle', 'With photo'); await p.fill('#aStart', '2024-01-01');
    await p.click('.amore summary'); await p.setInputFiles('#aPhoto', [{ name: 'a.png', mimeType: 'image/png', buffer: PNG }]);
    const [a] = await saveAdder(p, n); const m = /^enc:drv\/(F\d+)\.(F\d+)\.bin$/.exec(a.fields.photo); assert.ok(m, a.fields.photo); assert.strictEqual(api.n - f0, 2);
    assert.strictEqual(decrypt(api.files[m[1]]).subarray(0, 2).toString('hex'), 'ffd8'); await p.context().close();
  });
  await t('edit opens the form filled in, and keeps a month-only date as it was', async () => {
    const p = await open(S, undefined, OWN); await openCard(p, 'Month thing'); await p.click('.card.open .ownact[data-act="edit"]');
    assert.strictEqual(await p.textContent('#aTtl'), 'Edit'); assert.strictEqual(await p.getAttribute('[data-k=period]', 'aria-checked'), 'true');
    assert.strictEqual(await p.inputValue('#aTitle'), 'Month thing'); assert.strictEqual(await p.inputValue('#aGroup'), 'Summer'); assert.strictEqual(await p.isChecked('#aApprox'), true);
    assert.strictEqual(await p.inputValue('#aLink'), 'https://example.com/x'); assert.strictEqual(await p.isVisible('[data-k=journal]'), false);
    await p.fill('#aDetail', 'changed'); const n = api.actions.length; const [a] = await saveAdder(p, n);
    assert.strictEqual(a.action, 'update'); assert.deepStrictEqual(a.match, { start: '2023-08', title: 'Month thing' });
    assert.strictEqual(a.fields.start, '2023-08', 'month-only start kept'); assert.strictEqual(a.fields.end, '2023-09'); assert.strictEqual(a.fields.detail, 'changed'); await p.context().close();
  });
  await t('editing a date you change writes the new full date', async () => {
    const p = await open(S, undefined, OWN); await openCard(p, 'Month thing'); await p.click('.card.open .ownact[data-act="edit"]');
    await p.fill('#aStart', '2023-08-15'); const n = api.actions.length; const [a] = await saveAdder(p, n); assert.strictEqual(a.fields.start, '2023-08-15'); await p.context().close();
  });
  await t('a timed entry edits with its time', async () => {
    const p = await open(S, undefined, OWN); await openCard(p, 'Journal · Timed'); await p.click('.card.open .ownact[data-act="edit"]');
    assert.strictEqual(await p.inputValue('#aStart'), '2026-12-20'); assert.strictEqual(await p.inputValue('#aTime'), '13:14'); assert.strictEqual(await p.inputValue('#aLayer'), 'journal');
    const n = api.actions.length; const [a] = await saveAdder(p, n); assert.strictEqual(a.fields.start, '2026-12-20 13:14'); assert.strictEqual(a.fields.layer, 'journal'); assert.ok(!('entry' in a.fields)); await p.context().close();
  });

  // ---------- relatives ----------
  const openRelatives = p => p.evaluate(() => document.querySelector('#cols [data-g=Relatives]').click());
  await t('a relative’s name opens their born card, with edit', async () => {
    const p = await open(S, undefined, OWN); await openRelatives(p); await p.waitForSelector('#cols em.rel');
    await p.evaluate(() => [...document.querySelectorAll('#cols em.rel')].find(e => e.title === 'Abuelito').click());
    await p.waitForFunction(() => { const c = document.querySelector('.card.open'); return c && /Abuelito born/.test(c.textContent); }, null, { timeout: 5000 });
    await p.click('.card.open .ownact[data-act="edit"]');
    assert.strictEqual(await p.getAttribute('[data-k=person]', 'aria-checked'), 'true'); assert.strictEqual(await p.inputValue('#aTitle'), 'Abuelito'); assert.strictEqual(await p.inputValue('#aSide'), 'dad side');
    assert.strictEqual(await p.textContent('#aStartL'), 'Born'); assert.strictEqual(await p.isVisible('#aDied'), false, 'died is its own row when editing');
    await p.fill('#aTitle', 'Abuelo'); const n = api.actions.length; const [a] = await saveAdder(p, n);
    assert.deepStrictEqual(a.match, { start: '1943-01-15', title: 'Abuelito born' }); assert.strictEqual(a.fields.title, 'Abuelo born'); assert.strictEqual(a.fields.layer, 'relatives'); await p.context().close();
  });
  await t('editing a relative’s died row keeps it a died row', async () => {
    const p = await open(S, undefined, OWN + ";localStorage.setItem('tl-py','2000')"); await openRelatives(p); await p.waitForTimeout(300); await openCard(p, 'Abuelito died'); await p.click('.card.open .ownact[data-act="edit"]');
    assert.strictEqual(await p.inputValue('#aTitle'), 'Abuelito'); const n = api.actions.length; const [a] = await saveAdder(p, n);
    assert.strictEqual(a.fields.title, 'Abuelito died'); assert.strictEqual(a.fields.start, '2020-02-02'); await p.context().close();
  });
  await t('sideways, a relative’s name opens their popup with edit', async () => {
    const c = await ctx(undefined, OWN), p = await c.newPage(); await p.goto(base + '?hz=1&src=' + S); await p.waitForTimeout(1200);
    await p.evaluate(() => document.querySelector('.hgrp[data-g=Relatives]').click()); await p.waitForTimeout(400);
    await p.evaluate(() => [...document.querySelectorAll('.hlab.rel b')].find(b => b.textContent === 'Abuelito').click());
    await p.waitForFunction(() => /Abuelito born/.test(tip.innerHTML) && /ownact/.test(tip.innerHTML), null, { timeout: 5000 }); await c.close();
  });

  // ---------- the reader ----------
  const readBook = async (p, title) => p.evaluate(t => { for (let k = 0; k < 30; k++) { const a = document.createElement('a'); a.className = 'readbook'; a.dataset.bk = k; document.body.appendChild(a); a.click(); a.remove(); if (bkTtl.textContent.includes(t)) return k; bkDone.click(); } return -1; }, title);
  await t('a long entry reads as a two-page spread that pages to the end', async () => {
    const p = await open(S); assert.ok(await readBook(p, '14th birthday') >= 0); await p.waitForTimeout(300);
    const a = await p.evaluate(() => [bkPg.textContent, bkPg2.textContent, bkPrev.disabled]); assert.match(a[0], /^Page 1 of \d+$/); assert.match(a[1], /^Page 2 of/); assert.ok(a[2]);
    const text = await p.evaluate(() => { let all = ''; for (let i = 0; i < 40; i++) { all += bkTx.textContent + ' ' + bkTx2.textContent + ' '; if (bkNext.disabled) break; bkNext.click(); } return all; });
    assert.ok(text.includes('Sentence number 1 ') && text.includes('The last paragraph.')); await p.keyboard.press('Escape'); assert.ok(await p.isHidden('#book')); await p.context().close();
  });
  await t('a locked photo from Drive unlocks into the book', async () => {
    const p = await open(S); await readBook(p, 'beach day'); await p.waitForTimeout(200);
    const src = await p.evaluate(async () => { const pg = [bkTx, bkTx2]; for (let i = 0; i < 5; i++) { await new Promise(r => setTimeout(r, 300)); const im = document.querySelector('#book .bkm img'); if (im) return im.src; } return ''; });
    assert.match(src, /^blob:/); await p.context().close();
  });
  await t('without the key the book says the photo is locked', async () => {
    const p = await open(sheet({ key: false })); await readBook(p, 'beach day'); await p.waitForTimeout(800);
    assert.match(await p.evaluate(() => document.querySelector('#book').textContent), /locked/); await p.context().close();
  });

  await browser.close(); apiServer.close(); site.close();
  console.log(`${pass}/${pass + fail} quill and book cases pass`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
