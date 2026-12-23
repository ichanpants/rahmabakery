# CLAUDE.md — Rahma Bakery Online Store

Landing page + katalog toko online mobile-first untuk **Rahma Bakery** (kue & cookies rumahan, perbatasan Semboro–Tanggul, Jember). Static site tanpa build step (HTML/CSS/vanilla JS).

- **Domain:** `rahmabakery.my.id` (dibeli di IDwebhost)
- **Deploy:** GitHub Pages / Vercel (static)
- **Alur:** pilih produk → keranjang → form singkat → redirect ke WhatsApp admin dengan pesan terstruktur.

## Bisnis
- Admin WA: `0823-3463-6239` → `wa.me/6282334636239`
- Kategori produk: `roti`, `kue`, `hampers`. Status: `ready` (Ready Stock), `po` (Pre-Order)
- Badan usaha: PT Rahma Bakery Amanah (Perseroan Perorangan). NIB 1111260101301; SK AHU-A138998.AH.01.30.Tahun 2026. NPWP SENGAJA tidak ditampilkan penuh di web. Dokumen asli (PDF) JANGAN di-commit/dipublikasikan.
- Halaman: `index.html` (+ bagian Legalitas) dan `kebijakan-privasi.html`
- Tombol "Pesan" di kartu produk langsung membuka WA untuk 1 produk; "+ Keranjang" untuk pesanan banyak.
- Pengiriman: Ambil Sendiri, Ojek Online (Tanggul/Semboro), Ekspedisi Luar Kota (J&T, JNE, Pos, TIKI, Kalog, Herona; Paxel TIDAK ada di area ini — jangan dijanjikan)
- Ongkir & slot selalu dikonfirmasi admin via WA.

## Design tokens
Primary `#F2801D` · Secondary `#6B3216` · Teks `#461702` · Cream `#F4E1CD` / `#FFF8F0`
Font: Fraunces (heading), Plus Jakarta Sans (body). Logo bulat → `rounded-full`.

## Tone
Hangat, ramah, sapaan "Kak". Hindari bahasa korporat.

## Struktur file
- `index.html` — satu halaman
- `css/style.css`
- `js/products.js` — **data produk & konfigurasi (edit di sini)**
- `js/app.js` — katalog, keranjang (localStorage), checkout → WA
- `public/images/` — logo, foto produk

## Menambah produk
Tambah objek di `PRODUCTS` pada `js/products.js` (`id, name, desc, weight, price, status, image`). Taruh foto di `public/images/`. Tanpa `image` akan tampil ilustrasi placeholder.

## Pencatatan pesanan & notifikasi
- Checkout (keranjang + form) → buka WA **dan** POST ke Google Apps Script (`CONFIG.ordersUrl` di `js/products.js`, kode di `apps-script/Code.gs`). Script mencatat ke Google Sheet "Pesanan Rahma Bakery", email notifikasi ke rahmabakeryamanah@gmail.com, pengingat tiap jam (status "Baru" >1 jam) dan rekap 07.00 WIB (pesanan tanggal hari ini/besok).
- Tombol "Pesan" per produk TIDAK dicatat (belum ada data pembeli).
- Ubah Code.gs → salin ke editor Apps Script → Deploy > Kelola deployment > Versi baru (URL tetap sama).
- Pesanan punya nomor `RB-yymmdd-XXXX` (juga ada di pesan WA).

## Halaman admin
- `admin.html` + `js/admin.js` + `apps-script/Admin.gs`: admin mengelola produk (foto, harga, stok, kategori) dan testimoni. Data di tab `Produk` dan `Testimoni` pada Sheet pesanan, foto di folder Drive "Foto Produk Rahma Bakery".
- Setelah katalog diisi dari admin, website memakai data itu; `js/products.js` hanya cadangan (CONFIG tetap dari sana).
- Password: Script properties `ADMIN_PIN` di Apps Script (jangan ditaruh di repo). Stok tidak berkurang otomatis saat ada pesanan.
