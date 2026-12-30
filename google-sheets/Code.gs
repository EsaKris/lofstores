// Google Sheet > Extensions > Apps Script. Paste this, then set the secret below.
const SECRET = 'CHANGE-ME-to-a-long-random-text';   // same value as SHEETS_SECRET
function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.secret !== SECRET) return reply(false);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  const book = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = book.getSheetByName(d.tab) || book.insertSheet(d.tab);
  const cols = Object.keys(d.row);
  if (sheet.getLastRow() === 0) sheet.appendRow(['time'].concat(cols));
  // The leading apostrophe keeps phone numbers intact and stops typed text running as a formula.
  sheet.appendRow([new Date()].concat(cols.map(c => "'" + String(d.row[c] == null ? '' : d.row[c]))));
  lock.releaseLock();
  return reply(true);
}
const reply = ok => ContentService.createTextOutput(JSON.stringify({ ok })).setMimeType(ContentService.MimeType.JSON);
