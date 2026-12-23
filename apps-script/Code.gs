/**
 * Rahma Bakery — pencatatan pesanan website + notifikasi email + pengingat otomatis.
 * Dipasang di script.google.com (Web App). Jalankan setup() satu kali setelah menempel kode ini.
 */
const NOTIFY_EMAIL = 'ISI_EMAIL_PENERIMA@gmail.com'; // diisi di editor Apps Script (jangan commit email pribadi ke repo publik)
const SHEET_NAME = 'Pesanan';
const TZ = 'Asia/Jakarta';
const WA_ADMIN = '6282334636239';
const HEADERS = ['Waktu', 'No. Pesanan', 'Nama', 'No. WA', 'Metode', 'Alamat', 'Tanggal Diinginkan', 'Pesanan', 'Subtotal', 'Catatan', 'Status', 'Pengingat'];
const STATUSES = ['Baru', 'Dikonfirmasi', 'Dibayar', 'Diproses', 'Selesai', 'Batal'];
const COL = { time: 1, id: 2, name: 3, wa: 4, method: 5, addr: 6, date: 7, items: 8, total: 9, note: 10, status: 11, remind: 12 };

/** Jalankan SEKALI dari editor: membuat Spreadsheet + jadwal pengingat. */
function setup() {
  const sh = getSheet_();
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dailyReminder').timeBased().atHour(7).everyDays(1).inTimezone(TZ).create();
  ScriptApp.newTrigger('checkUnconfirmed').timeBased().everyHours(1).create();
  Logger.log('Spreadsheet: ' + sh.getParent().getUrl());
}

function getSheet_() {
  const props = PropertiesService.getScriptProperties();
  let ss;
  const id = props.getProperty('SHEET_ID');
  if (id) {
    ss = SpreadsheetApp.openById(id);
  } else {
    ss = SpreadsheetApp.create('Pesanan Rahma Bakery');
    props.setProperty('SHEET_ID', ss.getId());
  }
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.getSheets()[0];
    sh.setName(SHEET_NAME);
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#F2801D').setFontColor('#ffffff');
    sh.getRange(2, COL.wa, 2000, 1).setNumberFormat('@');
    sh.getRange(2, COL.date, 2000, 1).setNumberFormat('@');
    sh.getRange(2, COL.id, 2000, 1).setNumberFormat('@');
    sh.getRange(2, COL.status, 2000, 1).setDataValidation(
      SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
    sh.setColumnWidths(1, HEADERS.length, 140);
    sh.setColumnWidth(COL.items, 320);
    sh.setColumnWidth(COL.addr, 240);
  }
  return sh;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'catalog') return out_({ ok: true, products: publicCatalog_(), testimonials: publicTesti_() });
  return out_({ ok: true, service: 'rahma-bakery-orders' });
}

function clean_(v, max) {
  let s = String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // cegah formula injection di Sheet
  return s;
}

