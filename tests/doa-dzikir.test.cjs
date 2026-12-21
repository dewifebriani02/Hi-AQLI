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

test('dataset seed lolos seluruh aturan validasi', () => {
  assert.deepEqual(validateDataset(DZIKIR_ITEMS, DZIKIR_SESI, DOA_KATEGORI), []);
  assert.ok(DZIKIR_ITEMS.length >= 19);
  assert.equal(dd.getSesi('pagi').itemIds.length, 16);
  assert.equal(dd.getSesi('petang').itemIds.length, 13);
  assert.ok(DZIKIR_SESI.some((s) => s.id === 'pagi') && DZIKIR_SESI.some((s) => s.id === 'setelah-shalat'));
  assert.ok(DOA_KATEGORI.length >= 2);
});

test('seluruh butir ayat & hadits pagi/petang: gabungan kata sama dengan lafaz, masih draft, dan siap reviewed bila diberi reviewedBy', () => {
  DZIKIR_ITEMS.forEach((it) => {
    assert.equal(it.status, 'draft', `${it.id} harus draft sebelum direview`);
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
    const simulatedReviewed = { ...clone(it), status: 'reviewed', reviewedBy: 'Ustadzah Pemeriksa' };
    assert.deepEqual(validateItem(simulatedReviewed), [], `${it.id} harus siap lolos validasi reviewed`);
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

test('non-admin (termasuk musyrifah) tidak melihat butir draft maupun menu selama DOA_DZIKIR_PUBLIC=false', () => {
  const pagi = dd.getSesi('pagi');
  assert.equal(dd.canPreviewDoaDzikirDraft({ isAdmin: true }), true);
  assert.equal(dd.canPreviewDoaDzikirDraft({ isSuperAdmin: true }), true);
  assert.equal(dd.canPreviewDoaDzikirDraft({ isMusyrifah: true }), false);
  assert.equal(dd.canPreviewDoaDzikirDraft({}), false);
  assert.equal(dd.canAccessDoaDzikirMenu({ isAdmin: true }), true);
  assert.equal(dd.canAccessDoaDzikirMenu({ isSuperAdmin: true }), true);
  assert.equal(dd.canAccessDoaDzikirMenu({ isMusyrifah: true }), false);
  assert.equal(dd.canAccessDoaDzikirMenu({}), false);
  assert.equal(dd.itemsForSesi(pagi, false).length, 0);
  assert.equal(dd.itemsForSesi(pagi, true).length, pagi.itemIds.length);
  assert.equal(dd.searchDoa('dunia', false).length, 0);
  assert.equal(dd.DOA_DZIKIR_PUBLIC, false);
});

test('ulang khusus sesi dan varian petang', () => {
  const pagi = dd.itemsForSesi(dd.getSesi('pagi'), true);
  const petang = dd.itemsForSesi(dd.getSesi('petang'), true);
  const setelahShalat = dd.itemsForSesi(dd.getSesi('setelah-shalat'), true);

  const muawwidzat = ['surah-al-ikhlas', 'surah-al-falaq', 'surah-an-nas'];
  muawwidzat.forEach((id) => {
    assert.equal(pagi.find((e) => e.item.id === id).ulang, 3);
    assert.equal(petang.find((e) => e.item.id === id).ulang, 3);
    assert.equal(setelahShalat.find((e) => e.item.id === id).ulang, 1);
  });
  assert.equal(pagi.find((e) => e.item.id === 'ayat-kursi').ulang, 1);
  assert.equal(pagi.find((e) => e.item.id === 'tasbih-wa-bihamdih-100').ulang, 100);
  assert.equal(pagi.find((e) => e.item.id === 'tahlil-wahdahu-la-syarikalah').ulang, 10);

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

test('skrip lembar review menghasilkan berkas Markdown dan CSV lengkap untuk pemeriksa', () => {
  const tmpBase = path.join(os.tmpdir(), `lembar-review-uji-${Date.now()}`);
  execFileSync(process.execPath, [path.resolve(__dirname, '../scripts/doa-dzikir-review-sheet.mjs'), `--out=${tmpBase}`]);
  const md = fs.readFileSync(`${tmpBase}.md`, 'utf8');
  const csv = fs.readFileSync(`${tmpBase}.csv`, 'utf8');
  fs.unlinkSync(`${tmpBase}.md`);
  fs.unlinkSync(`${tmpBase}.csv`);

  assert.ok(md.includes('Sayyidul Istighfar'));
  assert.ok(md.includes('Ayat Kursi'));
  assert.ok(md.includes('Lampiran Transparansi Kurasi'));
  assert.ok(csv.startsWith('\uFEFFno_butir,item_id,judul,status'));
  assert.ok(csv.includes('sayyidul-istighfar'));
  assert.ok(csv.includes('dzikir-pagi-petang-mulk'));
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
  assert.equal(mutabaah.getMutabaahReadHref('doa_tidur'), '/doa?k=tidur-bangun');
  assert.equal(mutabaah.getMutabaahReadHref('bangun'), '/doa?k=tidur-bangun');
  assert.equal(mutabaah.getMutabaahReadHref('doa_harian'), '/doa');
  assert.equal(mutabaah.getMutabaahReadHref('subuh'), null);
});

test('normalizeMutabaahDateStr: menormalisasi DATE Postgres baik pada server WIB maupun UTC', () => {
  assert.equal(mutabaah.normalizeMutabaahDateStr('2026-12-20'), '2026-12-20');
  assert.equal(mutabaah.normalizeMutabaahDateStr('2026-12-20T00:00:00.000Z'), '2026-12-20');
  assert.equal(mutabaah.normalizeMutabaahDateStr('2026-12-19T17:00:00.000Z'), '2026-12-20');
  assert.equal(mutabaah.normalizeMutabaahDateStr(new Date('2026-12-19T17:00:00.000Z')), '2026-12-20');
});
