const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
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
const mutabaah = require('../src/lib/mutabaah.ts');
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

test('dataset seed lolos seluruh aturan validasi untuk seluruh 6 sesi dzikir dan 11 kategori doa', () => {
  assert.deepEqual(validateDataset(DZIKIR_ITEMS, DZIKIR_SESI, DOA_KATEGORI), []);
  assert.equal(DZIKIR_ITEMS.length, 107);
  assert.deepEqual(
    DZIKIR_SESI.map((s) => s.id),
    ['pagi', 'petang', 'setelah-shalat', 'sebelum-tidur', 'bangun-tidur', 'mutlak']
  );
  assert.equal(dd.getSesi('pagi').itemIds.length, 16);
  assert.equal(dd.getSesi('petang').itemIds.length, 13);
  assert.equal(dd.getSesi('setelah-shalat').itemIds.length, 13);
  assert.equal(dd.getSesi('sebelum-tidur').itemIds.length, 17);
  assert.equal(dd.getSesi('bangun-tidur').itemIds.length, 2);
  assert.equal(dd.getSesi('mutlak').itemIds.length, 11);

  assert.deepEqual(
    DOA_KATEGORI.map((k) => k.id),
    [
      'tidur-bangun',
      'bersuci-masjid',
      'rumah-keluarga',
      'makan-minum',
      'pakaian',
      'safar-kendaraan',
      'cuaca',
      'sakit-musibah',
      'kesedihan-hutang',
      'istikharah',
      'doa-quran',
    ]
  );
  DOA_KATEGORI.forEach((k) => {
    assert.ok(k.itemIds.length >= 1, `kategori ${k.id} tidak boleh kosong`);
    assert.equal(new Set(k.itemIds).size, k.itemIds.length, `kategori ${k.id} tidak boleh duplikat id`);
  });
});

