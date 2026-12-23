/**
 * Admin katalog produk (dipakai admin.html). Satu project dengan Code.gs.
 * Password admin: Project Settings > Script properties > ADMIN_PIN (minimal 8 karakter).
 */
const PROD_SHEET = 'Produk';
const PHOTO_FOLDER = 'Foto Produk Rahma Bakery';
const PROD_COLS = ['id', 'category', 'name', 'desc', 'weight', 'unit', 'price', 'status', 'stock', 'image', 'best', 'active'];
const TESTI_SHEET = 'Testimoni';
const TESTI_COLS = ['id', 'quote', 'by', 'image', 'active'];
// dua testimoni awal (sama dengan yang ada di index.html)
const TESTI_AWAL = [
  ['t1', 'Good and soft, my kids like it, so it is Kiki-approved. It is veeery nice, 10/10.', 'Pelanggan Bakpia', '', '1'],
  ['t2', 'The bolen is very yummy. I order 4 boxes.', 'Pelanggan Bolu', '', '1'],
];
const MAX_FAIL = 10; // salah password 10x -> dikunci 15 menit

/** Jalankan SEKALI dari editor untuk memberi izin Google Drive (tempat foto). */
function izinkanDrive() {
  const f = photoFolder_();
  const t = f.createFile('tes.txt', 'tes');
  t.setTrashed(true);
  Logger.log('Folder foto: ' + f.getUrl());
}

function photoFolder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('PHOTO_FOLDER_ID');
  if (id) return DriveApp.getFolderById(id);
  const f = DriveApp.createFolder(PHOTO_FOLDER);
  props.setProperty('PHOTO_FOLDER_ID', f.getId());
  return f;
}

function prodSheet_() {
  const ss = getSheet_().getParent();
  let sh = ss.getSheetByName(PROD_SHEET);
  if (!sh) {
    sh = ss.insertSheet(PROD_SHEET);
    sh.appendRow(PROD_COLS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, PROD_COLS.length).setFontWeight('bold').setBackground('#F2801D').setFontColor('#ffffff');
    sh.getRange(2, 1, 500, PROD_COLS.length).setNumberFormat('@');
  }
  return sh;
}

function readProducts_() {
  const sh = prodSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, PROD_COLS.length).getValues().map(function (r) {
    const p = {};
    PROD_COLS.forEach(function (k, i) { p[k] = String(r[i]); });
    p.price = Number(p.price) || 0;
    p.stock = p.stock === '' ? null : Number(p.stock);
    p.best = p.best === '1';
    p.active = p.active !== '0';
    return p;
  }).filter(function (p) { return p.id; });
}

/** Daftar untuk website. null = katalog belum diisi, website pakai js/products.js. */
function publicCatalog_() {
  const all = readProducts_();
  return all.length ? all.filter(function (p) { return p.active; }) : null;
}

function testiSheet_() {
  const ss = getSheet_().getParent();
  let sh = ss.getSheetByName(TESTI_SHEET);
  if (!sh) {
    sh = ss.insertSheet(TESTI_SHEET);
    sh.appendRow(TESTI_COLS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, TESTI_COLS.length).setFontWeight('bold').setBackground('#F2801D').setFontColor('#ffffff');
    sh.getRange(2, 1, 500, TESTI_COLS.length).setNumberFormat('@');
    sh.getRange(2, 1, TESTI_AWAL.length, TESTI_COLS.length).setValues(TESTI_AWAL);
  }
  return sh;
}

function readTesti_() {
  const sh = testiSheet_();
  const n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, TESTI_COLS.length).getValues().map(function (r) {
    return { id: String(r[0]), quote: String(r[1]), by: String(r[2]), image: String(r[3]), active: String(r[4]) !== '0' };
  }).filter(function (t) { return t.id; });
}

/** null = admin testimoni belum pernah dipakai, website pakai isi index.html. */
function publicTesti_() {
  if (!getSheet_().getParent().getSheetByName(TESTI_SHEET)) return null;
  return readTesti_().filter(function (t) { return t.active; });
}

