// Journal from adrianorangel.org/t → a new row in the timeline sheet.
//
// Setup (once):
// 1. Open the timeline Google Sheet → Extensions → Apps Script. Paste this whole file in place of what's there. Save.
// 2. Project Settings (gear) → Script Properties → Add property:
//      JOURNAL_PASSPHRASE = a passphrase only you know
// 3. Deploy → New deployment → type "Web app" → Execute as: Me · Who has access: Anyone → Deploy, and allow access.
// 4. Copy the web app URL (ends in /exec). In the sheet, add a row with title "journal endpoint" and the URL in "detail".
// The timeline then shows a quill button; the first time you save, it asks for the passphrase and remembers it on that device.

const SHEET_NAME = 'Untitled';

function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: 'bad request' }); }
  const pass = PropertiesService.getScriptProperties().getProperty('JOURNAL_PASSPHRASE');
  if (!pass) return out({ ok: false, error: 'no passphrase set in Script Properties' });
  if (d.token !== pass) return out({ ok: false, error: 'wrong passphrase' });
  if (d.check) return out({ ok: true });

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
    const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
    const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(h => String(h).trim().toLowerCase());
    const row = new Array(head.length).fill('');
    const set = (k, v) => { const i = head.indexOf(k); if (i >= 0) row[i] = v; };
    set('start', "'" + date);
    set('title', 'Journal · ' + (title || cut(flat, 40)));
    set('detail', title ? cut(flat, 70) : '');
    set('kind', 'event'); set('status', 'done'); set('color', '#2C2C2A');
    set('layer', 'journal'); set('group', 'Journal ' + date.slice(0, 4)); set('rank', '3');
    set('entry', heading + '\n\n' + (title ? title + '\n\n' : '') + text);
    sh.appendRow(row);
    return out({ ok: true, row: sh.getLastRow() });
  } finally { lock.releaseLock(); }
}
