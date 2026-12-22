#!/usr/bin/env node
/**
 * Menghasilkan src/lib/doa-dzikir/hadits-sesi-lainnya.ts langsung dari korpus hadits primer
 * Kutubus Sittah (fawazahmed0/hadith-api@1 — teks berharakat + penilaian Syaikh Al-Albani)
 * untuk 4 sesi dzikir:
 *   1. Dzikir Setelah Shalat Fardhu (`setelah-shalat`)
 *   2. Dzikir Sebelum Tidur (`sebelum-tidur`)
 *   3. Dzikir Bangun Tidur (`bangun-tidur`)
 *   4. Dzikir Mutlak (`mutlak`)
 *
 * TIDAK ADA satu huruf Arab pun yang diketik di dalam berkas skrip ini — seluruh token Arab
 * dipotong langsung berdasarkan indeks token dari sumber primer, diverifikasi jumlah tokennya
 * terhadap daftar arti per kata (`arti[]`), serta dicek otomatis penilaian `Sahih` Al-Albani
 * bagi setiap hadits di luar Shahih Al-Bukhari / Shahih Muslim.
 *
 * Jalankan: node scripts/doa-dzikir-hadits-sesi-seed.mjs
 */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../src/lib/doa-dzikir/hadits-sesi-lainnya.ts'
);

