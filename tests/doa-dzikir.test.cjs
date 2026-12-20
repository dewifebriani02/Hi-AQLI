const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');

// Use the project's installed TypeScript compiler; no additional test dependency.
require.extensions['.ts'] = (module, filename) => {
  const source = require('node:fs').readFileSync(filename, 'utf8');
  module._compile(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    filename
  );
};

const dd = require('../src/lib/doa-dzikir/index.ts');
const {
  DZIKIR_ITEMS,
  DZIKIR_SESI,
  DOA_KATEGORI,
  validateDataset,
  validateItem,
  KITAB_BUKHARI,
} = dd;

const clone = (o) => JSON.parse(JSON.stringify(o));
const seed = DZIKIR_ITEMS.find((it) => it.id === 'doa-kebaikan-dunia-akhirat');

/** Butir hadits sintetis untuk uji aturan; teks Arab dipinjam dari seed agar tidak mengetik lafaz hadits. */
function haditsSintetis(overrides = {}) {
  return {
    ...clone(seed),
    id: 'uji-hadits',
    sumber: { jenis: 'hadits', kitab: 'Sunan Abi Dawud', nomor: '1' },
    derajat: 'shahih',
    penilaian: { ulama: 'Al-Albani', kitab: 'Shahih Al-Kalim Ath-Thayyib', nomor: '1', hukum: 'shahih' },
    status: 'draft',
    ...overrides,
  };
}

test('dataset seed lolos seluruh aturan validasi', () => {
  assert.deepEqual(validateDataset(DZIKIR_ITEMS, DZIKIR_SESI, DOA_KATEGORI), []);
  assert.ok(DZIKIR_ITEMS.length >= 5);
  assert.ok(DZIKIR_SESI.some((s) => s.id === 'pagi') && DZIKIR_SESI.some((s) => s.id === 'setelah-shalat'));
  assert.ok(DOA_KATEGORI.length >= 2);
});

test('seed ayat: gabungan kata sama dengan lafaz dan semua butir masih draft', () => {
  DZIKIR_ITEMS.forEach((it) => {
    assert.equal(it.status, 'draft', `${it.id} harus draft sebelum direview`);
    it.penggalan.forEach((p) => {
      assert.ok(p.kata && p.kata.length > 0);
      assert.equal(p.kata.map((k) => k.ar).join(' '), p.arab);
    });
  });
});

test('hadits sintetis dengan penilaian Al-Albani shahih diterima', () => {
  assert.deepEqual(validateItem(haditsSintetis()), []);
  const bukhari = haditsSintetis({ sumber: { jenis: 'hadits', kitab: KITAB_BUKHARI, nomor: '6306' } });
  delete bukhari.penilaian;
  assert.deepEqual(validateItem(bukhari), [], 'hadits Bukhari tidak wajib penilaian Al-Albani');
});

test('menolak derajat hasan/dhaif dan hukum Al-Albani hasan', () => {
  assert.ok(validateItem(haditsSintetis({ derajat: 'hasan' })).some((e) => e.includes('derajat')));
  assert.ok(validateItem(haditsSintetis({ derajat: 'dhaif' })).some((e) => e.includes('derajat')));
  const hasan = haditsSintetis();
  hasan.penilaian.hukum = 'hasan';
  assert.ok(validateItem(hasan).some((e) => e.includes('hukum Al-Albani')));
});

test('menolak hadits di luar Bukhari/Muslim tanpa penilaian Al-Albani, atau dengan penilai lain', () => {
  const tanpa = haditsSintetis();
  delete tanpa.penilaian;
  assert.ok(validateItem(tanpa).some((e) => e.includes('penilaian Al-Albani')));
  const lain = haditsSintetis();
  lain.penilaian.ulama = 'Lainnya';
  assert.ok(validateItem(lain).some((e) => e.includes('penilai harus Al-Albani')));
});

test('menolak butir tanpa sumber atau dengan nomor hadits kosong', () => {
  const tanpaSumber = clone(seed);
  delete tanpaSumber.sumber;
  assert.ok(validateItem(tanpaSumber).some((e) => e.includes('sumber wajib')));
  const nomorKosong = haditsSintetis({ sumber: { jenis: 'hadits', kitab: 'Sunan Abi Dawud', nomor: '' } });
  assert.ok(validateItem(nomorKosong).some((e) => e.includes('kitab + nomor')));
});

