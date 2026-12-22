#!/usr/bin/env node
/**
 * Menghasilkan lembar review (Markdown & CSV ramah Excel/Google Sheets) untuk pemeriksa (asatidzah).
 *
 * Contoh pemakaian:
 *   node scripts/doa-dzikir-review-sheet.mjs
 *   node scripts/doa-dzikir-review-sheet.mjs --sesi=pagi,petang --out=docs/review/lembar-review-dzikir-pagi-petang
 *   node scripts/doa-dzikir-review-sheet.mjs --sesi=setelah-shalat,sebelum-tidur,bangun-tidur,mutlak --out=docs/review/lembar-review-dzikir-sesi-lainnya
 *   node scripts/doa-dzikir-review-sheet.mjs --kategori=all --out=docs/review/lembar-review-hi-doa
 *   node scripts/doa-dzikir-review-sheet.mjs --all --out=docs/review/lembar-review-doa-dzikir-lengkap
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

// Transpile modul .ts langsung memakai TypeScript proyek tanpa dependensi tambahan
require.extensions['.ts'] = (mod, filename) => {
  const source = readFileSync(filename, 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  mod._compile(outputText, filename);
};

const dd = require(path.join(ROOT, 'src/lib/doa-dzikir/index.ts'));
const {
  DZIKIR_ITEMS,
  DZIKIR_SESI,
  DOA_KATEGORI,
  validateDataset,
  labelSumber,
  labelDerajat,
} = dd;
// 1. Pastikan seluruh dataset valid sebelum mencetak lembar review
const validationErrors = validateDataset(DZIKIR_ITEMS, DZIKIR_SESI, DOA_KATEGORI);
if (validationErrors.length > 0) {
  console.error('Validasi dataset gagal:');
  validationErrors.forEach((err) => console.error(`  - ${err}`));
  process.exit(1);
}

// 2. Baca argumen CLI
const args = process.argv.slice(2);
const getArg = (prefix) => {
  const found = args.find((a) => a.startsWith(`${prefix}=`));
  return found ? found.slice(prefix.length + 1) : undefined;
};
const isAll = args.includes('--all');
const sesiArg = getArg('--sesi');
const kategoriArg = getArg('--kategori');

const hasExplicitKategori = kategoriArg !== undefined;
const hasExplicitSesi = sesiArg !== undefined;

const requestedSesiIds = isAll
  ? DZIKIR_SESI.map((s) => s.id)
  : hasExplicitSesi
  ? sesiArg
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  : hasExplicitKategori
  ? []
  : ['pagi', 'petang'];

const requestedKategoriIds = isAll
  ? DOA_KATEGORI.map((k) => k.id)
  : hasExplicitKategori
  ? kategoriArg === 'all'
    ? DOA_KATEGORI.map((k) => k.id)
    : kategoriArg
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean)
  : [];

const selectedSesi = DZIKIR_SESI.filter((s) => requestedSesiIds.includes(s.id));
const selectedKategori = DOA_KATEGORI.filter((k) => requestedKategoriIds.includes(k.id));

if (!isAll && selectedSesi.length === 0 && selectedKategori.length === 0) {
  console.error(
    `Sesi/kategori tidak ditemukan (sesi=${sesiArg ?? '-'}, kategori=${kategoriArg ?? '-'})`
  );
  process.exit(1);
}

const defaultBase = isAll
  ? 'docs/review/lembar-review-doa-dzikir-lengkap'
  : selectedKategori.length > 0 && selectedSesi.length === 0
  ? kategoriArg === 'all'
    ? 'docs/review/lembar-review-hi-doa'
    : `docs/review/lembar-review-doa-${requestedKategoriIds.join('-')}`
  : `docs/review/lembar-review-dzikir-${requestedSesiIds.join('-')}`;
const outBase = path.resolve(ROOT, getArg('--out') ?? defaultBase);

// Petakan setiap item ke daftar sesi & kategori tempat ia muncul
const itemPlacements = new Map();
for (const item of DZIKIR_ITEMS) {
  itemPlacements.set(item.id, { sesi: [], kategori: [] });
}
for (const s of DZIKIR_SESI) {
  s.itemIds.forEach((id, idx) => {
    const u = s.ulang?.[id] ?? dd.getItem(id)?.ulang ?? 1;
    itemPlacements.get(id)?.sesi.push({ id: s.id, judul: s.judul, urutan: idx + 1, ulang: u });
  });
}
for (const k of DOA_KATEGORI) {
  k.itemIds.forEach((id, idx) => {
    itemPlacements.get(id)?.kategori.push({ id: k.id, judul: k.judul, urutan: idx + 1 });
  });
}

// Tentukan daftar butir unik yang akan dicetak sesuai urutan kemunculan
const orderedItems = [];
const seenIds = new Set();
for (const s of selectedSesi) {
  for (const id of s.itemIds) {
    if (!seenIds.has(id)) {
      seenIds.add(id);
      orderedItems.push(dd.getItem(id));
    }
  }
}
for (const k of selectedKategori) {
  for (const id of k.itemIds) {
    if (!seenIds.has(id)) {
      seenIds.add(id);
      orderedItems.push(dd.getItem(id));
    }
  }
}
if (isAll) {
  for (const it of DZIKIR_ITEMS) {
    if (!seenIds.has(it.id)) {
      seenIds.add(it.id);
      orderedItems.push(it);
    }
  }
}

const EXCLUDED_PAGI_PETANG = [
  {
    noHm: '#6 (no. 79)',
    lafaz: 'Allāhumma innī ashbahtu usyhiduka wa usyhidu hamalata ‘arsyika… (4×)',
    sumber: 'Sunan Abi Dawud no. 5069 & 5078',
    hukumAlbani: "Dha'if — Dha'if Sunan Abi Dawud & Silsilah Al-Ahadits Adh-Dha'ifah no. 1041",
  },
  {
    noHm: '#7 (no. 80)',
    lafaz: 'Allāhumma mā ashbaha bī min ni‘matin aw bi-ahadin min khalqika… (1×)',
    sumber: 'Sunan Abi Dawud no. 5073',
    hukumAlbani: "Dha'if — Dha'if Sunan Abi Dawud & Dha'if Al-Kalim Ath-Thayyib no. 26",
  },
  {
    noHm: '#8 (no. 81)',
    lafaz: 'Allāhumma ‘āfinī fī badanī, Allāhumma ‘āfinī fī sam‘ī… (3×)',
    sumber: 'Sunan Abi Dawud no. 5090',
    hukumAlbani:
      'Hasan saja (Hasan al-Isnad) — tidak masuk karena kriteria Hi AQLI mensyaratkan minimal Hasan Shahih / Shahih',
  },
  {
    noHm: '#9 (no. 83)',
    lafaz: 'Hasbiyallāhu lā ilāha illā huwa ‘alayhi tawakkaltu… (7×)',
    sumber: 'Sunan Abi Dawud no. 5081',
    hukumAlbani: "Maudhu' / Munkar (mauquf) — Dha'if Sunan Abi Dawud & Silsilah Al-Ahadits Adh-Dha'ifah no. 5286",
  },
  {
    noHm: '#13 (no. 87)',
    lafaz: 'Radhītu billāhi Rabban wa bil-Islāmi dīnan wa bi-Muhammadin nabiyyan (3× pagi & petang)',
    sumber: 'Sunan At-Tirmidzi no. 3389 & Sunan Ibni Majah no. 3870',
    hukumAlbani:
      "Dha'if — Dha'if Sunan At-Tirmidzi no. 3389, Dha'if Ibni Majah no. 3870 & Silsilah Adh-Dha'ifah no. 5020",
  },
  {
    noHm: '#14 (no. 88)',
    lafaz: 'Yā Hayyu yā Qayyūm birahmatika astaghīts, ashlih lī sya’nī kullah… (1×)',
    sumber: "Al-Mustadrak Al-Hakim 1/545 & As-Sunan Al-Kubra An-Nasa'i no. 10405",
    hukumAlbani:
      'Hasan saja — Shahih At-Targhib no. 661 & Silsilah Ash-Shahihah no. 227 (dikecualikan sesuai batas minimal Hasan Shahih / Shahih)',
  },
  {
    noHm: '#15 (no. 89)',
    lafaz:
      'Ashbahnā wa ashbahal-mulku lillāhi Rabbil-‘ālamīn, Allāhumma innī as’aluka khayra hādzal-yawmi fathahū wa nashrahū… (1×)',
    sumber: 'Sunan Abi Dawud no. 5084',
    hukumAlbani: "Dha'if — Dha'if Sunan Abi Dawud no. 5084 & Silsilah Adh-Dha'ifah no. 5606",
  },
  {
    noHm: '#24 (no. 98)',
    lafaz: 'Allāhumma shalli wa sallim ‘alā nabiyyinā Muhammad (10× pagi & petang)',
    sumber: "Al-Mu'jam Al-Kabir Ath-Thabarani (dari Abu Ad-Darda')",
    hukumAlbani:
      "Dha'if (diralat beliau) — Dha'if At-Targhib wat-Tarhib no. 396 & Silsilah Adh-Dha'ifah no. 5788",
  },
];

const EXCLUDED_SESI_LAINNYA = [
  {
    sesi: 'Setelah Shalat',
    noHm: 'Bab 25 #7 (no. 72)',
    lafaz:
      'Lā ilāha illallāhu wahdahū lā syarīka lah, lahul-mulku wa lahul-hamdu yuhyī wa yumītu… (10× seusai Maghrib & Subuh)',
    sumber: 'Sunan At-Tirmidzi no. 3474 & Musnad Ahmad',
    hukumAlbani:
      "Dha'if pada sanad At-Tirmidzi (Dha'if Sunan At-Tirmidzi no. 3474) dan hanya mencapai derajat Hasan Lighairihi dalam Shahih At-Targhib no. 472–477 — tidak masuk batas minimal Hasan Shahih / Shahih",
  },
  {
    sesi: 'Setelah Shalat',
    noHm: '(Di luar Hisnul Muslim)',
    lafaz: 'Allāhumma ajirnī minan-nār (7× setelah shalat Subuh & Maghrib)',
    sumber: 'Sunan Abi Dawud no. 5079',
    hukumAlbani: "Dha'if — Dha'if Sunan Abi Dawud no. 5079 & Silsilah Al-Ahadits Adh-Dha'ifah no. 1624",
  },
  {
    sesi: 'Sebelum Tidur',
    noHm: 'Bab 28 #12 (no. 109)',
    lafaz: 'Membaca Surah As-Sajdah dan Surah Al-Mulk sebelum tidur',
    sumber: 'Sunan At-Tirmidzi no. 2892',
    hukumAlbani:
      'Shahih (Silsilah Ash-Shahihah no. 585) — tidak dijadikan kartu wirid pendek karena berupa tilawah dua surah penuh di mushaf (mohon konfirmasi pemeriksa)',
  },
  {
    sesi: 'Sebelum Tidur',
    noHm: '(Di luar Hisnul Muslim)',
    lafaz: 'Allāhumma ghāratin-nujūm wa hada’atil-‘uyūn… (doa sulit tidur)',
    sumber: "‘Amalul Yaum wal Lailah Ibnu Sunni no. 752",
    hukumAlbani: "Dha'if Jiddan / Maudhu' — Silsilah Al-Ahadits Adh-Dha'ifah no. 4178",
  },
  {
    sesi: 'Bangun Tidur',
    noHm: 'Bab 1 #3 (no. 3)',
    lafaz: 'Al-hamdulillāhilladzī ‘āfānī fī jasadī, wa radda ‘alayya rūhī, wa adzina lī bidzikrih',
    sumber: 'Sunan At-Tirmidzi no. 3401',
    hukumAlbani:
      'Hasan saja — Shahih Sunan At-Tirmidzi no. 3401 & Shahih Al-Kalim Ath-Thayyib no. 35 (dikecualikan sesuai batas minimal Hasan Shahih / Shahih)',
  },
  {
    sesi: 'Bangun Tidur',
    noHm: 'Bab 1 #4 (no. 4)',
    lafaz: "Membaca 11 ayat penutup Surah Ali ‘Imran (QS. Ali ‘Imran: 190–200) saat bangun malam",
    sumber: 'Shahih Al-Bukhari no. 4569 & Shahih Muslim no. 763',
    hukumAlbani:
      'Shahih (Muttafaq ‘Alaih) — berupa tilawah 11 ayat panjang saat bangun malam untuk tahajud sehingga tidak dimasukkan sebagai kartu ringkas Bangun Tidur (mohon konfirmasi pemeriksa)',
  },
  {
    sesi: 'Dzikir Mutlak',
    noHm: 'Bab 129 #11 (no. 259)',
    lafaz: 'Inna afdhalad-du‘ā’i al-hamdulillāh, wa afdhaladz-dzikri lā ilāha illallāh',
    sumber: 'Sunan At-Tirmidzi no. 3383 & Sunan Ibni Majah no. 3800',
    hukumAlbani:
      'Hasan saja — Shahih Sunan At-Tirmidzi no. 3383 & Shahih Sunan Ibni Majah no. 3081 (dikecualikan sesuai batas minimal Hasan Shahih / Shahih)',
  },
  {
    sesi: 'Dzikir Mutlak',
    noHm: '(Pengkhususan hari/bilangan)',
    lafaz: 'Mengkhususkan Astaghfirullāhal-‘Azhīmalladzī… 3× setiap pagi hari Jumat sebelum Subuh',
    sumber: "‘Amalul Yaum wal Lailah Ibnu Sunni no. 83",
    hukumAlbani:
      "Dha'if pengkhususan waktunya (Tamamul Minnah hlm. 234) — lafaznya hanya dimasukkan sebagai Dzikir Mutlak tanpa batasan hari/bilangan berdasarkan HR. At-Tirmidzi no. 3577 & Abu Dawud no. 1517 yang shahih",
  },
];

const EXCLUDED_HI_DOA = [
  {
    kategori: 'Bersuci & Masjid',
    noHm: '(Tambahan populer adzan)',
    lafaz: 'Tambahan "innaka lā tukhliful-mī‘ād" di akhir doa setelah adzan',
    sumber: 'Sunan Al-Kubra Al-Baihaqi 1/410',
    hukumAlbani:
      "Syadz / Dha'if — Irwa'ul Ghalil no. 243 (doa setelah adzan cukup sesuai lafaz Shahih Al-Bukhari no. 614)",
  },
  {
    kategori: 'Rumah & Keluarga',
    noHm: 'Bab 9 #1 (no. 18)',
    lafaz: 'Bismillāhi walajnā, wa bismillāhi kharajnā, wa ‘alā Rabbinā tawakkalnā (masuk rumah)',
    sumber: 'Sunan Abi Dawud no. 5096',
    hukumAlbani:
      "Dha'if — Dha'if Sunan Abi Dawud no. 5096 & Silsilah Al-Ahadits Adh-Dha'ifah no. 5832 (diganti dengan dzikir Bismillāh saat masuk rumah berdasarkan Shahih Muslim no. 2018)",
  },
  {
    kategori: 'Makan & Minum',
    noHm: '(Populer di masyarakat)',
    lafaz: 'Allāhumma bārik lanā fīmā razaqtanā wa qinā ‘adzāban-nār (sebelum makan)',
    sumber: "‘Amalul Yaum wal Lailah Ibnu Sunni no. 457",
    hukumAlbani:
      "Dha'if Jiddan — Dha'if Al-Jami' no. 4311 & Silsilah Adh-Dha'ifah (diganti dengan Bismillāh sesuai HR. Al-Bukhari no. 5376 & Muslim no. 2022)",
  },
  {
    kategori: 'Makan & Minum',
    noHm: 'Bab 70 #1 (no. 178)',
    lafaz: 'Al-hamdulillāhilladzī ath‘amanī hādzā wa razaqanīhi min ghayri hawlin minnī wa lā quwwah (sesudah makan)',
    sumber: 'Sunan At-Tirmidzi no. 3458, Sunan Abi Dawud no. 4023 & Sunan Ibni Majah no. 3285',
    hukumAlbani:
      'Hasan saja — Shahih Sunan At-Tirmidzi no. 3458 & Irwa’ul Ghalil no. 1989 (dikecualikan sesuai standar minimal Hasan Shahih / Shahih; dipakai HR. Al-Bukhari no. 5458)',
  },
  {
    kategori: 'Makan & Minum',
    noHm: 'Bab 69 #2 (no. 177)',
    lafaz: 'Allāhumma bārik lanā fīhi wa ath‘imnā khayran minhu / wa zidnā minhu (doa makan & minum susu)',
    sumber: 'Sunan Abi Dawud no. 3730 & Sunan At-Tirmidzi no. 3455',
    hukumAlbani:
      "Hasan saja pada lafaz susu & Dha'if pada lafaz makanan — Misykatul Mashabih no. 4283 & Shahih Sunan Abi Dawud no. 3730 (Hasan)",
  },
  {
    kategori: 'Makan & Minum',
    noHm: 'Bab 68 #1–2 (no. 175–176)',
    lafaz: 'Dzahabazh-zhama’u wabtallatil-‘urūqu… / Allāhumma laka shumtu… (doa buka puasa)',
    sumber: 'Sunan Abi Dawud no. 2357 & 2358; Sunan Ibni Majah no. 1753',
    hukumAlbani:
      "Abu Dawud 2357 dinilai Hasan saja (Shahih Sunan Abi Dawud no. 2357), sedangkan Abu Dawud 2358 & Ibnu Majah 1753 dinilai Dha'if (Irwa'ul Ghalil no. 919–920) — mohon arahan pemeriksa",
  },
  {
    kategori: 'Pakaian',
    noHm: 'Bab 2 #1 (no. 5)',
    lafaz: 'Al-hamdulillāhilladzī kasānī hādzats-tsawba wa razaqanīhi min ghayri hawlin minnī wa lā quwwah',
    sumber: 'Sunan Abi Dawud no. 4023',
    hukumAlbani:
      'Hasan saja — Shahih Sunan Abi Dawud no. 4023 & Irwa’ul Ghalil no. 2041 (dikecualikan; dipakai doa pakaian baru HR. Abu Dawud no. 4020 yang Shahih)',
  },
  {
    kategori: 'Safar & Kendaraan',
    noHm: 'Bab 95 #1 (no. 206)',
    lafaz: 'Lā ilāha illallāh… yuhyī wa yumītu wa huwa hayyun lā yamūtu biyadihil-khayr… (doa masuk pasar)',
    sumber: 'Sunan At-Tirmidzi no. 3428 & 3429; Sunan Ibni Majah no. 2235',
    hukumAlbani:
      'Hasan saja — Shahih Sunan At-Tirmidzi no. 3428 (dikecualikan sesuai standar minimal Hasan Shahih / Shahih)',
  },
  {
    kategori: 'Cuaca',
    noHm: 'Bab 61 #1 (no. 168) & Bab 60 (no. 166)',
    lafaz: 'Allāhummasqi ‘ibādaka wa bahā’imaka… (istisqa’) & Subhānalladzī yusabbihur-ra‘du bihamdih… (petir)',
    sumber: 'Sunan Abi Dawud no. 1176; Al-Muwaththa’ & Al-Adabul Mufrad no. 723',
    hukumAlbani:
      'Abu Dawud 1176 dinilai Hasan saja (Shahih Sunan Abi Dawud no. 1176), sedangkan doa petir adalah atsar mauquf ucapan Abdullah bin Az-Zubair (bukan hadits marfu’ Nabi ﷺ)',
  },
  {
    kategori: 'Kesedihan & Hutang',
    noHm: 'Bab 35 #3 (no. 124)',
    lafaz: 'Allāhumma rahmataka arjū falā takilnī ilā nafsī tharfata ‘ayn…',
    sumber: 'Sunan Abi Dawud no. 5090',
    hukumAlbani:
      'Hasan saja (Hasan al-Isnad) — Shahih Sunan Abi Dawud no. 5090 (dikecualikan sesuai standar minimal Hasan Shahih / Shahih)',
  },
  {
    kategori: 'Kesedihan & Hutang',
    noHm: 'Bab 39 #1 (no. 134)',
    lafaz: 'Allāhummakfinī bihalālika ‘an harāmika wa aghninī bifadhlika ‘amman siwāk (pelunas hutang)',
    sumber: 'Sunan At-Tirmidzi no. 3563',
    hukumAlbani:
      'Hasan saja — Shahih Sunan At-Tirmidzi no. 3563 (dikecualikan; dipakai doa perlindungan dari lilitan hutang HR. Al-Bukhari no. 6369 & Muslim no. 2713)',
  },
];

const mdEscape = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

function formatPenilaianDetail(item) {
  if (item.derajat === 'quran') return "Al-Qur'an Al-Karim (Teks Utsmani & Terjemah Kemenag)";
  const p = item.penilaian;
  if (!p) {
    return `Shahih (${item.sumber.kitab} no. ${item.sumber.nomor})`;
  }
  return `${p.hukum.toUpperCase()} menurut Syaikh ${p.ulama} (${p.kitab} no. ${p.nomor})`;
}

function formatPlacementSummary(item) {
  const pl = itemPlacements.get(item.id);
  const parts = [];
  if (pl?.sesi.length) {
    parts.push(pl.sesi.map((s) => `${s.judul} (#${s.urutan}, ${s.ulang}×)`).join(' · '));
  }
  if (pl?.kategori.length) {
    parts.push(pl.kategori.map((k) => `Doa ${k.judul} (#${k.urutan})`).join(' · '));
  }
  return parts.join(' | ') || `Bawaan (${item.ulang}×)`;
}

function renderPenggalanMarkdown(penggalanList, headingPrefix = 'Penggalan') {
  const lines = [];
  penggalanList.forEach((p, idx) => {
    const wordCount = p.kata?.length ?? p.arab.trim().split(/\s+/).length;
    lines.push(`#### ${headingPrefix} ${idx + 1} (${wordCount} kata)`);
    lines.push('');
    lines.push(`- **Arab:** ${p.arab}`);
    lines.push(`- **Latin:** *${p.latin}*`);
    lines.push(`- **Terjemah:** "${p.terjemah}"`);
    if (p.kata && p.kata.length > 0) {
      lines.push('');
      lines.push('| # | Lafaz Kata | Arti Kontekstual | Koreksi Pemeriksa |');
      lines.push('| :---: | --- | --- | --- |');
      p.kata.forEach((k, wIdx) => {
        lines.push(`| ${wIdx + 1} | ${mdEscape(k.ar)} | ${mdEscape(k.arti)} |  |`);
      });
    }
    lines.push('');
  });
  return lines.join('\n');
}

// 3. Susun isi Markdown
const mdLines = [];
const judulDokumen = isAll
  ? 'Lembar Review Kurasi Hi Doa & Hi Dzikir (Seluruh Dataset Lengkap)'
  : selectedKategori.length > 0 && selectedSesi.length === 0
  ? selectedKategori.length === DOA_KATEGORI.length
    ? 'Lembar Review Kurasi Hi Doa — Seluruh 11 Kategori Doa'
    : `Lembar Review Kurasi Hi Doa — ${selectedKategori.map((k) => k.judul).join(', ')}`
  : `Lembar Review Kurasi Hi Dzikir — ${selectedSesi.map((s) => s.judul).join(', ')}`;

mdLines.push(`# ${judulDokumen}`);
mdLines.push('');
const allReviewed = orderedItems.length > 0 && orderedItems.every((it) => it.status === 'reviewed');
mdLines.push(
  allReviewed && dd.DOA_DZIKIR_PUBLIC
    ? '> **Status Dokumen:** DISETUJUI & AKTIF PUBLIK (seluruh butir berstatus `status: "reviewed"`, `DOA_DZIKIR_PUBLIC = true` — aktif untuk seluruh pengguna).'
    : '> **Status Dokumen:** DRAF KURASI (masih terdapat butir `status: "draft"` atau `DOA_DZIKIR_PUBLIC = false`).'
);
mdLines.push(
  '> **Standar Derajat:** Hanya ayat Al-Qur\'an, hadits *Shahih Al-Bukhari* / *Shahih Muslim*, dan hadits yang dinilai **Shahih / Shahih Lighairihi / Hasan Shahih** oleh **Syaikh Muhammad Nashiruddin Al-Albani**. Hadits yang dinilai beliau *hasan saja*, *dha\'if*, atau *maudhu\'* tidak dimasukkan.'
);
mdLines.push('');
mdLines.push('## Lembar Pengesahan Pemeriksa');
mdLines.push('');
mdLines.push('| Kolom | Status |');
mdLines.push('| --- | --- |');
mdLines.push(`| **Status Pemeriksaan** | ${allReviewed ? 'Disetujui Asatidzah' : 'Menunggu Pemeriksaan'} |`);
mdLines.push(`| **Keputusan Akhir** | ${allReviewed ? '`[x] Disetujui seluruhnya` · `[ ] Disetujui dengan revisi terlampir`' : '`[ ] Disetujui seluruhnya` · `[ ] Disetujui dengan revisi terlampir`'} |`);
mdLines.push('| **Catatan Umum** |  |');
mdLines.push('');

if (selectedSesi.length > 0) {
  mdLines.push('## Ringkasan Susunan Sesi Hi Dzikir');
  mdLines.push('');
  for (const s of selectedSesi) {
    mdLines.push(`### ${s.judul} (${s.itemIds.length} butir — *${s.waktu}*)`);
    mdLines.push('');
    mdLines.push('| Urutan | ID Butir | Judul | Ulang | Sumber & Penilaian | Penggalan Tikrar | Status |');
    mdLines.push('| :---: | --- | --- | :---: | --- | :---: | :---: |');
    s.itemIds.forEach((id, idx) => {
      const it = dd.getItem(id);
      const u = s.ulang?.[id] ?? it.ulang;
      const varianNote = s.varian === 'petang' && it.penggalanPetang ? ' (varian petang)' : '';
      mdLines.push(
        `| ${idx + 1} | \`${it.id}\` | ${mdEscape(it.judul)}${varianNote} | ${u}× | ${mdEscape(labelSumber(it))} | ${it.penggalan.length} blok | \`${it.status}\` |`
      );
    });
    mdLines.push('');
  }
}

if (selectedKategori.length > 0) {
  mdLines.push('## Ringkasan Susunan Kategori Hi Doa');
  mdLines.push('');
  for (const k of selectedKategori) {
    mdLines.push(`### ${k.judul} (\`${k.id}\` · ${k.itemIds.length} doa · Ikon \`${k.ikon}\`)`);
    mdLines.push('');
    mdLines.push('| Urutan | ID Butir | Judul | Ulang | Sumber & Penilaian | Penggalan Tikrar | Status |');
    mdLines.push('| :---: | --- | --- | :---: | --- | :---: | :---: |');
    k.itemIds.forEach((id, idx) => {
      const it = dd.getItem(id);
      mdLines.push(
        `| ${idx + 1} | \`${it.id}\` | ${mdEscape(it.judul)} | ${it.ulang}× | ${mdEscape(labelSumber(it))} | ${it.penggalan.length} blok | \`${it.status}\` |`
      );
    });
    mdLines.push('');
  }
}

mdLines.push('---');
mdLines.push('');
mdLines.push(`## Rincian Kurasi Per Butir (${orderedItems.length} Butir Unik)`);
mdLines.push('');
mdLines.push(
  'Setiap **Penggalan** di bawah ini sekaligus menjadi **1 blok hafalan Tikrar (20×)** pada fitur Mode Hafalan (T5), sehingga pemeriksa dimohon turut meninjau ketepatan jeda pemotongan penggalannya.'
);
mdLines.push('');

orderedItems.forEach((item, index) => {
  const perawiStr = item.sumber.jenis === 'hadits' && item.sumber.perawi ? ` (Perawi: ${item.sumber.perawi})` : '';
  mdLines.push(`### ${index + 1}. ${item.judul}`);
  mdLines.push('');
  mdLines.push(`- **ID:** \`${item.id}\` · **Status:** \`${item.status}\``);
  mdLines.push(`- **Penempatan & Jumlah Ulang:** ${formatPlacementSummary(item)}`);
  mdLines.push(`- **Sumber Induk:** ${labelSumber(item)}${perawiStr}`);
  mdLines.push(`- **Derajat & Penilaian:** ${labelDerajat(item)} — ${formatPenilaianDetail(item)}`);
  if (item.fadhilah) {
    mdLines.push(`- **Keutamaan (Fadhilah):** ${item.fadhilah}`);
  }
  if (item.catatan) {
    mdLines.push(`- **Catatan Kurasi untuk Pemeriksa:** ${item.catatan}`);
  }
  mdLines.push('');
  mdLines.push(renderPenggalanMarkdown(item.penggalan, item.penggalanPetang ? 'Penggalan (Varian Pagi / Hafalan)' : 'Penggalan'));

  if (item.penggalanPetang) {
    const changedIndices = item.penggalanPetang
      .map((pp, i) => ({ pp, i }))
      .filter(({ pp, i }) => pp.arab !== item.penggalan[i].arab);
    mdLines.push('#### Varian Lafaz Petang (`penggalanPetang`)');
    mdLines.push('');
    mdLines.push(
      `Penggalan yang berubah pada sesi **Dzikir Petang**: nomor ${changedIndices.map((c) => c.i + 1).join(', ')} (dari total ${item.penggalanPetang.length} penggalan).`
    );
    mdLines.push('');
    changedIndices.forEach(({ pp, i }) => {
      const wordCount = pp.kata?.length ?? pp.arab.trim().split(/\s+/).length;
      mdLines.push(`##### Penggalan Petang ${i + 1} (${wordCount} kata)`);
      mdLines.push('');
      mdLines.push(`- **Arab:** ${pp.arab}`);
      mdLines.push(`- **Latin:** *${pp.latin}*`);
      mdLines.push(`- **Terjemah:** "${pp.terjemah}"`);
      if (pp.kata && pp.kata.length > 0) {
        mdLines.push('');
        mdLines.push('| # | Lafaz Kata | Arti Kontekstual | Koreksi Pemeriksa |');
        mdLines.push('| :---: | --- | --- | --- |');
        pp.kata.forEach((k, wIdx) => {
          mdLines.push(`| ${wIdx + 1} | ${mdEscape(k.ar)} | ${mdEscape(k.arti)} |  |`);
        });
      }
      mdLines.push('');
    });
  }

  mdLines.push('**Paraf Pemeriksa Butir Ini:**');
  mdLines.push('- [ ] Teks Arab & harakat tepat');
  mdLines.push('- [ ] Pemotongan penggalan Tikrar wajar');
  mdLines.push('- [ ] Transliterasi latin, arti per kata, & terjemah baku tepat');
  mdLines.push('- [ ] Sumber, jumlah ulang, & penilaian derajat disetujui');
  mdLines.push('- **Catatan / Revisi Pemeriksa:** _________________________________________________');
  mdLines.push('');
  mdLines.push('---');
  mdLines.push('');
});

if (requestedSesiIds.includes('pagi') || requestedSesiIds.includes('petang') || isAll) {
  mdLines.push('## Lampiran Transparansi Kurasi: Riwayat Masyhur di *Hisnul Muslim* Bab 27 (Pagi & Petang) yang Tidak Dimasukkan');
  mdLines.push('');
  mdLines.push(
    'Sesuai aturan T6 (*"Hadits yang dinilai Al-Albani hasan saja, dha\'if, atau maudhu\' tidak dimasukkan, walaupun masyhur"*), berikut 8 butir dalam *Hisnul Muslim* Bab Dzikir Pagi & Petang yang sengaja tidak dimasukkan beserta rujukan penilaian Syaikh Al-Albani untuk ditinjau pemeriksa:'
  );
  mdLines.push('');
  mdLines.push('| No. Hisnul Muslim | Ringkasan Lafaz | Sumber Induk | Penilaian Syaikh Al-Albani |');
  mdLines.push('| --- | --- | --- | --- |');
  for (const ex of EXCLUDED_PAGI_PETANG) {
    mdLines.push(
      `| ${mdEscape(ex.noHm)} | ${mdEscape(ex.lafaz)} | ${mdEscape(ex.sumber)} | ${mdEscape(ex.hukumAlbani)} |`
    );
  }
  mdLines.push('');
}

const hasOtherSesi = ['setelah-shalat', 'sebelum-tidur', 'bangun-tidur', 'mutlak'].some((id) =>
  requestedSesiIds.includes(id)
);
if (hasOtherSesi || isAll) {
  mdLines.push(
    '## Lampiran Transparansi Kurasi: Riwayat pada Sesi Setelah Shalat, Sebelum Tidur, Bangun Tidur, & Dzikir Mutlak yang Tidak Dimasukkan'
  );
  mdLines.push('');
  mdLines.push(
    'Berikut daftar riwayat di *Hisnul Muslim* maupun amalan masyhur terkait keempat sesi ini yang disaring menurut kriteria ketat Syaikh Al-Albani (atau berupa tilawah panjang mushaf) untuk ditinjau pemeriksa:'
  );
  mdLines.push('');
  mdLines.push('| Sesi | Rujukan Awal | Ringkasan Lafaz / Amalan | Sumber Induk | Penilaian Syaikh Al-Albani & Keterangan |');
  mdLines.push('| --- | --- | --- | --- | --- |');
  for (const ex of EXCLUDED_SESI_LAINNYA) {
    mdLines.push(
      `| ${mdEscape(ex.sesi)} | ${mdEscape(ex.noHm)} | ${mdEscape(ex.lafaz)} | ${mdEscape(ex.sumber)} | ${mdEscape(ex.hukumAlbani)} |`
    );
  }
  mdLines.push('');
}

if (selectedKategori.length > 0 || isAll) {
  mdLines.push(
    '## Lampiran Transparansi Kurasi: Riwayat Masyhur pada Kategori Hi Doa yang Tidak Dimasukkan'
  );
  mdLines.push('');
  mdLines.push(
    'Sesuai aturan T6 (*"Hadits yang dinilai Al-Albani hasan saja, dha\'if, atau maudhu\' tidak dimasukkan, walaupun masyhur"*), berikut daftar doa populer di *Hisnul Muslim* maupun masyarakat yang disaring keluar beserta alternatif shahih yang dipakai:'
  );
  mdLines.push('');
  mdLines.push('| Kategori | Rujukan Awal | Ringkasan Lafaz | Sumber Induk | Penilaian Syaikh Al-Albani & Alternatif Shahih |');
  mdLines.push('| --- | --- | --- | --- | --- |');
  for (const ex of EXCLUDED_HI_DOA) {
    mdLines.push(
      `| ${mdEscape(ex.kategori)} | ${mdEscape(ex.noHm)} | ${mdEscape(ex.lafaz)} | ${mdEscape(ex.sumber)} | ${mdEscape(ex.hukumAlbani)} |`
    );
  }
  mdLines.push('');
}

// 4. Susun isi CSV (UTF-8 dengan BOM agar Excel/Google Sheets membaca Arab & diakritik latin dengan benar)
const csvEscape = (val) => {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const csvHeaders = [
  'no_butir',
  'item_id',
  'judul',
  'status',
  'penempatan_dan_ulang',
  'sumber',
  'derajat_dan_penilaian',
  'varian',
  'no_penggalan',
  'jumlah_kata',
  'arab',
  'latin',
  'terjemah',
  'arti_per_kata',
  'fadhilah',
  'catatan_kurasi',
  'keputusan_pemeriksa',
  'koreksi_pemeriksa',
];

const csvRows = [csvHeaders.join(',')];

orderedItems.forEach((item, itemIdx) => {
  const placement = formatPlacementSummary(item);
  const sumber =
    item.sumber.jenis === 'hadits' && item.sumber.perawi
      ? `${labelSumber(item)} (${item.sumber.perawi})`
      : labelSumber(item);
  const penilaian = formatPenilaianDetail(item);

  const pushPenggalanRows = (list, varianLabel) => {
    list.forEach((p, pIdx) => {
      const kataFormatted = (p.kata || []).map((k) => `${k.ar} = ${k.arti}`).join(' ; ');
      const wordCount = p.kata?.length ?? p.arab.trim().split(/\s+/).length;
      const row = [
        itemIdx + 1,
        item.id,
        item.judul,
        item.status,
        placement,
        sumber,
        penilaian,
        varianLabel,
        pIdx + 1,
        wordCount,
        p.arab,
        p.latin,
        p.terjemah,
        kataFormatted,
        pIdx === 0 ? item.fadhilah ?? '' : '',
        pIdx === 0 ? item.catatan ?? '' : '',
        '',
        '',
      ];
      csvRows.push(row.map(csvEscape).join(','));
    });
  };

  pushPenggalanRows(item.penggalan, item.penggalanPetang ? 'pagi' : 'umum');
  if (item.penggalanPetang) {
    item.penggalanPetang.forEach((pp, pIdx) => {
      if (pp.arab === item.penggalan[pIdx].arab) return;
      const kataFormatted = (pp.kata || []).map((k) => `${k.ar} = ${k.arti}`).join(' ; ');
      const wordCount = pp.kata?.length ?? pp.arab.trim().split(/\s+/).length;
      const row = [
        itemIdx + 1,
        item.id,
        item.judul,
        item.status,
        placement,
        sumber,
        penilaian,
        'petang',
        pIdx + 1,
        wordCount,
        pp.arab,
        pp.latin,
        pp.terjemah,
        kataFormatted,
        '',
        '',
        '',
        '',
      ];
      csvRows.push(row.map(csvEscape).join(','));
    });
  }
});

const mdPath = `${outBase}.md`;
const csvPath = `${outBase}.csv`;
mkdirSync(path.dirname(mdPath), { recursive: true });
writeFileSync(mdPath, mdLines.join('\n'), 'utf8');
writeFileSync(csvPath, `\uFEFF${csvRows.join('\n')}\n`, 'utf8');

console.log(
  `Lembar review berhasil dibuat (${orderedItems.length} butir unik):\n` +
    `  - Markdown : ${path.relative(ROOT, mdPath)}\n` +
    `  - CSV      : ${path.relative(ROOT, csvPath)}`
);