function testiPost_(d) {
  const sh = testiSheet_();
  const ids = readTesti_().map(function (t) { return t.id; });
  if (d.action === 'admin.tsave') {
    const t = d.testimonial || {};
    const quote = clean_(t.quote, 400), image = cleanImage_(t.image);
    if (!quote && !image) throw new Error('Isi tulisan testimoni atau upload screenshot.');
    const at = ids.indexOf(t.id);
    if (t.id && at === -1) throw new Error('Testimoni tidak ditemukan, muat ulang halaman.');
    const row = [t.id || 't' + Date.now(), quote, clean_(t.by, 60), image, t.active === false ? '0' : '1'];
    const r = at === -1 ? sh.getLastRow() + 1 : at + 2;
    sh.getRange(r, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  } else {
    const at = ids.indexOf(d.id);
    if (at !== -1) sh.deleteRow(at + 2);
  }
}

function cleanImage_(v) {
  const s = String(v || '').trim().slice(0, 300);
  if (/^public\/images\/[\w\-\/.]+$/.test(s)) return s;
  if (/^https:\/\/drive\.google\.com\/thumbnail\?id=[\w\-]+&sz=w1000$/.test(s)) return s;
  return '';
}

function toRow_(p) {
  const price = Math.round(Number(p.price));
  const stock = (p.stock === null || p.stock === undefined || p.stock === '') ? '' : Math.max(0, Math.round(Number(p.stock)) || 0);
  const name = clean_(p.name, 80);
  const category = clean_(String(p.category || '').toLowerCase().replace(/[^a-z0-9 -]/g, '').trim(), 30);
  if (!name || !category || !(price > 0)) throw new Error('Nama, kategori, dan harga wajib diisi.');
  const map = {
    id: p.id, category: category, name: name, desc: clean_(p.desc, 300), weight: clean_(p.weight, 40),
    unit: clean_(p.unit, 20) || 'pcs', price: String(price), status: p.status === 'po' ? 'po' : 'ready',
    stock: String(stock), image: cleanImage_(p.image), best: p.best ? '1' : '0', active: p.active === false ? '0' : '1',
  };
  return PROD_COLS.map(function (k) { return map[k]; });
}

function newId_(name, taken) {
  const base = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'produk';
  let id = base, i = 2;
  while (taken.indexOf(id) !== -1) id = base + '-' + i++;
  return id;
}

function checkPin_(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('pinFail')) || 0;
  if (fails >= MAX_FAIL) return 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.';
  const real = PropertiesService.getScriptProperties().getProperty('ADMIN_PIN');
  if (!real || real.length < 8) return 'Password admin belum diatur (minimal 8 karakter).';
  if (String(pin) !== real) {
    cache.put('pinFail', String(fails + 1), 900);
    return 'Password salah.';
  }
  return '';
}

function adminPost_(d) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const bad = checkPin_(d.pin);
    if (bad) return out_({ ok: false, error: bad });
    const sh = prodSheet_();
    const all = readProducts_();
    const ids = all.map(function (p) { return p.id; });

    if (d.action === 'admin.save') {
      const p = d.product || {};
      let at = ids.indexOf(p.id);
      if (p.id && at === -1) throw new Error('Produk tidak ditemukan, muat ulang halaman.');
      if (!p.id) p.id = newId_(p.name, ids);
      const row = toRow_(p);
      const r = at === -1 ? sh.getLastRow() + 1 : at + 2;
      sh.getRange(r, 1, 1, row.length).setNumberFormat('@').setValues([row]);
    } else if (d.action === 'admin.delete') {
      const at = ids.indexOf(d.id);
      if (at !== -1) sh.deleteRow(at + 2);
    } else if (d.action === 'admin.import') {
      if (all.length) throw new Error('Katalog sudah terisi.');
      const rows = (d.products || []).slice(0, 200).map(toRow_);
      if (rows.length) sh.getRange(2, 1, rows.length, PROD_COLS.length).setNumberFormat('@').setValues(rows);
    } else if (d.action === 'admin.upload') {
      const data = String(d.data || '');
      if (!data || data.length > 2800000) throw new Error('Foto terlalu besar.');
      const blob = Utilities.newBlob(Utilities.base64Decode(data), 'image/jpeg', 'produk-' + Date.now() + '.jpg');
      const file = photoFolder_().createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      return out_({ ok: true, url: 'https://drive.google.com/thumbnail?id=' + file.getId() + '&sz=w1000' });
    } else if (d.action === 'admin.tsave' || d.action === 'admin.tdelete') {
      testiPost_(d);
    } else if (d.action !== 'admin.list') {
      throw new Error('Aksi tidak dikenal.');
    }
    return out_({ ok: true, products: readProducts_(), testimonials: readTesti_() });
  } catch (err) {
    return out_({ ok: false, error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}
