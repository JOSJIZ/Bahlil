// ============================================================
//  Stok BBM SPBU Pertamina - data dari MySQL (database "pertamina") lewat api.php
//  Nama kolom sama dengan tabel tb_stok
// ============================================================
const KELOMPOK = {
  "Produk": [["product_code","Kode Produk","text"],["product_name","Nama Produk","text"],["category","Kategori","text"],["product_id","ID Produk","number"],["price_per_liter","Harga per Liter","number"]],
  "Tangki": [["tank_id","ID Tangki","number"],["tank_number","Nomor Tangki","text"],["max_capacity","Kapasitas Maks (L)","number"],["dead_stock","Dead Stock (L)","number"],["current_stock","Stok Saat Ini (L)","number"]],
  "Penerimaan BBM": [["delivery_id","ID Pengiriman","number"],["lo_number","No. LO","text"],["tank_id_tujuan","ID Tangki Tujuan","number"],["volume_ordered","Volume Dipesan (L)","number"],["volume_received","Volume Diterima (L)","number"],["driver_name","Nama Supir","text"],["truck_plate","Plat Truk","text"],["received_at","Waktu Diterima","datetime-local"]],
  "Penjualan": [["sale_id","ID Penjualan","number"],["tank_id_sumber","ID Tangki Sumber","number"],["shift","Shift","number"],["opening_meter","Meter Awal","number"],["closing_meter","Meter Akhir","number"],["volume_sold","Volume Terjual (L)","number"],["total_revenue","Total Pendapatan (Rp)","number"],["recorded_date","Tanggal Catat","date"]]
};
const KOLOM = ["kode_bbm"].concat(Object.values(KELOMPOK).flat().map(f => f[0]));
const WARNA = { "Pertalite":"#6CBE45", "Pertamax":"#0054A6", "Pertamax Turbo":"#1d2733", "Dexlite":"#00A99D", "Biosolar":"#F7B500" };

// ---------- Fungsi bantu ----------
const $ = id => document.getElementById(id);
const n = v => Number(v) || 0;
const rp = v => "Rp " + n(v).toLocaleString("id-ID", { maximumFractionDigits: 0 });
const lt = v => n(v).toLocaleString("id-ID", { maximumFractionDigits: 0 }) + " L";
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const warna = k => WARNA[k] || "#98A2B3";
function ikonBBM(nama) {
  const s = String(nama || "").toLowerCase();
  if (s.includes("turbo")) return "bbm-turbo.svg";
  if (s.includes("pertalite")) return "bbm-pertalite.svg";
  if (s.includes("pertamax")) return "bbm-pertamax.svg";
  if (s.includes("dexlite")) return "bbm-dexlite.svg";
  if (s.includes("solar") || s.includes("dex")) return "bbm-solar.svg";
  return "bbm-default.svg";
}

// ---------- Komunikasi dengan server (PHP + MySQL) ----------
async function api(aksi, body, diam) {
  try {
    const res = await fetch(window.API_URL + "?aksi=" + encodeURIComponent(aksi), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) });
    const j = await res.json();
    if (j.error && !diam) alert(j.error);
    if (res.status === 401 && aksi !== "login") location.reload();
    return j;
  } catch { if (!diam) alert("Tidak dapat terhubung ke server."); return { error: "Koneksi gagal" }; }
}
const ok = r => r && !r.error;
async function muat() {
  const j = await api("data");
  if (ok(j)) { data = j.data; cfg = j.cfg; }
  render();
}

// ---------- Pengaturan & data (dari index.php) ----------
let cfg = APP.cfg;
let data = APP.data;
let v = "dashboard", kata = "", hanyaKritis = false, idEdit = null, dari = "", sampai = "";
const peranAktif = () => APP.role;
const isAdmin = () => peranAktif() === "admin";
const canAccess = halaman => isAdmin() || ["dashboard", "stok", "terima", "jual"].includes(halaman);
let peranLogin = "admin";

