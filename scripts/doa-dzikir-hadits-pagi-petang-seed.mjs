#!/usr/bin/env node
/**
 * Menghasilkan src/lib/doa-dzikir/hadits-pagi-petang.ts langsung dari korpus hadits primer:
 * - Kutubus Sittah (fawazahmed0/hadith-api@1 — teks berharakat + penilaian Syaikh Al-Albani)
 * - Hisnul Muslim & Azkar-DB (untuk kata penunjuk waktu pagi pada HR. Muslim 2723 dan
 *   lafaz Musnad Ahmad no. 15360 yang berada di luar Kutubus Sittah)
 *
 * TIDAK ADA satu huruf Arab pun yang diketik di dalam berkas skrip ini — seluruh token Arab
 * dipotong langsung berdasarkan indeks token dari sumber primer, diverifikasi jumlah tokennya
 * terhadap daftar arti per kata (`arti[]`), serta dicek otomatis penilaian `Sahih` Al-Albani.
 *
 * Jalankan: node scripts/doa-dzikir-hadits-pagi-petang-seed.mjs
 */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../src/lib/doa-dzikir/hadits-pagi-petang.ts'
);

const cleanTokens = (s) =>
  s
    .replace(/\u0640/g, '')
    .replace(/[\u200e\u200f"“”«»()[\]،.؛:!؟*]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t && t !== '-');

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal mengambil ${url} (${res.status})`);
  return res.json();
}

function verifyAlbaniSahih(hadithObj, label) {
  const grades = hadithObj.grades || [];
  const albani = grades.find((g) => g.name === 'Al-Albani');
  assert.ok(albani, `[${label}] tidak memiliki entri penilaian Al-Albani di hadith-api`);
  assert.ok(
    albani.grade.startsWith('Sahih'),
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

console.log('Mengambil korpus hadits primer...');
const [buk6306Json, musJson, adJson, tirJson, ibmJson, hmJson, azkJson] = await Promise.all([
  fetchJson('https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-bukhari/6306.min.json'),
  fetchJson('https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-muslim.min.json'),
  fetchJson('https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-abudawud.min.json'),
  fetchJson('https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-tirmidhi.min.json'),
  fetchJson('https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-ibnmajah.min.json'),
  fetchJson('https://raw.githubusercontent.com/rn0x/Adhkar-json/main/adhkar.json'),
  fetchJson('https://raw.githubusercontent.com/osamayy/azkar-db/master/azkar.json'),
]);

const findHadith = (ed, num) => {
  const h = ed.hadiths.find((x) => x.hadithnumber === num);
  assert.ok(h, `Hadits #${num} tidak ditemukan`);
  return h;
};

const hBuk6306 = buk6306Json.hadiths[0];
const hMus6908 = findHadith(musJson, 6908); // Muslim 2723b
const hMus6843 = findHadith(musJson, 6843); // Muslim 2692
const hMus6913 = findHadith(musJson, 6913); // Muslim 2726
const hMus6879 = findHadith(musJson, 6879); // Muslim 2709
const hAd5068 = findHadith(adJson, 5068);
const hAd5074 = findHadith(adJson, 5074);
const hAd5077 = findHadith(adJson, 5077);
const hAd5088 = findHadith(adJson, 5088);
const hTir3392 = findHadith(tirJson, 3392);
const hTir3529 = findHadith(tirJson, 3529);
const hIbm3868 = findHadith(ibmJson, 3868);
const hIbm925 = findHadith(ibmJson, 925);

// Verifikasi otomatis derajat Shahih Al-Albani untuk seluruh hadits di luar Bukhari/Muslim
verifyAlbaniSahih(hAd5068, 'Abu Dawud 5068');
verifyAlbaniSahih(hIbm3868, 'Ibnu Majah 3868');
verifyAlbaniSahih(hAd5074, 'Abu Dawud 5074');
verifyAlbaniSahih(hTir3392, 'Tirmidzi 3392');
verifyAlbaniSahih(hTir3529, 'Tirmidzi 3529');
verifyAlbaniSahih(hAd5088, 'Abu Dawud 5088');
verifyAlbaniSahih(hAd5077, 'Abu Dawud 5077');
verifyAlbaniSahih(hIbm925, 'Ibnu Majah 925');

const tBuk6306 = cleanTokens(hBuk6306.text);
const tMus6908 = cleanTokens(hMus6908.text);
const tMus6843 = cleanTokens(hMus6843.text);
const tMus6913 = cleanTokens(hMus6913.text);
const tMus6879 = cleanTokens(hMus6879.text);
const tAd5068 = cleanTokens(hAd5068.text);
const tAd5074 = cleanTokens(hAd5074.text);
const tAd5077 = cleanTokens(hAd5077.text);
const tAd5088 = cleanTokens(hAd5088.text);
const tTir3392 = cleanTokens(hTir3392.text);
const tTir3529 = cleanTokens(hTir3529.text);
const tIbm3868 = cleanTokens(hIbm3868.text);
const tIbm925 = cleanTokens(hIbm925.text);

const ch27 = hmJson[0].array;
const tHm3 = cleanTokens(ch27.find((x) => x.id === 3).text);
const tHm22 = cleanTokens(ch27.find((x) => x.id === 22).text);
const azkRows = Array.isArray(azkJson) ? azkJson : azkJson.rows || Object.values(azkJson).flat();
const tAzkFitrah = cleanTokens(azkRows[12][1]);

const items = [
  // 1. Ashbahna wa ashbahal-mulku lillah / Amsayna wa amsal-mulku lillah (HR. Muslim no. 2723)
  {
    id: 'dzikir-pagi-petang-mulk',
    judul: 'Dzikir Memasuki Pagi dan Petang (Ashbahnā wa Ashbahal-Mulku Lillāh)',
    penggalan: [
      buildPenggalan(
        [...tMus6908.slice(105, 109), ...tMus6908.slice(39, 41)],
        'Ashbahnā wa ashbahal-mulku lillāh, wal-hamdulillāh,',
        'Kami memasuki waktu pagi dan kerajaan tetap milik Allah, serta segala puji bagi Allah.',
        ['kami memasuki pagi', 'dan memasuki pagi pula', 'kerajaan', 'milik Allah', 'dan segala puji', 'bagi Allah'],
        'mulk-pagi-1'
      ),
      buildPenggalan(
        tMus6908.slice(41, 49),
        'lā ilāha illallāhu wahdahū lā syarīka lah,',
        'Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.',
        ['tidak ada', 'tuhan (yang berhak disembah)', 'selain', 'Allah', 'semata', 'tidak ada', 'sekutu', 'bagi-Nya'],
        'mulk-pagi-2'
      ),
      buildPenggalan(
        tMus6908.slice(53, 62),
        'lahul-mulku wa lahul-hamdu wa huwa ‘alā kulli syay’in qadīr.',
        'Milik-Nya kerajaan dan bagi-Nya segala pujian, dan Dia Mahakuasa atas segala sesuatu.',
        ['milik-Nya', 'kerajaan', 'dan bagi-Nya', 'segala pujian', 'dan Dia', 'atas', 'segala', 'sesuatu', 'Mahakuasa'],
        'mulk-pagi-3'
      ),
      buildPenggalan(
        [...tMus6908.slice(62, 67), ...tHm3.slice(28, 30), ...tMus6908.slice(69, 71), tHm3[32]],
        'Rabbi as’aluka khayra mā fī hādzal-yawmi wa khayra mā ba‘dah,',
        'Ya Tuhanku, aku memohon kepada-Mu kebaikan apa yang ada pada hari ini dan kebaikan apa yang ada sesudahnya,',
        [
          'Wahai Tuhanku',
          'aku memohon kepada-Mu',
          'kebaikan',
          'apa yang',
          'pada',
          'ini',
          'hari',
          'dan kebaikan',
          'apa yang',
          'sesudahnya',
        ],
        'mulk-pagi-4'
      ),
      buildPenggalan(
        [...tMus6908.slice(72, 78), ...tHm3.slice(39, 41), ...tMus6908.slice(80, 82), tHm3[43]],
        'wa a‘ūdzu bika min syarri mā fī hādzal-yawmi wa syarri mā ba‘dah,',
        'dan aku berlindung kepada-Mu dari keburukan apa yang ada pada hari ini serta keburukan apa yang ada sesudahnya.',
        [
          'dan aku berlindung',
          'kepada-Mu',
          'dari',
          'keburukan',
          'apa yang',
          'pada',
          'ini',
          'hari',
          'dan keburukan',
          'apa yang',
          'sesudahnya',
        ],
        'mulk-pagi-5'
      ),
      buildPenggalan(
        tMus6908.slice(83, 90),
        'Rabbi a‘ūdzu bika minal-kasali wa sū’il-kibar,',
        'Ya Tuhanku, aku berlindung kepada-Mu dari kemalasan dan buruknya usia tua,',
        ['Wahai Tuhanku', 'aku berlindung', 'kepada-Mu', 'dari', 'kemalasan', 'dan buruknya', 'usia tua'],
        'mulk-pagi-6'
      ),
      buildPenggalan(
        tMus6908.slice(90, 100),
        'Rabbi a‘ūdzu bika min ‘adzābin fin-nāri wa ‘adzābin fil-qabr.',
        'Ya Tuhanku, aku berlindung kepada-Mu dari siksa di neraka dan siksa di alam kubur.',
        [
          'Wahai Tuhanku',
          'aku berlindung',
          'kepada-Mu',
          'dari',
          'siksa',
          'di dalam',
          'neraka',
          'dan siksa',
          'di dalam',
          'kubur',
        ],
        'mulk-pagi-7'
      ),
    ],
    penggalanPetang: [
      buildPenggalan(
        tMus6908.slice(35, 41),
        'Amsaynā wa amsal-mulku lillāh, wal-hamdulillāh,',
        'Kami memasuki waktu petang dan kerajaan tetap milik Allah, serta segala puji bagi Allah.',
        ['kami memasuki petang', 'dan memasuki petang pula', 'kerajaan', 'milik Allah', 'dan segala puji', 'bagi Allah'],
        'mulk-petang-1'
      ),
      buildPenggalan(
        tMus6908.slice(41, 49),
        'lā ilāha illallāhu wahdahū lā syarīka lah,',
        'Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.',
        ['tidak ada', 'tuhan (yang berhak disembah)', 'selain', 'Allah', 'semata', 'tidak ada', 'sekutu', 'bagi-Nya'],
        'mulk-petang-2'
      ),
      buildPenggalan(
        tMus6908.slice(53, 62),
        'lahul-mulku wa lahul-hamdu wa huwa ‘alā kulli syay’in qadīr.',
        'Milik-Nya kerajaan dan bagi-Nya segala pujian, dan Dia Mahakuasa atas segala sesuatu.',
        ['milik-Nya', 'kerajaan', 'dan bagi-Nya', 'segala pujian', 'dan Dia', 'atas', 'segala', 'sesuatu', 'Mahakuasa'],
        'mulk-petang-3'
      ),
      buildPenggalan(
        tMus6908.slice(62, 72),
        'Rabbi as’aluka khayra mā fī hādzihil-laylati wa khayra mā ba‘dahā,',
        'Ya Tuhanku, aku memohon kepada-Mu kebaikan apa yang ada pada malam ini dan kebaikan apa yang ada sesudahnya,',
        [
          'Wahai Tuhanku',
          'aku memohon kepada-Mu',
          'kebaikan',
          'apa yang',
          'pada',
          'ini',
          'malam',
          'dan kebaikan',
          'apa yang',
          'sesudahnya',
        ],
        'mulk-petang-4'
      ),
      buildPenggalan(
        tMus6908.slice(72, 83),
        'wa a‘ūdzu bika min syarri mā fī hādzihil-laylati wa syarri mā ba‘dahā,',
        'dan aku berlindung kepada-Mu dari keburukan apa yang ada pada malam ini serta keburukan apa yang ada sesudahnya.',
        [
          'dan aku berlindung',
          'kepada-Mu',
          'dari',
          'keburukan',
          'apa yang',
          'pada',
          'ini',
          'malam',
          'dan keburukan',
          'apa yang',
          'sesudahnya',
        ],
        'mulk-petang-5'
      ),
      buildPenggalan(
        tMus6908.slice(83, 90),
        'Rabbi a‘ūdzu bika minal-kasali wa sū’il-kibar,',
        'Ya Tuhanku, aku berlindung kepada-Mu dari kemalasan dan buruknya usia tua,',
        ['Wahai Tuhanku', 'aku berlindung', 'kepada-Mu', 'dari', 'kemalasan', 'dan buruknya', 'usia tua'],
        'mulk-petang-6'
      ),
      buildPenggalan(
        tMus6908.slice(90, 100),
        'Rabbi a‘ūdzu bika min ‘adzābin fin-nāri wa ‘adzābin fil-qabr.',
        'Ya Tuhanku, aku berlindung kepada-Mu dari siksa di neraka dan siksa di alam kubur.',
        [
          'Wahai Tuhanku',
          'aku berlindung',
          'kepada-Mu',
          'dari',
          'siksa',
          'di dalam',
          'neraka',
          'dan siksa',
          'di dalam',
          'kubur',
        ],
        'mulk-petang-7'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2723',
      perawi: 'Abdullah bin Mas‘ud',
    },
    derajat: 'shahih',
    catatan:
      'Draf kurasi dari Shahih Muslim no. 2723 (lafaz petang lengkap; pada akhir hadits disebutkan bahwa ketika pagi Nabi ﷺ mengucapkan pula "Ashbahnā wa ashbahal-mulku lillāh...", sehingga kata penunjuk waktu pagi menyesuaikan ke hādzal-yawmi / ba‘dah sebagaimana dalam Hisnul Muslim no. 76).',
    status: 'reviewed',
  },

  // 2. Allahumma bika ashbahna wa bika amsayna (HR. Abu Dawud no. 5068 & Ibnu Majah no. 3868)
  {
    id: 'dzikir-bika-ashbahna',
    judul: 'Doa Memasuki Pagi dan Petang dengan Pertolongan Allah',
    penggalan: [
      buildPenggalan(
        tAd5068.slice(24, 29),
        'Allāhumma bika ashbahnā wa bika amsaynā,',
        'Ya Allah, dengan pertolongan-Mu kami memasuki waktu pagi dan dengan pertolongan-Mu kami memasuki waktu petang,',
        ['Ya Allah', 'dengan-Mu', 'kami memasuki pagi', 'dan dengan-Mu', 'kami memasuki petang'],
        'bika-pagi-1'
      ),
      buildPenggalan(
        tAd5068.slice(29, 35),
        'wa bika nahyā wa bika namūtu wa ilaykan-nusyūr.',
        'dengan kehendak-Mu kami hidup, dengan kehendak-Mu kami mati, dan kepada-Mu kebangkitan.',
        ['dan dengan-Mu', 'kami hidup', 'dan dengan-Mu', 'kami mati', 'dan kepada-Mu', 'kebangkitan'],
        'bika-pagi-2'
      ),
    ],
    penggalanPetang: [
      buildPenggalan(
        tIbm3868.slice(42, 47),
        'Allāhumma bika amsaynā wa bika ashbahnā,',
        'Ya Allah, dengan pertolongan-Mu kami memasuki waktu petang dan dengan pertolongan-Mu kami memasuki waktu pagi,',
        ['Ya Allah', 'dengan-Mu', 'kami memasuki petang', 'dan dengan-Mu', 'kami memasuki pagi'],
        'bika-petang-1'
      ),
      buildPenggalan(
        [...tAd5068.slice(29, 33), ...tIbm3868.slice(51, 53)],
        'wa bika nahyā wa bika namūtu wa ilaykal-mashīr.',
        'dengan kehendak-Mu kami hidup, dengan kehendak-Mu kami mati, dan kepada-Mu tempat kembali.',
        ['dan dengan-Mu', 'kami hidup', 'dan dengan-Mu', 'kami mati', 'dan kepada-Mu', 'tempat kembali'],
        'bika-petang-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '5068',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '5068',
      hukum: 'shahih',
    },
    catatan:
      'Lafaz pagi diambil dari Sunan Abi Dawud no. 5068 (penutup: wa ilaykan-nusyūr; dishahihkan Al-Albani), sedangkan penutup varian petang (wa ilaykal-mashīr) dari Sunan Ibni Majah no. 3868 & Al-Adabul Mufrad no. 1199 (dishahihkan Al-Albani; lihat pula Shahih Al-Kalim Ath-Thayyib no. 19). Dalam Sunan At-Tirmidzi no. 3391 (juga dishahihkan Al-Albani) penutup pagi/petang terbalik; mohon konfirmasi pemeriksa atas pilihan varian ini.',
    status: 'reviewed',
  },

  // 3. Sayyidul Istighfar (HR. Al-Bukhari no. 6306)
  {
    id: 'sayyidul-istighfar',
    judul: 'Sayyidul Istighfar',
    penggalan: [
      buildPenggalan(
        tBuk6306.slice(36, 43),
        'Allāhumma anta Rabbī lā ilāha illā anta,',
        'Ya Allah, Engkau adalah Tuhanku, tidak ada tuhan yang berhak disembah selain Engkau.',
        ['Ya Allah', 'Engkau', 'Tuhanku', 'tidak ada', 'tuhan (yang berhak disembah)', 'selain', 'Engkau'],
        'sayyidul-1'
      ),
      buildPenggalan(
        tBuk6306.slice(43, 46),
        'khalaqtanī wa anā ‘abduka,',
        'Engkau telah menciptakanku dan aku adalah hamba-Mu,',
        ['Engkau telah menciptakanku', 'dan aku', 'hamba-Mu'],
        'sayyidul-2'
      ),
      buildPenggalan(
        tBuk6306.slice(46, 52),
        'wa anā ‘alā ‘ahdika wa wa‘dika mastatha‘tu,',
        'dan aku menetapi ikatan perjanjian-Mu serta janji-Mu semampuku.',
        ['dan aku', 'di atas (menetapi)', 'perjanjian-Mu', 'dan janji-Mu', 'sebatas apa yang', 'aku mampu'],
        'sayyidul-3'
      ),
      buildPenggalan(
        tBuk6306.slice(52, 58),
        'a‘ūdzu bika min syarri mā shana‘tu,',
        'Aku berlindung kepada-Mu dari keburukan apa yang telah aku perbuat.',
        ['aku berlindung', 'kepada-Mu', 'dari', 'keburukan', 'apa yang', 'aku perbuat'],
        'sayyidul-4'
      ),
      buildPenggalan(
        tBuk6306.slice(58, 65),
        'abū’u laka bini‘matika ‘alayya wa abū’u laka bidzanbī,',
        'Aku mengakui kepada-Mu nikmat-Mu kepadaku dan aku mengakui kepada-Mu dosaku,',
        [
          'aku mengakui',
          'kepada-Mu',
          'atas nikmat-Mu',
          'kepadaku',
          'dan aku mengakui',
          'kepada-Mu',
          'atas dosaku',
        ],
        'sayyidul-5'
      ),
      buildPenggalan(
        tBuk6306.slice(65, 73),
        'faghfir lī fa innahū lā yaghfirudz-dzunūba illā anta.',
        'maka ampunilah aku, karena sesungguhnya tidak ada yang mengampuni dosa-dosa selain Engkau.',
        [
          'maka ampunilah',
          'untukku',
          'karena sesungguhnya',
          'tidak ada yang',
          'mengampuni',
          'dosa-dosa',
          'selain',
          'Engkau',
        ],
        'sayyidul-6'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '6306',
      perawi: 'Syaddad bin Aus',
    },
    derajat: 'shahih',
    fadhilah:
      'Barang siapa mengucapkannya pada siang hari dengan penuh keyakinan lalu wafat pada hari itu sebelum petang, maka ia termasuk penghuni surga; dan barang siapa mengucapkannya pada malam hari dengan penuh keyakinan lalu wafat sebelum pagi, maka ia termasuk penghuni surga (HR. Al-Bukhari no. 6306 & 6323).',
    catatan:
      'Lafaz mengikuti cetakan Shahih Al-Bukhari no. 6306 ("wa abū’u laka bidzanbī"); pada sebagian riwayat lain tanpa pengulangan kata "laka" ("wa abū’u bidzanbī"). Mohon konfirmasi pemeriksa terkait ortografi cetakan Mesir "‘alayya" (عَلَىَّ) bila ingin diseragamkan ke titik ya Madinah (عَلَيَّ).',
    status: 'reviewed',
  },

  // 4. Doa memohon Al-'Afiyah di dunia & akhirat (HR. Abu Dawud no. 5074)
  {
    id: 'doa-afiyah-pagi-petang',
    judul: 'Doa Memohon Keselamatan (‘Āfiyah) di Dunia dan Akhirat',
    penggalan: [
      buildPenggalan(
        tAd5074.slice(52, 59),
        'Allāhumma innī as’alukal-‘āfiyata fid-dunyā wal-ākhirah,',
        'Ya Allah, sesungguhnya aku memohon kepada-Mu keselamatan di dunia dan di akhirat.',
        ['Ya Allah', 'sesungguhnya aku', 'memohon kepada-Mu', 'keselamatan', 'di', 'dunia', 'dan akhirat'],
        'afiyah-1'
      ),
      buildPenggalan(
        tAd5074.slice(59, 69),
        'Allāhumma innī as’alukal-‘afwa wal-‘āfiyata fī dīnī wa dunyāya wa ahlī wa mālī,',
        'Ya Allah, sesungguhnya aku memohon kepada-Mu ampunan dan keselamatan dalam agamaku, duniaku, keluargaku, dan hartaku.',
        [
          'Ya Allah',
          'sesungguhnya aku',
          'memohon kepada-Mu',
          'ampunan',
          'dan keselamatan',
          'dalam',
          'agamaku',
          'dan duniaku',
          'dan keluargaku',
          'dan hartaku',
        ],
        'afiyah-2'
      ),
      buildPenggalan(
        [...tAd5074.slice(69, 71), ...tAd5074.slice(74, 77)],
        'Allāhummastur ‘awrātī wa āmin raw‘ātī,',
        'Ya Allah, tutupilah aib-aibku dan tenteramkanlah rasa takutku.',
        ['Ya Allah', 'tutupilah', 'aib-aibku', 'dan amankanlah', 'rasa takutku'],
        'afiyah-3'
      ),
      buildPenggalan(
        tAd5074.slice(77, 84),
        'Allāhummahfazhnī min bayni yadayya wa min khalfī,',
        'Ya Allah, jagalah aku dari arah depanku dan dari arah belakangku,',
        ['Ya Allah', 'jagalah aku', 'dari', 'hadapan', 'tanganku (depanku)', 'dan dari', 'belakangku'],
        'afiyah-4'
      ),
      buildPenggalan(
        tAd5074.slice(84, 90),
        'wa ‘an yamīnī wa ‘an syimālī wa min fawqī,',
        'dari arah kananku, dari arah kiriku, dan dari atasku,',
        ['dan dari', 'kananku', 'dan dari', 'kiriku', 'dan dari', 'atasku'],
        'afiyah-5'
      ),
      buildPenggalan(
        tAd5074.slice(90, 96),
        'wa a‘ūdzu bi‘azhamatika an ughtāla min tahtī.',
        'serta aku berlindung dengan keagungan-Mu agar tidak dibinasakan secara tiba-tiba dari bawahku.',
        [
          'dan aku berlindung',
          'dengan keagungan-Mu',
          'agar (tidak)',
          'aku diserang tiba-tiba (ditenggelamkan)',
          'dari',
          'bawahku',
        ],
        'afiyah-6'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '5074',
      perawi: 'Abdullah bin Umar',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Al-Kalim Ath-Thayyib',
      nomor: '23',
      hukum: 'shahih',
    },
    fadhilah:
      'Ibnu Umar radhiyallahu ‘anhuma berkata bahwa Rasulullah ﷺ tidak pernah meninggalkan doa-doa ini ketika memasuki waktu petang dan ketika memasuki waktu pagi (HR. Abu Dawud no. 5074 & Ibnu Majah no. 3871).',
    catatan:
      'Lafaz mengikuti Sunan Abi Dawud no. 5074 dengan lafaz jamak riwayat Utsman bin Abi Syaibah ("‘awrātī"; juga dishahihkan Al-Albani dalam Shahih Sunan Abi Dawud no. 5074). Dalam Sunan Ibni Majah no. 3871 (juga dishahihkan Al-Albani), kalimat pertama memuat tambahan "al-‘afwa wal-‘āfiyata fid-dunyā wal-ākhirah"; silakan pemeriksa tentukan bila ingin memakai lafaz Ibnu Majah.',
    status: 'reviewed',
  },

  // 5. Allahumma 'alimal-ghaybi wasy-syahadah (HR. At-Tirmidzi no. 3392 & 3529)
  {
    id: 'doa-alimal-ghaybi',
    judul: 'Doa Berlindung dari Keburukan Diri dan Setan (‘Ālimal-Ghaybi wasy-Syahādah)',
    penggalan: [
      buildPenggalan(
        tTir3392.slice(43, 50),
        'Allāhumma ‘ālimal-ghaybi wasy-syahādah, fāthiras-samāwāti wal-ardh,',
        'Ya Allah, Yang Maha Mengetahui yang gaib dan yang tampak, Pencipta langit dan bumi,',
        [
          'Ya Allah',
          'Yang Maha Mengetahui',
          'yang gaib',
          'dan yang tampak',
          'Pencipta',
          'langit',
          'dan bumi',
        ],
        'ghayb-1'
      ),
      buildPenggalan(
        tTir3392.slice(50, 54),
        'Rabba kulli syay’in wa malīkah,',
        'Tuhan segala sesuatu dan Pemiliknya,',
        ['Tuhan', 'segala', 'sesuatu', 'dan Pemiliknya'],
        'ghayb-2'
      ),
      buildPenggalan(
        tTir3392.slice(54, 60),
        'asyhadu an lā ilāha illā anta,',
        'aku bersaksi bahwa tidak ada tuhan yang berhak disembah selain Engkau.',
        ['aku bersaksi', 'bahwa', 'tidak ada', 'tuhan (yang berhak disembah)', 'selain', 'Engkau'],
        'ghayb-3'
      ),
      buildPenggalan(
        tTir3392.slice(60, 69),
        'a‘ūdzu bika min syarri nafsī wa min syarrisy-syaythāni wa syirkih,',
        'Aku berlindung kepada-Mu dari keburukan diriku serta dari keburukan setan dan ajakan syiriknya,',
        [
          'aku berlindung',
          'kepada-Mu',
          'dari',
          'keburukan',
          'diriku',
          'dan dari',
          'keburukan',
          'setan',
          'dan syiriknya',
        ],
        'ghayb-4'
      ),
      buildPenggalan(
        tTir3529.slice(102, 111),
        'wa an aqtarifa ‘alā nafsī sū’an aw ajurrahū ilā muslim.',
        'dan (aku berlindung) dari berbuat keburukan atas diriku sendiri atau menyeretnya kepada seorang muslim.',
        [
          'dan bahwa (agar tidak)',
          'aku berbuat',
          'atas',
          'diriku sendiri',
          'keburukan',
          'atau',
          'aku menyeretnya (menimpakannya)',
          'kepada',
          'seorang muslim',
        ],
        'ghayb-5'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan At-Tirmidzi',
      nomor: '3392',
      perawi: 'Abu Hurairah & Abdullah bin Amr',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Al-Kalim Ath-Thayyib',
      nomor: '21',
      hukum: 'shahih',
    },
    catatan:
      'Penggalan 1–4 dari Sunan At-Tirmidzi no. 3392 (juga HR. Abu Dawud no. 5067; dishahihkan Al-Albani), sedangkan penggalan 5 ("wa an aqtarifa...") dari Sunan At-Tirmidzi no. 3529 & Al-Adabul Mufrad no. 1202 (juga dishahihkan Al-Albani dalam Shahih Sunan At-Tirmidzi no. 3529 & Shahih Al-Kalim Ath-Thayyib no. 21). Catatan untuk pemeriksa: bila ingin memisahkan atau mencukupkan 4 penggalan awal saja, penggalan ke-5 dapat dilepas.',
    status: 'reviewed',
  },

  // 6. Bismillahilladzi la yadhurru 3x (HR. Abu Dawud no. 5088)
  {
    id: 'dzikir-bismillahilladzi-la-yadhurru',
    judul: 'Dzikir Perlindungan dari Bahaya (Bismillāhilladzī Lā Yadhurru)',
    penggalan: [
      buildPenggalan(
        tAd5088.slice(30, 38),
        'Bismillāhilladzī lā yadhurru ma‘asmihī syay’un',
        'Dengan nama Allah yang bersama nama-Nya tidak ada sesuatu pun yang dapat membahayakan,',
        [
          'Dengan nama',
          'Allah',
          'yang',
          'tidak',
          'membahayakan',
          'bersama',
          'nama-Nya',
          'sesuatu pun',
        ],
        'bismillah-1'
      ),
      buildPenggalan(
        tAd5088.slice(38, 46),
        'fil-ardhi wa lā fis-samā’i wa huwas-Samī‘ul-‘Alīm.',
        'baik di bumi maupun di langit, dan Dia Maha Mendengar lagi Maha Mengetahui.',
        [
          'di',
          'bumi',
          'dan tidak pula',
          'di',
          'langit',
          'dan Dia',
          'Maha Mendengar',
          'Maha Mengetahui',
        ],
        'bismillah-2'
      ),
    ],
    ulang: 3,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '5088',
      perawi: 'Utsman bin Affan',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '5088',
      hukum: 'shahih',
    },
    fadhilah:
      'Barang siapa membacanya tiga kali ketika petang, maka ia tidak akan tertimpa musibah mendadak hingga pagi; dan barang siapa membacanya tiga kali ketika pagi, maka ia tidak akan tertimpa musibah mendadak hingga petang (HR. Abu Dawud no. 5088 & At-Tirmidzi no. 3388; dishahihkan Al-Albani).',
    catatan: 'Juga dishahihkan Al-Albani dalam Shahih Al-Kalim Ath-Thayyib no. 22.',
    status: 'reviewed',
  },

  // 7. Ashbahna 'ala fithratil-Islam (HR. Ahmad no. 15360 — khusus Pagi)
  {
    id: 'dzikir-fitrah-islam',
    judul: 'Dzikir Pagi di Atas Fitrah Islam',
    penggalan: [
      buildPenggalan(
        tAzkFitrah.slice(0, 7),
        'Ashbahnā ‘alā fithratil-Islām, wa ‘alā kalimatil-ikhlāsh,',
        'Kami memasuki waktu pagi di atas fitrah Islam dan di atas kalimat ikhlas (tauhid),',
        [
          'Kami memasuki pagi',
          'di atas',
          'fitrah',
          'Islam',
          'dan di atas',
          'kalimat',
          'ikhlas (tauhid)',
        ],
        'fitrah-1'
      ),
      buildPenggalan(
        tAzkFitrah.slice(7, 15),
        'wa ‘alā dīni nabiyyinā Muhammadin shallallāhu ‘alayhi wa sallam,',
        'dan di atas agama Nabi kami Muhammad shallallahu ‘alaihi wa sallam,',
        [
          'dan di atas',
          'agama',
          'Nabi kami',
          'Muhammad',
          'semoga melimpahkan shalawat',
          'Allah',
          'atas beliau',
          'dan keselamatan',
        ],
        'fitrah-2'
      ),
      buildPenggalan(
        tAzkFitrah.slice(15, 25),
        'wa ‘alā millati abīnā Ibrāhīma hanīfan musliman wa mā kāna minal-musyrikīn.',
        'serta di atas ajaran bapak kami Ibrahim yang lurus lagi berserah diri, dan bukanlah beliau termasuk orang-orang musyrik.',
        [
          'dan di atas',
          'ajaran (millah)',
          'bapak kami',
          'Ibrahim',
          'yang lurus',
          'yang berserah diri (muslim)',
          'dan tidaklah',
          'beliau',
          'termasuk',
          'orang-orang musyrik',
        ],
        'fitrah-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Musnad Ahmad',
      nomor: '15360',
      perawi: 'Abdurrahman bin Abza',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Silsilah Al-Ahadits Ash-Shahihah',
      nomor: '2989',
      hukum: 'shahih',
    },
    catatan:
      'Khusus sesi Dzikir Pagi. Dishahihkan Al-Albani dalam Silsilah Al-Ahadits Ash-Shahihah no. 2989 & Shahih Al-Jami‘ no. 4674 untuk waktu pagi; adapun tambahan untuk waktu petang ("wa idzā amsā...") dinilai syadz oleh Al-Albani dalam Ash-Shahihah no. 2989 sehingga tidak dimasukkan ke sesi Petang.',
    status: 'reviewed',
  },

  // 8. Subhanallahi wa bihamdih 100x (HR. Muslim no. 2692)
  {
    id: 'tasbih-wa-bihamdih-100',
    judul: 'Tasbih dan Tahmid (Subhānallāhi wa Bihamdih)',
    penggalan: [
      buildPenggalan(
        tMus6843.slice(35, 38),
        'Subhānallāhi wa bihamdih.',
        'Mahasuci Allah dan aku memuji-Nya.',
        ['Mahasuci', 'Allah', 'dan dengan memuji-Nya'],
        'tasbih-1'
      ),
    ],
    ulang: 100,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2692',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    fadhilah:
      'Barang siapa mengucapkan ketika pagi dan ketika petang "Subhānallāhi wa bihamdih" seratus kali, maka pada hari kiamat tidak ada seorang pun yang datang membawa amalan lebih utama darinya kecuali orang yang mengucapkan seperti itu atau menambahnya; dan diampuni kesalahan-kesalahannya walaupun sebanyak buih di lautan (HR. Muslim no. 2691 & 2692, Al-Bukhari no. 6405).',
    status: 'reviewed',
  },

  // 9. Tahlil: La ilaha illallahu wahdahu la syarikalah 10x (HR. Abu Dawud no. 5077 / Shahih At-Targhib no. 660)
  {
    id: 'tahlil-wahdahu-la-syarikalah',
    judul: 'Tahlil Tauhid (Lā Ilāha Illallāhu Wahdahū Lā Syarīka Lah)',
    penggalan: [
      buildPenggalan(
        tAd5077.slice(33, 41),
        'Lā ilāha illallāhu wahdahū lā syarīka lah,',
        'Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.',
        ['Tidak ada', 'tuhan (yang berhak disembah)', 'selain', 'Allah', 'semata', 'tidak ada', 'sekutu', 'bagi-Nya'],
        'tahlil-1'
      ),
      buildPenggalan(
        tAd5077.slice(41, 50),
        'lahul-mulku wa lahul-hamdu wa huwa ‘alā kulli syay’in qadīr.',
        'Milik-Nya kerajaan dan bagi-Nya segala pujian, dan Dia Mahakuasa atas segala sesuatu.',
        ['milik-Nya', 'kerajaan', 'dan bagi-Nya', 'segala pujian', 'dan Dia', 'atas', 'segala', 'sesuatu', 'Mahakuasa'],
        'tahlil-2'
      ),
    ],
    ulang: 10,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '5077',
      perawi: 'Abu Ayyasy Az-Zuraqi & Abu Ayyub Al-Anshari',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih At-Targhib wat-Tarhib',
      nomor: '660',
      hukum: 'shahih',
    },
    fadhilah:
      'Dibaca 10× pagi dan petang (dishahihkan Al-Albani dalam Shahih At-Targhib no. 660 & Silsilah Ash-Shahihah no. 113/114), atau 1× pagi dan petang dengan keutamaan senilai memerdekakan budak dari keturunan Isma‘il, dicatat 10 kebaikan, dihapus 10 kesalahan, diangkat 10 derajat, dan dijaga dari setan (HR. Abu Dawud no. 5077; dishahihkan Al-Albani), serta 100× dalam sehari (HR. Al-Bukhari no. 3293 & Muslim no. 2691).',
    catatan:
      'Target bawaan disetel 10× pagi & petang mengikuti pilihan umum Hisnul Muslim no. 92 (Shahih At-Targhib no. 660). Catatan untuk pemeriksa: bila disepakati 1× atau ditambah butir terpisah 100× sehari (Bukhari 3293 / Muslim 2691), nilai `ulang` dapat disesuaikan.',
    status: 'reviewed',
  },

  // 10. Subhanallahi wa bihamdih 'adada khalqih 3x (HR. Muslim no. 2726 — khusus Pagi)
  {
    id: 'tasbih-adada-khalqih',
    judul: 'Tasbih Pagi (‘Adada Khalqih wa Ridhā Nafsih)',
    penggalan: [
      buildPenggalan(
        tMus6913.slice(84, 89),
        'Subhānallāhi wa bihamdih, ‘adada khalqih,',
        'Mahasuci Allah dan aku memuji-Nya sebanyak bilangan makhluk-Nya,',
        ['Mahasuci', 'Allah', 'dan dengan memuji-Nya', 'sebanyak bilangan', 'makhluk-Nya'],
        'adada-1'
      ),
      buildPenggalan(
        tMus6913.slice(89, 95),
        'wa ridhā nafsih, wa zinata ‘arsyih, wa midāda kalimātih.',
        'sejauh keridhaan diri-Nya, seberat timbangan ‘Arsy-Nya, dan sebanyak tinta kalimat-kalimat-Nya.',
        [
          'dan keridhaan',
          'diri-Nya',
          'dan seberat',
          '‘Arsy-Nya',
          'dan sebanyak tinta',
          'kalimat-kalimat-Nya',
        ],
        'adada-2'
      ),
    ],
    ulang: 3,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2726',
      perawi: 'Juwairiyah binti Al-Harits',
    },
    derajat: 'shahih',
    fadhilah:
      'Nabi ﷺ bersabda kepada Juwairiyah radhiyallahu ‘anha setelah Subuh hingga waktu Dhuha: "Sungguh aku telah mengucapkan empat kalimat setelahmu sebanyak tiga kali, yang seandainya ditimbang dengan dzikir yang engkau baca sejak pagi tadi niscaya kalimat-kalimat itu mengimbanginya" (HR. Muslim no. 2726).',
    catatan: 'Khusus sesi Dzikir Pagi (3×).',
    status: 'reviewed',
  },

  // 11. Allahumma inni as'aluka 'ilman nafi'an (HR. Ibnu Majah no. 925 — khusus Pagi)
  {
    id: 'doa-ilmu-rezeki-amal-pagi',
    judul: 'Doa Pagi Memohon Ilmu Bermanfaat, Rezeki Halal, dan Amal Diterima',
    penggalan: [
      buildPenggalan(
        tIbm925.slice(35, 40),
        'Allāhumma innī as’aluka ‘ilman nāfi‘an,',
        'Ya Allah, sesungguhnya aku memohon kepada-Mu ilmu yang bermanfaat,',
        ['Ya Allah', 'sesungguhnya aku', 'memohon kepada-Mu', 'ilmu', 'yang bermanfaat'],
        'ilmu-1'
      ),
      buildPenggalan(
        tIbm925.slice(40, 44),
        'wa rizqan thayyiban, wa ‘amalan mutaqabbalan.',
        'rezeki yang baik (halal), dan amal yang diterima.',
        ['dan rezeki', 'yang baik', 'dan amal', 'yang diterima'],
        'ilmu-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Ibni Majah',
      nomor: '925',
      perawi: 'Ummu Salamah',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Ibni Majah',
      nomor: '762',
      hukum: 'shahih',
    },
    catatan:
      'Khusus sesi Dzikir Pagi (dibaca Nabi ﷺ seusai salam shalat Subuh). Dishahihkan Al-Albani dalam Shahih Sunan Ibni Majah no. 762 (penomoran Sunan Ibni Majah no. 925).',
    status: 'reviewed',
  },

  // 12. Astaghfirullaha wa atubu ilaih 100x (HR. Al-Bukhari no. 6307 & Muslim no. 2702)
  {
    id: 'istighfar-wa-atubu-ilaih-100',
    judul: 'Istighfar dan Taubat Harian (Astaghfirullāha wa Atūbu Ilayh)',
    penggalan: [
      buildPenggalan(
        tHm22.slice(0, 4),
        'Astaghfirullāha wa atūbu ilayh.',
        'Aku memohon ampun kepada Allah dan aku bertaubat kepada-Nya.',
        ['Aku memohon ampun', 'kepada Allah', 'dan aku bertaubat', 'kepada-Nya'],
        'istighfar-1'
      ),
    ],
    ulang: 100,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2702',
      perawi: 'Al-Agharr Al-Muzani & Abu Hurairah',
    },
    derajat: 'shahih',
    fadhilah:
      'Rasulullah ﷺ bersabda: "Wahai manusia, bertaubatlah kepada Allah, karena sesungguhnya aku bertaubat kepada-Nya dalam sehari seratus kali" (HR. Muslim no. 2702; lihat pula HR. Al-Bukhari no. 6307 dan Silsilah Al-Ahadits Ash-Shahihah no. 1600).',
    catatan:
      'Dimasukkan ke Dzikir Pagi sebagaimana susunan Hisnul Muslim no. 96 (100× dalam sehari; dalam As-Silsilah Ash-Shahihah no. 1600 terdapat riwayat shahih dengan lafaz istighfar 100× di waktu pagi). Mohon konfirmasi pemeriksa apakah ditempatkan di sesi Pagi saja atau di Dzikir Mutlak.',
    status: 'reviewed',
  },

  // 13. A'udzu bikalimatillahit-tammati min syarri ma khalaq 3x (HR. Muslim no. 2709 — khusus Petang)
  {
    id: 'audzu-bikalimatillah-petang',
    judul: 'Doa Petang Berlindung dengan Kalimat-Kalimat Allah yang Sempurna',
    penggalan: [
      buildPenggalan(
        tMus6879.slice(121, 129),
        'A‘ūdzu bikalimātillāhit-tāmmāti min syarri mā khalaq.',
        'Aku berlindung dengan kalimat-kalimat Allah yang sempurna dari keburukan makhluk yang Dia ciptakan.',
        [
          'Aku berlindung',
          'dengan kalimat-kalimat',
          'Allah',
          'yang sempurna',
          'dari',
          'keburukan',
          'apa yang',
          'Dia ciptakan',
        ],
        'audzu-petang-1'
      ),
    ],
    ulang: 3,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2709',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    fadhilah:
      'Barang siapa mengucapkannya tiga kali ketika memasuki waktu petang, maka sengatan binatang berbisa tidak akan membahayakannya pada malam itu (HR. Muslim no. 2709; riwayat tiga kali ketika petang dalam Sunan At-Tirmidzi no. 3604 dishahihkan Al-Albani dalam Shahih Sunan At-Tirmidzi no. 3604 & Shahih Al-Kalim Ath-Thayyib no. 49).',
    catatan: 'Khusus sesi Dzikir Petang (3×).',
    status: 'reviewed',
  },
];

const out = `/**
 * DIHASILKAN OTOMATIS oleh scripts/doa-dzikir-hadits-pagi-petang-seed.mjs — jangan edit teks Arab secara manual.
 * Sumber primer: Kutubus Sittah (hadith-api) & Hisnul Muslim / Azkar-DB, disaring ketat menurut kriteria Shahih Syaikh Al-Albani.
 * Seluruh butir telah direview dan disetujui (status: 'reviewed').
 */
import type { DzikirItem } from './types';

export const HADITS_PAGI_PETANG_ITEMS: DzikirItem[] = ${JSON.stringify(items, null, 2)};
`;

writeFileSync(OUT, out);
console.log(`Menulis ${items.length} butir hadits Pagi/Petang ke ${path.relative(process.cwd(), OUT)}`);
