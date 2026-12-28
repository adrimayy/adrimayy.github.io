// Builds t/shared.bin, the shareable version of the timeline, from your private sheet.
// It is locked (AES-GCM) with the sheet's "share key" row, so only the link /t#v=<share key> can open it.
//
// Left out of the shareable version:
//   - rows with "private" = yes, rows with "hidden" = yes
//   - every journal row (layer "journal") and every row with a diary entry
//   - the journal endpoint, your own photo key and the share key
//   - notes that mention your GPA or probation
//   - anything about money: a detail's " · " parts and a note's sentences that mention it are cut
// A row with "private" = notes keeps everything but its notes.
// The "public photo key" row becomes the public file's "photo key": it only unlocks
// the photos re-locked for sharing (tools/relock-public-photos.py), never the private ones.
//
// Usage:
//   TIMELINE_SHEET_ID=... node tools/public-timeline.mjs        (fetches the sheet)
//   node tools/public-timeline.mjs sheet.csv                    (from a downloaded CSV)
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { webcrypto as wc } from 'node:crypto';

function parseCSV(s) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"') { if (s[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; continue; }
    if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const cell = v => /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;

const MONEY = /\$|\bsalar|\bpaid\b|\bpay(s|ing)?\b|\bincome|after aid|financial aid|\btuition|scholarship|\bsavings|\b401|emergency fund|\bmoney|\bcosts?\b|\bprices?\b|\brent(ed|s|als?)?\b|\bmortgage|\bbudget|\bearning|\bwages?\b|\bloans?\b|\bdebts?\b|GoFundMe|\bdollars?\b|\bcheap|\bexpens|\bafford|Social Security|Medicare|pension/i;
export const noMoney = (text, sep) => text.split(sep).filter(x => !MONEY.test(x)).join(typeof sep === 'string' ? sep : ' ').trim();
export function toPublic(rows) {
  const head = rows[0].map(h => h.trim().toLowerCase());
  const ix = k => head.indexOf(k), get = (r, k) => (ix(k) >= 0 ? (r[ix(k)] || '') : '').trim();
  const yes = v => /^(yes|true|1|hidden|private)$/i.test(v);
  const drop = ['entry', 'private', 'hidden'];
  const keep = head.map((h, i) => drop.includes(h) ? -1 : i).filter(i => i >= 0);
  const out = [keep.map(i => head[i])];
  for (const r of rows.slice(1)) {
    const title = get(r, 'title').toLowerCase();
    if (title === 'photo key' || title === 'journal endpoint' || title === 'share key') continue;
    if (yes(get(r, 'private')) || yes(get(r, 'hidden'))) continue;
    if (get(r, 'layer').toLowerCase() === 'journal' || get(r, 'entry')) continue;
    if (!r.some(v => (v || '').trim())) continue;
    const row = keep.map(i => r[i] || '');
    if (title === 'public photo key') { row[keep.indexOf(ix('title'))] = 'photo key'; if (ix('notes') >= 0) row[keep.indexOf(ix('notes'))] = ''; }
    if ((/^notes$/i.test(get(r, 'private')) || /\bGPA\b|probation/i.test(get(r, 'notes'))) && ix('notes') >= 0) row[keep.indexOf(ix('notes'))] = '';
    if (MONEY.test(title)) continue;   // a row that is about money (retirement savings, pensions, scholarships)
    for (const [k, sep] of [['detail', ' · '], ['notes', /(?<=[.;!?])\s+/]]) { const j = keep.indexOf(ix(k)); if (j >= 0 && title !== 'public photo key') row[j] = noMoney(row[j], sep); }
    out.push(row);
  }
  return out;
}

const isMain = process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href;
if (isMain) {
  let text;
  if (process.argv[2]) text = readFileSync(process.argv[2], 'utf8');
  else {
    const id = process.env.TIMELINE_SHEET_ID;
    if (!id) { console.error('Set TIMELINE_SHEET_ID or pass a CSV file'); process.exit(1); }
    const res = await fetch(`https://docs.google.com/spreadsheets/d/${encodeURIComponent(id)}/export?format=csv&gid=${process.env.TIMELINE_GID || '695958626'}`);
    if (!res.ok) { console.error('Could not read the sheet:', res.status); process.exit(1); }
    text = await res.text();
    if (/^\s*</.test(text)) { console.error('The sheet did not come back as CSV (is it shared by link?)'); process.exit(1); }
  }
  const rows = parseCSV(text), head = rows[0].map(h => h.trim().toLowerCase());
  const keyRow = rows.find(r => (r[head.indexOf('title')] || '').trim().toLowerCase() === 'share key');
  const key64 = keyRow && (keyRow[head.indexOf('detail')] || '').trim();
  if (!key64) { console.error('The sheet has no "share key" row'); process.exit(1); }
  const pub = toPublic(rows), csv = pub.map(r => r.map(cell).join(',')).join('\n') + '\n';
  const key = await wc.subtle.importKey('raw', Buffer.from(key64, 'base64url'), 'AES-GCM', false, ['encrypt']);
  const iv = wc.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(csv)));
  // the same rows give the same file, so the hourly job only commits when something changed
  const out = new URL('../t/shared.bin', import.meta.url), sum = new URL('../t/shared.sum', import.meta.url);
  const digest = Buffer.from(await wc.subtle.digest('SHA-256', new TextEncoder().encode(key64 + csv))).toString('hex');
  let old = ''; try { old = readFileSync(sum, 'utf8').trim(); } catch (e) {}
  if (old !== digest) { writeFileSync(out, Buffer.concat([Buffer.from(iv), Buffer.from(ct)])); writeFileSync(sum, digest + '\n'); }
  try { rmSync(new URL('../t/public.csv', import.meta.url)); } catch (e) {}
  console.log(`t/shared.bin: ${pub.length - 1} rows${old === digest ? ' (unchanged)' : ''}`);
}
