// Tests for the shareable version of the timeline: tools/public-timeline.mjs (what leaves the sheet)
// and the link /t#v=<share key> (what someone you send it to sees).
// Run: node tests/shared.test.js   (the browser part needs Playwright: npm i -g playwright && npx playwright install chromium)
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert');
const ROOT = path.join(__dirname, '..');

const HEAD = ['start', 'end', 'title', 'detail', 'kind', 'status', 'color', 'link', 'photo', 'notes', 'lane', 'open', 'approx', 'layer', 'group', 'rank', 'entry', 'media', 'hidden', 'private'];
const row = o => HEAD.map(h => o[h] ?? '');
const K_OWN = crypto.randomBytes(32), K_PUB = crypto.randomBytes(32), K_SHARE = crypto.randomBytes(32), SHARE64 = K_SHARE.toString('base64url');
const lock = (key, buf) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); return Buffer.concat([iv, c.update(buf), c.final(), c.getAuthTag()]); };
const JPEG = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACv/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z', 'base64');

const SHEET = [HEAD,
  row({ title: 'journal endpoint', detail: 'https://script.google.com/macros/s/SECRET/exec' }),
  row({ start: '2007-05-14', title: 'Born', kind: 'event', open: 'yes' }),
  row({ start: '2026-10-01', title: 'Plain event', detail: 'with a one-line description', kind: 'event', rank: '1', photo: 'enc:img/b/pub1.bin', media: 'enc:img/b/pub1.bin' }),
  row({ start: '2026-10-02', title: 'Private thing', kind: 'event', rank: '1', private: 'yes', photo: 'enc:img/b/own1.bin' }),
  row({ start: '2026-10-03', title: 'Hidden thing', kind: 'event', rank: '1', hidden: 'yes' }),
  row({ start: '2026-10-04', title: 'Diary · a day', kind: 'event', layer: 'journal', rank: '1', entry: 'Dear diary.' }),
  row({ start: '2026-10-05', title: 'Entry without the layer', kind: 'event', rank: '1', entry: 'Still a diary.' }),
  row({ start: '2020-08-31', title: 'Dog', kind: 'event', rank: '1', notes: 'a private note', private: 'notes' }),
  row({ start: '2028-06-01', title: 'Internship', kind: 'event', rank: '1', notes: 'Without a strong GPA, smaller companies' }),
  row({ start: '2025-03-27', title: 'Admitted somewhere', kind: 'event', rank: '1', detail: 'Engineering · about $5k/year after aid', notes: 'Decision that evening. Financial aid letter the next day.' }),
  row({ start: '2029-10-01', title: 'Start retirement savings', kind: 'event', rank: '1' }),
  row({ title: 'share key', detail: SHARE64 }),
  row({ title: 'photo key', detail: K_OWN.toString('base64url') }),
  row({ title: 'public photo key', detail: K_PUB.toString('base64url'), notes: 'about the keys' }),
];

let pass = 0, fail = 0;
async function t(name, f) { try { await f(); pass++; } catch (e) { fail++; console.log('FAIL', name, '\n  ', (e.message || e).split('\n').slice(0, 6).join('\n   ')); } }

