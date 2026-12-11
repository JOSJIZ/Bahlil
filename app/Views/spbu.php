<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Stok BBM SPBU Pertamina</title>
  <link rel="icon" type="image/svg+xml" href="<?= base_url('favicon.svg') ?>">
  <link rel="stylesheet" href="<?= base_url('style.css') ?>">
</head>
<body>
  <div id="halamanLogin" class="login-bg" <?= $app['login'] ? 'hidden' : '' ?>>
    <form id="formLogin" class="login-box">
      <img src="<?= base_url('logo.svg') ?>" alt="Pertamina" height="56">
      <div class="login-heading">
        <p class="eyebrow">PERTAMINA · SISTEM OPERASIONAL</p>
        <h1>Selamat datang</h1>
        <p>Masuk untuk memantau aktivitas SPBU</p>
      </div>
      <div class="role-switch" role="group" aria-label="Pilih jenis akun">
        <button type="button" class="role-option aktif" data-role="admin" aria-pressed="true"><strong>Admin</strong><small>Akses penuh</small></button>
        <button type="button" class="role-option" data-role="karyawan" aria-pressed="false"><strong>Karyawan</strong><small>Akses operasional</small></button>
      </div>
      <div id="pesanLogin" class="alert" role="alert" hidden></div>
      <label>Username <input id="username" autocomplete="username" value="admin" required></label>
      <label>Password <input id="password" type="password" autocomplete="current-password" required></label>
      <button class="btn login-submit">Masuk ke Dashboard <span aria-hidden="true">→</span></button>
      <div class="demo-akun"><small>Admin: admin / admin123</small><small>Karyawan: karyawan / karyawan123</small></div>
    </form>
  </div>

  <div id="halamanUtama" <?= $app['login'] ? '' : 'hidden' ?>>
    <nav class="pill">
      <div class="brand"><img src="<?= base_url('logo.svg') ?>" alt="" height="28"><span>Stok BBM SPBU</span></div>
      <div class="pill-link" id="menu">
        <button data-v="dashboard">Dashboard</button>
        <button data-v="stok">Stok</button>
        <button data-v="terima">Penerimaan</button>
        <button data-v="jual">Penjualan</button>
        <button data-v="laporan">Laporan</button>
        <button data-v="atur">Pengaturan</button>
      </div>
      <div class="kanan">
        <span class="role-badge" id="badgeRole"></span>
        <button class="ikon" data-a="tema" title="Mode gelap/terang">◐</button>
        <button class="keluar" data-a="keluar">Keluar</button>
      </div>
    </nav>

    <div class="radial" id="radial">
      <button class="radial-btn" id="radialBtn" aria-label="Menu"><img src="<?= base_url('nav-menu.svg') ?>" alt=""></button>
      <?php foreach ([
          'home' => ['Dashboard', 'nav-home.svg'],
          'tabel' => ['Data Stok', 'nav-tabel.svg'],
          'tambah' => ['Tambah Data', 'nav-tambah.svg'],
          'kritis' => ['Stok Kritis', 'nav-kritis.svg'],
          'export' => ['Export CSV', 'nav-export.svg'],
          'import' => ['Import CSV', 'nav-import.svg'],
      ] as $action => [$label, $icon]): ?>
        <button class="radial-item" data-aksi="<?= esc($action) ?>" data-label="<?= esc($label) ?>"><img src="<?= base_url($icon) ?>" alt=""></button>
      <?php endforeach; ?>
    </div>
    <main id="isi"></main>
  </div>

  <dialog id="dialogForm">
    <form id="formData">
      <h2 id="judulForm"></h2>
      <div id="isiForm"></div>
      <div class="bar akhir">
        <button type="button" class="btn abu" id="btnBatal">Batal</button>
        <button class="btn">Simpan</button>
      </div>
    </form>
  </dialog>

  <input type="file" id="fileImport" accept=".csv" hidden>
  <input type="file" id="fileRestore" accept=".json" hidden>
  <script>
    window.API_URL = <?= json_encode(base_url('api'), JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
    window.APP = <?= json_encode($app, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
  </script>
  <script src="<?= base_url('app.js') ?>"></script>
</body>
</html>
