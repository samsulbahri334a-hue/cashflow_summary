let transaksi = JSON.parse(localStorage.getItem('transaksi_keuangan_v3')) || [];
let modeHistory = 'harian';

const KATEGORI_META = {
  'Makan & Minum': { emoji: '🍔', warna: '#f43f5e' },
  'Transportasi': { emoji: '🛵', warna: '#f59e0b' },
  'Kuliah & Fotokopi': { emoji: '📚', warna: '#3b82f6' },
  'Uang Saku / Gaji': { emoji: '💰', warna: '#8b5cf6' },
  'Lainnya': { emoji: '✨', warna: '#10b981' }
};

const KATEGORI_PENGELUARAN = Object.entries(KATEGORI_META).map(([nama, meta]) => ({
  nama,
  emoji: meta.emoji,
  warna: meta.warna
}));

// Elemen Umum & Tema
const themeToggleBtn = document.getElementById('theme-toggle');
const toastEl = document.getElementById('toast');
const navBtns = document.querySelectorAll('.nav-btn');
const menuSections = document.querySelectorAll('.menu-section');

// Elemen Input
const form = document.getElementById('transaction-form');
const tanggalInput = document.getElementById('tanggal');
const tipeInput = document.getElementById('tipe');
const jumlahInput = document.getElementById('jumlah');
const kategoriInput = document.getElementById('kategori');
const typeBtns = document.querySelectorAll('.type-btn');
const chipBtns = document.querySelectorAll('.chip-btn[data-add]');
const resetNominalBtn = document.getElementById('reset-nominal');
const catPills = document.querySelectorAll('.cat-pill');

const labelHariIni = document.getElementById('label-hari-ini');
const statusHariIni = document.getElementById('status-hari-ini');
const heroKeluarEl = document.getElementById('hero-keluar');
const heroMasukEl = document.getElementById('hero-masuk');

// Elemen History
const modeBtns = document.querySelectorAll('.mode-btn');
const kontrolHarian = document.getElementById('kontrol-harian');
const kontrolBulanan = document.getElementById('kontrol-bulanan');
const pilihTanggalEl = document.getElementById('pilih-tanggal');
const pilihBulanEl = document.getElementById('pilih-bulan');
const filterKategoriEl = document.getElementById('filter-kategori');
const prevDayBtn = document.getElementById('prev-day');
const nextDayBtn = document.getElementById('next-day');

const judulPeriodeEl = document.getElementById('judul-periode');
const jumlahTransaksiEl = document.getElementById('jumlah-transaksi');
const totalMasukEl = document.getElementById('total-masuk');
const totalKeluarEl = document.getElementById('total-keluar');
const totalSaldoEl = document.getElementById('total-saldo');
const listEl = document.getElementById('transaction-list');

// Elemen Summary
const summaryBulanEl = document.getElementById('summary-bulan');
const sumTotalMasukEl = document.getElementById('sum-total-masuk');
const sumTotalKeluarEl = document.getElementById('sum-total-keluar');
const sumPersenKeluarEl = document.getElementById('sum-persen-keluar');
const pieChartEl = document.getElementById('pie-chart');
const pieCenterValueEl = document.getElementById('pie-center-value');
const legendListEl = document.getElementById('legend-list');
const catatanChartEl = document.getElementById('catatan-chart');
const healthEmojiEl = document.getElementById('health-emoji');
const healthTitleEl = document.getElementById('health-title');
const healthDescEl = document.getElementById('health-desc');

// Dark Mode Setup
function initTheme() {
  const savedTheme = localStorage.getItem('cashflow_theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark');
    themeToggleBtn.textContent = '☀️';
  }
}

themeToggleBtn.addEventListener('click', () => {
  const isDark = document.body.classList.toggle('dark');
  themeToggleBtn.textContent = isDark ? '☀️' : '🌙';
  localStorage.setItem('cashflow_theme', isDark ? 'dark' : 'light');
  renderSummary();
});

let toastTimer;
function showToast(pesan) {
  toastEl.textContent = pesan;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2600);
}

// Helper Tanggal & Format
function getTodayDate() {
  const now = new Date();
  const tahun = now.getFullYear();
  const bulan = String(now.getMonth() + 1).padStart(2, '0');
  const hari = String(now.getDate()).padStart(2, '0');
  return `${tahun}-${bulan}-${hari}`;
}

