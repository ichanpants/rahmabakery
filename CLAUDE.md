# CLAUDE.md — Rahma Bakery Online Store

Landing page + katalog toko online mobile-first untuk **Rahma Bakery** (kue & cookies rumahan, perbatasan Semboro–Tanggul, Jember). Static site tanpa build step (HTML/CSS/vanilla JS).

- **Domain:** `rahmabakery.my.id` (dibeli di IDwebhost)
- **Deploy:** GitHub Pages / Vercel (static)
- **Alur:** pilih produk → keranjang → form singkat → redirect ke WhatsApp admin dengan pesan terstruktur.

## Bisnis
- Admin WA: `0823-3463-6239` → `wa.me/6282334636239`
- Status produk: `ready` (Ready Stock), `po` (Pre-Order), `hampers`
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