function waLink_(num) {
  let d = String(num).replace(/\D/g, '');
  if (d.indexOf('0') === 0) d = '62' + d.slice(1);
  return 'https://wa.me/' + d;
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch (x) {}
  if (String(body.action || '').indexOf('admin.') === 0) return adminPost_(body);

  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const d = JSON.parse(e.postData.contents);
    if (d.website) return out_({ ok: true }); // honeypot anti-bot

    const rec = {
      id: clean_(d.id, 30),
      name: clean_(d.nama, 80),
      wa: clean_(d.wa, 25),
      method: clean_(d.metode, 40),
      addr: clean_(d.alamat, 300),
      date: clean_(d.tanggal, 12),
      items: clean_(d.items, 1500),
      total: Number(d.subtotal) || 0,
      note: clean_(d.catatan, 400),
    };
    if (!rec.id || !rec.name || !rec.wa || !rec.items) return out_({ ok: false, error: 'invalid' });

    const sh = getSheet_();
    // dedup berdasarkan nomor pesanan
    if (sh.getLastRow() > 1) {
      const ids = sh.getRange(2, COL.id, sh.getLastRow() - 1, 1).getValues().map(function (r) { return r[0]; });
      if (ids.indexOf(rec.id) !== -1) return out_({ ok: true, dup: true });
    }

    sh.appendRow([new Date(), rec.id, rec.name, rec.wa, rec.method, rec.addr, rec.date, rec.items, rec.total, rec.note, 'Baru', '']);
    sh.getRange(sh.getLastRow(), COL.time).setNumberFormat('dd/MM/yyyy HH:mm');
    // paksa teks supaya angka 0 di depan nomor WA tidak hilang
    sh.getRange(sh.getLastRow(), COL.wa).setNumberFormat('@').setValue(rec.wa);
    sh.getRange(sh.getLastRow(), COL.date).setNumberFormat('@').setValue(rec.date);
    sh.getRange(sh.getLastRow(), COL.total).setNumberFormat('"Rp"#,##0');

    const body =
      'Ada pesanan baru dari website, Kak!\n\n' +
      'No. Pesanan : ' + rec.id + '\n' +
      'Nama        : ' + rec.name + '\n' +
      'No. WA      : ' + rec.wa + '  (' + waLink_(rec.wa) + ')\n' +
      'Metode      : ' + rec.method + '\n' +
      (rec.addr ? 'Alamat      : ' + rec.addr + '\n' : '') +
      'Tanggal     : ' + rec.date + '\n' +
      'Catatan     : ' + (rec.note || '-') + '\n\n' +
      'PESANAN:\n' + rec.items + '\n\n' +
      'Subtotal    : Rp' + rec.total.toLocaleString('id-ID') + ' (belum termasuk ongkir)\n\n' +
      'Lihat semua pesanan: ' + sh.getParent().getUrl() + '\n' +
      'Setelah dikonfirmasi lewat WhatsApp, ubah kolom Status di Sheet supaya pengingat berhenti.';
    MailApp.sendEmail({
      to: NOTIFY_EMAIL,
      subject: '🛒 Pesanan baru ' + rec.id + ' — ' + rec.name + ' (Rp' + rec.total.toLocaleString('id-ID') + ')',
      body: body,
    });
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

/** Tiap jam: pesanan berstatus "Baru" yang belum ditangani > 60 menit → email pengingat (sekali). */
function checkUnconfirmed() {
  const sh = getSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const rows = sh.getRange(2, 1, n, HEADERS.length).getValues();
  const now = Date.now();
  const pending = [];
  rows.forEach(function (r, i) {
    const age = now - new Date(r[COL.time - 1]).getTime();
    if (r[COL.status - 1] === 'Baru' && !r[COL.remind - 1] && age > 60 * 60 * 1000) {
      pending.push(r);
      sh.getRange(i + 2, COL.remind).setValue('Terkirim ' + Utilities.formatDate(new Date(), TZ, 'dd/MM HH:mm'));
    }
  });
  if (!pending.length) return;
  const lines = pending.map(function (r) {
    return '• ' + r[COL.id - 1] + ' — ' + r[COL.name - 1] + ' (' + r[COL.wa - 1] + ') ' + waLink_(r[COL.wa - 1]) + ' — butuh tanggal ' + r[COL.date - 1];
  });
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    subject: '⏰ ' + pending.length + ' pesanan belum dikonfirmasi',
    body: 'Kak, pesanan berikut sudah lebih dari 1 jam belum dikonfirmasi ke pembeli:\n\n' + lines.join('\n') +
      '\n\nBalas lewat WhatsApp lalu ubah Status di Sheet: ' + sh.getParent().getUrl(),
  });
}

/** Tiap pagi 07.00: rekap pesanan yang tanggalnya HARI INI & BESOK dan belum Selesai/Batal. */
function dailyReminder() {
  const sh = getSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return;
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const tomorrow = Utilities.formatDate(new Date(Date.now() + 86400000), TZ, 'yyyy-MM-dd');
  const rows = sh.getRange(2, 1, n, HEADERS.length).getValues();
  const todayList = [], tomorrowList = [];
  rows.forEach(function (r) {
    const st = r[COL.status - 1];
    if (st === 'Selesai' || st === 'Batal') return;
    const dt = String(r[COL.date - 1]);
    const line = '• ' + r[COL.id - 1] + ' | ' + r[COL.name - 1] + ' | ' + r[COL.method - 1] + ' | ' + st + '\n   ' + r[COL.items - 1].replace(/\n/g, '; ');
    if (dt === today) todayList.push(line);
    else if (dt === tomorrow) tomorrowList.push(line);
  });
  if (!todayList.length && !tomorrowList.length) return;
  MailApp.sendEmail({
    to: NOTIFY_EMAIL,
    subject: '📅 Pengingat pesanan: hari ini ' + todayList.length + ', besok ' + tomorrowList.length,
    body: 'Selamat pagi, Kak!\n\nHARI INI (' + today + '):\n' + (todayList.join('\n') || '- tidak ada') +
      '\n\nBESOK (' + tomorrow + '):\n' + (tomorrowList.join('\n') || '- tidak ada') +
      '\n\nSheet: ' + sh.getParent().getUrl(),
  });
}