test('menolak arti kata yang tidak cocok dengan lafaz atau arti kosong', () => {
  const salah = clone(seed);
  salah.penggalan[0].kata[0].ar = 'كلمة';
  assert.ok(validateItem(salah).some((e) => e.includes('tidak sama dengan lafaz')));
  const kosong = clone(seed);
  kosong.penggalan[0].kata[0].arti = ' ';
  assert.ok(validateItem(kosong).some((e) => e.includes('arti kata')));
});

test('reviewed wajib reviewedBy, dan hadits reviewed wajib arti per kata', () => {
  assert.ok(validateItem(haditsSintetis({ status: 'reviewed' })).some((e) => e.includes('reviewedBy')));
  const tanpaKata = haditsSintetis({ status: 'reviewed', reviewedBy: 'Ustadzah Uji' });
  tanpaKata.penggalan.forEach((p) => delete p.kata);
  assert.ok(validateItem(tanpaKata).some((e) => e.includes('arti per kata wajib')));
  const ayatTanpaKata = clone(seed);
  ayatTanpaKata.status = 'reviewed';
  ayatTanpaKata.reviewedBy = 'Ustadzah Uji';
  ayatTanpaKata.penggalan.forEach((p) => delete p.kata);
  assert.deepEqual(validateItem(ayatTanpaKata), [], 'ayat boleh tanpa kata (diambil dari API)');
});

test('menolak penggalanPetang yang panjangnya berbeda', () => {
  const it = clone(seed);
  it.penggalanPetang = it.penggalan.slice(0, 1);
  assert.ok(validateItem(it).some((e) => e.includes('penggalanPetang')));
});

test('validasi silang: id ganda, butir sesi/kategori hilang, id Mutabaah tak dikenal', () => {
  const items = [...DZIKIR_ITEMS, clone(seed)];
  const sesi = [{ id: 'pagi', judul: 'x', waktu: 'x', itemIds: ['tidak-ada'], mutabaahActivityId: 'bukan_aktivitas' }];
  const kategori = [{ id: 'k', judul: 'k', ikon: 'Moon', itemIds: ['juga-tidak-ada'] }];
  const errors = validateDataset(items, sesi, kategori);
  assert.ok(errors.some((e) => e.includes('id ganda')));
  assert.ok(errors.some((e) => e.includes('sesi pagi: butir "tidak-ada"')));
  assert.ok(errors.some((e) => e.includes('mutabaahActivityId')));
  assert.ok(errors.some((e) => e.includes('kategori k: butir "juga-tidak-ada"')));
});

test('non-admin (termasuk musyrifah) tidak melihat butir draft; hanya admin & superadmin melihat draft', () => {
  const pagi = dd.getSesi('pagi');
  assert.equal(dd.canPreviewDoaDzikirDraft({ isAdmin: true }), true);
  assert.equal(dd.canPreviewDoaDzikirDraft({ isSuperAdmin: true }), true);
  assert.equal(dd.canPreviewDoaDzikirDraft({ isMusyrifah: true }), false);
  assert.equal(dd.canPreviewDoaDzikirDraft({}), false);
  assert.equal(dd.itemsForSesi(pagi, false).length, 0);
  assert.equal(dd.itemsForSesi(pagi, true).length, pagi.itemIds.length);
  assert.equal(dd.searchDoa('dunia', false).length, 0);
  assert.equal(dd.DOA_DZIKIR_PUBLIC, false);
});

test('ulang khusus sesi dan varian petang', () => {
  const pagi = dd.itemsForSesi(dd.getSesi('pagi'), true);
  assert.ok(pagi.every((e) => e.ulang === 3));
  const setelahShalat = dd.itemsForSesi(dd.getSesi('setelah-shalat'), true);
  assert.ok(setelahShalat.every((e) => e.ulang === 1));

  const it = clone(seed);
  it.penggalanPetang = clone(it.penggalan).map((p) => ({ ...p, terjemah: `${p.terjemah} (petang)` }));
  assert.ok(dd.teksUtuh(it, 'petang').terjemah.includes('(petang)'));
  assert.ok(!dd.teksUtuh(it, 'pagi').terjemah.includes('(petang)'));
});