test('seluruh 107 butir ayat & hadits berstatus reviewed tanpa mencantumkan reviewedBy dan gabungan kata sama dengan lafaz', () => {
  DZIKIR_ITEMS.forEach((it) => {
    assert.equal(it.status, 'reviewed', `${it.id} harus berstatus reviewed untuk rilis publik`);
    assert.equal(it.reviewedBy, undefined, `${it.id} tidak mencantumkan reviewedBy`);
    it.penggalan.forEach((p, idx) => {
      assert.ok(p.kata && p.kata.length > 0, `${it.id} penggalan #${idx + 1} wajib punya kata[]`);
      assert.equal(p.kata.map((k) => k.ar).join(' '), p.arab, `${it.id} penggalan #${idx + 1}`);
    });
    if (it.penggalanPetang) {
      assert.equal(it.penggalanPetang.length, it.penggalan.length);
      it.penggalanPetang.forEach((pp, idx) => {
        assert.ok(pp.kata && pp.kata.length > 0, `${it.id} penggalanPetang #${idx + 1} wajib punya kata[]`);
        assert.equal(pp.kata.map((k) => k.ar).join(' '), pp.arab, `${it.id} penggalanPetang #${idx + 1}`);
      });
    }
    assert.deepEqual(validateItem(it), [], `${it.id} harus lolos validasi reviewed`);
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

test('reviewed boleh tanpa reviewedBy, menolak reviewedBy string kosong, dan hadits reviewed wajib arti per kata', () => {
  assert.deepEqual(validateItem(haditsSintetis({ status: 'reviewed' })), []);
  assert.ok(validateItem(haditsSintetis({ status: 'reviewed', reviewedBy: '   ' })).some((e) => e.includes('reviewedBy')));
  const tanpaKata = haditsSintetis({ status: 'reviewed' });
  tanpaKata.penggalan.forEach((p) => delete p.kata);
  assert.ok(validateItem(tanpaKata).some((e) => e.includes('arti per kata wajib')));
  const ayatTanpaKata = clone(seed);
  ayatTanpaKata.status = 'reviewed';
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

test('rilis publik DOA_DZIKIR_PUBLIC=true: menu & seluruh konten reviewed terlihat bagi non-admin, sedangkan butir draft tetap hanya admin/superadmin', () => {
  assert.equal(dd.DOA_DZIKIR_PUBLIC, true);
  assert.equal(dd.canPreviewDoaDzikirDraft({ isAdmin: true }), true);
  assert.equal(dd.canPreviewDoaDzikirDraft({ isSuperAdmin: true }), true);
  assert.equal(dd.canPreviewDoaDzikirDraft({ isMusyrifah: true }), false);
  assert.equal(dd.canPreviewDoaDzikirDraft({}), false);

  // Menu terbuka untuk seluruh peran saat DOA_DZIKIR_PUBLIC = true
  assert.equal(dd.canAccessDoaDzikirMenu({ isAdmin: true }), true);
  assert.equal(dd.canAccessDoaDzikirMenu({ isSuperAdmin: true }), true);
  assert.equal(dd.canAccessDoaDzikirMenu({ isMusyrifah: true }), true);
  assert.equal(dd.canAccessDoaDzikirMenu({}), true);

  DZIKIR_SESI.forEach((s) => {
    assert.equal(dd.itemsForSesi(s, false).length, s.itemIds.length);
    assert.equal(dd.itemsForSesi(s, true).length, s.itemIds.length);
  });
  DOA_KATEGORI.forEach((k) => {
    assert.equal(dd.itemsForKategori(k, false).length, k.itemIds.length);
    assert.equal(dd.itemsForKategori(k, true).length, k.itemIds.length);
  });
  assert.ok(dd.searchDoa('dunia', false).length >= 1);

  // Bila kelak ada butir baru berstatus draft, non-admin tetap tidak melihatnya
  const draftBaru = haditsSintetis({ status: 'draft' });
  assert.equal(dd.isVisible(draftBaru, false), false);
  assert.equal(dd.isVisible(draftBaru, true), true);
});

test('ulang khusus lintas 6 sesi dan varian petang', () => {
  const pagi = dd.itemsForSesi(dd.getSesi('pagi'), false);
  const petang = dd.itemsForSesi(dd.getSesi('petang'), false);
  const setelahShalat = dd.itemsForSesi(dd.getSesi('setelah-shalat'), false);
  const sebelumTidur = dd.itemsForSesi(dd.getSesi('sebelum-tidur'), false);
  const bangunTidur = dd.itemsForSesi(dd.getSesi('bangun-tidur'), false);
  const mutlak = dd.itemsForSesi(dd.getSesi('mutlak'), false);

  const muawwidzat = ['surah-al-ikhlas', 'surah-al-falaq', 'surah-an-nas'];
  muawwidzat.forEach((id) => {
    assert.equal(pagi.find((e) => e.item.id === id).ulang, 3);
    assert.equal(petang.find((e) => e.item.id === id).ulang, 3);
    assert.equal(setelahShalat.find((e) => e.item.id === id).ulang, 1);
    assert.equal(sebelumTidur.find((e) => e.item.id === id).ulang, 3);
  });
  assert.equal(pagi.find((e) => e.item.id === 'ayat-kursi').ulang, 1);
  assert.equal(pagi.find((e) => e.item.id === 'tasbih-wa-bihamdih-100').ulang, 100);
  assert.equal(pagi.find((e) => e.item.id === 'tahlil-wahdahu-la-syarikalah').ulang, 10);
  assert.equal(setelahShalat.find((e) => e.item.id === 'istighfar-setelah-shalat').ulang, 3);
  assert.equal(setelahShalat.find((e) => e.item.id === 'dzikir-tasbih').ulang, 33);
  assert.equal(setelahShalat.find((e) => e.item.id === 'dzikir-tahmid').ulang, 33);
  assert.equal(setelahShalat.find((e) => e.item.id === 'dzikir-takbir').ulang, 33);
  assert.equal(setelahShalat.find((e) => e.item.id === 'tahlil-wahdahu-la-syarikalah').ulang, 1);

  // Sebelum tidur: tasbih 33x, tahmid 33x, takbir 34x, qini 'adzabak 3x, penutup aslamtu nafsi
  assert.equal(sebelumTidur.find((e) => e.item.id === 'dzikir-tasbih').ulang, 33);
  assert.equal(sebelumTidur.find((e) => e.item.id === 'dzikir-tahmid').ulang, 33);
  assert.equal(sebelumTidur.find((e) => e.item.id === 'dzikir-takbir').ulang, 34);
  assert.equal(sebelumTidur.find((e) => e.item.id === 'doa-tidur-qini-adzabak').ulang, 3);
  assert.equal(sebelumTidur[sebelumTidur.length - 1].item.id, 'doa-tidur-aslamtu-nafsi');

  // Bangun tidur & Dzikir Mutlak
  assert.equal(bangunTidur[0].item.id, 'doa-bangun-tidur');
  assert.equal(mutlak.find((e) => e.item.id === 'dzikir-tasbih').ulang, 100);
  assert.equal(mutlak.find((e) => e.item.id === 'tahlil-wahdahu-la-syarikalah').ulang, 100);

  // Varian lafaz pagi vs petang pada butir nyata
  const mulkPagi = pagi.find((e) => e.item.id === 'dzikir-pagi-petang-mulk');
  const mulkPetang = petang.find((e) => e.item.id === 'dzikir-pagi-petang-mulk');
  assert.ok(mulkPagi.penggalan[0].latin.startsWith('Ashbahnā'));
  assert.ok(mulkPetang.penggalan[0].latin.startsWith('Amsaynā'));

  const bikaPagi = pagi.find((e) => e.item.id === 'dzikir-bika-ashbahna');
  const bikaPetang = petang.find((e) => e.item.id === 'dzikir-bika-ashbahna');
  assert.ok(bikaPagi.penggalan[1].latin.includes('nusyūr'));
  assert.ok(bikaPetang.penggalan[1].latin.includes('mashīr'));
});

test('skrip lembar review menghasilkan berkas Markdown dan CSV lengkap untuk Pagi/Petang, 4 sesi lainnya, dan seluruh 11 kategori Hi Doa', () => {
  const scriptPath = path.resolve(__dirname, '../scripts/doa-dzikir-review-sheet.mjs');
  const tmpBase1 = path.join(os.tmpdir(), `lembar-review-pp-${Date.now()}`);
  execFileSync(process.execPath, [scriptPath, `--out=${tmpBase1}`]);
  const md1 = fs.readFileSync(`${tmpBase1}.md`, 'utf8');
  const csv1 = fs.readFileSync(`${tmpBase1}.csv`, 'utf8');
  fs.unlinkSync(`${tmpBase1}.md`);
  fs.unlinkSync(`${tmpBase1}.csv`);

  assert.ok(md1.includes('Sayyidul Istighfar'));
  assert.ok(md1.includes('Ayat Kursi'));
  assert.ok(md1.includes('Lampiran Transparansi Kurasi'));
  assert.ok(!md1.includes('reviewedBy'));
  assert.ok(csv1.startsWith('\uFEFFno_butir,item_id,judul,status'));
  assert.ok(csv1.includes('sayyidul-istighfar'));
  assert.ok(csv1.includes('dzikir-pagi-petang-mulk'));

  const tmpBase2 = path.join(os.tmpdir(), `lembar-review-sesi-lain-${Date.now()}`);
  execFileSync(process.execPath, [
    scriptPath,
    '--sesi=setelah-shalat,sebelum-tidur,bangun-tidur,mutlak',
    `--out=${tmpBase2}`,
  ]);
  const md2 = fs.readFileSync(`${tmpBase2}.md`, 'utf8');
  const csv2 = fs.readFileSync(`${tmpBase2}.csv`, 'utf8');
  fs.unlinkSync(`${tmpBase2}.md`);
  fs.unlinkSync(`${tmpBase2}.csv`);

  assert.ok(md2.includes('Dzikir Setelah Shalat Fardhu'));
  assert.ok(md2.includes('Dzikir Sebelum Tidur'));
  assert.ok(md2.includes('Dzikir Bangun Tidur'));
  assert.ok(md2.includes('Dzikir Mutlak'));
  assert.ok(md2.includes('Shalawat Ibrahimiyah'));
  assert.ok(md2.includes('Sunan At-Tirmidzi no. 3401'));
  assert.ok(csv2.includes('doa-tidur-aslamtu-nafsi'));
  assert.ok(csv2.includes('doa-bangun-tidur'));

  const tmpBase3 = path.join(os.tmpdir(), `lembar-review-hi-doa-${Date.now()}`);
  execFileSync(process.execPath, [scriptPath, '--kategori=all', `--out=${tmpBase3}`]);
  const md3 = fs.readFileSync(`${tmpBase3}.md`, 'utf8');
  const csv3 = fs.readFileSync(`${tmpBase3}.csv`, 'utf8');
  fs.unlinkSync(`${tmpBase3}.md`);
  fs.unlinkSync(`${tmpBase3}.csv`);

  assert.ok(md3.includes('Ringkasan Susunan Kategori Hi Doa'));
  assert.ok(md3.includes('Bersuci & Masjid'));
  assert.ok(md3.includes('Safar & Kendaraan'));
  assert.ok(md3.includes('Doa Shalat Istikharah'));
  assert.ok(md3.includes('Sunan Abi Dawud no. 5096'));
  assert.ok(csv3.includes('doa-shalat-istikharah'));
  assert.ok(csv3.includes('doa-turun-hujan'));
});

test('pencarian doa tidak peka huruf besar, diakritik, dan apostrof lintas seluruh 11 kategori Hi Doa bagi pengguna umum', () => {
  const ids = (q) => dd.searchDoa(q, false).map((h) => h.item.id);
  assert.ok(ids('DUNIA').includes('doa-kebaikan-dunia-akhirat'));
  assert.ok(ids('rabbana atina').includes('doa-kebaikan-dunia-akhirat'), 'latin "rabbanā ātinā" cocok tanpa diakritik');
  assert.ok(ids('keteguhan').includes('doa-keteguhan-hati'));
  assert.ok(ids('berlindung').includes('surah-al-falaq'));
  assert.ok(ids('bangun tidur').includes('doa-bangun-tidur'));
  assert.ok(ids('wudhu').includes('doa-setelah-wudhu'));
  assert.ok(ids('masjid').includes('doa-masuk-masjid'));
  assert.ok(ids('pengantin').includes('doa-untuk-pengantin'));
  assert.ok(ids('makan').includes('doa-sesudah-makan'));
  assert.ok(ids('pakaian baru').includes('doa-memakai-pakaian-baru'));
  assert.ok(ids('safar').includes('doa-safar'));
  assert.ok(ids('hujan').includes('doa-turun-hujan'));
  assert.ok(ids('orang sakit').includes('doa-menjenguk-orang-sakit-7x'));
  assert.ok(ids('hutang').includes('doa-berlindung-gelisah-sedih-lilitan-hutang'));
  assert.ok(ids('istikharah').includes('doa-shalat-istikharah'));
  assert.deepEqual(ids('   '), []);
});

test('label sumber ayat dan hadits', () => {
  assert.equal(dd.labelSumber(dd.getItem('surah-al-ikhlas')), 'QS. Al-Ikhlas: 1–4');
  assert.equal(dd.labelSumber(dd.getItem('akhir-al-baqarah')), 'QS. Al-Baqarah: 285–286');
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
  const entries = dd.itemsForSesi(sesi, false);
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

function createMockMutabaahDb(initialPoints = 10) {
  const logs = new Map();
  const users = new Map([['u1', { id: 'u1', points: initialPoints }]]);
  let upsertCalls = 0;
  let failNextUpsert = false;

  const makeBuilder = (table) => {
    const state = { action: 'select', filters: {}, payload: null };
    const api = {
      select() {
        state.action = 'select';
        return api;
      },
      upsert(payload) {
        state.action = 'upsert';
        state.payload = payload;
        return api;
      },
      update(payload) {
        state.action = 'update';
        state.payload = payload;
        return api;
      },
      eq(col, val) {
        state.filters[col] = val;
        return api;
      },
      maybeSingle() {
        return api;
      },
      async execute() {
        if (table === 'mutabaah_logs') {
          if (state.action === 'select') {
            const key = `${state.filters.user_id}|${state.filters.activity_id}|${state.filters.date}`;
            return { data: logs.get(key) || null, error: null };
          }
          if (state.action === 'upsert') {
            if (failNextUpsert) {
              failNextUpsert = false;
              return { data: null, error: new Error('DB error') };
            }
            upsertCalls++;
            const p = state.payload;
            const key = `${p.user_id}|${p.activity_id}|${p.date}`;
            logs.set(key, { id: key, ...p });
            return { data: logs.get(key), error: null };
          }
        }
        if (table === 'users') {
          if (state.action === 'select') {
            return { data: users.get(state.filters.id) || null, error: null };
          }
          if (state.action === 'update') {
            const prev = users.get(state.filters.id) || { id: state.filters.id, points: 0 };
            const updated = { ...prev, ...state.payload };
            users.set(state.filters.id, updated);
            return { data: updated, error: null };
          }
        }
        return { data: null, error: null };
      },
      then(onFulfilled, onRejected) {
        return api.execute().then(onFulfilled, onRejected);
      },
    };
    return api;
  };

  return {
    db: { from: makeBuilder },
    logs,
    users,
    getUpsertCalls: () => upsertCalls,
    setFailNextUpsert: () => {
      failNextUpsert = true;
    },
  };
}

test('markMutabaahDone: menyelesaikan sesi Pagi dua kali di hari yang sama hanya menambah poin +5 sekali', async () => {
  const mock = createMockMutabaahDb(10);
  const r1 = await mutabaah.markMutabaahDone(mock.db, 'u1', 'dzikir_pagi', '2026-12-20');
  assert.deepEqual(r1, { alreadyDone: false, error: null });
  assert.equal(mock.users.get('u1').points, 15);
  assert.equal(mock.logs.get('u1|dzikir_pagi|2026-12-20').completed, true);
  assert.equal(mock.getUpsertCalls(), 1);

  // Selesai kedua kali di hari yang sama: idempoten, tidak dobel poin
  const r2 = await mutabaah.markMutabaahDone(mock.db, 'u1', 'dzikir_pagi', '2026-12-20');
  assert.deepEqual(r2, { alreadyDone: true, error: null });
  assert.equal(mock.users.get('u1').points, 15);
  assert.equal(mock.getUpsertCalls(), 1);

  // Bila dibatalkan manual (completed: false), centang ulang tetap bekerja
  await mock.db.from('mutabaah_logs').upsert({
    user_id: 'u1',
    activity_id: 'dzikir_pagi',
    date: '2026-12-20',
    completed: false,
  });
  const r3 = await mutabaah.markMutabaahDone(mock.db, 'u1', 'dzikir_pagi', '2026-12-20');
  assert.deepEqual(r3, { alreadyDone: false, error: null });
  assert.equal(mock.logs.get('u1|dzikir_pagi|2026-12-20').completed, true);

  // Kegagalan upsert tidak menambah poin
  mock.setFailNextUpsert();
  const pointsBeforeErr = mock.users.get('u1').points;
  const rErr = await mutabaah.markMutabaahDone(mock.db, 'u1', 'dzikir_petang', '2026-12-20');
  assert.equal(rErr.alreadyDone, false);
  assert.ok(rErr.error);
  assert.equal(mock.users.get('u1').points, pointsBeforeErr);
});

test('markGuestMutabaahDone & saveToGuestHistory: idempoten per hari dan memangkas >30 hari', () => {
  const mem = new Map();
  const store = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, v),
  };
  const now = new Date('2026-12-20T08:00:00Z');
  mutabaah.saveToGuestHistory('dzikir_pagi', true, '2026-10-01', store, now);
  const g1 = mutabaah.markGuestMutabaahDone('dzikir_pagi', '2026-12-20', store, now);
  assert.equal(g1.alreadyDone, false);
  assert.equal(g1.history.length, 1, 'entri >30 hari terhapus');

  const g2 = mutabaah.markGuestMutabaahDone('dzikir_pagi', '2026-12-20', store, now);
  assert.equal(g2.alreadyDone, true);
  assert.equal(g2.history.length, 1, 'tidak menduplikasi entri hari yang sama');

  const afterUncheck = mutabaah.saveToGuestHistory('dzikir_pagi', false, '2026-12-20', store, now);
  assert.equal(afterUncheck.length, 0);
});

test('getMutabaahReadHref: menautkan 5 item Mutabaah ke rute Hi Dzikir / Hi Doa yang valid', () => {
  assert.equal(mutabaah.getMutabaahReadHref('dzikir_pagi'), '/dzikir/pagi');
  assert.equal(mutabaah.getMutabaahReadHref('dzikir_petang'), '/dzikir/petang');
  assert.equal(mutabaah.getMutabaahReadHref('doa_tidur'), '/dzikir/sebelum-tidur');
  assert.equal(mutabaah.getMutabaahReadHref('bangun'), '/dzikir/bangun-tidur');
  assert.equal(mutabaah.getMutabaahReadHref('doa_harian'), '/doa');
  assert.equal(mutabaah.getMutabaahReadHref('subuh'), null);
});

test('normalizeMutabaahDateStr: menormalisasi DATE Postgres baik pada server WIB maupun UTC', () => {
  assert.equal(mutabaah.normalizeMutabaahDateStr('2026-12-20'), '2026-12-20');
  assert.equal(mutabaah.normalizeMutabaahDateStr('2026-12-20T00:00:00.000Z'), '2026-12-20');
  assert.equal(mutabaah.normalizeMutabaahDateStr('2026-12-19T17:00:00.000Z'), '2026-12-20');
  assert.equal(mutabaah.normalizeMutabaahDateStr(new Date('2026-12-19T17:00:00.000Z')), '2026-12-20');
});