function geserTanggal(tanggalStr, deltaHari) {
  const [tahun, bulan, hari] = tanggalStr.split('-').map(Number);
  const dateObj = new Date(tahun, bulan - 1, hari + deltaHari);
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatRupiah(angka) {
  return 'Rp ' + Number(angka).toLocaleString('id-ID');
}

function formatPersen(angka) {
  return `${angka.toFixed(1).replace('.', ',')}%`;
}

function formatTanggalIndo(tanggalStr) {
  const [tahun, bulan, hari] = tanggalStr.split('-');
  const namaBulan = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  return `${parseInt(hari, 10)} ${namaBulan[parseInt(bulan, 10) - 1]} ${tahun}`;
}

function formatBulanIndo(bulanStr) {
  const [tahun, bulan] = bulanStr.split('-');
  const namaBulan = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  return `${namaBulan[parseInt(bulan, 10) - 1]} ${tahun}`;
}

function initDates() {
  const today = getTodayDate();
  const bulanIni = today.slice(0, 7);
  tanggalInput.value = today;
  pilihTanggalEl.value = today;
  pilihBulanEl.value = bulanIni;
  summaryBulanEl.value = bulanIni;
}

// Navigasi Tab
navBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    navBtns.forEach(b => b.classList.remove('active'));
    menuSections.forEach(sec => sec.classList.remove('active'));

    btn.classList.add('active');
    const targetId = btn.getAttribute('data-target');
    document.getElementById(targetId).classList.add('active');

    if (targetId === 'menu-history') renderHistory();
    if (targetId === 'menu-summary') renderSummary();
    if (targetId === 'menu-input') renderBannerHariIni();
  });
});

// Interaksi Form Input (Tipe, Quick Nominal, Kategori)
typeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    typeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    tipeInput.value = btn.getAttribute('data-type');
  });
});

chipBtns.forEach(chip => {
  chip.addEventListener('click', () => {
    const tambahan = Number(chip.getAttribute('data-add')) || 0;
    const saatIni = Number(jumlahInput.value) || 0;
    jumlahInput.value = saatIni + tambahan;
  });
});

resetNominalBtn.addEventListener('click', () => {
  jumlahInput.value = '';
  jumlahInput.focus();
});

catPills.forEach(pill => {
  pill.addEventListener('click', () => {
    catPills.forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    kategoriInput.value = pill.getAttribute('data-cat');
  });
});

// Mode History
modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    modeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    modeHistory = btn.getAttribute('data-mode');
    if (modeHistory === 'harian') {
      kontrolHarian.classList.remove('hidden');
      kontrolBulanan.classList.add('hidden');
    } else {
      kontrolHarian.classList.add('hidden');
      kontrolBulanan.classList.remove('hidden');
    }
    renderHistory();
  });
});

prevDayBtn.addEventListener('click', () => {
  if (!pilihTanggalEl.value) return;
  pilihTanggalEl.value = geserTanggal(pilihTanggalEl.value, -1);
  renderHistory();
});

nextDayBtn.addEventListener('click', () => {
  if (!pilihTanggalEl.value) return;
  pilihTanggalEl.value = geserTanggal(pilihTanggalEl.value, 1);
  renderHistory();
});

// Render Hero Banner Hari Ini
function renderBannerHariIni() {
  const today = getTodayDate();
  labelHariIni.textContent = formatTanggalIndo(today);

  const dataHariIni = transaksi.filter(t => t.tanggal === today);
  const keluar = dataHariIni
    .filter(t => t.tipe === 'keluar')
    .reduce((sum, t) => sum + t.jumlah, 0);
  const masuk = dataHariIni
    .filter(t => t.tipe === 'masuk')
    .reduce((sum, t) => sum + t.jumlah, 0);

  heroKeluarEl.textContent = formatRupiah(keluar);
  heroMasukEl.textContent = formatRupiah(masuk);

  if (keluar === 0 && masuk === 0) {
    statusHariIni.textContent = 'Belum ada jajan hari ini 🧘';
  } else if (keluar > 100000) {
    statusHariIni.textContent = 'Rem dikit jajanannya! 🔥';
  } else {
    statusHariIni.textContent = 'Masih aman terkendali ✨';
  }
}

