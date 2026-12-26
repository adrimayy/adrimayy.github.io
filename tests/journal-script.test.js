// Tests for the journal Apps Script (tools/journal-apps-script.gs). Run: node tests/journal-script.test.js
// Google's services are replaced by small fakes (a sheet with the timeline's header row, a Drive folder, script
// properties), so the script's own code runs unchanged.
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'tools', 'journal-apps-script.gs'), 'utf8');

const HEAD = ['start', 'end', 'title', 'detail', 'kind', 'status', 'color', 'link', 'photo', 'notes', 'lane', 'open', 'approx', 'layer', 'group', 'rank', 'entry', 'media'];
function world({ pass = 'open sesame', tz = 'America/New_York' } = {}) {
  const props = { JOURNAL_PASSPHRASE: pass }, rows = [HEAD.slice()], files = {}, folders = {};
  let nid = 0, locks = 0;
  const mkFolder = name => { const id = 'fold' + (++nid); folders[id] = { getId: () => id, name, createFile: blob => { const fid = 'file' + (++nid); files[fid] = { id: fid, bytes: blob.bytes, parent: id }; return { getId: () => fid }; } }; return folders[id]; };
  const fmt = (d, z, pat) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'long' }).formatToParts(d).map(x => [x.type, x.value]));
    if (pat === 'yyyy-MM-dd') return `${p.year}-${p.month}-${p.day}`;
    if (pat === 'EEEE, MMMM d, yyyy') return `${p.weekday}, ${new Intl.DateTimeFormat('en-US', { timeZone: z, month: 'long' }).format(d)} ${+p.day}, ${p.year}`;
    throw new Error('pattern ' + pat);
  };
  const g = {
    ContentService: { MimeType: { JSON: 'json', TEXT: 'text' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) },
    Session: { getScriptTimeZone: () => tz },
    Utilities: {
      formatDate: fmt, getUuid: () => 'uuid' + (++nid),
      base64Decode: s => [...Buffer.from(s, 'base64')], base64Encode: b => Buffer.from(b).toString('base64'),
      newBlob: (bytes, type, name) => ({ bytes, type, name }),
    },
    LockService: { getScriptLock: () => ({ waitLock: () => { locks++; }, releaseLock: () => { locks--; } }) },
    SpreadsheetApp: { openById: id => id === 'SHEET123' ? g.SpreadsheetApp.getActive() : (() => { throw new Error('no sheet ' + id); })(), getActive: () => ({ getSheetByName: n => n !== 'Untitled' ? null : {
      getLastColumn: () => rows[0].length, getLastRow: () => rows.length,
      getRange: (r, c, nr = 1, nc = 1) => ({ getValues: () => rows.slice(r - 1, r - 1 + nr).map(x => x.slice(c - 1, c - 1 + nc)), setValue: v => { while (rows[r - 1].length < c) rows[r - 1].push(''); rows[r - 1][c - 1] = v; } }),
      getDataRange: () => ({ getDisplayValues: () => { const w = Math.max(...rows.map(x => x.length)); return rows.map(x => Array.from({ length: w }, (_, i) => String(x[i] ?? '').replace(/^'/, ''))); } }),
      deleteRow: n => { rows.splice(n - 1, 1); },
      appendRow: r => rows.push(r) } }) },
    DriveApp: {
      createFolder: mkFolder,
      getFolderById: id => { if (!folders[id]) throw new Error('no folder'); return folders[id]; },
      getFileById: id => { const f = files[id]; if (!f) throw new Error('no file'); return { setTrashed: v => { f.trashed = v; }, getBlob: () => ({ getBytes: () => f.bytes }), getParents: () => { let done = false; return { hasNext: () => !done, next: () => { done = true; return folders[f.parent]; } }; } }; },
    },
  };
  const fn = new Function(...Object.keys(g), src + '\nreturn { doPost, doGet };')(...Object.values(g));
  const post = body => JSON.parse(fn.doPost({ postData: { contents: typeof body === 'string' ? body : JSON.stringify(body) } }).text);
  const get = f => fn.doGet({ parameter: f == null ? {} : { f } }).text;
  const row = n => Object.fromEntries(HEAD.map((h, i) => [h, rows[n][i]]));
  return { post, get, rows, row, props, files, folders, addOutside: () => { const o = mkFolder('elsewhere'); return o.createFile({ bytes: [1, 2, 3] }).getId(); }, locks: () => locks };
}

let pass = 0, fail = 0;
const t = (name, f) => { try { f(); pass++; } catch (e) { fail++; console.log('FAIL', name, '\n  ', e.message); } };
const P = 'open sesame';

t('wrong passphrase is refused and writes nothing', () => {
  const w = world(); const r = w.post({ token: 'nope', text: 'hi' });
  assert.deepStrictEqual(r, { ok: false, error: 'wrong passphrase' }); assert.strictEqual(w.rows.length, 1);
});
t('no passphrase set is refused even with an empty token', () => {
  const w = world({ pass: null }); assert.strictEqual(w.post({ token: '', text: 'hi' }).ok, false);
  assert.match(w.post({ token: undefined, text: 'hi' }).error, /no passphrase/);
});
t('garbage body is a bad request', () => { assert.deepStrictEqual(world().post('not json'), { ok: false, error: 'bad request' }); });
t('check only confirms the passphrase', () => { const w = world(); assert.deepStrictEqual(w.post({ token: P, check: 1 }), { ok: true }); assert.strictEqual(w.rows.length, 1); });
t('an empty entry is refused', () => { const w = world(); assert.match(w.post({ token: P, text: '  \n ' }).error, /empty/); assert.strictEqual(w.rows.length, 1); });

t('an entry becomes one journal row in the right columns', () => {
  const w = world(); const r = w.post({ token: P, date: '2026-12-26', title: 'Madrid', text: 'Went to the Prado.\r\n\r\nThen churros.' });
  assert.deepStrictEqual(r, { ok: true, row: 2 });
  const x = w.row(1);
  assert.strictEqual(x.start, "'2026-12-26"); assert.strictEqual(x.title, 'Journal · Madrid');
  assert.strictEqual(x.detail, 'Went to the Prado. Then churros.');
  assert.strictEqual(x.kind, 'event'); assert.strictEqual(x.status, 'done'); assert.strictEqual(x.layer, 'journal');
  assert.strictEqual(x.group, 'Journal 2026'); assert.strictEqual(x.rank, '3');
  assert.strictEqual(x.entry, 'Saturday, December 26, 2026\n\nMadrid\n\nWent to the Prado.\n\nThen churros.');
  assert.strictEqual(x.media, ''); assert.strictEqual(x.photo, '');
});
t('without a title the start of the text is the title and there is no detail', () => {
  const w = world(); w.post({ token: P, date: '2026-01-05', text: 'A long first sentence that keeps going past forty characters for sure.' });
  const x = w.row(1); assert.strictEqual(x.title, 'Journal · A long first sentence that keeps going…'); assert.strictEqual(x.detail, '');
  assert.ok(x.entry.startsWith('Monday, January 5, 2026\n\nA long'));
});
t('a missing or malformed date falls back to today in the script time zone', () => {
  const w = world(); w.post({ token: P, date: '12/26/2026', text: 'x' });
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new Date());
  assert.strictEqual(w.row(1).start, "'" + today);
});
t('the weekday heading is the date written, not the day before (no UTC slip)', () => {
  const w = world({ tz: 'Pacific/Honolulu' }); w.post({ token: P, date: '2024-06-17', text: 'x' });
  assert.ok(w.row(1).entry.startsWith('Monday, June 17, 2024'));
});
t('long titles are cut at 120 characters', () => {
  const w = world(); w.post({ token: P, date: '2026-01-01', title: 'y'.repeat(300), text: 'x' }); assert.strictEqual(w.row(1).title, 'Journal · ' + 'y'.repeat(120));
});
t('columns are found by header name, so a reordered sheet still lines up', () => {
  const w = world(); const order = w.rows[0]; order.reverse();
  w.post({ token: P, date: '2026-02-02', title: 'T', text: 'body' });
  const x = Object.fromEntries(order.map((h, i) => [h, w.rows[1][i]]));
  assert.strictEqual(x.title, 'Journal · T'); assert.strictEqual(x.layer, 'journal'); assert.strictEqual(x.start, "'2026-02-02");
});
t('the lock is always released', () => { const w = world(); w.post({ token: P, text: 'x' }); assert.strictEqual(w.locks(), 0); });

t('an upload lands in the media folder and comes back byte for byte', () => {
  const w = world(); const bytes = Buffer.from([0, 255, 7, 42, 128, 3]);
  const r = w.post({ token: P, upload: bytes.toString('base64') }); assert.ok(r.ok && r.id);
  const folderId = w.props.MEDIA_FOLDER_ID; assert.ok(folderId); assert.strictEqual(w.files[r.id].parent, folderId);
  assert.deepStrictEqual(Buffer.from(w.get(r.id), 'base64'), bytes);
  const r2 = w.post({ token: P, upload: 'AAAA' }); assert.strictEqual(w.files[r2.id].parent, folderId, 'reuses the same folder');
});
t('uploads need the passphrase', () => { const w = world(); assert.strictEqual(w.post({ token: 'x', upload: 'AAAA' }).ok, false); assert.strictEqual(Object.keys(w.files).length, 0); });
t('doGet never hands out a file from outside the media folder', () => {
  const w = world(); w.post({ token: P, upload: 'AAAA' }); const outside = w.addOutside();
  assert.strictEqual(w.get(outside), '{"ok":false}'); assert.strictEqual(w.get('doesnotexist'), '{"ok":false}'); assert.strictEqual(w.get(null), '{"ok":false}');
});
t('media paths are kept, bad ones dropped, and the first photo becomes the card photo', () => {
  const w = world();
  const good = ['enc:drv/AbC_1-2.DeF_3.v.bin', 'enc:drv/Th_1.Fu-2.bin', 'enc:drv/x.y.bin'];
  const bad = ['https://evil.example/a.jpg', 'enc:img/b/abc.bin', 'enc:drv/../../x.bin', 'enc:drv/a.b.c.bin', 'drv/a.b.bin'];
  w.post({ token: P, text: 'x', media: [good[0], bad[0], good[1], bad[1], bad[2], good[2], bad[3], bad[4], 42] });
  const x = w.row(1); assert.strictEqual(x.media, good.join(' | ')); assert.strictEqual(x.photo, good[1]);
});
t('a video-only entry has media but no card photo', () => {
  const w = world(); w.post({ token: P, text: 'x', media: ['enc:drv/a.a.v.bin'] }); assert.strictEqual(w.row(1).photo, ''); assert.strictEqual(w.row(1).media, 'enc:drv/a.a.v.bin');
});

t('a script kept outside the sheet writes to the sheet named by SHEET_ID', () => {
  const w = world(); w.props.SHEET_ID = 'SHEET123'; const r = w.post({ token: P, date: '2026-12-26', text: 'from Gmail' });
  assert.ok(r.ok); assert.strictEqual(w.row(1).entry, 'Saturday, December 26, 2026\n\nfrom Gmail');
});

t('a time of day goes into the start and the heading', () => {
  const w = world(); w.post({ token: P, date: '2026-12-26', time: '13:14', text: 'lunch' }); w.post({ token: P, date: '2026-12-26', time: '00:05', text: 'late' });
  assert.strictEqual(w.row(1).start, "'2026-12-26 13:14"); assert.ok(w.row(1).entry.startsWith('Saturday, December 26, 2026 · 1:14 pm\n\n'));
  assert.ok(w.row(2).entry.startsWith('Saturday, December 26, 2026 · 12:05 am'));
});
t('a malformed time is ignored', () => {
  const w = world(); w.post({ token: P, date: '2026-12-26', time: '25:99', text: 'x' }); w.post({ token: P, date: '2026-12-26', time: '1pm', text: 'y' });
  assert.strictEqual(w.row(1).start, "'2026-12-26"); assert.strictEqual(w.row(2).start, "'2026-12-26");
});

// ---- hide, unhide, delete ----
const seed = w => { w.post({ token: P, date: '2026-01-01', title: 'One', text: 'a' }); w.post({ token: P, date: '2026-01-02', time: '09:30', title: 'Two', text: 'b', media: ['enc:drv/T1.F1.bin'] }); w.post({ token: P, date: '2026-01-03', title: 'Three', text: 'c' }); };
t('changing rows needs the passphrase', () => {
  const w = world(); seed(w); assert.strictEqual(w.post({ token: 'x', action: 'delete', match: { start: '2026-01-01', title: 'Journal · One' } }).ok, false); assert.strictEqual(w.rows.length, 4);
});
t('hide adds a hidden column the first time and marks only that row; unhide clears it', () => {
  const w = world(); seed(w);
  assert.deepStrictEqual(w.post({ token: P, action: 'hide', match: { start: '2026-01-02 09:30', title: 'Journal · Two' } }), { ok: true });
  const iH = w.rows[0].indexOf('hidden'); assert.strictEqual(iH, HEAD.length, 'new column at the end'); assert.strictEqual(w.rows[2][iH], 'yes'); assert.ok(!w.rows[1][iH] && !w.rows[3][iH]);
  w.post({ token: P, action: 'hide', match: { start: '2026-01-01', title: 'Journal · One' } }); assert.strictEqual(w.rows[0].filter(h => h === 'hidden').length, 1, 'no second hidden column');
  w.post({ token: P, action: 'unhide', match: { start: '2026-01-02 09:30', title: 'Journal · Two' } }); assert.strictEqual(w.rows[2][iH], '');
});
t('delete removes just that row', () => {
  const w = world(); seed(w); const r = w.post({ token: P, action: 'delete', match: { start: '2026-01-02 09:30', title: 'Journal · Two' } });
  assert.ok(r.ok); assert.deepStrictEqual(w.rows.slice(1).map(x => x[2]), ['Journal · One', 'Journal · Three']);
});
t('delete trashes the entry’s own media in the media folder, and nothing outside it', () => {
  const w = world(); const a = w.post({ token: P, upload: 'AAAA' }).id, b = w.post({ token: P, upload: 'BBBB' }).id, v = w.post({ token: P, upload: 'CCCC' }).id, out = w.addOutside();
  w.post({ token: P, date: '2026-02-02', title: 'M', text: 'x', media: [`enc:drv/${a}.${b}.bin`, `enc:drv/${v}.${v}.v.bin`, `enc:drv/${out}.${out}.bin`] });
  w.post({ token: P, action: 'delete', match: { start: '2026-02-02', title: 'Journal · M' } });
  assert.ok(w.files[a].trashed && w.files[b].trashed && w.files[v].trashed); assert.ok(!w.files[out].trashed); assert.strictEqual(w.rows.length, 1);
});
t('matching ignores the leading apostrophe and surrounding spaces', () => {
  const w = world(); seed(w); assert.ok(w.post({ token: P, action: 'hide', match: { start: " '2026-01-03 ", title: ' Journal · Three ' } }).ok);
});
t('a row that is gone, or two rows that look the same, are left alone', () => {
  const w = world(); seed(w);
  assert.match(w.post({ token: P, action: 'delete', match: { start: '2026-01-09', title: 'Journal · One' } }).error, /no longer/);
  w.post({ token: P, date: '2026-01-01', title: 'One', text: 'twin' });
  assert.match(w.post({ token: P, action: 'delete', match: { start: '2026-01-01', title: 'Journal · One' } }).error, /more than one/); assert.strictEqual(w.rows.length, 5);
  assert.match(w.post({ token: P, action: 'delete', match: {} }).error, /which row/);
  assert.match(w.post({ token: P, action: 'explode', match: { start: '2026-01-03', title: 'Journal · Three' } }).error, /unknown/);
});
t('it works on rows that were not written by the quill too', () => {
  const w = world(); w.rows.push(['2020-08-31', '2027-05-01', 'Bruno', 'beagle', 'era']); assert.ok(w.post({ token: P, action: 'hide', match: { start: '2020-08-31', title: 'Bruno' } }).ok);
  assert.strictEqual(w.rows[1][w.rows[0].indexOf('hidden')], 'yes');
});

// ---- adding and editing any row ----
t('add writes any kind of row into the matching columns, dates as text', () => {
  const w = world(); const r = w.post({ token: P, action: 'add', fields: { start: '2015-11-02', end: '2015-11-07', title: 'Drove to East Hampton', detail: 'red Honda', kind: 'event', rank: '1', group: 'Moves', color: '#2C2C2A', approx: 'yes', status: 'done' } });
  assert.deepStrictEqual(r, { ok: true, row: 2 }); const x = w.row(1);
  assert.strictEqual(x.start, "'2015-11-02"); assert.strictEqual(x.end, "'2015-11-07"); assert.strictEqual(x.title, 'Drove to East Hampton'); assert.strictEqual(x.group, 'Moves'); assert.strictEqual(x.approx, 'yes'); assert.strictEqual(x.entry, '');
});
t('add keeps ongoing ends and month-only or year-only dates', () => {
  const w = world(); w.post({ token: P, action: 'add', fields: { start: '2023-08', end: 'ongoing', title: 'Casa de María', kind: 'era', lane: 'home' } });
  w.post({ token: P, action: 'add', fields: { start: '1996', title: 'Old thing', kind: 'dot' } });
  assert.strictEqual(w.row(1).end, 'ongoing'); assert.strictEqual(w.row(1).start, "'2023-08"); assert.strictEqual(w.row(2).start, "'1996"); assert.strictEqual(w.row(1).lane, 'home');
});
t('add refuses rows without a title or a real date, odd kinds, and bad links', () => {
  const w = world();
  assert.match(w.post({ token: P, action: 'add', fields: { start: '2020-01-01' } }).error, /title/);
  assert.match(w.post({ token: P, action: 'add', fields: { title: 'x', start: 'last week' } }).error, /start date/);
  assert.match(w.post({ token: P, action: 'add', fields: { title: 'x', start: '2020', end: 'soon' } }).error, /end date/);
  assert.match(w.post({ token: P, action: 'add', fields: { title: 'x', start: '2020', kind: 'party' } }).error, /kind/);
  assert.match(w.post({ token: P, action: 'add', fields: { title: 'x', start: '2020', link: 'javascript:alert(1)' } }).error, /http/);
  assert.match(w.post({ token: P, action: 'add', fields: { title: 'x', start: '2020', photo: 'file:///etc/passwd' } }).error, /photo/);
  assert.strictEqual(w.rows.length, 1);
});
t('add ignores columns that are not the timeline’s (like the entry text or hidden)', () => {
  const w = world(); w.post({ token: P, action: 'add', fields: { title: 'x', start: '2020', entry: 'sneaky', hidden: 'yes', media: 'enc:drv/a.b.bin' } });
  assert.strictEqual(w.row(1).entry, ''); assert.strictEqual(w.row(1).media, '');
});
t('add needs the passphrase', () => { const w = world(); assert.strictEqual(w.post({ token: 'x', action: 'add', fields: { title: 'x', start: '2020' } }).ok, false); assert.strictEqual(w.rows.length, 1); });
t('update changes only the fields sent, on the matched row', () => {
  const w = world(); seed(w);
  assert.ok(w.post({ token: P, action: 'update', match: { start: '2026-01-02 09:30', title: 'Journal · Two' }, fields: { title: 'Journal · Two (renamed)', start: '2026-01-02 10:00', rank: '1' } }).ok);
  const x = w.row(2); assert.strictEqual(x.title, 'Journal · Two (renamed)'); assert.strictEqual(x.start, "'2026-01-02 10:00"); assert.strictEqual(x.rank, '1');
  assert.strictEqual(x.media, 'enc:drv/T1.F1.bin', 'untouched'); assert.ok(x.entry.includes('b')); assert.strictEqual(w.row(1).title, 'Journal · One');
});
t('update can clear a field but not the title', () => {
  const w = world(); seed(w);
  assert.ok(w.post({ token: P, action: 'update', match: { start: '2026-01-01', title: 'Journal · One' }, fields: { group: '' } }).ok); assert.strictEqual(w.row(1).group, '');
  assert.match(w.post({ token: P, action: 'update', match: { start: '2026-01-01', title: 'Journal · One' }, fields: { title: ' ' } }).error, /title/);
});
t('update with a bad date changes nothing', () => {
  const w = world(); seed(w); w.post({ token: P, action: 'update', match: { start: '2026-01-01', title: 'Journal · One' }, fields: { start: 'tomorrow', rank: '1' } });
  assert.strictEqual(w.row(1).rank, '3'); assert.strictEqual(w.row(1).start, "'2026-01-01");
});

console.log(`${pass}/${pass + fail} journal script cases pass`);
if (fail) process.exit(1);
