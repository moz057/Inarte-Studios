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
// For the shop admin (/admin): a long random password that only the admin knows.
// Put the same value in Cloudflare Pages as ORDERS_KEY. Leave it as is to keep
// the admin's Orders screen switched off.
const ADMIN_KEY = "[LONG RANDOM KEY]";
const STATUSES = ["New", "Confirmed", "Paid", "Shipped", "Cancelled"];
const HEADERS = ["Received", "Order ref", "Status", "Name", "Mobile", "Email", "IG / FB", "Delivery address", "Items", "Total (before shipping)", "Notes"];

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.action === "status") return setStatus_(p);       // from the shop admin
  if (p.website) return reply_();                       // spam bot filled the hidden field
  if (!p.name || !p.phone || !p.email || !p.items) return reply_();
  // Basic shape checks: a real email, a phone number, sane lengths.
  if (!/^[^\s@<>"]{1,64}@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(p.email) || p.email.length > 160) return reply_();
  if (!/^[0-9+()\-\s]{7,20}$/.test(p.phone)) return reply_();
  // Flood protection: at most 3 orders per email or phone per 10 minutes, 60 per hour in total.
  if (!throttle_("o:" + p.email.toLowerCase(), 3, 600) || !throttle_("o:" + p.phone.replace(/\D/g, ""), 3, 600) || !throttle_("o:all", 60, 3600)) {
    return reply_({ ok: false, error: "busy" });
  }
  const name = oneLine_(p.name, 120), ref = oneLine_(p.ref, 40);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) { sh.appendRow(HEADERS); sh.setFrozenRows(1); sh.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold"); }
    sh.appendRow([new Date(), clean_(ref, 40), "New", clean_(name, 120), clean_(p.phone, 40), clean_(p.email, 160),
      clean_(p.social, 120), clean_(p.address, 600), clean_(p.items, 3000), clean_(p.total, 40), clean_(p.notes, 1000)]);
  } finally { lock.releaseLock(); }

  const items = String(p.items).slice(0, 3000), total = oneLine_(p.total, 40);
  const body =
    "Order " + ref + "\n\n" + items + "\n\nTotal: " + total + " (before shipping, as shown on the site: check prices before confirming)\n\n" +
    "Name: " + name + "\nMobile: " + oneLine_(p.phone, 40) + "\nEmail: " + p.email + "\nIG / FB: " + (oneLine_(p.social, 120) || "-") +
    "\nAddress: " + String(p.address || "").slice(0, 600) + "\nNotes: " + (String(p.notes || "").slice(0, 1000) || "-");
  MailApp.sendEmail({ to: NOTIFY_EMAIL, subject: "New order " + ref + " from " + name, body: body, replyTo: p.email });
  // Customer copy: only while there's email quota to spare, so the shop's own alerts never run out.
  if (SEND_CUSTOMER_COPY && MailApp.getRemainingDailyQuota() > 20) {
    MailApp.sendEmail({
      to: p.email, name: SHOP_NAME, replyTo: NOTIFY_EMAIL,
      subject: "We got your order " + ref,
      body: "Hi " + name + "!\n\nThanks for ordering from " + SHOP_NAME + ". Here's what we received:\n\n" + items +
        "\n\nTotal: " + total + " plus shipping.\n\nWe'll message you soon to confirm and send payment details.\n\n" + SHOP_NAME
    });
  }
  return reply_();
}

// True while `key` has been used fewer than `max` times in the last `seconds`.
function throttle_(key, max, seconds) {
  const cache = CacheService.getScriptCache();
  const n = Number(cache.get(key) || 0);
  if (n >= max) return false;
  cache.put(key, String(n + 1), seconds);
  return true;
}
function oneLine_(v, max) { return String(v || "").replace(/[\r\n]+/g, " ").slice(0, max); }

// Shop admin: list the latest orders (newest first). Needs ?action=orders&key=ADMIN_KEY.
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action !== "orders" || !adminKeyOk_(p.key)) return reply_({ ok: false });
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
  if (!sh || sh.getLastRow() < 2) return reply_({ ok: true, orders: [] });
  const rows = sh.getDataRange().getValues();
  const head = rows.shift();
  const col = function (name) { return head.indexOf(name); };
  const orders = rows.slice(-150).reverse().map(function (r) {
    return {
      received: r[col("Received")] instanceof Date ? r[col("Received")].toISOString() : String(r[col("Received")]),
      ref: String(r[col("Order ref")]), status: String(r[col("Status")] || "New"),
      name: String(r[col("Name")]), phone: String(r[col("Mobile")]), email: String(r[col("Email")]),
      social: String(r[col("IG / FB")]), address: String(r[col("Delivery address")]),
      items: String(r[col("Items")]), total: String(r[col("Total (before shipping)")]), notes: String(r[col("Notes")])
    };
  });
  return reply_({ ok: true, orders: orders });
}

// Shop admin: change one order's Status. POST action=status, key, ref, status.
function setStatus_(p) {
  if (!adminKeyOk_(p.key) || STATUSES.indexOf(p.status) < 0 || !p.ref) return reply_({ ok: false });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sh) return reply_({ ok: false });
    const rows = sh.getDataRange().getValues();
    const refCol = rows[0].indexOf("Order ref"), statusCol = rows[0].indexOf("Status");
    for (let i = rows.length - 1; i >= 1; i--) {
      if (String(rows[i][refCol]) === String(p.ref)) {
        sh.getRange(i + 1, statusCol + 1).setValue(p.status);
        return reply_({ ok: true });
      }
    }
    return reply_({ ok: false });
  } finally { lock.releaseLock(); }
}

function adminKeyOk_(key) {
  return ADMIN_KEY.length >= 24 && ADMIN_KEY.charAt(0) !== "[" && key === ADMIN_KEY;
}

// Text only: stops a value like "=HYPERLINK(...)" from running as a formula in the sheet.
function clean_(v, max) {
  v = String(v || "").slice(0, max);
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}
function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj || { ok: true })).setMimeType(ContentService.MimeType.JSON);
}
