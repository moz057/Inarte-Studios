/* ==========================================================================
   INARTE STUDIOS · ORDER RECEIVER (Google Apps Script)
   Receives orders from order.html, adds one row per order to a Google Sheet
   and emails the shop. Setup steps: README.md → "Turn on online orders".
   ========================================================================== */

// The email that gets a message for every new order.
const NOTIFY_EMAIL = "[SHOP EMAIL]";
// Also email the customer a copy of their order? true or false
const SEND_CUSTOMER_COPY = true;
const SHOP_NAME = "inarte studios";
const SHEET_NAME = "Orders";
const HEADERS = ["Received", "Order ref", "Status", "Name", "Mobile", "Email", "IG / FB", "Delivery address", "Items", "Total (before shipping)", "Notes"];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.website) return reply_();                       // spam bot filled the hidden field
  if (!p.name || !p.phone || !p.email || !p.items) return reply_();

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold"); }
    sh.appendRow([new Date(), clean_(p.ref, 40), "New", clean_(p.name, 120), clean_(p.phone, 40), clean_(p.email, 160),
      clean_(p.social, 120), clean_(p.address, 600), clean_(p.items, 3000), clean_(p.total, 40), clean_(p.notes, 1000)]);
  } finally { lock.releaseLock(); }

  const body =
    "Order " + p.ref + "\n\n" + p.items + "\n\nTotal: " + p.total + " (before shipping)\n\n" +
    "Name: " + p.name + "\nMobile: " + p.phone + "\nEmail: " + p.email + "\nIG / FB: " + (p.social || "-") +
    "\nAddress: " + p.address + "\nNotes: " + (p.notes || "-");
  MailApp.sendEmail({ to: NOTIFY_EMAIL, subject: "New order " + p.ref + " from " + p.name, body: body, replyTo: p.email });
  if (SEND_CUSTOMER_COPY && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) {
    MailApp.sendEmail({
      to: p.email, name: SHOP_NAME, replyTo: NOTIFY_EMAIL,
      subject: "We got your order " + p.ref,
      body: "Hi " + p.name + "!\n\nThanks for ordering from " + SHOP_NAME + ". Here's what we received:\n\n" + p.items +
        "\n\nTotal: " + p.total + " plus shipping.\n\nWe'll message you soon to confirm and send payment details.\n\n" + SHOP_NAME
    });
  }
  return reply_();
}

// Text only: stops a value like "=HYPERLINK(...)" from running as a formula in the sheet.
function clean_(v, max) {
  v = String(v || "").slice(0, max);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function reply_() {
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