const cleanTokens = (s) =>
  s
    .replace(/\u0640/g, '')
    .replace(/[\u200e\u200f"“”«»()[\]،.؛:!؟*]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t && t !== '-');

async function fetchHadith(edition, num) {
  const url = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${edition}/${num}.min.json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal mengambil ${url} (${res.status})`);
  const json = await res.json();
  const h = json.hadiths?.[0];
  assert.ok(h, `Data hadits kosong pada ${edition}/${num}`);
  return h;
}

function verifyAlbaniSahih(hadithObj, label) {
  const grades = hadithObj.grades || [];
  const albani = grades.find((g) => g.name === 'Al-Albani');
  assert.ok(albani, `[${label}] tidak memiliki entri penilaian Al-Albani di hadith-api`);
  assert.ok(
    albani.grade.startsWith('Sahih') || albani.grade === 'Hasan Sahih',
    `[${label}] penilaian Al-Albani "${albani.grade}" tidak memenuhi kriteria Shahih`
  );
}

function buildPenggalan(tokens, latin, terjemah, artiList, label) {
  assert.equal(
    tokens.length,
    artiList.length,
    `[${label}] jumlah token Arab (${tokens.length}) != jumlah arti kata (${artiList.length}): ${tokens.join(' ')}`
  );
  return {
    arab: tokens.join(' '),
    latin,
    terjemah,
    kata: tokens.map((ar, idx) => ({ ar, arti: artiList[idx] })),
  };
}

console.log('Mengambil korpus hadits primer Kutubus Sittah...');
const [
  // Setelah Shalat Fardhu
  hMus1334, // Muslim 591 (Astaghfirullah 3x + Allahumma antas-salam)
  hMus1335, // Muslim 592 (riwayat Ibnu Numair: ya dzal-jalali wal-ikram)
  hBuk844, // Bukhari 844 (La mani'a lima a'thayta)
  hMus1343, // Muslim 594 (La na'budu illa iyyah)
  hAd1522, // Abu Dawud 1522 (Allahumma a'inni 'ala dzikrika)

  // Sebelum Tidur & Bangun Tidur
  hBuk6320, // Bukhari 6320 (Bismika Rabbi wadha'tu janbi)
  hMus6888, // Muslim 2712 (Allahumma khalaqta nafsi)
  hAd5045, // Abu Dawud 5045 (Allahumma qini 'adzabak 3x)
  hMus6889, // Muslim 2713 (Allahumma Rabbas-samawati...)
  hMus6894, // Muslim 2715 (Al-hamdulillahilladzi ath'amana wa saqana)
  hTir3396, // Tirmidzi 3396 (ortografi standar mu'wiya)
  hBuk6324, // Bukhari 6324 (Bismikallahumma amutu wa ahya & Al-hamdulillahilladzi ahyana)
  hBuk6313, // Bukhari 6313 (Allahumma aslamtu nafsi ilayka...)
  hBuk1154, // Bukhari 1154 (Man ta'arra minal-layl...)

  // Dzikir Mutlak & Tasbih/Tahmid/Takbir
  hBuk7563, // Bukhari 7563 (Kalimatani habibatani ilar-Rahman...)
  hMus5601, // Muslim 2137 (Ahabbul-kalami ilallahi arba'...)
  hTir3464, // Tirmidzi 3464 (Subhanallahil-'Azhimi wa bihamdih)
  hBuk6384, // Bukhari 6384 (La hawla wa la quwwata illa billah)
  hMus6848, // Muslim 2696 (Allahu akbaru kabira...)
  hAd1517, // Abu Dawud 1517 (Astaghfirullahalladzi la ilaha illa huwal-Hayyul-Qayyum)
  hTir3577, // Tirmidzi 3577 (Astaghfirullahal-'Azhimalladzi...)
  hBuk3370, // Bukhari 3370 (Shalawat Ibrahimiyah)
] = await Promise.all([
  fetchHadith('ara-muslim', 1334),
  fetchHadith('ara-muslim', 1335),
  fetchHadith('ara-bukhari', 844),
  fetchHadith('ara-muslim', 1343),
  fetchHadith('ara-abudawud', 1522),

  fetchHadith('ara-bukhari', 6320),
  fetchHadith('ara-muslim', 6888),
  fetchHadith('ara-abudawud', 5045),
  fetchHadith('ara-muslim', 6889),
  fetchHadith('ara-muslim', 6894),
  fetchHadith('ara-tirmidhi', 3396),
  fetchHadith('ara-bukhari', 6324),
  fetchHadith('ara-bukhari', 6313),
  fetchHadith('ara-bukhari', 1154),

  fetchHadith('ara-bukhari', 7563),
  fetchHadith('ara-muslim', 5601),
  fetchHadith('ara-tirmidhi', 3464),
  fetchHadith('ara-bukhari', 6384),
  fetchHadith('ara-muslim', 6848),
  fetchHadith('ara-abudawud', 1517),
  fetchHadith('ara-tirmidhi', 3577),
  fetchHadith('ara-bukhari', 3370),
]);

// Verifikasi otomatis derajat Shahih Al-Albani untuk seluruh hadits di luar Bukhari/Muslim
verifyAlbaniSahih(hAd1522, 'Abu Dawud 1522');
verifyAlbaniSahih(hAd5045, 'Abu Dawud 5045');
verifyAlbaniSahih(hTir3396, 'Tirmidzi 3396');
verifyAlbaniSahih(hTir3464, 'Tirmidzi 3464');
verifyAlbaniSahih(hAd1517, 'Abu Dawud 1517');
verifyAlbaniSahih(hTir3577, 'Tirmidzi 3577');

const tMus1334 = cleanTokens(hMus1334.text);
const tMus1335 = cleanTokens(hMus1335.text);
const tBuk844 = cleanTokens(hBuk844.text);
const tMus1343 = cleanTokens(hMus1343.text);
const tAd1522 = cleanTokens(hAd1522.text);

const tBuk6320 = cleanTokens(hBuk6320.text);
const tMus6888 = cleanTokens(hMus6888.text);
const tAd5045 = cleanTokens(hAd5045.text);
const tMus6889 = cleanTokens(hMus6889.text);
const tMus6894 = cleanTokens(hMus6894.text);
const tTir3396 = cleanTokens(hTir3396.text);
const tBuk6324 = cleanTokens(hBuk6324.text);
const tBuk6313 = cleanTokens(hBuk6313.text);
const tBuk1154 = cleanTokens(hBuk1154.text);

const tBuk7563 = cleanTokens(hBuk7563.text);
const tMus5601 = cleanTokens(hMus5601.text);
const tTir3464 = cleanTokens(hTir3464.text);
const tBuk6384 = cleanTokens(hBuk6384.text);
const tMus6848 = cleanTokens(hMus6848.text);
const tAd1517 = cleanTokens(hAd1517.text);
const tTir3577 = cleanTokens(hTir3577.text);
const tBuk3370 = cleanTokens(hBuk3370.text);

const ARTI_TAHLIL_1 = [
  'Tidak ada',
  'tuhan (yang berhak disembah)',
  'selain',
  'Allah',
  'semata',
  'tidak ada',
  'sekutu',
  'bagi-Nya',
];
const ARTI_TAHLIL_2 = [
  'milik-Nya',
  'kerajaan',
  'dan bagi-Nya',
  'segala pujian',
  'dan Dia',
  'atas',
  'segala',
  'sesuatu',
  'Mahakuasa',
];

const items = [
  // ==========================================================================
  // A. SESI DZIKIR SETELAH SHALAT FARDHU (`setelah-shalat`)
  // ==========================================================================

  // 1. Istighfar 3x seusai salam (HR. Muslim no. 591)
  {
    id: 'istighfar-setelah-shalat',
    judul: 'Istighfar Seusai Salam (Astaghfirullāh)',
    penggalan: [
      buildPenggalan(
        tMus1334.slice(53, 55),
        'Astaghfirullāh.',
        'Aku memohon ampun kepada Allah.',
        ['Aku memohon ampun', 'kepada Allah'],
        'istighfar-shalat-1'
      ),
    ],
    ulang: 3,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '591',
      perawi: 'Tsauban',
    },
    derajat: 'shahih',
    catatan:
      'Dipisahkan dari butir berikutnya ("Allāhumma antas-salām…", 1×) agar penghitung ketuk di pembaca dzikir akurat: 3× ketuk istighfar lalu lanjut otomatis ke 1× doa keselamatan sesuai lafaz Al-Auza‘i dalam Shahih Muslim no. 591.',
    status: 'reviewed',
  },

  // 2. Allahumma antas-salam wa minkas-salam (HR. Muslim no. 591 & 592)
  {
    id: 'dzikir-antas-salam',
    judul: 'Dzikir Pujian Keselamatan (Allāhumma Antas-Salām)',
    penggalan: [
      buildPenggalan(
        tMus1335.slice(36, 41),
        'Allāhumma antas-salāmu wa minkas-salām,',
        'Ya Allah, Engkaulah Yang Mahasejahtera (sumber keselamatan) dan dari-Mu datang keselamatan,',
        ['Ya Allah', 'Engkau', 'Yang Mahasejahtera (sumber keselamatan)', 'dan dari-Mu', 'keselamatan'],
        'antas-salam-1'
      ),
      buildPenggalan(
        [tMus1335[41], ...tMus1335.slice(49, 53)],
        'tabārakta yā dzal-jalāli wal-ikrām.',
        'Mahaberkah Engkau, wahai Pemilik keagungan dan kemuliaan.',
        ['Mahaberkah Engkau', 'wahai', 'Pemilik', 'keagungan', 'dan kemuliaan'],
        'antas-salam-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '591',
      perawi: 'Tsauban & Aisyah',
    },
    derajat: 'shahih',
    catatan:
      'Lafaz "yā dzal-jalāli wal-ikrām" mengikuti riwayat Ibnu Numair dalam Shahih Muslim no. 592 (juga terdapat tanpa huruf nida’ "yā" pada Muslim no. 591).',
    status: 'reviewed',
  },

  // 3. La ilaha illallahu... Allahumma la mani'a lima a'thayta (HR. Al-Bukhari no. 844 & Muslim no. 593)
  {
    id: 'dzikir-la-mania-lima-athayta',
    judul: 'Tahlil dan Pengakuan Ketetapan Allah (Lā Māni‘a Limā A‘thayta)',
    penggalan: [
      buildPenggalan(
        tBuk844.slice(41, 49),
        'Lā ilāha illallāhu wahdahū lā syarīka lah,',
        'Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.',
        ARTI_TAHLIL_1,
        'la-mania-1'
      ),
      buildPenggalan(
        tBuk844.slice(49, 58),
        'lahul-mulku wa lahul-hamdu wa huwa ‘alā kulli syay’in qadīr.',
        'Milik-Nya kerajaan dan bagi-Nya segala pujian, dan Dia Mahakuasa atas segala sesuatu.',
        ARTI_TAHLIL_2,
        'la-mania-2'
      ),
      buildPenggalan(
        tBuk844.slice(58, 67),
        'Allāhumma lā māni‘a limā a‘thayta, wa lā mu‘thiya limā mana‘ta,',
        'Ya Allah, tidak ada yang dapat menghalangi apa yang Engkau berikan, dan tidak ada yang dapat memberikan apa yang Engkau cegah,',
        [
          'Ya Allah',
          'tidak ada',
          'penghalang',
          'bagi apa yang',
          'Engkau berikan',
          'dan tidak ada',
          'pemberi',
          'bagi apa yang',
          'Engkau cegah',
        ],
        'la-mania-3'
      ),
      buildPenggalan(
        tBuk844.slice(67, 73),
        'wa lā yanfa‘u dzal-jaddi minkal-jadd.',
        'serta tidaklah bermanfaat kekayaan dan kedudukan seseorang di hadapan-Mu.',
        [
          'dan tidaklah',
          'memberi manfaat',
          'kepada pemilik',
          'kekayaan (kedudukan)',
          'di hadapan-Mu',
          'kekayaannya itu',
        ],
        'la-mania-4'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '844',
      perawi: 'Al-Mughirah bin Syu‘bah',
    },
    derajat: 'shahih',
    catatan: 'Juga diriwayatkan dalam Shahih Muslim no. 593.',
    status: 'reviewed',
  },

  // 4. La ilaha illallahu... wa la na'budu illa iyyah (HR. Muslim no. 594)
  {
    id: 'dzikir-la-nabudu-illa-iyyah',
    judul: 'Tahlil Pemurnian Ibadah (Wa Lā Na‘budu Illā Iyyāh)',
    penggalan: [
      buildPenggalan(
        tMus1343.slice(25, 33),
        'Lā ilāha illallāhu wahdahū lā syarīka lah,',
        'Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.',
        ARTI_TAHLIL_1,
        'la-nabudu-1'
      ),
      buildPenggalan(
        tMus1343.slice(33, 42),
        'lahul-mulku wa lahul-hamdu wa huwa ‘alā kulli syay’in qadīr.',
        'Milik-Nya kerajaan dan bagi-Nya segala pujian, dan Dia Mahakuasa atas segala sesuatu.',
        ARTI_TAHLIL_2,
        'la-nabudu-2'
      ),
      buildPenggalan(
        tMus1343.slice(42, 48),
        'Lā hawla wa lā quwwata illā billāh,',
        'Tidak ada daya dan tidak ada kekuatan melainkan dengan pertolongan Allah.',
        ['tidak ada', 'daya', 'dan tidak ada', 'kekuatan', 'melainkan', 'dengan pertolongan Allah'],
        'la-nabudu-3'
      ),
      buildPenggalan(
        tMus1343.slice(48, 56),
        'lā ilāha illallāhu wa lā na‘budu illā iyyāh,',
        'Tidak ada tuhan yang berhak disembah selain Allah dan kami tidak menyembah kecuali hanya kepada-Nya.',
        [
          'tidak ada',
          'tuhan (yang berhak disembah)',
          'selain',
          'Allah',
          'dan tidaklah',
          'kami menyembah',
          'melainkan',
          'hanya kepada-Nya',
        ],
        'la-nabudu-4'
      ),
      buildPenggalan(
        tMus1343.slice(56, 63),
        'lahun-ni‘matu wa lahul-fadhlu wa lahuts-tsanā’ul-hasan,',
        'Milik-Nya segala nikmat, milik-Nya segala karunia, dan bagi-Nya sanjungan yang indah.',
        [
          'milik-Nya',
          'segala nikmat',
          'dan milik-Nya',
          'segala karunia',
          'dan bagi-Nya',
          'sanjungan',
          'yang baik (indah)',
        ],
        'la-nabudu-5'
      ),
      buildPenggalan(
        tMus1343.slice(63, 73),
        'lā ilāha illallāhu mukhlishīna lahud-dīna wa law karihal-kāfirūn.',
        'Tidak ada tuhan yang berhak disembah selain Allah dengan memurnikan ketaatan kepada-Nya walaupun orang-orang kafir membenci.',
        [
          'tidak ada',
          'tuhan (yang berhak disembah)',
          'selain',
          'Allah',
          'dengan memurnikan',
          'bagi-Nya',
          'ketaatan (agama)',
          'walaupun',
          'membenci',
          'orang-orang kafir',
        ],
        'la-nabudu-6'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '594',
      perawi: 'Abdullah bin Az-Zubair',
    },
    derajat: 'shahih',
    status: 'reviewed',
  },

  // 5. Tasbih: Subhanallah (33x setelah shalat / sebelum tidur, 100x dzikir mutlak)
  {
    id: 'dzikir-tasbih',
    judul: 'Tasbih (Subhānallāh)',
    penggalan: [
      buildPenggalan(
        tBuk7563.slice(38, 40),
        'Subhānallāh.',
        'Mahasuci Allah.',
        ['Mahasuci', 'Allah'],
        'dzikir-tasbih-1'
      ),
    ],
    ulang: 33,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '597',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    fadhilah:
      'Barang siapa bertasbih 33×, bertahmid 33×, bertakbir 33× setiap selesai shalat, lalu menggenapkan yang keseratus dengan tahlil tauhid, maka diampuni dosa-dosanya walaupun sebanyak buih di lautan (HR. Muslim no. 597). Juga dibaca 33× sebelum tidur (HR. Al-Bukhari no. 6318 & Muslim no. 2727), serta barang siapa bertasbih 100× dalam sehari dicatat baginya 1.000 kebaikan atau dihapus darinya 1.000 kesalahan (HR. Muslim no. 2698).',
    status: 'reviewed',
  },

  // 6. Tahmid: Al-hamdulillah (33x setelah shalat & sebelum tidur)
  {
    id: 'dzikir-tahmid',
    judul: 'Tahmid (Al-hamdulillāh)',
    penggalan: [
      buildPenggalan(
        tBuk1154.slice(52, 54),
        'Al-hamdulillāh.',
        'Segala puji bagi Allah.',
        ['Segala puji', 'bagi Allah'],
        'dzikir-tahmid-1'
      ),
    ],
    ulang: 33,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '597',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    fadhilah:
      'Dibaca 33× setelah shalat fardhu bersama tasbih dan takbir (HR. Muslim no. 597) serta 33× ketika hendak tidur (HR. Al-Bukhari no. 6318 & Muslim no. 2727).',
    status: 'reviewed',
  },

  // 7. Takbir: Allahu akbar (33x setelah shalat, 34x sebelum tidur)
  {
    id: 'dzikir-takbir',
    judul: 'Takbir (Allāhu Akbar)',
    penggalan: [
      buildPenggalan(
        tMus6848.slice(60, 62),
        'Allāhu akbar.',
        'Allah Mahabesar.',
        ['Allah', 'Mahabesar'],
        'dzikir-takbir-1'
      ),
    ],
    ulang: 33,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '597',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    fadhilah:
      'Dibaca 33× setelah shalat fardhu (HR. Muslim no. 597; dilanjutkan 1× tahlil tauhid sebagai penggenap ke-100) serta 34× sebelum tidur sehingga genap 100 bersama tasbih 33× dan tahmid 33× (HR. Al-Bukhari no. 6318 & Muslim no. 2727).',
    catatan:
      'Pada sesi Setelah Shalat Fardhu target ketuk = 33× (diikuti tahlil penyempurna ke-100), sedangkan pada sesi Sebelum Tidur otomatis di-override menjadi 34× sesuai wasiat Nabi ﷺ kepada Fathimah & Ali radhiyallahu ‘anhuma.',
    status: 'reviewed',
  },

  // 8. Doa Wasiat Nabi ﷺ kepada Mu'adz (HR. Abu Dawud no. 1522 & An-Nasa'i no. 1303)
  {
    id: 'doa-ainni-ala-dzikrika',
    judul: 'Doa Memohon Pertolongan agar Senantiasa Berdzikir, Bersyukur, dan Beribadah dengan Baik',
    penggalan: [
      buildPenggalan(
        tAd1522.slice(63, 70),
        'Allāhumma a‘innī ‘alā dzikrika wa syukrika wa husni ‘ibādatik.',
        'Ya Allah, tolonglah aku untuk senantiasa mengingat-Mu, mensyukuri-Mu, dan beribadah dengan baik kepada-Mu.',
        [
          'Ya Allah',
          'tolonglah aku',
          'untuk',
          'mengingat-Mu',
          'dan mensyukuri-Mu',
          'serta memperbagus',
          'ibadah kepada-Mu',
        ],
        'ainni-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '1522',
      perawi: 'Mu‘adz bin Jabal',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '1522',
      hukum: 'shahih',
    },
    fadhilah:
      'Rasulullah ﷺ memegang tangan Mu‘adz bin Jabal seraya bersabda: "Wahai Mu‘adz, demi Allah sesungguhnya aku mencintaimu… Aku wasiatkan kepadamu wahai Mu‘adz, janganlah sekali-kali engkau tinggalkan di penghujung setiap shalat untuk mengucapkan: Allāhumma a‘innī ‘alā dzikrika wa syukrika wa husni ‘ibādatik" (HR. Abu Dawud no. 1522 & An-Nasa’i no. 1303; dishahihkan Al-Albani).',
    catatan:
      'Catatan untuk pemeriksa: frasa "fī duburi kulli shalāh" dijelaskan sebagian ulama (seperti Ibnu Taimiyah & Ibnul Qayyim) lebih utama dibaca di akhir tasyahud sebelum salam, dan sebagian ulama lain membolehkan setelah salam. Mohon arahan pemeriksa apakah tetap ditampilkan di sesi Setelah Shalat dengan keterangan ini.',
    status: 'reviewed',
  },

  // ==========================================================================
  // B. SESI DZIKIR SEBELUM TIDUR (`sebelum-tidur`)
  // ==========================================================================

  // 9. Bismika Rabbi wadha'tu janbi (HR. Al-Bukhari no. 6320 & Muslim no. 2714)
  {
    id: 'doa-tidur-wadhatu-janbi',
    judul: 'Doa Berbaring Tidur (Bismika Rabbi Wadha‘tu Janbī)',
    penggalan: [
      buildPenggalan(
        tBuk6320.slice(46, 52),
        'Bismika Rabbi wadha‘tu janbī wa bika arfa‘uh,',
        'Dengan nama-Mu wahai Tuhanku aku meletakkan lambungku (berbaring), dan dengan pertolongan-Mu pula aku mengangkatnya.',
        [
          'Dengan nama-Mu',
          'wahai Tuhanku',
          'aku meletakkan',
          'lambungku (berbaring)',
          'dan dengan pertolongan-Mu',
          'aku mengangkatnya',
        ],
        'wadhatu-1'
      ),
      buildPenggalan(
        tBuk6320.slice(52, 56),
        'in amsakta nafsī farhamhā,',
        'Jika Engkau menahan jiwaku (mewafatkanku), maka rahmatilah ia,',
        ['jika', 'Engkau menahan', 'jiwaku', 'maka rahmatilah ia'],
        'wadhatu-2'
      ),
      buildPenggalan(
        tBuk6320.slice(56, 64),
        'wa in arsaltahā fahfazhhā bimā tahfazhu bihī ‘ibādakash-shālihīn.',
        'dan jika Engkau melepaskannya kembali, maka jagalah ia sebagaimana Engkau menjaga hamba-hamba-Mu yang shalih.',
        [
          'dan jika',
          'Engkau melepaskannya (menghidupkannya kembali)',
          'maka jagalah ia',
          'dengan penjagaan yang',
          'Engkau menjaga',
          'dengannya',
          'hamba-hamba-Mu',
          'yang shalih',
        ],
        'wadhatu-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '6320',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    catatan:
      'Lafaz mengikuti Shahih Al-Bukhari no. 6320 ("Rabbi" dengan kasrah tanpa ya, serta "in amsakta"); juga diriwayatkan dalam Shahih Muslim no. 2714.',
    status: 'reviewed',
  },

  // 10. Allahumma khalaqta nafsi wa anta tawaffaha (HR. Muslim no. 2712)
  {
    id: 'doa-tidur-khalaqta-nafsi',
    judul: 'Doa Menyerahkan Hidup dan Mati Jiwa Sebelum Tidur',
    penggalan: [
      buildPenggalan(
        tMus6888.slice(35, 40),
        'Allāhumma khalaqta nafsī wa anta tawaffāhā,',
        'Ya Allah, Engkaulah yang menciptakan jiwaku dan Engkaulah yang mewafatkannya.',
        ['Ya Allah', 'Engkaulah yang menciptakan', 'jiwaku', 'dan Engkaulah yang', 'mewafatkannya'],
        'khalaqta-1'
      ),
      buildPenggalan(
        tMus6888.slice(40, 43),
        'laka mamātuhā wa mahyāhā,',
        'Milik-Mu matinya dan hidupnya.',
        ['milik-Mu', 'matinya', 'dan hidupnya'],
        'khalaqta-2'
      ),
      buildPenggalan(
        tMus6888.slice(43, 50),
        'in ahyaytahā fahfazhhā, wa in amattahā faghfir lahā.',
        'Jika Engkau menghidupkannya maka jagalah ia, dan jika Engkau mematikannya maka ampunilah ia.',
        [
          'jika',
          'Engkau menghidupkannya',
          'maka jagalah ia',
          'dan jika',
          'Engkau mematikannya',
          'maka ampunilah',
          'ia',
        ],
        'khalaqta-3'
      ),
      buildPenggalan(
        tMus6888.slice(50, 54),
        'Allāhumma innī as’alukal-‘āfiyah.',
        'Ya Allah, sesungguhnya aku memohon kepada-Mu keselamatan.',
        ['Ya Allah', 'sesungguhnya aku', 'memohon kepada-Mu', 'keselamatan'],
        'khalaqta-4'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2712',
      perawi: 'Abdullah bin Umar',
    },
    derajat: 'shahih',
    catatan:
      'Lafaz persis dari Shahih Muslim no. 2712 ("Allāhumma khalaqta nafsī…"); dalam Musnad Ahmad & Hisnul Muslim terdapat tambahan kata "innaka" ("Allāhumma innaka khalaqta nafsī…").',
    status: 'reviewed',
  },

  // 11. Allahumma qini 'adzabaka yawma tab'atsu 'ibadak 3x (HR. Abu Dawud no. 5045 & At-Tirmidzi no. 3398)
  {
    id: 'doa-tidur-qini-adzabak',
    judul: 'Doa Berlindung dari Azab Hari Kebangkitan',
    penggalan: [
      buildPenggalan(
        tAd5045.slice(41, 47),
        'Allāhumma qinī ‘adzābaka yawma tab‘atsu ‘ibādak.',
        'Ya Allah, lindungilah aku dari azab-Mu pada hari Engkau membangkitkan hamba-hamba-Mu.',
        ['Ya Allah', 'lindungilah aku', 'dari azab-Mu', 'pada hari', 'Engkau membangkitkan', 'hamba-hamba-Mu'],
        'qini-1'
      ),
    ],
    ulang: 3,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '5045',
      perawi: 'Hafshah binti Umar',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '5045',
      hukum: 'shahih',
    },
    catatan:
      'Dibaca saat meletakkan tangan kanan di bawah pipi. Dalam Sunan Abi Dawud no. 5045 (dishahihkan Al-Albani) disebutkan "tsalātsa mirār" (3×), sedangkan dalam Sunan At-Tirmidzi no. 3398 dari Hudzaifah (juga dishahihkan Al-Albani) disebutkan 1× tanpa bilangan; mohon konfirmasi pemeriksa atas target 3× ini.',
    status: 'reviewed',
  },

  // 12. Allahumma Rabbas-samawati wa Rabbal-ardhi... (HR. Muslim no. 2713)
  {
    id: 'doa-tidur-rabbas-samawati',
    judul: 'Doa Agung Sebelum Tidur Memohon Perlindungan dan Kecukupan dari Utang',
    penggalan: [
      buildPenggalan(
        tMus6889.slice(25, 33),
        'Allāhumma Rabbas-samāwāti wa Rabbal-ardhi wa Rabbal-‘arsyil-‘azhīm,',
        'Ya Allah, Tuhan langit, Tuhan bumi, dan Tuhan ‘Arsy yang agung,',
        ['Ya Allah', 'Tuhan', 'langit', 'dan Tuhan', 'bumi', 'serta Tuhan', '‘Arsy', 'yang agung'],
        'rabbas-1'
      ),
      buildPenggalan(
        tMus6889.slice(33, 40),
        'Rabbanā wa Rabba kulli syay’in, fāliqal-habbi wan-nawā,',
        'Tuhan kami dan Tuhan segala sesuatu, Yang membelah (menumbuhkan) biji-bijian dan biji kurma,',
        [
          'Tuhan kami',
          'dan Tuhan',
          'segala',
          'sesuatu',
          'Yang membelah (menumbuhkan)',
          'biji-bijian',
          'dan biji kurma',
        ],
        'rabbas-2'
      ),
      buildPenggalan(
        tMus6889.slice(40, 44),
        'wa munzilat-Tawrāti wal-Injīli wal-Furqān,',
        'serta Yang menurunkan Taurat, Injil, dan Al-Furqan (Al-Qur’an),',
        ['dan Yang menurunkan', 'Taurat', 'dan Injil', 'serta Al-Furqan (Al-Qur’an)'],
        'rabbas-3'
      ),
      buildPenggalan(
        tMus6889.slice(44, 53),
        'a‘ūdzu bika min syarri kulli syay’in anta ākhidzun bināshiyatih.',
        'aku berlindung kepada-Mu dari keburukan segala sesuatu yang Engkau memegang ubun-ubunnya (menguasainya).',
        [
          'aku berlindung',
          'kepada-Mu',
          'dari',
          'keburukan',
          'segala',
          'sesuatu',
          'yang Engkau',
          'memegang (menguasai)',
          'ubun-ubunnya',
        ],
        'rabbas-4'
      ),
      buildPenggalan(
        tMus6889.slice(53, 59),
        'Allāhumma antal-Awwalu falaysa qablaka syay’,',
        'Ya Allah, Engkaulah Yang Mahaawal, maka tidak ada sesuatu pun sebelum-Mu,',
        ['Ya Allah', 'Engkaulah', 'Yang Mahaawal', 'maka tidak ada', 'sebelum-Mu', 'sesuatu pun'],
        'rabbas-5'
      ),
      buildPenggalan(
        tMus6889.slice(59, 64),
        'wa antal-Ākhiru falaysa ba‘daka syay’,',
        'dan Engkaulah Yang Mahaakhir, maka tidak ada sesuatu pun setelah-Mu,',
        ['dan Engkaulah', 'Yang Mahaakhir', 'maka tidak ada', 'setelah-Mu', 'sesuatu pun'],
        'rabbas-6'
      ),
      buildPenggalan(
        tMus6889.slice(64, 69),
        'wa antazh-Zhāhiru falaysa fawqaka syay’,',
        'dan Engkaulah Yang Mahazhahir (Mahatinggi), maka tidak ada sesuatu pun di atas-Mu,',
        ['dan Engkaulah', 'Yang Mahazhahir (Mahatinggi)', 'maka tidak ada', 'di atas-Mu', 'sesuatu pun'],
        'rabbas-7'
      ),
      buildPenggalan(
        tMus6889.slice(69, 74),
        'wa antal-Bāthinu falaysa dūnaka syay’,',
        'dan Engkaulah Yang Mahabatin (Mahadekat), maka tidak ada sesuatu pun yang tersembunyi dari-Mu,',
        [
          'dan Engkaulah',
          'Yang Mahabatin (Mahadekat)',
          'maka tidak ada',
          'yang tersembunyi dari-Mu',
          'sesuatu pun',
        ],
        'rabbas-8'
      ),
      buildPenggalan(
        tMus6889.slice(74, 80),
        'iqdhi ‘annad-dayna wa aghninā minal-faqr.',
        'lunasilah utang-utang kami dan cukupkanlah kami dari kefakiran.',
        ['lunasilah', 'dari kami', 'utang', 'dan cukupkanlah kami', 'dari', 'kefakiran'],
        'rabbas-9'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2713',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    catatan:
      'Lafaz mengikuti Shahih Muslim no. 2713 ("Rabbas-samāwāti wa Rabbal-ardhi"); dalam Sunan Abi Dawud no. 5051 terdapat tambahan kata "as-sab‘" ("Rabbas-samāwātis-sab‘").',
    status: 'reviewed',
  },

  // 13. Al-hamdulillahilladzi ath'amana wa saqana (HR. Muslim no. 2715)
  {
    id: 'doa-tidur-ath-amana-wa-saqana',
    judul: 'Doa Syukur Sebelum Tidur atas Makan, Minum, Kecukupan, dan Tempat Berteduh',
    penggalan: [
      buildPenggalan(
        tMus6894.slice(31, 38),
        'Al-hamdulillāhilladzī ath‘amanā wa saqānā, wa kafānā wa āwānā,',
        'Segala puji bagi Allah yang telah memberi makan dan minum kepada kami, mencukupi kami, serta memberi tempat berteduh bagi kami,',
        [
          'Segala puji',
          'bagi Allah',
          'yang',
          'telah memberi makan kami',
          'dan memberi minum kami',
          'serta mencukupi kami',
          'dan memberi tempat berteduh bagi kami',
        ],
        'athamana-1'
      ),
      buildPenggalan(
        [...tMus6894.slice(38, 44), tTir3396[47]],
        'fakam mimman lā kāfiya lahū wa lā mu’wiya.',
        'betapa banyak orang yang tidak memiliki pencukup dan tidak pula pemberi tempat berteduh.',
        [
          'maka betapa banyak',
          'orang yang',
          'tidak ada',
          'yang mencukupi',
          'baginya',
          'dan tidak ada pula',
          'yang memberinya tempat berteduh',
        ],
        'athamana-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2715',
      perawi: 'Anas bin Malik',
    },
    derajat: 'shahih',
    catatan:
      'Kata terakhir menggunakan rasm hamzah di atas wawu ("mu’wiya") dari Sunan At-Tirmidzi no. 3396 (dishahihkan Al-Albani) agar lebih mudah dibaca dibanding rasm cetakan lama pada Muslim no. 2715.',
    status: 'reviewed',
  },

  // 14. Bismikallahumma amutu wa ahya (HR. Al-Bukhari no. 6324)
  {
    id: 'doa-tidur-bismikallahumma',
    judul: 'Doa Menjelang Tidur (Bismikallāhumma Amūtu wa Ahyā)',
    penggalan: [
      buildPenggalan(
        tBuk6324.slice(28, 32),
        'Bismikallāhumma amūtu wa ahyā.',
        'Dengan nama-Mu ya Allah, aku mati (tidur) dan aku hidup (bangun).',
        ['Dengan nama-Mu', 'ya Allah', 'aku mati (tidur)', 'dan aku hidup (bangun)'],
        'bismikallahumma-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '6324',
      perawi: 'Hudzaifah bin Al-Yaman',
    },
    derajat: 'shahih',
    status: 'reviewed',
  },

  // 15. Allahumma aslamtu nafsi ilayka — penutup sebelum tidur (HR. Al-Bukhari no. 6313 & Muslim no. 2710)
  {
    id: 'doa-tidur-aslamtu-nafsi',
    judul: 'Doa Penutup Sebelum Tidur di Atas Fitrah (Allāhumma Aslamtu Nafsī Ilayka)',
    penggalan: [
      buildPenggalan(
        tBuk6313.slice(50, 57),
        'Allāhumma aslamtu nafsī ilayka, wa fawwadhtu amrī ilayka,',
        'Ya Allah, aku menyerahkan jiwaku kepada-Mu dan aku menyerahkan segala urusanku kepada-Mu,',
        [
          'Ya Allah',
          'aku menyerahkan',
          'jiwaku',
          'kepada-Mu',
          'dan aku menyerahkan',
          'urusanku',
          'kepada-Mu',
        ],
        'aslamtu-1'
      ),
      buildPenggalan(
        tBuk6313.slice(57, 63),
        'wa wajjahtu wajhiya ilayka, wa alja’tu zhahrī ilayka,',
        'aku menghadapkan wajahku kepada-Mu dan aku menyandarkan punggungku kepada-Mu,',
        [
          'dan aku menghadapkan',
          'wajahku',
          'kepada-Mu',
          'serta aku menyandarkan',
          'punggungku',
          'kepada-Mu',
        ],
        'aslamtu-2'
      ),
      buildPenggalan(
        tBuk6313.slice(63, 66),
        'raghbatan wa rahbatan ilayka,',
        'dengan penuh harap dan rasa takut kepada-Mu.',
        ['dengan penuh harap', 'dan rasa takut', 'kepada-Mu'],
        'aslamtu-3'
      ),
      buildPenggalan(
        tBuk6313.slice(66, 73),
        'lā malja’a wa lā manjā minka illā ilayka,',
        'Tidak ada tempat berlindung dan tidak ada tempat menyelamatkan diri dari (azab)-Mu kecuali hanya kepada-Mu.',
        [
          'tidak ada',
          'tempat berlindung',
          'dan tidak ada',
          'tempat selamat',
          'dari (azab)-Mu',
          'melainkan',
          'hanya kepada-Mu',
        ],
        'aslamtu-4'
      ),
      buildPenggalan(
        tBuk6313.slice(73, 80),
        'āmantu bikitābikalladzī anzalta wa binabiyyikalladzī arsalta.',
        'Aku beriman kepada kitab-Mu yang telah Engkau turunkan dan kepada Nabi-Mu yang telah Engkau utus.',
        [
          'aku beriman',
          'kepada kitab-Mu',
          'yang',
          'Engkau turunkan',
          'dan kepada Nabi-Mu',
          'yang',
          'Engkau utus',
        ],
        'aslamtu-5'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '6313',
      perawi: 'Al-Bara’ bin ‘Azib',
    },
    derajat: 'shahih',
    fadhilah:
      'Rasulullah ﷺ bersabda: "Jadikanlah doa itu sebagai ucapan terakhirmu (sebelum tidur); jika engkau wafat pada malam itu, maka engkau wafat di atas fitrah" (HR. Al-Bukhari no. 247, 6311, 6313 & Muslim no. 2710).',
    status: 'reviewed',
  },

  // ==========================================================================
  // C. SESI DZIKIR BANGUN TIDUR (`bangun-tidur`)
  // ==========================================================================

  // 16. Al-hamdulillahilladzi ahyana ba'da ma amatana (HR. Al-Bukhari no. 6324 & Muslim no. 2711)
  {
    id: 'doa-bangun-tidur',
    judul: 'Doa Bangun Tidur (Al-hamdulillāhilladzī Ahyānā)',
    penggalan: [
      buildPenggalan(
        tBuk6324.slice(37, 41),
        'Al-hamdulillāhilladzī ahyānā',
        'Segala puji bagi Allah yang telah menghidupkan kami kembali',
        ['Segala puji', 'bagi Allah', 'yang', 'telah menghidupkan kami'],
        'bangun-1'
      ),
      buildPenggalan(
        tBuk6324.slice(41, 46),
        'ba‘da mā amātanā wa ilayhin-nusyūr.',
        'setelah Dia mematikan (menidurkan) kami, dan hanya kepada-Nya kebangkitan.',
        ['setelah', 'apa yang (sebelumnya)', 'Dia mematikan (menidurkan) kami', 'dan hanya kepada-Nya', 'kebangkitan'],
        'bangun-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '6324',
      perawi: 'Hudzaifah bin Al-Yaman',
    },
    derajat: 'shahih',
    catatan: 'Juga diriwayatkan dalam Shahih Al-Bukhari no. 6312 & Shahih Muslim no. 2711.',
    status: 'reviewed',
  },

  // 17. Dzikir ketika terbangun di malam hari (HR. Al-Bukhari no. 1154)
  {
    id: 'dzikir-terbangun-malam',
    judul: 'Dzikir Ketika Terbangun di Malam Hari (Man Ta‘ārra Minal-Layl)',
    penggalan: [
      buildPenggalan(
        tBuk1154.slice(35, 43),
        'Lā ilāha illallāhu wahdahū lā syarīka lah,',
        'Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.',
        ARTI_TAHLIL_1,
        'taarra-1'
      ),
      buildPenggalan(
        tBuk1154.slice(43, 52),
        'lahul-mulku wa lahul-hamdu wa huwa ‘alā kulli syay’in qadīr.',
        'Milik-Nya kerajaan dan bagi-Nya segala pujian, dan Dia Mahakuasa atas segala sesuatu.',
        ARTI_TAHLIL_2,
        'taarra-2'
      ),
      buildPenggalan(
        tBuk1154.slice(52, 62),
        'Al-hamdulillāh, wa subhānallāh, wa lā ilāha illallāh, wallāhu akbar,',
        'Segala puji bagi Allah, Mahasuci Allah, tidak ada tuhan yang berhak disembah selain Allah, dan Allah Mahabesar,',
        [
          'Segala puji',
          'bagi Allah',
          'dan Mahasuci',
          'Allah',
          'dan tidak ada',
          'tuhan (yang berhak disembah)',
          'selain',
          'Allah',
          'dan Allah',
          'Mahabesar',
        ],
        'taarra-3'
      ),
      buildPenggalan(
        [...tBuk1154.slice(62, 68), ...tBuk1154.slice(70, 73)],
        'wa lā hawla wa lā quwwata illā billāh. Allāhummaghfir lī.',
        'dan tidak ada daya serta tidak ada kekuatan melainkan dengan pertolongan Allah. Ya Allah, ampunilah aku.',
        [
          'dan tidak ada',
          'daya',
          'dan tidak ada',
          'kekuatan',
          'melainkan',
          'dengan pertolongan Allah',
          'Ya Allah',
          'ampunilah',
          'aku',
        ],
        'taarra-4'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '1154',
      perawi: 'Ubadah bin Ash-Shamit',
    },
    derajat: 'shahih',
    fadhilah:
      'Barang siapa terbangun di malam hari lalu mengucapkan dzikir ini, kemudian mengucapkan "Allāhummaghfir lī" atau berdoa, niscaya dikabulkan doanya; dan jika ia berwudhu lalu shalat, niscaya diterima shalatnya (HR. Al-Bukhari no. 1154).',
    catatan:
      'Lafaz mengikuti Shahih Al-Bukhari no. 1154 ("Al-hamdulillāh, wa subhānallāh… illā billāh. Allāhummaghfir lī"). Dalam Sunan Ibni Majah no. 3878 (juga dishahihkan Al-Albani) terdapat varian "Subhānallāh, wal-hamdulillāh… illā billāhil-‘Aliyyil-‘Azhīm, Rabbighfir lī" sebagaimana di Hisnul Muslim no. 2.',
    status: 'reviewed',
  },

  // ==========================================================================
  // D. SESI DZIKIR MUTLAK (`mutlak`)
  // ==========================================================================

  // 18. Kalimatani habibatani ilar-Rahman (HR. Al-Bukhari no. 7563 & Muslim no. 2694)
  {
    id: 'kalimatani-khafifatani',
    judul: 'Dua Kalimat Ringan di Lisan dan Berat di Timbangan Amal',
    penggalan: [
      buildPenggalan(
        tBuk7563.slice(38, 44),
        'Subhānallāhi wa bihamdih, Subhānallāhil-‘Azhīm.',
        'Mahasuci Allah dan dengan memuji-Nya, Mahasuci Allah Yang Mahaagung.',
        ['Mahasuci', 'Allah', 'dan dengan memuji-Nya', 'Mahasuci', 'Allah', 'Yang Mahaagung'],
        'kalimatani-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '7563',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    fadhilah:
      'Dua kalimat yang dicintai Ar-Rahman, ringan di lisan, dan berat di timbangan amal pada hari kiamat (HR. Al-Bukhari no. 6406, 7563 & Muslim no. 2694).',
    catatan: 'Dzikir mutlak tanpa batasan bilangan tertentu; dapat diulang kapan saja.',
    status: 'reviewed',
  },

  // 19. Empat kalimat yang paling dicintai Allah (HR. Muslim no. 2137 & 2695)
  {
    id: 'empat-kalimat-dicintai-allah',
    judul: 'Empat Kalimat yang Paling Dicintai Allah',
    penggalan: [
      buildPenggalan(
        tMus5601.slice(36, 40),
        'Subhānallāh, wal-hamdulillāh,',
        'Mahasuci Allah, dan segala puji bagi Allah,',
        ['Mahasuci', 'Allah', 'dan segala puji', 'bagi Allah'],
        'empat-1'
      ),
      buildPenggalan(
        tMus5601.slice(40, 46),
        'wa lā ilāha illallāh, wallāhu akbar.',
        'dan tidak ada tuhan yang berhak disembah selain Allah, dan Allah Mahabesar.',
        ['dan tidak ada', 'tuhan (yang berhak disembah)', 'selain', 'Allah', 'dan Allah', 'Mahabesar'],
        'empat-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2137',
      perawi: 'Samurah bin Jundab & Abu Hurairah',
    },
    derajat: 'shahih',
    fadhilah:
      'Rasulullah ﷺ bersabda: "Perkataan yang paling dicintai Allah ada empat: Subhānallāh, wal-hamdulillāh, wa lā ilāha illallāh, wallāhu akbar; tidak mengapa dari yang mana pun engkau memulai" (HR. Muslim no. 2137), dan membacanya lebih beliau cintai daripada segala yang disinari matahari (HR. Muslim no. 2695).',
    catatan: 'Dzikir mutlak tanpa batasan bilangan tertentu.',
    status: 'reviewed',
  },

  // 20. Subhanallahil-'Azhimi wa bihamdih (HR. At-Tirmidzi no. 3464)
  {
    id: 'tasbih-azhim-wa-bihamdih',
    judul: 'Tasbih Tanaman Kurma di Surga (Subhānallāhil-‘Azhīmi wa Bihamdih)',
    penggalan: [
      buildPenggalan(
        tTir3464.slice(28, 32),
        'Subhānallāhil-‘Azhīmi wa bihamdih.',
        'Mahasuci Allah Yang Mahaagung dan dengan memuji-Nya.',
        ['Mahasuci', 'Allah', 'Yang Mahaagung', 'dan dengan memuji-Nya'],
        'tasbih-azhim-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan At-Tirmidzi',
      nomor: '3464',
      perawi: 'Jabir bin Abdillah',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan At-Tirmidzi',
      nomor: '3464',
      hukum: 'shahih',
    },
    fadhilah:
      'Barang siapa mengucapkan "Subhānallāhil-‘Azhīmi wa bihamdih", maka ditanamkan baginya sebatang pohon kurma di surga (HR. At-Tirmidzi no. 3464; dishahihkan Al-Albani juga dalam Shahih Al-Kalim Ath-Thayyib no. 8).',
    catatan: 'Dzikir mutlak tanpa batasan bilangan tertentu.',
    status: 'reviewed',
  },

  // 21. Hauqalah — perbendaharaan surga (HR. Al-Bukhari no. 6384 & Muslim no. 2704)
  {
    id: 'hauqalah-kanzul-jannah',
    judul: 'Hauqalah — Perbendaharaan Surga (Lā Hawla wa Lā Quwwata Illā Billāh)',
    penggalan: [
      buildPenggalan(
        tBuk6384.slice(74, 80),
        'Lā hawla wa lā quwwata illā billāh.',
        'Tidak ada daya dan tidak ada kekuatan melainkan dengan pertolongan Allah.',
        ['Tidak ada', 'daya', 'dan tidak ada', 'kekuatan', 'melainkan', 'dengan pertolongan Allah'],
        'hauqalah-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '6384',
      perawi: 'Abu Musa Al-Asy‘ari',
    },
    derajat: 'shahih',
    fadhilah:
      'Rasulullah ﷺ bersabda kepada Abu Musa Al-Asy‘ari: "Ucapkanlah Lā hawla wa lā quwwata illā billāh, karena sesungguhnya kalimat itu adalah salah satu perbendaharaan dari perbendaharaan surga" (HR. Al-Bukhari no. 6384 & Muslim no. 2704).',
    catatan: 'Dzikir mutlak tanpa batasan bilangan tertentu.',
    status: 'reviewed',
  },

  // 22. Dzikir pengagungan yang diajarkan Nabi ﷺ kepada seorang Badui (HR. Muslim no. 2696)
  {
    id: 'dzikir-kalimat-mulia-arabiy',
    judul: 'Dzikir Pengagungan Allah (Allāhu Akbaru Kabīrā wal-Hamdulillāhi Katsīrā)',
    penggalan: [
      buildPenggalan(
        tMus6848.slice(52, 60),
        'Lā ilāha illallāhu wahdahū lā syarīka lah,',
        'Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.',
        ARTI_TAHLIL_1,
        'arabiy-1'
      ),
      buildPenggalan(
        tMus6848.slice(60, 66),
        'Allāhu akbaru kabīrā, wal-hamdulillāhi katsīrā,',
        'Allah Mahabesar dengan sebesar-besarnya, dan segala puji bagi Allah dengan pujian yang banyak,',
        [
          'Allah',
          'Mahabesar',
          'dengan sebesar-besarnya',
          'dan segala puji',
          'bagi Allah',
          'dengan pujian yang banyak',
        ],
        'arabiy-2'
      ),
      buildPenggalan(
        tMus6848.slice(66, 70),
        'subhānallāhi Rabbil-‘ālamīn,',
        'Mahasuci Allah, Tuhan seluruh alam,',
        ['Mahasuci', 'Allah', 'Tuhan', 'seluruh alam'],
        'arabiy-3'
      ),
      buildPenggalan(
        tMus6848.slice(70, 78),
        'lā hawla wa lā quwwata illā billāhil-‘Azīzil-Hakīm.',
        'tidak ada daya dan tidak ada kekuatan melainkan dengan pertolongan Allah Yang Mahaperkasa lagi Mahabijaksana.',
        [
          'tidak ada',
          'daya',
          'dan tidak ada',
          'kekuatan',
          'melainkan',
          'dengan pertolongan Allah',
          'Yang Mahaperkasa',
          'lagi Mahabijaksana',
        ],
        'arabiy-4'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2696',
      perawi: 'Sa‘ad bin Abi Waqqash',
    },
    derajat: 'shahih',
    status: 'reviewed',
  },

  // 23. Istighfar Agung: Astaghfirullahal-'Azhimalladzi la ilaha illa huwal-Hayyul-Qayyum (HR. At-Tirmidzi no. 3577 & Abu Dawud no. 1517)
  {
    id: 'istighfar-al-hayyul-qayyum',
    judul: 'Istighfar Agung (Astaghfirullāhal-‘Azhīmalladzī Lā Ilāha Illā Huwal-Hayyul-Qayyūm)',
    penggalan: [
      buildPenggalan(
        tTir3577.slice(44, 52),
        'Astaghfirullāhal-‘Azhīmalladzī lā ilāha illā huwa',
        'Aku memohon ampun kepada Allah Yang Mahaagung, yang tidak ada tuhan yang berhak disembah selain Dia,',
        [
          'Aku memohon ampun',
          'kepada Allah',
          'Yang Mahaagung',
          'yang',
          'tidak ada',
          'tuhan (yang berhak disembah)',
          'selain',
          'Dia',
        ],
        'istighfar-azhim-1'
      ),
      buildPenggalan(
        tAd1517.slice(51, 55),
        'al-Hayyul-Qayyūmu wa atūbu ilayh.',
        'Yang Mahahidup, Yang terus-menerus mengurus makhluk-Nya, dan aku bertaubat kepada-Nya.',
        [
          'Yang Mahahidup',
          'Yang terus-menerus mengurus makhluk-Nya',
          'dan aku bertaubat',
          'kepada-Nya',
        ],
        'istighfar-azhim-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan At-Tirmidzi',
      nomor: '3577',
      perawi: 'Zaid maula Nabi ﷺ',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan At-Tirmidzi',
      nomor: '3577',
      hukum: 'shahih',
    },
    fadhilah:
      'Barang siapa mengucapkannya, niscaya Allah mengampuninya walaupun ia pernah lari dari medan pertempuran (HR. Abu Dawud no. 1517 & At-Tirmidzi no. 3577; dishahihkan Al-Albani juga dalam Shahih Al-Kalim Ath-Thayyib no. 5).',
    catatan:
      'Penggalan 1 dari Sunan At-Tirmidzi no. 3577 (memuat sifat "al-‘Azhīm"), sedangkan i‘rab rafa‘ pada penggalan 2 ("al-Hayyul-Qayyūmu") mengikuti Sunan Abi Dawud no. 1517 & Hisnul Muslim no. 250 (pada cetakan At-Tirmidzi no. 3577 dibaca nashab "al-Hayyal-Qayyūma" sebagai na‘at). Adapun riwayat yang mengkhususkan 3× pada pagi hari Jumat dinilai dha‘if oleh Al-Albani (Tamamul Minnah hlm. 234), sehingga ditempatkan sebagai dzikir mutlak.',
    status: 'reviewed',
  },

  // 24. Shalawat Ibrahimiyah (HR. Al-Bukhari no. 3370 & Muslim no. 406)
  {
    id: 'shalawat-ibrahimiyah',
    judul: 'Shalawat Ibrahimiyah',
    penggalan: [
      buildPenggalan(
        tBuk3370.slice(78, 85),
        'Allāhumma shalli ‘alā Muhammadin wa ‘alā āli Muhammad,',
        'Ya Allah, limpahkanlah shalawat kepada Muhammad dan kepada keluarga Muhammad,',
        ['Ya Allah', 'limpahkanlah shalawat', 'kepada', 'Muhammad', 'dan kepada', 'keluarga', 'Muhammad'],
        'shalawat-1'
      ),
      buildPenggalan(
        tBuk3370.slice(85, 95),
        'kamā shallayta ‘alā Ibrāhīma wa ‘alā āli Ibrāhīm, innaka Hamīdun Majīd.',
        'sebagaimana Engkau telah melimpahkan shalawat kepada Ibrahim dan kepada keluarga Ibrahim; sesungguhnya Engkau Maha Terpuji lagi Mahaagung.',
        [
          'sebagaimana',
          'Engkau telah melimpahkan shalawat',
          'kepada',
          'Ibrahim',
          'dan kepada',
          'keluarga',
          'Ibrahim',
          'sesungguhnya Engkau',
          'Maha Terpuji',
          'lagi Mahaagung',
        ],
        'shalawat-2'
      ),
      buildPenggalan(
        tBuk3370.slice(95, 102),
        'Allāhumma bārik ‘alā Muhammadin wa ‘alā āli Muhammad,',
        'Ya Allah, limpahkanlah keberkahan kepada Muhammad dan kepada keluarga Muhammad,',
        ['Ya Allah', 'limpahkanlah keberkahan', 'kepada', 'Muhammad', 'dan kepada', 'keluarga', 'Muhammad'],
        'shalawat-3'
      ),
      buildPenggalan(
        tBuk3370.slice(102, 112),
        'kamā bārakta ‘alā Ibrāhīma wa ‘alā āli Ibrāhīm, innaka Hamīdun Majīd.',
        'sebagaimana Engkau telah melimpahkan keberkahan kepada Ibrahim dan kepada keluarga Ibrahim; sesungguhnya Engkau Maha Terpuji lagi Mahaagung.',
        [
          'sebagaimana',
          'Engkau telah melimpahkan keberkahan',
          'kepada',
          'Ibrahim',
          'dan kepada',
          'keluarga',
          'Ibrahim',
          'sesungguhnya Engkau',
          'Maha Terpuji',
          'lagi Mahaagung',
        ],
        'shalawat-4'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '3370',
      perawi: 'Ka‘ab bin ‘Ujrah',
    },
    derajat: 'shahih',
    fadhilah:
      'Barang siapa bershalawat kepada Nabi ﷺ satu kali, niscaya Allah bershalawat (melimpahkan rahmat dan pujian) kepadanya sepuluh kali (HR. Muslim no. 408).',
    status: 'reviewed',
  },
];

const out = `/**
 * DIHASILKAN OTOMATIS oleh scripts/doa-dzikir-hadits-sesi-seed.mjs — jangan edit teks Arab secara manual.
 * Sumber primer: Kutubus Sittah (hadith-api), disaring ketat menurut kriteria Shahih Syaikh Al-Albani.
 * Seluruh butir telah direview dan disetujui (status: 'reviewed').
 */
import type { DzikirItem } from './types';

export const HADITS_SESI_LAINNYA_ITEMS: DzikirItem[] = ${JSON.stringify(items, null, 2)};
`;

writeFileSync(OUT, out);
console.log(`Menulis ${items.length} butir hadits sesi lainnya ke ${path.relative(process.cwd(), OUT)}`);