// ---------- Hitungan ----------
const kritis = r => r.current_stock !== "" && r.current_stock != null && n(r.current_stock) <= n(r.dead_stock) * cfg.batas;
function tanki() { const m = {}; data.forEach(r => { if (r.tank_number && r.current_stock !== "" && r.current_stock != null) m[r.tank_number] = r; }); return Object.values(m); }
function harian() { const m = {}; data.forEach(r => { if (!r.recorded_date) return; const o = m[r.recorded_date] ??= { l: 0, r: 0 }; o.l += n(r.volume_sold); o.r += n(r.total_revenue); }); return Object.entries(m).sort().slice(-7); }

// ---------- Grafik (SVG sederhana) ----------
function garis(val, lab) {
  if (!val.length) return '<p class="kosong">Belum ada data penjualan.</p>';
  const W = 600, H = 210, p = 30, mx = Math.max(...val, 1);
  const x = i => p + i * (W - 2 * p) / Math.max(val.length - 1, 1), y = a => H - p - a / mx * (H - 2 * p);
  const pts = val.map((a, i) => x(i) + "," + y(a)).join(" ");
  return `<svg viewBox="0 0 ${W} ${H}" class="chart"><defs><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0054A6" stop-opacity=".35"/><stop offset="1" stop-color="#0054A6" stop-opacity="0"/></linearGradient></defs>
  ${[0, .5, 1].map(f => `<line x1="${p}" x2="${W - p}" y1="${y(mx * f)}" y2="${y(mx * f)}" class="gl"/>`).join("")}
  <polygon points="${x(0)},${H - p} ${pts} ${x(val.length - 1)},${H - p}" fill="url(#gr)"/><polyline points="${pts}" class="ln"/>
  ${val.map((a, i) => `<circle cx="${x(i)}" cy="${y(a)}" r="5" class="dot"><title>${lab[i]}: ${lt(a)}</title></circle><text x="${x(i)}" y="${H - 8}" class="tk">${lab[i].slice(5)}</text>`).join("")}</svg>`;
}
function donat(it) {
  const t = it.reduce((a, b) => a + b.v, 0) || 1, C = 2 * Math.PI * 60; let o = 0;
  return `<svg viewBox="0 0 160 160" class="donat"><circle cx="80" cy="80" r="60" fill="none" stroke="var(--garis)" stroke-width="22"/>` +
    it.map(b => { const d = b.v / t * C, s = `<circle cx="80" cy="80" r="60" fill="none" stroke="${b.w}" stroke-width="22" stroke-dasharray="${d} ${C - d}" stroke-dashoffset="${-o}" transform="rotate(-90 80 80)"><title>${b.k}: ${lt(b.v)}</title></circle>`; o += d; return s; }).join("") +
    `<text x="80" y="78" class="dt">${lt(t)}</text><text x="80" y="92" class="dk">total stok</text></svg>`;
}

// ---------- Tabel umum ----------
const prod = r => `<div class="produk"><img src="${ikonBBM(r.product_name)}" alt=""><div><b>${esc(r.product_name)}</b><br><small>${esc(r.product_code)}</small></div></div>`;
const meter = r => { const p = n(r.max_capacity) ? Math.min(100, Math.round(n(r.current_stock) / n(r.max_capacity) * 100)) : 0; return `<div class="meter"><i class="${kritis(r) ? "rendah" : ""}" style="width:${p}%"></i></div><small>${lt(r.current_stock)} / ${lt(r.max_capacity)} (${p}%)</small>`; };
function tabel(kol, baris, aksi) {
  if (!baris.length) return '<p class="kosong">Belum ada data.</p>';
  return `<div class="scroll"><table><tr>${kol.map(k => `<th>${k[0]}</th>`).join("")}${aksi ? "<th>Aksi</th>" : ""}</tr>` +
    baris.map(r => `<tr>${kol.map(k => `<td>${k[1](r)}</td>`).join("")}${aksi ? `<td class="aksi"><button class="edit" data-e="${r.kode_bbm}">Edit</button>${isAdmin() ? `<button class="hapus" data-h="${r.kode_bbm}">Hapus</button>` : ""}</td>` : ""}</tr>`).join("") + "</table></div>";
}

