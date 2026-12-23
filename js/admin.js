(() => {
  const $ = (s) => document.querySelector(s);
  const KEY = "rahma-admin-pin";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rp = (n) => "Rp" + Number(n).toLocaleString("id-ID");
  const form = $("#edit");
  const tform = $("#tedit");
  let pin = "", items = [], editing = null, image = "", newPhoto = null, busy = false;
  let testi = [], tediting = null, timage = "", tnewShot = null;

  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("show");
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 3000);
  }

  async function api(action, extra) {
    let res;
    try {
      const r = await fetch(CONFIG.ordersUrl, {
        method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ action: "admin." + action, pin, ...extra }),
      });
      res = await r.json();
    } catch (_) { throw new Error("Tidak bisa terhubung. Cek internet lalu coba lagi."); }
    // skrip lama menganggap ini pesanan dan menjawab "invalid"
    if (!res.ok) throw new Error(res.error === "invalid" ? "Fitur admin belum dipasang di Apps Script." : res.error);
    return res;
  }

  // cegah klik ganda selama permintaan berjalan
  async function run(btn, fn) {
    if (busy) return;
    busy = true; const label = btn.textContent; btn.disabled = true; btn.textContent = "Sebentar…";
    try { await fn(); } catch (e) { toast(e.message); }
    finally { busy = false; btn.disabled = false; btn.textContent = label; }
  }

  const show = (id) => {
    ["login", "list", "edit", "tlist", "tedit"].forEach((k) => { $("#" + k).hidden = k !== id; });
    $("#tabs").hidden = id !== "list" && id !== "tlist";
    document.querySelectorAll("#tabs [data-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tab === id));
    $("#logout").hidden = id === "login";
    window.scrollTo(0, 0);
  };

  function render() {
    const q = $("#q").value.trim().toLowerCase();
    $("#importBox").hidden = items.length > 0;
    const shown = items.filter((p) => p.active).length;
    const noPhoto = items.filter((p) => !p.image).length;
    $("#summary").textContent = items.length
      ? `${shown} tampil di website · ${items.length - shown} disembunyikan · ${noPhoto} belum ada foto` : "";
    $("#items").innerHTML = items.filter((p) => p.name.toLowerCase().includes(q)).map((p) => `
      <button class="row-item${p.active ? "" : " off"}" data-id="${esc(p.id)}">
        ${p.image ? `<img src="${esc(p.image)}" alt="">` : '<i class="noimg"></i>'}
        <span><b>${esc(p.name)}</b>
        <small>${rp(p.price)}/${esc(p.unit)} · ${p.stock === null ? "stok bebas" : p.stock === 0 ? "HABIS" : "stok " + p.stock}</small>
        <span class="tags"><em class="${p.active ? "on" : ""}">${p.active ? "Tampil di website" : "Disembunyikan"}</em>${p.image ? "" : '<em class="warn">Belum ada foto</em>'}</span></span>
      </button>`).join("");
  }

  function fillCategories(current) {
    const keys = [...new Set([...CATEGORIES.map((c) => c.key), ...items.map((p) => p.category)])];
    form.category.innerHTML = keys.map((k) => `<option value="${esc(k)}">${esc(k.charAt(0).toUpperCase() + k.slice(1))}</option>`).join("") + '<option value="__new">+ Kategori baru…</option>';
    form.category.value = current || keys[0];
    $("#newCatWrap").hidden = true; form.newcat.value = "";
  }

  function openEdit(p) {
    editing = p; newPhoto = null; image = p ? p.image : "";
    form.reset();
    $("#editTitle").textContent = p ? "Edit produk" : "Produk baru";
    fillCategories(p && p.category);
    ["name", "desc", "price", "unit", "weight", "status"].forEach((k) => { if (p) form[k].value = p[k]; });
    form.stock.value = p && p.stock !== null ? p.stock : "";
    form.active.checked = p ? p.active : true;
    form.best.checked = p ? p.best : false;
    $("#preview").hidden = !image; if (image) $("#preview").src = image;
    $("#delBtn").hidden = !p;
    show("edit");
  }

  function renderTesti() {
    $("#titems").innerHTML = testi.map((t) => `
      <button class="row-item${t.active ? "" : " off"}" data-id="${esc(t.id)}">
        ${t.image ? `<img src="${esc(t.image)}" alt="">` : '<i class="noimg"></i>'}
        <span><b>${esc(t.by || "Pelanggan")}</b>
        <small>${esc((t.quote || "(screenshot saja)").slice(0, 70))}${t.active ? "" : " · disembunyikan"}</small></span>
      </button>`).join("");
  }

  function tpreview(src) {
    $("#tpreview").hidden = !src; if (src) $("#tpreview").src = src;
    $("#tRemoveImg").hidden = !src;
  }

  function openTesti(t) {
    tediting = t; tnewShot = null; timage = t ? t.image : "";
    tform.reset();
    $("#teditTitle").textContent = t ? "Edit testimoni" : "Testimoni baru";
    tform.quote.value = t ? t.quote : ""; tform.by.value = t ? t.by : "";
    tform.active.checked = t ? t.active : true;
    $("#tsafeWrap").hidden = true;
    tpreview(timage);
    $("#tdelBtn").hidden = !t;
    show("tedit");
  }

  // screenshot: perkecil saja, bentuk aslinya dipertahankan
  async function shotJpeg(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const s = Math.min(1, 900 / img.naturalWidth, 1600 / img.naturalHeight);
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.82);
    } finally { URL.revokeObjectURL(url); }
  }

  // kecilkan jadi persegi 1000px; foto utuh, sisanya diberi warna krem (tidak dipotong)
  async function squareJpeg(file) {
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const c = document.createElement("canvas"); c.width = c.height = 1000;
      const g = c.getContext("2d");
      g.fillStyle = "#F4E1CD"; g.fillRect(0, 0, 1000, 1000);
      const s = Math.min(1000 / img.naturalWidth, 1000 / img.naturalHeight);
      const w = img.naturalWidth * s, h = img.naturalHeight * s;
      g.drawImage(img, (1000 - w) / 2, (1000 - h) / 2, w, h);
      return c.toDataURL("image/jpeg", 0.82);
    } finally { URL.revokeObjectURL(url); }
  }

  async function load() {
    const res = await api("list");
    items = res.products; testi = res.testimonials; render(); renderTesti(); show("list");
    // katalog masih kosong: salin otomatis, supaya daftar di sini sama dengan website
    if (!items.length) {
      try { await importSite(); } catch (e) { toast(e.message); }
    }
  }

  async function importSite() {
    $("#importBox").hidden = true;
    $("#summary").textContent = "Mengambil produk dari website…";
    const products = PRODUCTS.map((p) => ({ ...p, stock: "", active: true }));
    try { items = (await api("import", { products })).products; }
    finally { render(); }
  }

  $("#login").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target;
    pin = f.pin.value;
    run(f.querySelector("button"), async () => {
      await load();
      (f.remember.checked ? localStorage : sessionStorage).setItem(KEY, pin);
      f.reset();
    });
  });
  $("#logout").onclick = () => { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); pin = ""; items = []; show("login"); };
  $("#q").oninput = render;
  $("#addBtn").onclick = () => openEdit(null);
  $("#cancelBtn").onclick = () => show("list");
  $("#items").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) openEdit(items.find((p) => p.id === b.dataset.id)); });
  form.category.onchange = () => { $("#newCatWrap").hidden = form.category.value !== "__new"; };

  $("#file").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { newPhoto = await squareJpeg(f); $("#preview").src = newPhoto; $("#preview").hidden = false; }
    catch (_) { toast("Foto ini tidak bisa dibaca. Coba foto lain (JPG/PNG)."); }
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const category = form.category.value === "__new" ? form.newcat.value.trim().toLowerCase() : form.category.value;
    if (!form.name.value.trim() || !category || !(Number(form.price.value) > 0)) return toast("Nama, kategori, dan harga wajib diisi ya");
    run($("#saveBtn"), async () => {
      if (newPhoto) { image = (await api("upload", { data: newPhoto.split(",")[1] })).url; newPhoto = null; }
      const res = await api("save", { product: {
        id: editing ? editing.id : "", category, image,
        name: form.name.value, desc: form.desc.value, price: form.price.value, unit: form.unit.value,
        weight: form.weight.value, stock: form.stock.value, status: form.status.value,
        active: form.active.checked, best: form.best.checked,
      } });
      items = res.products; render(); show("list"); toast("Tersimpan ✓");
    });
  });

  $("#delBtn").onclick = () => {
    if (!confirm(`Hapus "${editing.name}"? Kalau cuma habis, cukup isi stok 0 atau matikan "Tampilkan".`)) return;
    run($("#delBtn"), async () => {
      items = (await api("delete", { id: editing.id })).products; render(); show("list"); toast("Dihapus");
    });
  };

  // cadangan kalau salin otomatis gagal (mis. internet putus)
  $("#importBtn").onclick = () => run($("#importBtn"), async () => { await importSite(); toast("Produk disalin ✓"); });

  $("#tabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) show(b.dataset.tab); });
  $("#addTesti").onclick = () => openTesti(null);
  $("#tcancelBtn").onclick = () => show("tlist");
  $("#titems").addEventListener("click", (e) => { const b = e.target.closest("[data-id]"); if (b) openTesti(testi.find((t) => t.id === b.dataset.id)); });
  $("#tRemoveImg").onclick = () => { timage = ""; tnewShot = null; $("#tfile").value = ""; $("#tsafeWrap").hidden = true; tpreview(""); };
  $("#tfile").onchange = async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try { tnewShot = await shotJpeg(f); tpreview(tnewShot); $("#tsafeWrap").hidden = false; tform.safe.checked = false; }
    catch (_) { toast("Gambar ini tidak bisa dibaca. Coba yang lain (JPG/PNG)."); }
  };
  tform.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!tform.quote.value.trim() && !tnewShot && !timage) return toast("Isi tulisannya atau upload screenshot ya");
    if (tnewShot && !tform.safe.checked) return toast("Centang dulu: data pribadi pelanggan sudah ditutup");
    run($("#tsaveBtn"), async () => {
      if (tnewShot) { timage = (await api("upload", { data: tnewShot.split(",")[1] })).url; tnewShot = null; }
      const res = await api("tsave", { testimonial: {
        id: tediting ? tediting.id : "", quote: tform.quote.value, by: tform.by.value, image: timage, active: tform.active.checked,
      } });
      testi = res.testimonials; renderTesti(); show("tlist"); toast("Tersimpan ✓");
    });
  });
  $("#tdelBtn").onclick = () => {
    if (!confirm("Hapus testimoni ini?")) return;
    run($("#tdelBtn"), async () => {
      testi = (await api("tdelete", { id: tediting.id })).testimonials; renderTesti(); show("tlist"); toast("Dihapus");
    });
  };

  const saved = localStorage.getItem(KEY) || sessionStorage.getItem(KEY);
  if (saved) { pin = saved; load().catch((e) => toast(e.message)); }
})();