// Render History
function renderHistory() {
  const kategoriDipilih = filterKategoriEl.value;
  let dataPeriode = [];

  if (modeHistory === 'harian') {
    const tgl = pilihTanggalEl.value;
    judulPeriodeEl.textContent = tgl ? formatTanggalIndo(tgl) : 'Pilih Tanggal';
    dataPeriode = transaksi.filter(t => t.tanggal === tgl);
  } else {
    const bln = pilihBulanEl.value;
    judulPeriodeEl.textContent = bln ? `Bulan ${formatBulanIndo(bln)}` : 'Pilih Bulan';
    dataPeriode = transaksi.filter(t => t.tanggal.startsWith(bln));
  }

  const dataFiltered = kategoriDipilih === 'Semua'
    ? dataPeriode
    : dataPeriode.filter(t => t.kategori === kategoriDipilih);

  const totalMasuk = dataFiltered
    .filter(t => t.tipe === 'masuk')
    .reduce((acc, t) => acc + t.jumlah, 0);

  const totalKeluar = dataFiltered
    .filter(t => t.tipe === 'keluar')
    .reduce((acc, t) => acc + t.jumlah, 0);

  totalMasukEl.textContent = formatRupiah(totalMasuk);
  totalKeluarEl.textContent = formatRupiah(totalKeluar);
  totalSaldoEl.textContent = formatRupiah(totalMasuk - totalKeluar);
  jumlahTransaksiEl.textContent = `${dataFiltered.length} transaksi`;

  const dataUrut = [...dataFiltered].sort((a, b) => {
    if (b.tanggal !== a.tanggal) return b.tanggal.localeCompare(a.tanggal);
    return b.id - a.id;
  });

  listEl.innerHTML = '';
  if (dataUrut.length === 0) {
    listEl.innerHTML = `
      <li class="empty-state">
        <span>🪹</span>
        Belum ada catatan transaksi di periode ini.
      </li>
    `;
    return;
  }

  dataUrut.forEach(item => {
    const li = document.createElement('li');
    li.className = 'tx-item';
    const tanda = item.tipe === 'masuk' ? '+' : '-';
    const kelasNominal = item.tipe === 'masuk' ? 'nominal-masuk' : 'nominal-keluar';
    const emoji = (KATEGORI_META[item.kategori] && KATEGORI_META[item.kategori].emoji) || '💸';

    li.innerHTML = `
      <div class="tx-left">
        <div class="tx-avatar">${emoji}</div>
        <div class="tx-meta">
          <strong>${item.deskripsi}</strong>
          <small>${formatTanggalIndo(item.tanggal)} • ${item.kategori}</small>
        </div>
      </div>
      <div class="tx-right">
        <span class="${kelasNominal}">${tanda}${formatRupiah(item.jumlah)}</span>
        <button type="button" class="delete-btn" title="Hapus" onclick="hapusTransaksi(${item.id})">✕</button>
      </div>
    `;
    listEl.appendChild(li);
  });
}

