(() => {
  const $ = (s) => document.querySelector(s);
  const rp = (n) => "Rp" + n.toLocaleString("id-ID");
  const KEY = "rahma-cart-v1";
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(KEY)) || []; } catch { cart = []; }
  const CACHE = "rahma-catalog-v1";
  // katalog dari halaman admin (kalau ada) menggantikan isi js/products.js
  const useCatalog = (list) => {
    PRODUCTS.splice(0, PRODUCTS.length, ...list);
    list.forEach((p) => {
      if (!CATEGORIES.some((c) => c.key === p.category))
        CATEGORIES.push({ key: p.category, label: p.category.charAt(0).toUpperCase() + p.category.slice(1), icon: "🍪", sub: "" });
    });
  };
  try { const c = JSON.parse(localStorage.getItem(CACHE)); if (c) useCatalog(c); } catch {}
  const soldOut = (p) => p.stock === 0;
  const maxQty = (p) => (typeof p.stock === "number" ? p.stock : Infinity);
  // isi keranjang yang produknya masih ada, jumlahnya tidak melebihi stok
  const lineItems = () => cart.filter((c) => prod(c.id) && !soldOut(prod(c.id)))
    .map((c) => ({ id: c.id, qty: Math.min(c.qty, maxQty(prod(c.id))) }));
  const save = () => localStorage.setItem(KEY, JSON.stringify(cart));
  const prod = (id) => PRODUCTS.find((p) => p.id === id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let fCat = "all", fStat = "all";
  const thumb = (p) => (p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy">` : `<div class="ph"></div>`);
  const card = (p) => `
    <article class="card">
      <div class="card-img"${p.image ? ` data-zoom="${esc(p.id)}" role="button" tabindex="0" aria-label="Lihat foto ${esc(p.name)}"` : ""}>${thumb(p)}
        <span class="badge ${soldOut(p) ? "out" : p.status}">${soldOut(p) ? "Habis" : STATUS_LABEL[p.status]}</span>
        ${p.best ? '<span class="badge best">Best Seller</span>' : ""}
      </div>
      <div class="card-b">
        <h3>${esc(p.name)}</h3>
        <p>${esc(p.desc)}</p>
        <span class="meta">${esc(p.weight)}</span>
        <div class="card-f"><span class="price">${rp(p.price)}<small>/${esc(p.unit)}</small></span></div>
        <div class="card-btns">
          <button class="add ghost" data-id="${esc(p.id)}"${soldOut(p) ? " disabled" : ""}>+ Keranjang</button>
          <button class="add buy" data-buy="${esc(p.id)}"${soldOut(p) ? " disabled" : ""}>Pesan</button>
        </div>
      </div>
    </article>`;

  function renderGrid() {
    const cats = CATEGORIES.filter((c) => fCat === "all" || c.key === fCat);
    const html = cats.map((c) => {
      const list = PRODUCTS.filter((p) => p.category === c.key && (fStat === "all" || p.status === fStat));
      if (!list.length) return "";
      return `<div class="cat-block" id="cat-${c.key}">
        <div class="cat-head"><h3>${c.icon} ${esc(c.label)}</h3><p>${c.sub}</p></div>
        <div class="grid">${list.map(card).join("")}</div></div>`;
    }).join("");
    $("#catalog").innerHTML = html || `<p class="empty">Belum ada menu di kategori ini, Kak. Tanya admin lewat WhatsApp ya!</p>`;
  }

  const total = () => lineItems().reduce((s, c) => s + c.qty * prod(c.id).price, 0);

  function renderCart() {
    const rows = lineItems();
    const n = rows.reduce((s, c) => s + c.qty, 0);
    $("#cartCount").textContent = n;
    $("#subtotal").textContent = rp(total());
    $("#cartItems").innerHTML = rows.length
      ? rows.map((c) => { const p = prod(c.id); return `
        <div class="item">${thumb(p)}
          <div class="item-i"><b>${esc(p.name)}</b><span>${rp(p.price)}</span></div>
          <div class="qty"><button data-d="-1" data-id="${c.id}" aria-label="Kurangi">−</button><b>${c.qty}</b><button data-d="1" data-id="${c.id}" aria-label="Tambah">+</button></div>
          <button class="del" data-del="${c.id}" aria-label="Hapus">🗑</button>
        </div>`; }).join("")
      : `<p class="cart-empty">Keranjang masih kosong, Kak. Yuk pilih menu dulu 🍪</p>`;
  }

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1800);
  }
  const open = (v) => { $("#drawer").classList.toggle("show", v); $("#overlay").classList.toggle("show", v); document.body.style.overflow = v ? "hidden" : ""; };

  function change(id, d) {
    const c = cart.find((x) => x.id === id);
    const p = prod(id);
    if (d > 0 && p && (c ? c.qty : 0) >= maxQty(p)) { toast("Stok tinggal " + p.stock + ", Kak"); return false; }
    if (c) { c.qty += d; if (c.qty <= 0) cart = cart.filter((x) => x.id !== id); }
    else if (d > 0) cart.push({ id, qty: 1 });
    save(); renderCart();
    return true;
  }

  // events
  $("#catFilters").addEventListener("click", (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    fCat = b.dataset.c;
    document.querySelectorAll("#catFilters .chip").forEach((c) => c.classList.toggle("active", c === b));
    renderGrid();
  });
  $("#statFilters").addEventListener("click", (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    fStat = b.dataset.s;
    document.querySelectorAll("#statFilters .chip").forEach((c) => c.classList.toggle("active", c === b));
    renderGrid();
  });
  $("#catalog").addEventListener("click", (e) => {
    const q = e.target.closest("[data-buy]");
    if (q) { // pesan langsung 1 produk -> WhatsApp
      const p = prod(q.dataset.buy);
      const msg = [
        "Halo Rahma Bakery, saya mau pesan ya Kak 🙏", "",
        "*PESANAN*", `1. ${p.name} (${p.weight}) x1 = ${rp(p.price)}`, "",
        "Mohon info ketersediaan, ongkir & slot ya. Terima kasih!",
      ].join("\n");
      window.open(`https://wa.me/${CONFIG.waNumber}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
      return;
    }
    const b = e.target.closest("[data-id].add"); if (!b) return;
    if (change(b.dataset.id, 1)) toast("Ditambahkan ke keranjang ✓");
  });
  $("#cartItems").addEventListener("click", (e) => {
    const q = e.target.closest("[data-d]"); if (q) return change(q.dataset.id, +q.dataset.d);
    const d = e.target.closest("[data-del]"); if (d) change(d.dataset.del, -999);
  });
  $("#openCart").onclick = () => open(true);
  $("#closeCart").onclick = $("#overlay").onclick = () => open(false);
  document.addEventListener("keydown", (e) => e.key === "Escape" && open(false));

  const form = $("#checkout");
  const metode = $("#metode");
  const syncAlamat = () => { $("#alamatWrap").hidden = metode.value === "Ambil Sendiri"; };
  metode.addEventListener("change", syncAlamat); syncAlamat();
  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  form.tanggal.min = today.toISOString().slice(0, 10);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const rows = lineItems();
    if (!rows.length) return toast("Keranjang masih kosong, Kak");
    const need = ["nama", "wa", "tanggal"];
    if (metode.value !== "Ambil Sendiri") need.push("alamat");
    let bad = null;
    ["nama", "wa", "tanggal", "alamat"].forEach((k) => form[k].classList.remove("err"));
    need.forEach((k) => { if (!form[k].value.trim()) { form[k].classList.add("err"); bad = bad || form[k]; } });
    const digits = form.wa.value.replace(/\D/g, "");
    if (!bad && (digits.length < 9 || digits.length > 15)) { form.wa.classList.add("err"); bad = form.wa; }
    if (bad) { bad.focus(); return toast("Lengkapi data yang merah dulu ya, Kak"); }

    const tgl = new Date(form.tanggal.value + "T00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const lines = rows.map((c, i) => { const p = prod(c.id);
      return `${i + 1}. ${p.name} (${p.weight}) x${c.qty} = ${rp(p.price * c.qty)}`; });
    const d0 = new Date(); d0.setMinutes(d0.getMinutes() - d0.getTimezoneOffset());
    const orderId = "RB-" + d0.toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
    const msg = [
      `Halo Rahma Bakery, saya mau pesan ya Kak 🙏`,
      `No. Pesanan: ${orderId}`,
      ``,
      `*DAFTAR PESANAN*`,
      ...lines,
      ``,
      `*Subtotal:* ${rp(total())} (belum termasuk ongkir)`,
      ``,
      `*DATA PEMESAN*`,
      `Nama: ${form.nama.value.trim()}`,
      `No. WA: ${form.wa.value.trim()}`,
      `Metode: ${metode.value}`,
      ...(metode.value !== "Ambil Sendiri" ? [`Alamat: ${form.alamat.value.trim()}`] : []),
      `Tanggal diinginkan: ${tgl}`,
      `Catatan: ${form.catatan.value.trim() || "-"}`,
      ``,
      `Mohon konfirmasi ongkir & ketersediaan slot. Terima kasih!`,
    ].join("\n");

    window.open(`https://wa.me/${CONFIG.waNumber}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");

    // catat pesanan ke Google Sheet + email notifikasi admin (gagal pun, pesanan tetap lewat WhatsApp)
    if (CONFIG.ordersUrl) {
      try {
        fetch(CONFIG.ordersUrl, {
          method: "POST", mode: "no-cors", keepalive: true,
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            id: orderId, nama: form.nama.value.trim(), wa: form.wa.value.trim(), metode: metode.value,
            alamat: metode.value !== "Ambil Sendiri" ? form.alamat.value.trim() : "",
            tanggal: form.tanggal.value, items: lines.join("\n"), subtotal: total(),
            catatan: form.catatan.value.trim(), website: form.website ? form.website.value : "",
          }),
        }).catch(() => {});
      } catch (_) {}
    }
  });

  // lightbox: klik foto produk untuk melihat utuh (tidak terpotong)
  const lb = document.createElement("div");
  lb.className = "lightbox"; lb.hidden = true;
  lb.innerHTML = '<button class="lb-x" aria-label="Tutup">&times;</button><img alt=""><p></p>';
  document.body.appendChild(lb);
  const lbClose = () => { lb.hidden = true; document.body.classList.remove("lb-open"); };
  const lbOpen = (id) => {
    const p = prod(id); if (!p || !p.image) return;
    lb.querySelector("img").src = p.image; lb.querySelector("img").alt = p.name;
    lb.querySelector("p").textContent = p.name + " · " + rp(p.price) + "/" + p.unit;
    lb.hidden = false; document.body.classList.add("lb-open");
  };
  lb.addEventListener("click", lbClose);
  const lbShot = (img) => {
    lb.querySelector("img").src = img.src; lb.querySelector("img").alt = img.alt;
    lb.querySelector("p").textContent = "";
    lb.hidden = false; document.body.classList.add("lb-open");
  };
  $(".testi-grid").addEventListener("click", (e) => { if (e.target.matches(".testi-shot")) lbShot(e.target); });
  $(".testi-grid").addEventListener("keydown", (e) => { if (e.target.matches(".testi-shot") && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); lbShot(e.target); } });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") lbClose(); });
  $("#catalog").addEventListener("click", (e) => { const z = e.target.closest("[data-zoom]"); if (z) lbOpen(z.dataset.zoom); });
  $("#catalog").addEventListener("keydown", (e) => { const z = e.target.closest("[data-zoom]"); if (z && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); lbOpen(z.dataset.zoom); } });

  // static bits
  const wa = `https://wa.me/${CONFIG.waNumber}?text=${encodeURIComponent("Halo Rahma Bakery, saya mau tanya ya.")}`;
  $("#waFloat").href = wa; $("#footWa").href = wa; $("#footWa").textContent = "WhatsApp " + CONFIG.waDisplay;
  $("#footArea").textContent = "Area layanan: " + CONFIG.area;
  $("#footHours").textContent = "Jam operasional: " + CONFIG.hours;
  $("#yr").textContent = new Date().getFullYear();

  // tombol kategori untuk kategori baru yang dibuat di admin
  const syncChips = () => CATEGORIES.forEach((c) => {
    if (document.querySelector(`#catFilters [data-c="${c.key}"]`)) return;
    const b = document.createElement("button");
    b.className = "chip"; b.dataset.c = c.key; b.textContent = c.icon + " " + c.label;
    $("#catFilters").appendChild(b);
  });
  const renderAll = () => { syncChips(); renderGrid(); renderCart(); };
  renderAll();

  // testimoni dari halaman admin menggantikan yang tertulis di index.html
  const renderTesti = (list) => {
    $(".testi-grid").innerHTML = list.map((t) => `
      <figure class="testi">
        ${t.image ? `<img class="testi-shot" src="${esc(t.image)}" alt="Screenshot chat testimoni" loading="lazy" role="button" tabindex="0">` : ""}
        ${t.quote ? `<blockquote>“${esc(t.quote)}”</blockquote>` : ""}
        <figcaption>${esc(t.by || "Pelanggan")} · via WhatsApp</figcaption>
      </figure>`).join("");
  };

  if (CONFIG.ordersUrl) {
    fetch(CONFIG.ordersUrl + "?action=catalog")
      .then((r) => r.json())
      .then((res) => {
        if (Array.isArray(res.testimonials)) renderTesti(res.testimonials);
        if (!Array.isArray(res.products)) return;
        useCatalog(res.products);
        try { localStorage.setItem(CACHE, JSON.stringify(res.products)); } catch {}
        renderAll();
      })
      .catch(() => {});
  }
})();
