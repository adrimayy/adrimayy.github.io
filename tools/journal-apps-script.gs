// Journal from adrianorangel.org/t → a new row in the timeline sheet.
//
// Setup (once):
// 1. Open the timeline Google Sheet → Extensions → Apps Script. Paste this whole file in place of what's there. Save.
// 2. Project Settings (gear) → Script Properties → Add property:
//      JOURNAL_PASSPHRASE = a passphrase only you know
// 3. Deploy → New deployment → type "Web app" → Execute as: Me · Who has access: Anyone → Deploy, and allow access.
// 4. Copy the web app URL (ends in /exec). In the sheet, add a row with title "journal endpoint" and the URL in "detail".
// The timeline then shows a quill button; the first time you save, it asks for the passphrase and remembers it on that device.
// Photos and videos you attach are locked in the browser with your sheet's photo key, then kept in a Drive folder,
// "Timeline journal media", that this script makes. It hands them back (still locked) only from that folder.
//
// School or work Google accounts (like a Columbia one) often aren't allowed to make a web app that "Anyone" can reach:
// the page then gets a sign-in screen instead and saving fails. In that case, run it from a personal Gmail account:
//   go to script.google.com while signed in to that Gmail → New project → paste this file → in Script Properties also add
//   SHEET_ID = the long id in the sheet's link (between /d/ and /edit) → share the sheet with that Gmail as an editor →
//   deploy as above (Anyone) and put the new /exec URL in the "journal endpoint" row.
// After pasting a new version of this file: Deploy → Manage deployments → edit (pencil) → Version: New version → Deploy.

const SHEET_NAME = 'Untitled';
const FOLDER_NAME = 'Timeline journal media';

function theSheet() {
  const sid = PropertiesService.getScriptProperties().getProperty('SHEET_ID');   // set when the script lives outside the sheet
  return (sid ? SpreadsheetApp.openById(sid) : SpreadsheetApp.getActive()).getSheetByName(SHEET_NAME);
}

// any row from the page's "Add to timeline" form: only the timeline's own columns, dates kept as text
const FIELDS = ['start', 'end', 'title', 'detail', 'kind', 'status', 'color', 'link', 'photo', 'notes', 'lane', 'open', 'approx', 'layer', 'group', 'rank'];
const DATE_RE = /^\d{4}(-\d{1,2}(-\d{1,2}( \d{1,2}:\d{2})?)?)?$/;
function cleanFields(f) {
  const o = {};
  FIELDS.forEach(k => { if (f && Object.prototype.hasOwnProperty.call(f, k)) o[k] = String(f[k] == null ? '' : f[k]).trim().slice(0, 2000); });
  if ('start' in o) { if (!DATE_RE.test(o.start)) throw new Error('the start date is not a date'); o.start = "'" + o.start; }
  if ('end' in o && o.end && !/^(ongoing|now|present)$/i.test(o.end)) { if (!DATE_RE.test(o.end)) throw new Error('the end date is not a date'); o.end = "'" + o.end; }
  if ('kind' in o && !/^(event|era|dot)$/.test(o.kind)) throw new Error('unknown kind');
  if ('photo' in o && o.photo && !/^(enc:drv\/[\w-]+\.[\w-]+\.bin|https:\/\/\S+|\/img\/\S+)$/.test(o.photo)) throw new Error('that photo link is not allowed');
  if ('link' in o && o.link && !/^https?:\/\/\S+$/.test(o.link)) throw new Error('the link has to start with http');
  return o;
}
function addRow(d, out) {
  let f; try { f = cleanFields(d.fields); } catch (x) { return out({ ok: false, error: x.message }); }
  if (!f.title || !f.start) return out({ ok: false, error: 'a row needs a title and a start date' });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = theSheet(), head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim().toLowerCase());
    const row = head.map(h => Object.prototype.hasOwnProperty.call(f, h) ? f[h] : '');
    sh.appendRow(row);
    return out({ ok: true, row: sh.getLastRow() });
  } finally { lock.releaseLock(); }
}