test('pencarian doa tidak peka huruf besar, diakritik, dan apostrof', () => {
  const ids = (q) => dd.searchDoa(q, true).map((h) => h.item.id);
  assert.ok(ids('DUNIA').includes('doa-kebaikan-dunia-akhirat'));
  assert.ok(ids('rabbana atina').includes('doa-kebaikan-dunia-akhirat'), 'latin "rabbanā ātinā" cocok tanpa diakritik');
  assert.ok(ids('keteguhan').includes('doa-keteguhan-hati'));
  assert.ok(ids('berlindung').includes('surah-al-falaq'));
  assert.deepEqual(ids('   '), []);
});

test('label sumber ayat dan hadits', () => {
  assert.equal(dd.labelSumber(dd.getItem('surah-al-ikhlas')), 'QS. Al-Ikhlas: 1–4');
  assert.equal(dd.labelSumber(seed), 'QS. Al-Baqarah: 201');
  assert.equal(
    dd.labelSumber(haditsSintetis({ sumber: { jenis: 'hadits', kitab: 'Sunan Abi Dawud', nomor: '5088' } })),
    'Sunan Abi Dawud no. 5088 · Dishahihkan Al-Albani (Shahih Al-Kalim Ath-Thayyib no. 1)'
  );
});

test('getAyahWords(112, 1) mengembalikan 4 kata berarti bahasa Indonesia', async (t) => {
  let words;
  try {
    words = await dd.getAyahWords(112, 1);
  } catch {
    words = [];
  }
  if (words.length === 0) {
    t.skip('api.quran.com tidak terjangkau');
    return;
  }
  assert.equal(words.length, 4);
  assert.equal(words[0].arti.toLowerCase(), 'katakanlah');
});

test('cariDalam: "hujan" dan "makan" menemukan doa dari judul/terjemah, lintas kategori', () => {
  // Data uji: hanya judul & terjemah yang diganti; lafaz Arab dipinjam dari seed (tidak mengetik lafaz hadits).
  const hujan = { ...clone(seed), id: 'uji-hujan', judul: 'Doa Ketika Turun Hujan' };
  const makan = { ...clone(seed), id: 'uji-makan', judul: 'Doa Sebelum Makan' };
  const daftar = [
    { kategori: { id: 'cuaca', judul: 'Cuaca', ikon: 'CloudRain', itemIds: ['uji-hujan'] }, items: [hujan] },
    { kategori: { id: 'makan-minum', judul: 'Makan & Minum', ikon: 'Utensils', itemIds: ['uji-makan'] }, items: [makan] },
  ];
  const cari = (q) => dd.cariDalam(q, daftar).map((h) => `${h.kategori.id}/${h.item.id}`);
  assert.deepEqual(cari('hujan'), ['cuaca/uji-hujan']);
  assert.deepEqual(cari('MAKAN'), ['makan-minum/uji-makan']);
  assert.deepEqual(cari('turun-hujan'), [], 'tanda hubung dihapus, bukan dijadikan spasi');
  assert.deepEqual(cari('turun hujan'), ['cuaca/uji-hujan']);
});

test('teksSalin memuat judul, Arab, latin, terjemah, dan sumber', () => {
  const t = dd.teksSalin(seed);
  const u = dd.teksUtuh(seed);
  [seed.judul, u.arab, u.latin, u.terjemah, 'QS. Al-Baqarah: 201'].forEach((part) => assert.ok(t.includes(part), part));
});

test('progres dzikir: hitungan dibatasi target, indeks tak valid kembali ke 0', () => {
  const pr = require('../src/lib/doa-dzikir/progress.ts');
  const sesi = dd.getSesi('pagi');
  const entries = dd.itemsForSesi(sesi, true);
  const p = pr.parseProgress(JSON.stringify({ index: 99, counts: { 'surah-al-ikhlas': 10, 'surah-an-nas': -1 } }), entries);
  assert.equal(p.index, 0);
  assert.equal(p.counts['surah-al-ikhlas'], 3);
  assert.equal(p.counts['surah-an-nas'], 0);
  assert.equal(pr.completedCount(p, entries), 1);
  assert.deepEqual(pr.parseProgress('rusak{', entries), { index: 0, counts: {} });
  assert.equal(pr.highlightedSession(new Date(2026, 0, 1, 6, 0)), 'pagi');
  assert.equal(pr.highlightedSession(new Date(2026, 0, 1, 16, 0)), 'petang');
  assert.equal(pr.highlightedSession(new Date(2026, 0, 1, 21, 0)), undefined);
});
