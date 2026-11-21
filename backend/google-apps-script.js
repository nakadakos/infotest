/**
 * InfoFest 2026 — registration backend (Google Apps Script)
 * ---------------------------------------------------------------------------
 * Saves every sign-up from the website as a new row in a Google Sheet.
 * This file does NOT run on Cloudflare — it lives inside your Google Sheet.
 *
 * SETUP (about 5 minutes)
 *  1. Create a new Google Sheet (any name).
 *  2. In the sheet: Extensions → Apps Script. Delete the sample code and paste
 *     this whole file. Save.
 *  3. Deploy → New deployment → gear icon → "Web app".
 *        Execute as:       Me
 *        Who has access:   Anyone
 *     Click Deploy and authorise it with your Google account.
 *  4. Copy the "Web app URL" (it ends in /exec).
 *  5. Paste it into  site/assets/js/data.js  →  registration.endpoint
 *  6. Re-deploy the site and submit a test entry — a row should appear in a
 *     tab called "Registrations".
 *
 * If you change this script later: Deploy → Manage deployments → Edit (pencil)
 * → Version: "New version" → Deploy. Otherwise the old code keeps running.
 */

const SHEET_NAME = 'Registrations';
const COLUMNS = ['timestamp', 'ticket', 'name', 'college', 'email', 'phone', 'events', 'team', 'size', 'txn'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);                       // two people submitting at once never collide
    const data = JSON.parse((e.postData && e.postData.contents) || '{}');
    if (!data.name || !data.email || !data.phone) {
      return json({ ok: false, error: 'Missing required fields' });
    }

    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName(SHEET_NAME) || book.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(COLUMNS.map(function (c) { return c.toUpperCase(); }));
      sheet.setFrozenRows(1);
    }

    data.timestamp = new Date();
    sheet.appendRow(COLUMNS.map(function (c) { return clean(data[c]); }));
    return json({ ok: true, ticket: data.ticket });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (ignore) { /* lock was never taken */ }
  }
}

/** Opening the /exec URL in a browser shows this — a quick "is it alive?" check. */
function doGet() {
  return json({ ok: true, service: 'InfoFest 2026 registrations' });
}

/** Trims long input and blocks spreadsheet-formula injection (a field starting with = + - @). */
function clean(value) {
  if (value instanceof Date) return value;
  const text = String(value == null ? '' : value).slice(0, 500);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