(async () => {
  const { toPublic } = await import(path.join(ROOT, 'tools/public-timeline.mjs'));
  const pub = toPublic(SHEET.map(r => r.slice()));
  const titles = pub.slice(1).map(r => r[pub[0].indexOf('title')]);

  await t('the public file keeps ordinary rows', async () => { assert.ok(titles.includes('Born') && titles.includes('Plain event') && titles.includes('Dog')); });
  await t('private, hidden and journal rows stay out', async () => {
    for (const x of ['Private thing', 'Hidden thing', 'Diary · a day', 'Entry without the layer', 'journal endpoint']) assert.ok(!titles.includes(x), x);
  });
  await t('your own photo key stays out; the public key goes in as the photo key', async () => {
    const flat = pub.flat().join('\n');
    assert.ok(!flat.includes(K_OWN.toString('base64url')), 'own key leaked');
    assert.ok(!flat.includes('SECRET'), 'endpoint leaked');
    assert.deepStrictEqual(titles.filter(x => /key/.test(x)), ['photo key']);
    assert.ok(flat.includes(K_PUB.toString('base64url')));
  });
  await t('the share key stays out, and notes about the GPA are blanked', async () => {
    const flat = pub.flat().join('\n'); assert.ok(!flat.includes(SHARE64)); assert.ok(!/GPA/.test(flat)); assert.ok(titles.includes('Internship'));
  });
  await t('money comes out: the parts of a detail or note about it, and rows that are about it', async () => {
    const r = pub.find(x => x[pub[0].indexOf('title')] === 'Admitted somewhere');
    assert.strictEqual(r[pub[0].indexOf('detail')], 'Engineering'); assert.strictEqual(r[pub[0].indexOf('notes')], 'Decision that evening.');
    assert.ok(!titles.includes('Start retirement savings'));
  });
  await t('the entry, private and hidden columns are dropped, and "private: notes" blanks the notes', async () => {
    assert.ok(!pub[0].includes('entry') && !pub[0].includes('private') && !pub[0].includes('hidden'));
    const dog = pub.find(r => r[pub[0].indexOf('title')] === 'Dog'); assert.strictEqual(dog[pub[0].indexOf('notes')], '');
    assert.ok(!pub.flat().join(' ').includes('about the keys'));
  });
  await t('the real t/shared.bin is locked: no readable rows in it', async () => {
    const b = fs.readFileSync(path.join(ROOT, 't/shared.bin')); assert.ok(b.length > 1000);
    assert.ok(!/photo key|journal|Diary|Born/.test(b.toString('latin1')));
    assert.ok(!fs.existsSync(path.join(ROOT, 't/public.csv')), 'no readable copy left behind');
  });

  // ---------- the page ----------
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('Playwright is not installed: skipping the page tests.'); return done(); }
  const csv = rows => rows.map(r => r.map(v => /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v).join(',')).join('\n');
  const FULL = csv(SHEET), SHARED = lock(K_SHARE, Buffer.from(csv(pub)));
  const site = http.createServer((req, res) => {
    const u = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (u === '/t/shared.bin') { res.writeHead(200); return res.end(SHARED); }
    if (u === '/t/full.csv') { res.writeHead(200, { 'Content-Type': 'text/csv' }); return res.end(FULL); }
    if (u === '/img/b/pub1.bin') { res.writeHead(200); return res.end(lock(K_PUB, JPEG)); }
    if (u === '/img/b/own1.bin') { res.writeHead(200); return res.end(lock(K_OWN, JPEG)); }
    let f = path.join(ROOT, u); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': /\.html$/.test(f) ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => site.listen(0, r));
  const base = `http://localhost:${site.address().port}/t/`, browser = await chromium.launch();
  const open = async (q, store, wait = true) => { const c = await browser.newContext({ viewport: { width: 1280, height: 900 } }); await c.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    if (store) await c.addInitScript(s => { try { localStorage.setItem('tl-id', s); } catch (e) {} }, store);
    const p = await c.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.goto(base + q); if (wait) await p.waitForFunction(() => document.querySelector('#track .card')); return p; };
  const text = p => p.evaluate(() => document.getElementById('track').textContent);

  await t('the share link opens the trimmed version', async () => {
    const p = await open('?hz=0#v=' + SHARE64); const s = await text(p);
    assert.ok(/Plain event/.test(s)); assert.ok(!/Private thing|Hidden thing|Diary/.test(s));
    assert.strictEqual(await p.evaluate(() => document.documentElement.classList.contains('pub')), true);
    assert.strictEqual(await p.isHidden('#jw'), true, 'no quill'); assert.strictEqual(await p.isHidden('#ad'), true, 'no add button');
    assert.deepStrictEqual(p.errs, []); await p.context().close();
  });
  await t('the public key unlocks the shared photos', async () => {
    const p = await open('?hz=0#v=' + SHARE64); const ok = await p.evaluate(async () => !!(await _tlDecrypt('img/b/pub1.bin')));
    assert.strictEqual(ok, true); await p.context().close();
  });
  await t('the public key cannot open a private photo', async () => {
    const p = await open('?hz=0#v=' + SHARE64); const ok = await p.evaluate(async () => !!(await _tlDecrypt('img/b/own1.bin')));
    assert.strictEqual(ok, false); await p.context().close();
  });
  await t('your full version opens both kinds of photo and shows everything', async () => {
    const p = await open('?hz=0&src=/t/full.csv'); const s = await text(p);
    assert.ok(/Private thing/.test(s) && /Plain event/.test(s));
    const ok = await p.evaluate(async () => [!!(await _tlDecrypt('img/b/pub1.bin')), !!(await _tlDecrypt('img/b/own1.bin'))]);
    assert.deepStrictEqual(ok, [true, true]); await p.context().close();
  });
  await t('an open card shows its description once, not again after the date', async () => {
    const p = await open('?hz=0&src=/t/full.csv');
    await p.evaluate(() => [...document.querySelectorAll('#track .card')].find(c => /Plain event/.test(c.textContent)).click());
    await p.waitForSelector('#track .card.open');
    const txt = await p.evaluate(() => document.querySelector('#track .card.open').innerText);
    assert.strictEqual(txt.split('with a one-line description').length - 1, 1, txt); await p.context().close();
  });
  await t('the share link works on your own device too, and does not replace your saved sheet', async () => {
    const p = await open('?hz=0#v=' + SHARE64, 'some-sheet-id'); const s = await text(p);
    assert.ok(/Plain event/.test(s) && !/Private thing/.test(s));
    assert.strictEqual(await p.evaluate(() => localStorage.getItem('tl-id')), 'some-sheet-id'); await p.context().close();
  });
  await t('a wrong share key opens nothing', async () => {
    const p = await open('?hz=0#v=' + crypto.randomBytes(32).toString('base64url'), '', false); await p.waitForTimeout(800);
    assert.strictEqual(await p.$('#track .card'), null); await p.context().close();
  });
  await t('/t with no link at all shows no timeline', async () => {
    const p = await open('?hz=0', '', false); await p.waitForTimeout(800);
    assert.strictEqual(await p.$('#track .card'), null); await p.context().close();
  });
  await browser.close(); site.close(); done();
  function done() { console.log(`${pass}/${pass + fail} shareable-version cases pass`); process.exit(fail ? 1 : 0); }
})();