// Render Summary & Donut Chart
function renderSummary() {
  const bulanDipilih = summaryBulanEl.value;
  const dataBulan = bulanDipilih
    ? transaksi.filter(t => t.tanggal.startsWith(bulanDipilih))
    : transaksi;

  const totalMasuk = dataBulan
    .filter(t => t.tipe === 'masuk')
    .reduce((sum, t) => sum + t.jumlah, 0);

  const totalKeluar = dataBulan
    .filter(t => t.tipe === 'keluar')
    .reduce((sum, t) => sum + t.jumlah, 0);

  const persenKeluarTotal = totalMasuk > 0 ? (totalKeluar / totalMasuk) * 100 : 0;
  const trackColor = document.body.classList.contains('dark') ? '#2e2e3a' : '#e4e4e7';

  sumTotalMasukEl.textContent = formatRupiah(totalMasuk);
  sumTotalKeluarEl.textContent = formatRupiah(totalKeluar);
  sumPersenKeluarEl.textContent = totalMasuk > 0 ? formatPersen(persenKeluarTotal) : '0%';
  pieCenterValueEl.textContent = totalMasuk > 0 ? formatPersen(persenKeluarTotal) : '0%';

  if (totalMasuk === 0) {
    healthEmojiEl.textContent = '🧐';
    healthTitleEl.textContent = 'Pemasukan Bulan Ini Masih Kosong';
    healthDescEl.textContent = totalKeluar > 0
      ? `Kamu sudah keluar ${formatRupiah(totalKeluar)}, catat pemasukan biar rasio terhitung.`
      : 'Yuk mulai catat uang saku atau pengeluaranmu bulan ini!';
    catatanChartEl.textContent = 'Belum ada pemasukan tercatat pada bulan ini.';
    pieChartEl.style.background = trackColor;
    legendListEl.innerHTML = '<li class="empty-state"><span>💡</span>Tambahkan transaksi pemasukan dulu untuk melihat grafik persentase pengeluaran.</li>';
    return;
  }

  // Update Status Kesehatan Finansial
  if (persenKeluarTotal <= 50) {
    healthEmojiEl.textContent = '🤑';
    healthTitleEl.textContent = 'Sultan Hemat Mode ON!';
    healthDescEl.textContent = `Baru kepake ${formatPersen(persenKeluarTotal)} dari pemasukan. Tabungan aman banget!`;
  } else if (persenKeluarTotal <= 80) {
    healthEmojiEl.textContent = '😎';
    healthTitleEl.textContent = 'Cashflow Masih Stabil';
    healthDescEl.textContent = `Terpakai ${formatPersen(persenKeluarTotal)}. Tetap jaga ritme jajan sampai akhir bulan.`;
  } else if (persenKeluarTotal <= 100) {
    healthEmojiEl.textContent = '😬';
    healthTitleEl.textContent = 'Mode Waspada Akhir Bulan!';
    healthDescEl.textContent = `Udah kepake ${formatPersen(persenKeluarTotal)} dari pemasukan. Saatnya mode hemat!`;
  } else {
    healthEmojiEl.textContent = '🚨';
    healthTitleEl.textContent = 'Overbudget Alert!';
    healthDescEl.textContent = `Pengeluaran (${formatPersen(persenKeluarTotal)}) melebihi pemasukan bulan ini.`;
  }

  catatanChartEl.textContent = `Proporsi tiap kategori dibanding total pemasukan (${formatRupiah(totalMasuk)}).`;

  const rincianKategori = KATEGORI_PENGELUARAN.map(kat => {
    const nominal = dataBulan
      .filter(t => t.tipe === 'keluar' && t.kategori === kat.nama)
      .reduce((sum, t) => sum + t.jumlah, 0);
    const persenDariPemasukan = (nominal / totalMasuk) * 100;
    return {
      ...kat,
      nominal,
      persenDariPemasukan
    };
  });

  let sudutSaatIni = 0;
  const gradienSegmen = [];

  rincianKategori.forEach(item => {
    if (item.persenDariPemasukan <= 0 || sudutSaatIni >= 360) return;
    const sudutPorsi = Math.min((item.persenDariPemasukan / 100) * 360, 360 - sudutSaatIni);
    const sudutAkhir = sudutSaatIni + sudutPorsi;
    gradienSegmen.push(`${item.warna} ${sudutSaatIni}deg ${sudutAkhir}deg`);
    sudutSaatIni = sudutAkhir;
  });

  if (sudutSaatIni < 360) {
    gradienSegmen.push(`${trackColor} ${sudutSaatIni}deg 360deg`);
  }

  pieChartEl.style.background = gradienSegmen.length > 0
    ? `conic-gradient(${gradienSegmen.join(', ')})`
    : trackColor;

  legendListEl.innerHTML = '';
  rincianKategori.forEach(item => {
    const li = document.createElement('li');
    li.className = 'legend-item';
    li.innerHTML = `
      <div class="legend-left">
        <span class="color-dot" style="background-color: ${item.warna};"></span>
        <div>
          <strong>${item.emoji} ${item.nama}</strong>
          <small>${formatRupiah(item.nominal)}</small>
        </div>
      </div>
      <div class="legend-right">
        <strong>${formatPersen(item.persenDariPemasukan)}</strong>
        <small>dari masuk</small>
      </div>
    `;
    legendListEl.appendChild(li);
  });
}

// Simpan Transaksi
form.addEventListener('submit', function (e) {
  e.preventDefault();

  const tanggal = tanggalInput.value;
  const deskripsi = document.getElementById('deskripsi').value.trim();
  const jumlah = parseInt(jumlahInput.value, 10);
  const tipe = tipeInput.value;
  const kategori = kategoriInput.value;

  if (!tanggal || !deskripsi || isNaN(jumlah) || jumlah <= 0) return;

  transaksi.push({
    id: Date.now(),
    tanggal,
    deskripsi,
    jumlah,
    tipe,
    kategori
  });

  localStorage.setItem('transaksi_keuangan_v3', JSON.stringify(transaksi));

  const tanggalTerakhir = tanggal;
  const bulanTerakhir = tanggalTerakhir.slice(0, 7);
  form.reset();

  // Kembalikan state default UI form
  tanggalInput.value = tanggalTerakhir;
  tipeInput.value = tipe;
  kategoriInput.value = kategori;
  pilihTanggalEl.value = tanggalTerakhir;
  pilihBulanEl.value = bulanTerakhir;
  summaryBulanEl.value = bulanTerakhir;

  renderBannerHariIni();
  renderHistory();
  renderSummary();

  showToast(`✅ Tersimpan: ${deskripsi} (${formatRupiah(jumlah)})`);
});

function hapusTransaksi(id) {
  transaksi = transaksi.filter(t => t.id !== id);
  localStorage.setItem('transaksi_keuangan_v3', JSON.stringify(transaksi));
  renderBannerHariIni();
  renderHistory();
  renderSummary();
  showToast('🗑️ Transaksi dihapus');
}

pilihTanggalEl.addEventListener('change', renderHistory);
pilihBulanEl.addEventListener('change', renderHistory);
filterKategoriEl.addEventListener('change', renderHistory);
summaryBulanEl.addEventListener('change', renderSummary);

initTheme();
initDates();
renderBannerHariIni();
renderHistory();
renderSummary();