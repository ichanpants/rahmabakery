// ====== KONFIGURASI TOKO — edit di sini ======
const CONFIG = {
  brand: "Rahma Bakery",
  waNumber: "6282334636239",
  ordersUrl: "https://script.google.com/macros/s/AKfycbxJJSkGGIU7mDeEG6S9eu8md2xNv7c2HK9BubD3G-ZfmwOXCGEZvi1zDFcA-r0_5eSgTw/exec", // Google Apps Script: catat pesanan + email notifikasi (lihat apps-script/Code.gs)
  waDisplay: "0823-3463-6239",
  hours: "Setiap hari, 08.00 – 20.00 WIB", // TODO: konfirmasi jam operasional
  area: "Tanggul – Semboro, Jember",
};

// category: "roti" | "kue" | "hampers"
// status:   "ready" (Ready Stock) | "po" (Pre-Order)
// unit:     satuan harga (mis. "pcs", "box", "loyang")
// image:    path foto; kosongkan untuk placeholder
// !! SEMUA HARGA DI BAWAH MASIH PERKIRAAN — WAJIB DICEK/DIGANTI OLEH PEMILIK !!
const PRODUCTS = [
  // ---------- ROTI ----------
  { id: "roti-sobek-keju", category: "roti", name: "Roti Sobek Keju", desc: "Roti sobek lembut dengan taburan keju melimpah.", weight: "1 pack", unit: "pack", price: 15000, status: "ready", image: "public/images/produk/roti-sobek-keju.jpg", best: true },
  { id: "roti-pilin-coklat", category: "roti", name: "Roti Pilin Cokelat Keju", desc: "Roti pilin isi cokelat dengan sentuhan keju.", weight: "1 pcs", unit: "pcs", price: 4000, status: "ready", image: "public/images/produk/roti-pilin-coklat.jpg" },
  { id: "roti-keju-wijen", category: "roti", name: "Roti Keju Crumble", desc: "Roti lembut dengan taburan crumble keju.", weight: "1 pcs", unit: "pcs", price: 5000, status: "ready", image: "public/images/produk/roti-keju-wijen.jpg" },
  { id: "roti-manis", category: "roti", name: "Roti Manis Lembut", desc: "Roti manis klasik, empuk dan wangi.", weight: "1 pcs", unit: "pcs", price: 2500, status: "ready", image: "public/images/produk/roti-manis.jpg" },
  { id: "roti-keju", category: "roti", name: "Roti Keju", desc: "Roti lembut dengan topping keju parut.", weight: "1 pcs", unit: "pcs", price: 3000, status: "ready", image: "public/images/produk/roti-keju.jpg" },
  { id: "donat-glaze", category: "roti", name: "Donat Glaze Aneka Topping", desc: "Donat empuk dengan glaze warna-warni dan topping keju.", weight: "Isi 6", unit: "box", price: 30000, status: "ready", image: "public/images/produk/donat-glaze.jpg" },
  { id: "donat-mini", category: "roti", name: "Donat Mini Aneka Rasa", desc: "Donat mini cantik, pas untuk arisan dan acara.", weight: "Isi 12", unit: "box", price: 35000, status: "po", image: "public/images/produk/donat-mini.jpg" },

  // ---------- KUE ----------
  { id: "brownies-cookies", category: "kue", name: "Rahma Brownies Cookies", desc: "Cookies cokelat renyah di luar, lumer di dalam.", weight: "Netto 150 gr", unit: "toples", price: 35000, status: "ready", image: "public/images/produk/brownies-cookies.jpg", best: true },
  { id: "bolu-gulung", category: "kue", name: "Bolu Gulung", desc: "Bolu gulung lembut, cocok untuk teman teh sore.", weight: "1 loyang", unit: "loyang", price: 25000, status: "ready", image: "public/images/produk/bolu-gulung.jpg" },
  { id: "soes-vla", category: "kue", name: "Soes Vla", desc: "Kulit soes renyah dengan isian vla lembut.", weight: "Isi 6", unit: "box", price: 20000, status: "ready", image: "public/images/produk/soes-vla.jpg" },
  { id: "brownies-almond-oreo", category: "kue", name: "Brownies Almond Oreo", desc: "Brownies panggang topping almond, kacang, dan Oreo.", weight: "1 loyang", unit: "loyang", price: 55000, status: "po", image: "public/images/produk/brownies-almond-oreo.jpg" },
  { id: "brownies-keju", category: "kue", name: "Brownies Keju Cup", desc: "Brownies cokelat dengan parutan keju, praktis per kotak.", weight: "1 kotak", unit: "kotak", price: 12000, status: "ready", image: "public/images/produk/brownies-keju.jpg" },
  { id: "brownies-hias", category: "kue", name: "Brownies Hias Warna-Warni", desc: "Brownies potong dengan hiasan cantik, enak jadi bingkisan.", weight: "Isi 6", unit: "kotak", price: 25000, status: "ready", image: "public/images/produk/brownies-hias.jpg" },
  { id: "muffin-coklat", category: "kue", name: "Muffin Cokelat", desc: "Muffin cokelat lembut dengan choco chips.", weight: "1 pcs", unit: "pcs", price: 5000, status: "ready", image: "public/images/produk/muffin-coklat.jpg" },
  { id: "muffin-keju", category: "kue", name: "Muffin Keju", desc: "Muffin gurih-manis bertabur keju.", weight: "1 pcs", unit: "pcs", price: 5000, status: "ready", image: "public/images/produk/muffin-keju.jpg" },
  { id: "kue-lapis", category: "kue", name: "Kue Lapis Spesial", desc: "Kue lapis berlapis wangi dengan isian kismis.", weight: "1 loyang", unit: "loyang", price: 85000, status: "po", image: "public/images/produk/kue-lapis.jpg" },
  { id: "kue-ultah-karakter", category: "kue", name: "Kue Ulang Tahun Karakter", desc: "Kue ulang tahun custom (karakter, nama, warna). Konsultasi desain via WA.", weight: "Mulai dari 16 cm", unit: "kue", price: 150000, status: "po", image: "public/images/produk/kue-ultah-doraemon.jpg" },

  // ---------- HAMPERS ----------
  { id: "hampers-lebaran", category: "hampers", name: "Hampers Kue Kering", desc: "Box hampers berisi aneka kue kering toples. Tema bisa disesuaikan (Lebaran, dll).", weight: "Isi 6 toples", unit: "box", price: 250000, status: "po", image: "public/images/produk/hampers-lebaran.jpg", best: true },
  { id: "kue-kering-toples", category: "hampers", name: "Kue Kering Toples", desc: "Kue kering renyah dalam toples, cocok untuk suguhan atau parcel.", weight: "1 toples", unit: "toples", price: 40000, status: "ready", image: "public/images/produk/kue-kering-toples.jpg" },
];

const CATEGORIES = [
  { key: "roti", label: "Roti", icon: "🍞", sub: "Roti, donat, dan aneka bakery lembut dari oven." },
  { key: "kue", label: "Kue", icon: "🍰", sub: "Kue basah, brownies, muffin, sampai kue ulang tahun." },
  { key: "hampers", label: "Hampers", icon: "🎁", sub: "Bingkisan kue kering dan hampers untuk momen spesial." },
];

const STATUS_LABEL = { ready: "Ready Stock", po: "Pre-Order" };