// ---------- Halaman-halaman ----------
function vDash() {
  const T = tanki(), H = harian(), L = H.map(x => x[1].l), R = H.map(x => x[1].r);
  const hi = L[L.length - 1] || 0, kem = L[L.length - 2] || 0, d = kem ? Math.round((hi - kem) / kem * 100) : 0;
  const K = T.filter(kritis), stok = T.reduce((a, r) => a + n(r.current_stock), 0);
  const pr = {}; T.forEach(r => pr[r.product_name] = (pr[r.product_name] || 0) + n(r.current_stock));
  const rev = {}; data.forEach(r => { if (r.product_name) rev[r.product_name] = (rev[r.product_name] || 0) + n(r.total_revenue); });
  const mx = Math.max(...Object.values(rev), 1);
  const kpi = (img, lb, nilai, ekstra) => `<div class="kartu kpi"><img src="${img}" alt=""><div><span>${lb}</span><b>${nilai}</b>${ekstra || ""}</div></div>`;
  return `<div class="hero"><h1>Selamat datang, ${isAdmin() ? "Admin" : "Karyawan"}</h1><p>${new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })} &middot; Ringkasan stok dan penjualan SPBU</p></div>
  <div class="grid4">
    ${kpi("icon-tangki.svg", "Total Stok Saat Ini", lt(stok), `<small>${T.length} tangki aktif</small>`)}
    ${kpi("icon-jual.svg", "Terjual (" + (H.length ? H[H.length - 1][0].slice(5) : "-") + ")", lt(hi), `<span class="chip ${d >= 0 ? "naik" : "turun"}">${d >= 0 ? "▲" : "▼"} ${Math.abs(d)}% vs kemarin</span>`)}
    ${kpi("icon-uang.svg", "Pendapatan 7 Hari", rp(R.reduce((a, b) => a + b, 0)))}
    ${kpi("icon-warning.svg", "Stok Kritis", K.length + " tangki", `<small>batas: dead stock x ${cfg.batas}</small>`)}
  </div>
  <div class="b2">
    <div class="kartu"><h3>Penjualan 7 Hari Terakhir (liter)</h3>${garis(L, H.map(x => x[0]))}</div>
    <div class="kartu"><h3>Komposisi Stok</h3>${donat(Object.keys(pr).map(k => ({ k, v: pr[k], w: warna(k) })))}
      <div class="leg">${Object.keys(pr).map(k => `<div><i style="background:${warna(k)}"></i>${esc(k)}<em>${lt(pr[k])}</em></div>`).join("")}</div></div>
  </div>
  <div class="b2r">
    <div class="kartu"><h3>Pendapatan per Produk</h3>${Object.keys(rev).map(k => `<div class="brow"><div><span>${esc(k)}</span><b>${rp(rev[k])}</b></div><u style="width:${Math.round(rev[k] / mx * 100)}%;background:${warna(k)}"></u></div>`).join("") || '<p class="kosong">Belum ada data.</p>'}</div>
    <div class="kartu"><h3>Peringatan Stok</h3>${K.length ? K.map(r => `<div class="al"><img src="icon-warning.svg" width="28" alt=""><div><b>${esc(r.product_name)} (${esc(r.tank_number)})</b><br>Sisa ${lt(r.current_stock)} &middot; dead stock ${lt(r.dead_stock)} - segera pesan BBM</div></div>`).join("") : '<div class="ok">Semua tangki dalam kondisi aman.</div>'}</div>
  </div>
  <div class="kartu"><h3>Level Tangki</h3><div class="tgrid">${T.map(r => { const p = n(r.max_capacity) ? Math.min(100, Math.round(n(r.current_stock) / n(r.max_capacity) * 100)) : 0; return `<div class="tank"><b>${esc(r.tank_number)}</b><br><small>${esc(r.product_name)}</small><div class="tube"><div class="cair" style="height:${p}%;background:${kritis(r) ? "#ED1C24" : warna(r.product_name)}"></div></div><b>${p}%</b><br><small>${lt(r.current_stock)}</small></div>`; }).join("") || '<p class="kosong">Belum ada tangki.</p>'}</div></div>
  <div class="kartu"><h3>Aktivitas Terbaru</h3>${data.slice(-6).reverse().map(r => `<div class="akt"><b>${esc(r.tank_number)} ${esc(r.product_name)}</b> - ${r.lo_number ? "penerimaan " + esc(r.lo_number) + " (" + lt(r.volume_received) + ")" : "terjual " + lt(r.volume_sold)} <small>&middot; ${esc(r.recorded_date)}</small></div>`).join("") || '<p class="kosong">Belum ada aktivitas.</p>'}</div>`;
}

function vStok() {
  const b = data.filter(r => (!hanyaKritis || kritis(r)) && ["product_name","tank_number","category","lo_number","driver_name","truck_plate"].some(k => String(r[k] ?? "").toLowerCase().includes(kata.toLowerCase()))).slice().reverse();
  return `<div class="kartu"><div class="bar"><input id="cari" value="${esc(kata)}" placeholder="Cari produk, tangki, LO, supir, plat..."><div>
    <button class="btn ${hanyaKritis ? "" : "biru"}" data-a="kritis">${hanyaKritis ? "Tampilkan Semua" : "Hanya Stok Kritis"}</button>
    ${isAdmin() ? '<button class="btn hijau" data-a="export">Export CSV</button><button class="btn hijau" data-a="import">Import CSV</button>' : ""}<button class="btn" data-a="tambah">+ Tambah Data</button></div></div>
    <small>${b.length} data${b.length > 100 ? " (menampilkan 100 terbaru)" : ""}</small>` +
    tabel([["#", r => r.kode_bbm], ["Produk", prod], ["Tangki", r => esc(r.tank_number)], ["Stok / Kapasitas", meter], ["Dead Stock", r => lt(r.dead_stock)], ["Harga/L", r => rp(r.price_per_liter)], ["Terjual", r => lt(r.volume_sold)], ["Pendapatan", r => rp(r.total_revenue)], ["Tanggal", r => esc(r.recorded_date)]], b.slice(0, 100), true) + "</div>";
}

function vTerima() {
  const b = data.filter(r => r.delivery_id || r.lo_number).reverse();
  const tot = b.reduce((a, r) => a + n(r.volume_received), 0);
  return `<div class="kartu"><div class="bar"><h3>Penerimaan BBM</h3><div><span class="sub">Total diterima: <b>${lt(tot)}</b></span><button class="btn" data-a="tambah">+ Catat Penerimaan</button></div></div>` +
    tabel([["No. LO", r => esc(r.lo_number)], ["Produk", prod], ["Tangki", r => esc(r.tank_number)], ["Dipesan", r => lt(r.volume_ordered)], ["Diterima", r => lt(r.volume_received)],
      ["Selisih", r => { const s = n(r.volume_received) - n(r.volume_ordered); return `<span class="${s < 0 ? "neg" : "pos"}">${s.toLocaleString("id-ID")} L</span>`; }], ["Supir", r => esc(r.driver_name)], ["Plat", r => esc(r.truck_plate)], ["Waktu", r => esc(String(r.received_at || "").replace("T", " "))]], b, true) + "</div>";
}

function vJual() {
  const b = data.filter(r => n(r.volume_sold) || r.sale_id).reverse();
  return `<div class="grid4"><div class="kartu kpi"><img src="icon-jual.svg" alt=""><div><span>Total Terjual</span><b>${lt(b.reduce((a, r) => a + n(r.volume_sold), 0))}</b></div></div>
    <div class="kartu kpi"><img src="icon-uang.svg" alt=""><div><span>Total Pendapatan</span><b>${rp(b.reduce((a, r) => a + n(r.total_revenue), 0))}</b></div></div>
    <div class="kartu kpi"><img src="icon-data.svg" alt=""><div><span>Jumlah Transaksi</span><b>${b.length}</b></div></div></div>
    <div class="kartu"><div class="bar"><h3>Data Penjualan</h3><button class="btn" data-a="tambah">+ Catat Penjualan</button></div>` +
    tabel([["Tanggal", r => esc(r.recorded_date)], ["Shift", r => esc(r.shift)], ["Produk", prod], ["Tangki", r => esc(r.tank_number)], ["Meter Awal", r => n(r.opening_meter).toLocaleString("id-ID")], ["Meter Akhir", r => n(r.closing_meter).toLocaleString("id-ID")], ["Terjual", r => lt(r.volume_sold)], ["Pendapatan", r => rp(r.total_revenue)]], b.slice(0, 100), true) + "</div>";
}

function agregat() {
  const m = {};
  data.filter(r => (!dari || r.recorded_date >= dari) && (!sampai || r.recorded_date <= sampai)).forEach(r => {
    const k = r.product_name || "-", o = m[k] ??= { p: k, j: 0, rp: 0, t: 0, c: 0 };
    o.j += n(r.volume_sold); o.rp += n(r.total_revenue); o.t += n(r.volume_received); o.c += n(r.volume_sold) ? 1 : 0;
  });
  return Object.values(m);
}
function vLaporan() {
  const a = agregat(), s = k => a.reduce((x, o) => x + o[k], 0);
  return `<div class="kartu"><div class="bar"><h3>Laporan Penjualan & Penerimaan</h3><div class="noprint">
    <label>Dari <input type="date" id="dari" value="${dari}"></label><label>Sampai <input type="date" id="sampai" value="${sampai}"></label>
    <button class="btn biru" data-a="cetak">Cetak / PDF</button><button class="btn hijau" data-a="expLap">Export CSV</button></div></div>
    <p class="sub">Periode: ${dari || "awal"} s/d ${sampai || "sekarang"}</p>` +
    (a.length ? `<div class="scroll"><table><tr><th>Produk</th><th>Transaksi</th><th>Terjual</th><th>Pendapatan</th><th>Diterima</th></tr>` +
      a.map(o => `<tr><td>${esc(o.p)}</td><td>${o.c}</td><td>${lt(o.j)}</td><td>${rp(o.rp)}</td><td>${lt(o.t)}</td></tr>`).join("") +
      `<tr class="total"><td>TOTAL</td><td>${s("c")}</td><td>${lt(s("j"))}</td><td>${rp(s("rp"))}</td><td>${lt(s("t"))}</td></tr></table></div>` : '<p class="kosong">Tidak ada data pada periode ini.</p>') + "</div>";
}

function vAtur() {
  return `<div class="set">
    <div class="kartu"><h3>Batas Stok Kritis</h3><small>Stok dianggap kritis jika kurang dari atau sama dengan dead stock x angka ini.</small><input id="setBatas" type="number" step="0.05" min="1" value="${cfg.batas}"><button class="btn" data-a="simpanBatas">Simpan</button></div>
    <div class="kartu"><h3>Ganti Password Admin</h3><input id="setPw" type="password" placeholder="Password baru (min. 6 karakter)"><button class="btn" data-a="simpanPw">Ganti Password</button></div>
    <div class="kartu"><h3>Ganti Password Karyawan</h3><input id="setPwKaryawan" type="password" placeholder="Password baru (min. 6 karakter)"><button class="btn" data-a="simpanPwKaryawan">Simpan Password Karyawan</button></div>
    <div class="kartu"><h3>Tampilan</h3><small>Mode saat ini: ${cfg.gelap ? "gelap" : "terang"}</small><button class="btn biru" data-a="tema">Ganti Mode Gelap/Terang</button></div>
    <div class="kartu"><h3>Backup Data</h3><small>Simpan semua data ke file JSON, atau pulihkan dari file backup.</small><button class="btn hijau" data-a="backup">Unduh Backup</button><button class="btn hijau" data-a="restore">Pulihkan dari Backup</button></div>
    <div class="kartu"><h3>Reset Data</h3><small>Hati-hati: tindakan ini tidak dapat dibatalkan.</small><button class="btn biru" data-a="reset">Kembalikan Data Contoh</button><button class="btn" data-a="hapusSemua">Hapus Semua Data</button></div></div>`;
}

function render() {
  if (!canAccess(v)) v = "dashboard";
  const f = { dashboard: vDash, stok: vStok, terima: vTerima, jual: vJual, laporan: vLaporan, atur: vAtur }[v];
  $("isi").innerHTML = f();
  document.querySelectorAll("#menu button").forEach(b => {
    b.hidden = !canAccess(b.dataset.v);
    b.classList.toggle("aktif", b.dataset.v === v);
  });
  document.querySelectorAll("#radial .radial-item").forEach(b => {
    b.hidden = !isAdmin() && ["export", "import"].includes(b.dataset.aksi);
  });
  $("badgeRole").textContent = isAdmin() ? "Admin" : "Karyawan";
}
function go(x) {
  if (!canAccess(x)) { alert("Akses halaman ini hanya tersedia untuk admin."); return; }
  v = x; render(); window.scrollTo({ top: 0, behavior: "smooth" });
}

// ---------- Form tambah / edit ----------
function bukaForm(id) {
  idEdit = id || null;
  const d = data.find(x => x.kode_bbm === id) || {};
  $("judulForm").textContent = id ? "Edit Data #" + id : "Tambah Data Baru";
  $("isiForm").innerHTML = Object.entries(KELOMPOK).map(([j, kol]) => `<fieldset><legend>${j}</legend><div class="grid">` +
    kol.map(([nm, lb, tp]) => `<label>${lb}<input name="${nm}" type="${tp}" ${tp === "number" ? 'step="0.01"' : ""} value="${esc(d[nm])}"></label>`).join("") + "</div></fieldset>").join("");
  $("dialogForm").showModal();
}
$("formData").addEventListener("submit", async e => {
  e.preventDefault();
  const x = Object.fromEntries(new FormData($("formData")));
  if (x.volume_sold === "" && x.opening_meter !== "" && x.closing_meter !== "") x.volume_sold = n(x.closing_meter) - n(x.opening_meter);   // hitung otomatis
  if (x.total_revenue === "" && x.volume_sold !== "" && x.price_per_liter !== "") x.total_revenue = n(x.volume_sold) * n(x.price_per_liter);
  if (idEdit) x.kode_bbm = idEdit;
  const r = await api("simpan", x);
  if (ok(r)) { $("dialogForm").close(); await muat(); }
});
$("btnBatal").addEventListener("click", () => $("dialogForm").close());

// ---------- CSV ----------
function unduh(isi, nama, tipe) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([isi], { type: tipe })); a.download = nama; a.click(); }
const csv = (kol, baris) => [kol.join(",")].concat(baris.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))).join("\n");
$("fileImport").addEventListener("change", e => {
  if (!isAdmin()) { e.target.value = ""; alert("Impor data hanya tersedia untuk admin."); return; }
  const f = e.target.files[0]; if (!f) return;
  const rd = new FileReader();
  rd.onload = async () => {
    const b = rd.result.split(/\r?\n/).filter(x => x.trim()), kol = b[0].split(",").map(k => k.replace(/"/g, "").trim());
    const rows = b.slice(1).map(l => {
      const nilai = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map(x => x.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"')), it = {};
      kol.forEach((k, i) => it[k] = nilai[i] ?? ""); return it;
    });
    e.target.value = "";
    const r = await api("import", { rows });
    if (ok(r)) { await muat(); alert("Import selesai."); }
  };
  rd.readAsText(f);
});
$("fileRestore").addEventListener("change", e => {
  if (!isAdmin()) { e.target.value = ""; alert("Pemulihan data hanya tersedia untuk admin."); return; }
  const f = e.target.files[0]; if (!f) return; const rd = new FileReader();
  rd.onload = async () => {
    let d; try { d = JSON.parse(rd.result); if (!Array.isArray(d)) throw 0; } catch { alert("File backup tidak valid."); e.target.value = ""; return; }
    e.target.value = "";
    const r = await api("restore", { rows: d });
    if (ok(r)) { await muat(); alert("Data dipulihkan."); }
  };
  rd.readAsText(f);
});

// ---------- Aksi tombol ----------
async function aksi(a) {
  if (!isAdmin() && ["simpanBatas", "simpanPw", "simpanPwKaryawan", "backup", "restore", "reset", "hapusSemua", "export", "import", "expLap"].includes(a)) {
    alert("Aksi ini hanya tersedia untuk admin.");
    return;
  }
  if (a === "tambah") bukaForm(null);
  else if (a === "kritis") { hanyaKritis = !hanyaKritis; go("stok"); }
  else if (a === "export") unduh(csv(KOLOM, data.map(r => KOLOM.map(k => r[k]))), "tb_stok.csv", "text/csv");
  else if (a === "import") $("fileImport").click();
  else if (a === "cetak") window.print();
  else if (a === "expLap") unduh(csv(["Produk","Transaksi","Terjual (L)","Pendapatan","Diterima (L)"], agregat().map(o => [o.p, o.c, o.j, o.rp, o.t])), "laporan.csv", "text/csv");
  else if (a === "tema") { cfg.gelap = !cfg.gelap; document.body.classList.toggle("gelap", cfg.gelap); api("tema", { gelap: cfg.gelap }, true); if (v === "atur") render(); }
  else if (a === "simpanBatas") { const r = await api("batas", { batas: n($("setBatas").value) }); if (ok(r)) { await muat(); alert("Batas stok kritis disimpan."); } }
  else if (a === "simpanPw" || a === "simpanPwKaryawan") {
    const el = $(a === "simpanPw" ? "setPw" : "setPwKaryawan"), p = el.value;
    if (p.length < 6) return alert("Password minimal 6 karakter.");
    const r = await api("pw", { role: a === "simpanPw" ? "admin" : "karyawan", password: p });
    if (ok(r)) { el.value = ""; alert("Password diganti."); }
  }
  else if (a === "backup") unduh(JSON.stringify(data, null, 1), "backup-stok.json", "application/json");
  else if (a === "restore") $("fileRestore").click();
  else if (a === "reset") { if (confirm("Kembalikan ke data contoh? Data sekarang akan hilang.")) { await api("reset"); await muat(); } }
  else if (a === "hapusSemua") { if (confirm("Hapus SEMUA data?")) { await api("hapusSemua"); await muat(); } }
  else if (a === "keluar") { await api("logout", {}, true); location.reload(); }
}
document.addEventListener("click", async e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.v) go(b.dataset.v);
  if (b.dataset.a) aksi(b.dataset.a);
  if (b.dataset.e) bukaForm(+b.dataset.e);
  if (b.dataset.h && isAdmin() && confirm("Hapus data ini?")) { const r = await api("hapus", { id: +b.dataset.h }); if (ok(r)) muat(); }
});
document.addEventListener("input", e => {
  if (e.target.id === "cari") { kata = e.target.value; render(); const c = $("cari"); c.focus(); c.setSelectionRange(999, 999); }
});
document.addEventListener("change", e => {
  if (e.target.id === "dari") { dari = e.target.value; render(); }
  if (e.target.id === "sampai") { sampai = e.target.value; render(); }
});

// ---------- Sidebar radial ----------
const radial = $("radial"), item = radial.querySelectorAll(".radial-item");
item.forEach((el, i) => {
  const a = (-75 + 150 * i / (item.length - 1)) * Math.PI / 180;
  el.style.setProperty("--x", Math.round(Math.cos(a) * 125) + "px"); el.style.setProperty("--y", Math.round(Math.sin(a) * 125) + "px"); el.style.setProperty("--i", i);
  el.addEventListener("click", () => {
    const k = el.dataset.aksi;
    ({ home: () => go("dashboard"), tabel: () => go("stok"), tambah: () => aksi("tambah"), kritis: () => { aksi("kritis"); el.classList.toggle("nyala", hanyaKritis); }, export: () => aksi("export"), import: () => aksi("import") })[k]();
    if (k !== "kritis") radial.classList.remove("buka");
  });
});
$("radialBtn").addEventListener("click", () => radial.classList.toggle("buka"));

// ---------- Login (diperiksa server, session PHP) ----------
document.querySelectorAll(".role-option").forEach(b => b.addEventListener("click", () => {
  peranLogin = b.dataset.role;
  document.querySelectorAll(".role-option").forEach(option => {
    const aktif = option === b;
    option.classList.toggle("aktif", aktif);
    option.setAttribute("aria-pressed", String(aktif));
  });
  $("username").value = peranLogin === "admin" ? "admin" : "karyawan";
  $("password").value = "";
  $("pesanLogin").hidden = true;
}));
$("formLogin").addEventListener("submit", async e => {
  e.preventDefault();
  const r = await api("login", { role: peranLogin, username: $("username").value, password: $("password").value }, true);
  if (ok(r)) location.reload();
  else { $("pesanLogin").textContent = r.error || "Username atau password salah."; $("pesanLogin").hidden = false; }
});

document.body.classList.toggle("gelap", cfg.gelap);
if (APP.login) render();
