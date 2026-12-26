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
  if (d.upload) {   // one locked file (base64); the page gets back its Drive id
    const blob = Utilities.newBlob(Utilities.base64Decode(d.upload), 'application/octet-stream', Utilities.getUuid() + '.bin');
    return out({ ok: true, id: mediaFolder().createFile(blob).getId() });
  }

  const text = String(d.text || '').replace(/\r/g, '').trim();
  if (!text) return out({ ok: false, error: 'the entry is empty' });
  const tz = Session.getScriptTimeZone();
  const date = /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  const title = String(d.title || '').trim().slice(0, 120);
  const flat = text.replace(/\s+/g, ' ');
  const cut = (s, n) => s.length > n ? s.slice(0, n - 1).trim() + '…' : s;
  const [y, m, dd] = date.split('-').map(Number);
  const heading = Utilities.formatDate(new Date(y, m - 1, dd, 12), tz, 'EEEE, MMMM d, yyyy');

  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const sid = PropertiesService.getScriptProperties().getProperty('SHEET_ID');   // set when the script lives outside the sheet
    const sh = (sid ? SpreadsheetApp.openById(sid) : SpreadsheetApp.getActive()).getSheetByName(SHEET_NAME);
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim().toLowerCase());
    const row = new Array(head.length).fill('');
    const set = (k, v) => { const i = head.indexOf(k); if (i >= 0) row[i] = v; };
    set('start', "'" + date);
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