// hide, unhide, delete or edit one row, found by its start and title exactly as the sheet shows them
function changeRow(d, out) {
  const m = d.match || {}, norm = v => String(v == null ? '' : v).trim().replace(/^'/, '');
  if (!norm(m.title)) return out({ ok: false, error: 'which row?' });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = theSheet(), vals = sh.getDataRange().getDisplayValues(), head = vals[0].map(h => String(h).trim().toLowerCase());
    const iS = head.indexOf('start'), iT = head.indexOf('title');
    const hits = [];
    for (let r = 1; r < vals.length; r++) if (norm(vals[r][iS]) === norm(m.start) && norm(vals[r][iT]) === norm(m.title)) hits.push(r);
    if (!hits.length) return out({ ok: false, error: 'that row is no longer in the sheet' });
    if (hits.length > 1) return out({ ok: false, error: 'more than one row has that date and title' });
    const r = hits[0];
    if (d.action === 'hide' || d.action === 'unhide') {
      let iH = head.indexOf('hidden');
      if (iH < 0) { iH = head.length; sh.getRange(1, iH + 1).setValue('hidden'); }
      sh.getRange(r + 1, iH + 1).setValue(d.action === 'hide' ? 'yes' : '');
      return out({ ok: true });
    }
    if (d.action === 'update') {
      let f; try { f = cleanFields(d.fields); } catch (x) { return out({ ok: false, error: x.message }); }
      if ('title' in f && !f.title) return out({ ok: false, error: 'a row needs a title' });
      Object.keys(f).forEach(k => { const i = head.indexOf(k); if (i >= 0) sh.getRange(r + 1, i + 1).setValue(f[k]); });
      return out({ ok: true });
    }
    if (d.action === 'delete') {
      const iM = head.indexOf('media'), folderId = mediaFolder().getId();
      String(iM >= 0 ? vals[r][iM] : '').split('|').forEach(p => {   // the entry's own photos and videos go to the Drive trash with it
        const mm = /^enc:drv\/([\w-]+)\.([\w-]+)(?:\.v)?\.bin$/.exec(p.trim()); if (!mm) return;
        [...new Set([mm[1], mm[2]])].forEach(id => { try { const f = DriveApp.getFileById(id), ps = f.getParents(); while (ps.hasNext()) if (ps.next().getId() === folderId) { f.setTrashed(true); break; } } catch (x) {} });
      });
      sh.deleteRow(r + 1);
      return out({ ok: true });
    }
    return out({ ok: false, error: 'unknown action' });
  } finally { lock.releaseLock(); }
}

function mediaFolder() {
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('MEDIA_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (x) {} }
  const f = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('MEDIA_FOLDER_ID', f.getId());
  return f;
}

// GET ?f=<file id>: one locked media file, as base64 text, and only if it's in the media folder
function doGet(e) {
  const id = e && e.parameter && e.parameter.f, out = t => ContentService.createTextOutput(t).setMimeType(ContentService.MimeType.TEXT);
  if (!id) return out('{"ok":false}');
  try {
    const file = DriveApp.getFileById(id), folderId = mediaFolder().getId();
    let inside = false; const ps = file.getParents(); while (ps.hasNext()) if (ps.next().getId() === folderId) inside = true;
    if (!inside) return out('{"ok":false}');
    return out(Utilities.base64Encode(file.getBlob().getBytes()));
  } catch (x) { return out('{"ok":false}'); }
}

function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: 'bad request' }); }
  const pass = PropertiesService.getScriptProperties().getProperty('JOURNAL_PASSPHRASE');
  if (!pass) return out({ ok: false, error: 'no passphrase set in Script Properties' });
  if (d.token !== pass) return out({ ok: false, error: 'wrong passphrase' });
  if (d.check) return out({ ok: true });
  if (d.action === 'add') return addRow(d, out);
  if (d.action) return changeRow(d, out);
  if (d.upload) {   // one locked file (base64); the page gets back its Drive id
    const blob = Utilities.newBlob(Utilities.base64Decode(d.upload), 'application/octet-stream', Utilities.getUuid() + '.bin');
    return out({ ok: true, id: mediaFolder().createFile(blob).getId() });
  }

  const text = String(d.text || '').replace(/\r/g, '').trim();
  if (!text) return out({ ok: false, error: 'the entry is empty' });
  const tz = Session.getScriptTimeZone();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const tm = /^([01]\d|2[0-3]):[0-5]\d$/.test(d.time || '') ? d.time : '';   // optional time of day
  const title = String(d.title || '').trim().slice(0, 120);
  const flat = text.replace(/\s+/g, ' ');
  const cut = (s, n) => s.length > n ? s.slice(0, n - 1).trim() + '…' : s;
  const [y, m, dd] = date.split('-').map(Number);
  const hr = tm ? +tm.slice(0, 2) : 0;
  const heading = Utilities.formatDate(new Date(y, m - 1, dd, 12), tz, 'EEEE, MMMM d, yyyy') + (tm ? ` · ${(hr % 12) || 12}:${tm.slice(3)} ${hr < 12 ? 'am' : 'pm'}` : '');

  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sh = theSheet();
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim().toLowerCase());
    const row = new Array(head.length).fill('');
    const set = (k, v) => { const i = head.indexOf(k); if (i >= 0) row[i] = v; };
    set('start', "'" + date + (tm ? ' ' + tm : ''));
    set('title', 'Journal · ' + (title || cut(flat, 40)));
    set('detail', title ? cut(flat, 70) : '');
    set('kind', 'event'); set('status', 'done'); set('color', '#2C2C2A');
    set('layer', 'journal'); set('group', 'Journal ' + date.slice(0, 4)); set('rank', '3');
    set('entry', heading + '\n\n' + (title ? title + '\n\n' : '') + text);
    const media = (Array.isArray(d.media) ? d.media : []).map(String).filter(m => /^enc:drv\/[\w-]+\.[\w-]+(\.v)?\.bin$/.test(m));
    if (media.length) { set('media', media.join(' | ')); const ph = media.find(m => !/\.v\.bin$/.test(m)); if (ph) set('photo', ph); }
    sh.appendRow(row);
    return out({ ok: true, row: sh.getLastRow() });
  } finally { lock.releaseLock(); }
}
