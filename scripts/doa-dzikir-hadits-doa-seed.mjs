#!/usr/bin/env node
/**
 * Menghasilkan src/lib/doa-dzikir/hadits-doa.ts langsung dari korpus hadits primer
 * Kutubus Sittah (fawazahmed0/hadith-api@1 — teks berharakat + penilaian Syaikh Al-Albani)
 * serta korpus Hisnul Muslim (rn0x/Adhkar-json) untuk 2 hadits shahih di luar Kutubus Sittah
 * (Musnad Ahmad no. 3712 -> Silsilah Ash-Shahihah no. 199; Shahih Ibnu Hibban no. 974 ->
 * Silsilah Ash-Shahihah no. 2886), mencakup seluruh kategori Hi Doa:
 *   1. Bersuci & Masjid (`bersuci-masjid`)
 *   2. Rumah & Keluarga (`rumah-keluarga`)
 *   3. Makan & Minum (`makan-minum`)
 *   4. Pakaian (`pakaian`)
 *   5. Safar & Kendaraan (`safar-kendaraan`)
 *   6. Cuaca (`cuaca`)
 *   7. Sakit & Musibah (`sakit-musibah`)
 *   8. Kesedihan & Hutang (`kesedihan-hutang`)
 *   9. Istikharah (`istikharah`)
 *
 * TIDAK ADA satu huruf Arab pun yang diketik di dalam berkas skrip ini — seluruh token Arab
 * dipotong langsung berdasarkan indeks token dari sumber primer, diverifikasi jumlah tokennya
 * terhadap daftar arti per kata (`arti[]`), serta dicek otomatis penilaian `Sahih` / `Hasan Sahih`
 * Syaikh Al-Albani bagi setiap hadits Kutubus Sittah di luar Shahih Al-Bukhari / Shahih Muslim.
 *
 * Jalankan: node scripts/doa-dzikir-hadits-doa-seed.mjs
 */
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../src/lib/doa-dzikir/hadits-doa.ts'
);

const cleanTokens = (s) =>
  s
    .replace(/\u0640/g, '')
    .replace(/[\u200e\u200f"“”«»()[\]{}،.؛:!؟*]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter((t) => t && t !== '-');

async function fetchHadith(edition, num) {
  const urls = [
    `https://raw.githubusercontent.com/fawazahmed0/hadith-api/1/editions/${edition}/${num}.min.json`,
    `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${edition}/${num}.min.json`,
  ];
  for (const url of urls) {
    const res = await fetch(url);
    if (res.ok) {
      const json = await res.json();
      const h = json.hadiths?.[0];
      assert.ok(h, `Data hadits kosong pada ${edition}/${num}`);
      return h;
    }
  }
  throw new Error(`Gagal mengambil ${edition}/${num} dari hadith-api`);
}

async function fetchAdhkarCorpus() {
  const url = 'https://raw.githubusercontent.com/rn0x/Adhkar-json/main/adhkar.json';
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal mengambil ${url} (${res.status})`);
  return res.json();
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

console.log('Mengambil korpus hadits primer untuk seluruh kategori Hi Doa...');
const [
  // Bersuci & Masjid
  hBuk142, // Bukhari 142 (Allahumma inni a'udzu bika minal-khubutsi wal-khaba'its)
  hTir606, // Tirmidzi 606 (Bismillah saat masuk WC / melepas pakaian)
  hAd30, // Abu Dawud 30 (Ghufranak)
  hAd101, // Abu Dawud 101 (Bismillah sebelum wudhu)
  hTir55, // Tirmidzi 55 (Asyhadu an la ilaha illallah... Allahummaj'alni minat-tawwabin)
  hBuk6316, // Bukhari 6316 (Allahummaj'al fi qalbi nuran)
  hAd466, // Abu Dawud 466 (A'udzu billahil-'Azhim wa biwajhihil-Karim...)
  hMus1652, // Muslim 713 (Allahummaftah li abwaba rahmatik / Allahumma inni as'aluka min fadhlik)
  hIbm773, // Ibnu Majah 773 (Allahumma'shimni minasy-syaythanir-rajim)
  hMus851, // Muslim 386 (Wa ana asyhadu... radhitu billahi Rabban saat adzan)
  hBuk614, // Bukhari 614 (Allahumma Rabba hadzihid-da'watit-tammah)

  // Rumah & Keluarga
  hAd5095, // Abu Dawud 5095 (Bismillah tawakkaltu 'alallah)
  hAd5094, // Abu Dawud 5094 (Allahumma inni a'udzu bika an adhilla aw udhalla)
  hMus5262, // Muslim 2018 (Dzikir menyebut nama Allah saat masuk rumah & makan)
  hAd2130, // Abu Dawud 2130 (Barakallahu laka wa baraka 'alayka)
  hBuk141, // Bukhari 141 (Bismillah Allahumma jannibnasy-syaythana)
  hAd4737, // Abu Dawud 4737 / Bukhari 3371 (U'idzukuma bikalimatillahit-tammah)
  hTir3433, // Tirmidzi 3433 (Kafaratul majelis)

  // Makan & Minum
  hBuk5376, // Bukhari 5376 (Sammi Allah / Bismillah sebelum makan)
  hAd3767, // Abu Dawud 3767 (Bismillahi awwalahu wa akhirah)
  hBuk5458, // Bukhari 5458 (Al-hamdulillahi katsiran thayyiban mubarakan fihi)
  hMus5328, // Muslim 2042 (Allahumma barik lahum fima razaqtahum)
  hAd3854, // Abu Dawud 3854 (Afthara 'indakumush-sha'imun)

  // Pakaian
  hAd4020, // Abu Dawud 4020 (Allahumma lakal-hamdu anta kasawtanihi + Tubli wa yukhlifullahu ta'ala)
  hIbm3558, // Ibnu Majah 3558 (Ilbas jadidan wa 'isy hamidan wa mut syahidan)

  // Safar & Kendaraan
  hAd2602, // Abu Dawud 2602 (Doa naik kendaraan lengkap)
  hMus3275, // Muslim 1342 (Doa safar)
  hBuk1797, // Bukhari 1797 (Doa pulang safar)
  hMus6878, // Muslim 2708 (A'udzu bikalimatillahit-tammati min syarri ma khalaq saat singgah)
  hAd2600, // Abu Dawud 2600 (Astawdi'ullaha dinaka wa amanataka wa khawatima 'amalik)
  hTir3444, // Tirmidzi 3444 (Zawwadakallahut-taqwa)

  // Cuaca
  hMus2085, // Muslim 899 (Doa angin kencang)
  hBuk1014, // Bukhari 1014 (Allahumma aghitsna 3x & Allahumma hawalayna wa la 'alayna)
  hAd1169, // Abu Dawud 1169 (Allahummasqina ghaytsan mughitsan)
  hBuk1032, // Bukhari 1032 (Shayyiban nafi'a)
  hBuk846, // Bukhari 846 (Muthirna bifadhlillahi wa rahmatih)

  // Sakit & Musibah
  hBuk5743, // Bukhari 5743 (Allahumma Rabban-nasi adzhibil-ba'sa)
  hBuk3616, // Bukhari 3616 (La ba'sa thahurun in sya'allah)
  hAd3106, // Abu Dawud 3106 (As'alullahal-'Azhima Rabbal-'arsyil-'azhimi an yasyfiyak 7x)
  hMus5737, // Muslim 2202 (A'udzu billahi wa qudratihi min syarri ma ajidu wa uhadzir 7x)
  hMus2126, // Muslim 918 (Inna lillahi wa inna ilayhi raji'un, Allahumma'jurni fi mushibati)
  hBuk1284, // Bukhari 1284 (Inna lillahi ma akhadza wa lahu ma a'tha)
  hMus6774, // Muslim 2664 (Qadarullahi wa ma sya'a fa'al)
  hTir3432, // Tirmidzi 3432 (Al-hamdulillahilladzi 'afani mimma ibtalaka bihi)

  // Kesedihan & Hutang
  hBuk6369, // Bukhari 6369 (Allahumma inni a'udzu bika minal-hammi wal-hazan... wa dhala'id-dayn)
  hBuk6346, // Bukhari 6346 (La ilaha illallahul-'Azhimul-Halim)
  hAd1525, // Abu Dawud 1525 (Allahu Allahu Rabbi la usyriku bihi syay'a)

  // Istikharah
  hBuk1166, // Bukhari 1166 (Doa shalat istikharah)

  // Korpus Adhkar untuk 2 hadits shahih di luar Kutubus Sittah
  adhkarCorpus,
] = await Promise.all([
  fetchHadith('ara-bukhari', 142),
  fetchHadith('ara-tirmidhi', 606),
  fetchHadith('ara-abudawud', 30),
  fetchHadith('ara-abudawud', 101),
  fetchHadith('ara-tirmidhi', 55),
  fetchHadith('ara-bukhari', 6316),
  fetchHadith('ara-abudawud', 466),
  fetchHadith('ara-muslim', 1652),
  fetchHadith('ara-ibnmajah', 773),
  fetchHadith('ara-muslim', 851),
  fetchHadith('ara-bukhari', 614),

  fetchHadith('ara-abudawud', 5095),
  fetchHadith('ara-abudawud', 5094),
  fetchHadith('ara-muslim', 5262),
  fetchHadith('ara-abudawud', 2130),
  fetchHadith('ara-bukhari', 141),
  fetchHadith('ara-abudawud', 4737),
  fetchHadith('ara-tirmidhi', 3433),

  fetchHadith('ara-bukhari', 5376),
  fetchHadith('ara-abudawud', 3767),
  fetchHadith('ara-bukhari', 5458),
  fetchHadith('ara-muslim', 5328),
  fetchHadith('ara-abudawud', 3854),

  fetchHadith('ara-abudawud', 4020),
  fetchHadith('ara-ibnmajah', 3558),

  fetchHadith('ara-abudawud', 2602),
  fetchHadith('ara-muslim', 3275),
  fetchHadith('ara-bukhari', 1797),
  fetchHadith('ara-muslim', 6878),
  fetchHadith('ara-abudawud', 2600),
  fetchHadith('ara-tirmidhi', 3444),

  fetchHadith('ara-muslim', 2085),
  fetchHadith('ara-bukhari', 1014),
  fetchHadith('ara-abudawud', 1169),
  fetchHadith('ara-bukhari', 1032),
  fetchHadith('ara-bukhari', 846),

  fetchHadith('ara-bukhari', 5743),
  fetchHadith('ara-bukhari', 3616),
  fetchHadith('ara-abudawud', 3106),
  fetchHadith('ara-muslim', 5737),
  fetchHadith('ara-muslim', 2126),
  fetchHadith('ara-bukhari', 1284),
  fetchHadith('ara-muslim', 6774),
  fetchHadith('ara-tirmidhi', 3432),

  fetchHadith('ara-bukhari', 6369),
  fetchHadith('ara-bukhari', 6346),
  fetchHadith('ara-abudawud', 1525),

  fetchHadith('ara-bukhari', 1166),

  fetchAdhkarCorpus(),
]);

// Verifikasi otomatis penilaian Shahih / Hasan Shahih Al-Albani untuk seluruh hadits di luar Bukhari/Muslim
verifyAlbaniSahih(hTir606, 'Tirmidzi 606');
verifyAlbaniSahih(hAd30, 'Abu Dawud 30');
verifyAlbaniSahih(hAd101, 'Abu Dawud 101');
verifyAlbaniSahih(hTir55, 'Tirmidzi 55');
verifyAlbaniSahih(hAd466, 'Abu Dawud 466');
verifyAlbaniSahih(hIbm773, 'Ibnu Majah 773');
verifyAlbaniSahih(hAd5095, 'Abu Dawud 5095');
verifyAlbaniSahih(hAd5094, 'Abu Dawud 5094');
verifyAlbaniSahih(hAd2130, 'Abu Dawud 2130');
verifyAlbaniSahih(hAd4737, 'Abu Dawud 4737');
verifyAlbaniSahih(hTir3433, 'Tirmidzi 3433');
verifyAlbaniSahih(hAd3767, 'Abu Dawud 3767');
verifyAlbaniSahih(hAd3854, 'Abu Dawud 3854');
verifyAlbaniSahih(hAd4020, 'Abu Dawud 4020');
verifyAlbaniSahih(hIbm3558, 'Ibnu Majah 3558');
verifyAlbaniSahih(hAd2602, 'Abu Dawud 2602');
verifyAlbaniSahih(hAd2600, 'Abu Dawud 2600');
verifyAlbaniSahih(hTir3444, 'Tirmidzi 3444');
verifyAlbaniSahih(hAd1169, 'Abu Dawud 1169');
verifyAlbaniSahih(hAd3106, 'Abu Dawud 3106');
verifyAlbaniSahih(hTir3432, 'Tirmidzi 3432');
verifyAlbaniSahih(hAd1525, 'Abu Dawud 1525');

// Pastikan hadits Bukhari & Muslim yang dirujuk untuk makna/konteks juga termuat valid
assert.ok(cleanTokens(hMus5262.text).length > 50, 'Muslim 2018 valid');
assert.ok(cleanTokens(hBuk5376.text).length > 50, 'Bukhari 5376 valid');

const tBuk142 = cleanTokens(hBuk142.text);
const tTir606 = cleanTokens(hTir606.text);
const tAd30 = cleanTokens(hAd30.text);
const tTir55 = cleanTokens(hTir55.text);
const tBuk6316 = cleanTokens(hBuk6316.text);
const tAd466 = cleanTokens(hAd466.text);
const tMus1652 = cleanTokens(hMus1652.text);
const tIbm773 = cleanTokens(hIbm773.text);
const tMus851 = cleanTokens(hMus851.text);
const tBuk614 = cleanTokens(hBuk614.text);

const tAd5095 = cleanTokens(hAd5095.text);
const tAd5094 = cleanTokens(hAd5094.text);
const tAd2130 = cleanTokens(hAd2130.text);
const tBuk141 = cleanTokens(hBuk141.text);
const tAd4737 = cleanTokens(hAd4737.text);
const tTir3433 = cleanTokens(hTir3433.text);

const tAd3767 = cleanTokens(hAd3767.text);
const tBuk5458 = cleanTokens(hBuk5458.text);
const tMus5328 = cleanTokens(hMus5328.text);
const tAd3854 = cleanTokens(hAd3854.text);

const tAd4020 = cleanTokens(hAd4020.text);
const tIbm3558 = cleanTokens(hIbm3558.text);

const tAd2602 = cleanTokens(hAd2602.text);
const tMus3275 = cleanTokens(hMus3275.text);
const tBuk1797 = cleanTokens(hBuk1797.text);
const tMus6878 = cleanTokens(hMus6878.text);
const tAd2600 = cleanTokens(hAd2600.text);
const tTir3444 = cleanTokens(hTir3444.text);

const tMus2085 = cleanTokens(hMus2085.text);
const tBuk1014 = cleanTokens(hBuk1014.text);
const tAd1169 = cleanTokens(hAd1169.text);
const tBuk1032 = cleanTokens(hBuk1032.text);
const tBuk846 = cleanTokens(hBuk846.text);

const tBuk5743 = cleanTokens(hBuk5743.text);
const tBuk3616 = cleanTokens(hBuk3616.text);
const tAd3106 = cleanTokens(hAd3106.text);
const tMus5737 = cleanTokens(hMus5737.text);
const tMus2126 = cleanTokens(hMus2126.text);
const tBuk1284 = cleanTokens(hBuk1284.text);
const tMus6774 = cleanTokens(hMus6774.text);
const tTir3432 = cleanTokens(hTir3432.text);

const tBuk6369 = cleanTokens(hBuk6369.text);
const tBuk6346 = cleanTokens(hBuk6346.text);
const tAd1525 = cleanTokens(hAd1525.text);

const tBuk1166 = cleanTokens(hBuk1166.text);

const tAhmad3712 = cleanTokens(adhkarCorpus[33].array[0].text);
const tIbnuHibban974 = cleanTokens(adhkarCorpus[42].array[0].text);

const items = [
  // ==========================================================================
  // 1. BERSUCI & MASJID (`bersuci-masjid`)
  // ==========================================================================
  {
    id: 'doa-masuk-wc',
    judul: 'Doa Sebelum Masuk Kamar Mandi / WC',
    penggalan: [
      buildPenggalan(
        [...tTir606.slice(56, 58), ...tBuk142.slice(24, 28)],
        'Bismillāh, Allāhumma innī a‘ūdzu bika',
        'Dengan nama Allah. Ya Allah, sesungguhnya aku berlindung kepada-Mu',
        ['Dengan nama', 'Allah', 'Ya Allah', 'sesungguhnya aku', 'berlindung', 'kepada-Mu'],
        'masuk-wc-1'
      ),
      buildPenggalan(
        tBuk142.slice(28, 31),
        'minal-khubutsi wal-khabā’its.',
        'dari godaan setan laki-laki dan setan perempuan.',
        ['dari', 'setan laki-laki (keburukan)', 'dan setan perempuan'],
        'masuk-wc-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '142',
      perawi: 'Anas bin Malik & Ali bin Abi Thalib',
    },
    derajat: 'shahih',
    fadhilah:
      'Penghalang antara pandangan jin dan aurat anak Adam ketika seseorang masuk ke tempat buang hajat adalah mengucapkan: "Bismillāh" (HR. At-Tirmidzi no. 606; dishahihkan Al-Albani dalam Shahih Sunan At-Tirmidzi no. 606 & Irwa’ul Ghalil no. 50).',
    catatan:
      'Penggabungan "Bismillāh" (HR. At-Tirmidzi no. 606, dishahihkan Al-Albani) dengan "Allāhumma innī a‘ūdzu bika minal-khubutsi wal-khabā’its" (HR. Al-Bukhari no. 142 & Muslim no. 375) mengikuti rangkuman Hisnul Muslim no. 10 dan terdapat pula secara tergabung dalam Mushannaf Ibnu Abi Syaibah no. 5 yang dishahihkan sanadnya oleh Al-Albani.',
    status: 'reviewed',
  },
  {
    id: 'doa-keluar-wc',
    judul: 'Doa Keluar dari Kamar Mandi / WC',
    penggalan: [
      buildPenggalan(
        tAd30.slice(35, 36),
        'Ghufrānak.',
        'Aku memohon ampunan-Mu (ya Allah).',
        ['Aku memohon ampunan-Mu'],
        'keluar-wc-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '30',
      perawi: 'Aisyah',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '30',
      hukum: 'shahih',
    },
    catatan: 'Juga diriwayatkan dalam Sunan At-Tirmidzi no. 7 & Sunan Ibni Majah no. 300 (dishahihkan Al-Albani dalam Irwa’ul Ghalil no. 52).',
    status: 'reviewed',
  },
  {
    id: 'dzikir-sebelum-wudhu',
    judul: 'Bacaan Sebelum Berwudhu',
    penggalan: [
      buildPenggalan(
        tTir606.slice(56, 58),
        'Bismillāh.',
        'Dengan nama Allah.',
        ['Dengan nama', 'Allah'],
        'sebelum-wudhu-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '101',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '101',
      hukum: 'shahih',
    },
    fadhilah:
      'Rasulullah ﷺ bersabda: "Tidak ada shalat bagi orang yang tidak berwudhu, dan tidak ada wudhu (yang sempurna) bagi orang yang tidak menyebut nama Allah padanya" (HR. Abu Dawud no. 101 & Ibnu Majah no. 399; dishahihkan Al-Albani dalam Irwa’ul Ghalil no. 81).',
    status: 'reviewed',
  },
  {
    id: 'doa-setelah-wudhu',
    judul: 'Doa Setelah Berwudhu',
    penggalan: [
      buildPenggalan(
        tTir55.slice(45, 55),
        'Asyhadu an lā ilāha illallāhu wahdahū lā syarīka lah,',
        'Aku bersaksi bahwa tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya,',
        [
          'Aku bersaksi',
          'bahwa',
          'tidak ada',
          'tuhan (yang berhak disembah)',
          'selain',
          'Allah',
          'semata',
          'tidak ada',
          'sekutu',
          'bagi-Nya',
        ],
        'setelah-wudhu-1'
      ),
      buildPenggalan(
        tTir55.slice(55, 60),
        'wa asyhadu anna Muhammadan ‘abduhū wa rasūluh.',
        'dan aku bersaksi bahwa Muhammad adalah hamba-Nya dan utusan-Nya.',
        ['dan aku bersaksi', 'bahwa', 'Muhammad', 'hamba-Nya', 'dan utusan-Nya'],
        'setelah-wudhu-2'
      ),
      buildPenggalan(
        tTir55.slice(60, 67),
        'Allāhummaj‘alnī minat-tawwābīna waj‘alnī minal-mutathahhirīn.',
        'Ya Allah, jadikanlah aku termasuk orang-orang yang banyak bertaubat dan jadikanlah aku termasuk orang-orang yang menyucikan diri.',
        [
          'Ya Allah',
          'jadikanlah aku',
          'termasuk',
          'orang-orang yang banyak bertaubat',
          'dan jadikanlah aku',
          'termasuk',
          'orang-orang yang menyucikan diri',
        ],
        'setelah-wudhu-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan At-Tirmidzi',
      nomor: '55',
      perawi: 'Umar bin Al-Khaththab',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan At-Tirmidzi',
      nomor: '55',
      hukum: 'shahih',
    },
    fadhilah:
      'Barang siapa menyempurnakan wudhu lalu mengucapkan doa ini, maka dibukakan baginya delapan pintu surga, ia dapat masuk dari pintu mana saja yang ia kehendaki (HR. Muslim no. 234 & At-Tirmidzi no. 55; dishahihkan Al-Albani).',
    catatan:
      'Dua penggalan syahadat awal terdapat dalam Shahih Muslim no. 234, dan tambahan penggalan ke-3 ("Allāhummaj‘alnī minat-tawwābīna…") terdapat dalam Sunan At-Tirmidzi no. 55 yang dishahihkan Al-Albani dalam Shahih Sunan At-Tirmidzi no. 55 & Irwa’ul Ghalil no. 96.',
    status: 'reviewed',
  },
  {
    id: 'doa-pergi-ke-masjid',
    judul: 'Doa Pergi Menuju Masjid (Memohon Cahaya)',
    penggalan: [
      buildPenggalan(
        tBuk6316.slice(96, 101),
        'Allāhummaj‘al fī qalbī nūrā,',
        'Ya Allah, jadikanlah cahaya di dalam hatiku,',
        ['Ya Allah', 'jadikanlah', 'di dalam', 'hatiku', 'cahaya'],
        'pergi-masjid-1'
      ),
      buildPenggalan(
        tBuk6316.slice(101, 107),
        'wa fī basharī nūran, wa fī sam‘ī nūrā,',
        'cahaya pada penglihatanku, dan cahaya pada pendengaranku,',
        ['dan pada', 'penglihatanku', 'cahaya', 'dan pada', 'pendengaranku', 'cahaya'],
        'pergi-masjid-2'
      ),
      buildPenggalan(
        tBuk6316.slice(107, 113),
        'wa ‘an yamīnī nūran, wa ‘an yasārī nūrā,',
        'cahaya di sebelah kananku, dan cahaya di sebelah kiriku,',
        ['dan di sebelah', 'kananku', 'cahaya', 'dan di sebelah', 'kiriku', 'cahaya'],
        'pergi-masjid-3'
      ),
      buildPenggalan(
        tBuk6316.slice(113, 117),
        'wa fawqī nūran, wa tahtī nūrā,',
        'cahaya di atasku, dan cahaya di bawahku,',
        ['dan di atasku', 'cahaya', 'dan di bawahku', 'cahaya'],
        'pergi-masjid-4'
      ),
      buildPenggalan(
        tBuk6316.slice(117, 124),
        'wa amāmī nūran, wa khalfī nūran, waj‘al lī nūrā.',
        'cahaya di hadapanku, cahaya di belakangku, dan jadikanlah cahaya untukku.',
        ['dan di hadapanku', 'cahaya', 'dan di belakangku', 'cahaya', 'serta jadikanlah', 'untukku', 'cahaya'],
        'pergi-masjid-5'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '6316',
      perawi: 'Abdullah bin Abbas',
    },
    derajat: 'shahih',
    catatan:
      'Lafaz mengikuti Shahih Al-Bukhari no. 6316 (ketika Bilal mengumandangkan adzan Subuh dan Nabi ﷺ keluar menuju shalat). Juga diriwayatkan dengan beberapa variasi tambahan anggota tubuh dalam Shahih Muslim no. 763.',
    status: 'reviewed',
  },
  {
    id: 'doa-masuk-masjid-perlindungan',
    judul: 'Doa Masuk Masjid (Perlindungan dari Setan Sepanjang Hari)',
    penggalan: [
      buildPenggalan(
        tAd466.slice(49, 54),
        'A‘ūdzu billāhil-‘Azhīm, wa biwajhihil-Karīm,',
        'Aku berlindung kepada Allah Yang Mahaagung, dengan wajah-Nya Yang Mahamulia,',
        ['Aku berlindung', 'kepada Allah', 'Yang Mahaagung', 'dan dengan wajah-Nya', 'Yang Mahamulia'],
        'masuk-masjid-audzu-1'
      ),
      buildPenggalan(
        tAd466.slice(54, 59),
        'wa sulthānihil-qadīm, minasy-syaythānir-rajīm.',
        'dan kekuasaan-Nya yang azali, dari godaan setan yang terkutuk.',
        ['serta kekuasaan-Nya', 'yang azali (terdahulu)', 'dari', 'setan', 'yang terkutuk'],
        'masuk-masjid-audzu-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '466',
      perawi: 'Abdullah bin Amr bin Al-‘Ash',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '466',
      hukum: 'shahih',
    },
    fadhilah:
      'Apabila seorang hamba mengucapkan doa ini ketika masuk masjid, setan berkata: "Ia telah dijaga dariku sepanjang sisa hari ini" (HR. Abu Dawud no. 466; dishahihkan Al-Albani dalam Shahih Sunan Abi Dawud no. 466 & Shahih Al-Kalim Ath-Thayyib no. 61).',
    status: 'reviewed',
  },
  {
    id: 'doa-masuk-masjid',
    judul: 'Doa Masuk Masjid (Memohon Pintu Rahmat)',
    penggalan: [
      buildPenggalan(
        tMus1652.slice(39, 44),
        'Allāhummaftah lī abwāba rahmatik.',
        'Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.',
        ['Ya Allah', 'bukakanlah', 'untukku', 'pintu-pintu', 'rahmat-Mu'],
        'masuk-masjid-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '713',
      perawi: 'Abu Humaid atau Abu Usaid As-Sa‘idi',
    },
    derajat: 'shahih',
    catatan:
      'Disunnahkan mendahulukan kaki kanan serta bershalawat dan mengucapkan salam kepada Nabi ﷺ sebelum membaca doa ini berdasarkan HR. Abu Dawud no. 465 & Ibnu Majah no. 772 (dishahihkan Al-Albani).',
    status: 'reviewed',
  },
  {
    id: 'doa-keluar-masjid',
    judul: 'Doa Keluar Masjid',
    penggalan: [
      buildPenggalan(
        tMus1652.slice(47, 52),
        'Allāhumma innī as’aluka min fadhlik.',
        'Ya Allah, sesungguhnya aku memohon kepada-Mu sebagian dari karunia-Mu.',
        ['Ya Allah', 'sesungguhnya aku', 'memohon kepada-Mu', 'dari', 'karunia-Mu'],
        'keluar-masjid-1'
      ),
      buildPenggalan(
        tIbm773.slice(49, 54),
        'Allāhumma‘shimnī minasy-syaythānir-rajīm.',
        'Ya Allah, lindungilah aku dari godaan setan yang terkutuk.',
        ['Ya Allah', 'lindungilah (jagalah) aku', 'dari', 'setan', 'yang terkutuk'],
        'keluar-masjid-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '713',
      perawi: 'Abu Humaid / Abu Usaid & Abu Hurairah',
    },
    derajat: 'shahih',
    catatan:
      'Penggalan 1 berasal dari Shahih Muslim no. 713, sedangkan penggalan 2 berasal dari Sunan Ibni Majah no. 773 (dishahihkan Al-Albani dalam Shahih Sunan Ibni Majah no. 627), sebagaimana dihimpun dalam Hisnul Muslim no. 21. Disunnahkan pula bershalawat dan salam kepada Nabi ﷺ ketika keluar masjid.',
    status: 'reviewed',
  },
  {
    id: 'dzikir-saat-adzan',
    judul: 'Dzikir Ketika Mendengar Muadzin Mengucapkan Syahadat Adzan',
    penggalan: [
      buildPenggalan(
        [tMus851[86], ...tMus851.slice(52, 58)],
        'Wa anā asyhadu an lā ilāha illallāhu',
        'Dan aku pun bersaksi bahwa tidak ada tuhan yang berhak disembah selain Allah',
        ['Dan aku', 'bersaksi', 'bahwa', 'tidak ada', 'tuhan (yang berhak disembah)', 'selain', 'Allah'],
        'saat-adzan-1'
      ),
      buildPenggalan(
        tMus851.slice(58, 66),
        'wahdahū lā syarīka lah, wa anna Muhammadan ‘abduhū wa rasūluh,',
        'semata, tidak ada sekutu bagi-Nya, dan bahwa Muhammad adalah hamba-Nya dan utusan-Nya.',
        ['semata', 'tidak ada', 'sekutu', 'bagi-Nya', 'dan bahwa', 'Muhammad', 'hamba-Nya', 'dan utusan-Nya'],
        'saat-adzan-2'
      ),
      buildPenggalan(
        tMus851.slice(66, 73),
        'radhītu billāhi Rabban, wa bi-Muhammadin rasūlan, wa bil-Islāmi dīnā.',
        'Aku ridha Allah sebagai Tuhan, Muhammad sebagai Rasul, dan Islam sebagai agama.',
        [
          'aku ridha',
          'Allah',
          'sebagai Tuhan',
          'dan Muhammad',
          'sebagai Rasul',
          'serta Islam',
          'sebagai agama',
        ],
        'saat-adzan-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '386',
      perawi: 'Sa‘ad bin Abi Waqqash',
    },
    derajat: 'shahih',
    fadhilah:
      'Barang siapa mengucapkannya ketika mendengar muadzin (seusai muadzin mengumandangkan syahadat), maka diampuni dosanya (HR. Muslim no. 386). Sebelumnya, pendengar adzan menirukan ucapan muadzin kecuali pada "Hayya ‘alash-shalāh" dan "Hayya ‘alal-falāh" dijawab dengan "Lā hawla wa lā quwwata illā billāh" (HR. Al-Bukhari no. 611 & Muslim no. 385).',
    status: 'reviewed',
  },
  {
    id: 'doa-setelah-adzan',
    judul: 'Doa Setelah Adzan',
    penggalan: [
      buildPenggalan(
        tBuk614.slice(32, 39),
        'Allāhumma Rabba hādzihid-da‘watit-tāmmati wash-shalātil-qā’imah,',
        'Ya Allah, Tuhan pemilik panggilan yang sempurna ini dan shalat yang akan didirikan,',
        [
          'Ya Allah',
          'Tuhan pemilik',
          'ini',
          'panggilan (adzan)',
          'yang sempurna',
          'dan shalat',
          'yang akan didirikan',
        ],
        'setelah-adzan-1'
      ),
      buildPenggalan(
        tBuk614.slice(39, 43),
        'āti Muhammadanil-wasīlata wal-fadhīlah,',
        'berikanlah kepada Muhammad Al-Wasilah (derajat tertinggi di surga) dan keutamaan,',
        ['berikanlah', 'kepada Muhammad', 'Al-Wasilah (kedudukan tertinggi di surga)', 'dan keutamaan'],
        'setelah-adzan-2'
      ),
      buildPenggalan(
        tBuk614.slice(43, 48),
        'wab‘atshu maqāman mahmūdanilladzī wa‘adtah.',
        'serta bangkitkanlah beliau pada kedudukan terpuji yang telah Engkau janjikan kepadanya.',
        ['dan bangkitkanlah beliau', 'pada kedudukan', 'yang terpuji', 'yang', 'telah Engkau janjikan kepadanya'],
        'setelah-adzan-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '614',
      perawi: 'Jabir bin Abdillah',
    },
    derajat: 'shahih',
    fadhilah:
      'Didahului dengan bershalawat kepada Nabi ﷺ setelah menjawab muadzin (HR. Muslim no. 384). Barang siapa membaca doa ini seusai mendengar adzan, maka ia berhak mendapatkan syafaat Nabi ﷺ pada hari kiamat (HR. Al-Bukhari no. 614).',
    catatan:
      'Tambahan populer di masyarakat "innaka lā tukhliful-mī‘ād" di akhir doa setelah adzan dinilai syadz (tidak shahih) oleh Syaikh Al-Albani dalam Irwa’ul Ghalil no. 243, sehingga tidak dimasukkan.',
    status: 'reviewed',
  },

  // ==========================================================================
  // 2. RUMAH & KELUARGA (`rumah-keluarga`)
  // ==========================================================================
  {
    id: 'doa-keluar-rumah-tawakkal',
    judul: 'Doa Keluar Rumah (Bertawakkal kepada Allah)',
    penggalan: [
      buildPenggalan(
        tAd5095.slice(37, 42),
        'Bismillāhi tawakkaltu ‘alallāh,',
        'Dengan nama Allah, aku bertawakkal kepada Allah,',
        ['Dengan nama', 'Allah', 'aku bertawakkal', 'kepada', 'Allah'],
        'keluar-rumah-1'
      ),
      buildPenggalan(
        tAd5095.slice(42, 48),
        'lā hawla wa lā quwwata illā billāh.',
        'tidak ada daya dan tidak ada kekuatan melainkan dengan pertolongan Allah.',
        ['tidak ada', 'daya', 'dan tidak ada', 'kekuatan', 'melainkan', 'dengan pertolongan Allah'],
        'keluar-rumah-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '5095',
      perawi: 'Anas bin Malik',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '5095',
      hukum: 'shahih',
    },
    fadhilah:
      'Dikatakan kepadanya saat itu: "Engkau telah diberi petunjuk, telah dicukupi, dan telah dilindungi," sehingga setan-setan menyingkir darinya (HR. Abu Dawud no. 5095 & At-Tirmidzi no. 3426; dishahihkan Al-Albani).',
    status: 'reviewed',
  },
  {
    id: 'doa-keluar-rumah-perlindungan',
    judul: 'Doa Keluar Rumah (Berlindung dari Kesesatan dan Kezaliman)',
    penggalan: [
      buildPenggalan(
        tAd5094.slice(30, 38),
        'Allāhumma innī a‘ūdzu bika an adhilla aw udhalla,',
        'Ya Allah, sesungguhnya aku berlindung kepada-Mu agar aku tidak tersesat atau disesatkan,',
        ['Ya Allah', 'sesungguhnya aku', 'berlindung', 'kepada-Mu', 'agar tidak', 'aku tersesat', 'atau', 'aku disesatkan'],
        'keluar-rumah-audzu-1'
      ),
      buildPenggalan(
        tAd5094.slice(38, 46),
        'aw azilla aw uzalla, aw azhlima aw uzhlama,',
        'atau tergelincir atau digelincirkan, atau berbuat zalim atau dizalimi,',
        ['atau', 'aku tergelincir', 'atau', 'aku digelincirkan', 'atau', 'aku menzalimi', 'atau', 'aku dizalimi'],
        'keluar-rumah-audzu-2'
      ),
      buildPenggalan(
        tAd5094.slice(46, 51),
        'aw ajhala aw yujhala ‘alayya.',
        'atau berbuat bodoh (kasar) atau diperlakukan bodoh oleh orang lain.',
        ['atau', 'aku berbuat bodoh', 'atau', 'diperlakukan bodoh', 'terhadapku'],
        'keluar-rumah-audzu-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '5094',
      perawi: 'Ummu Salamah',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '5094',
      hukum: 'shahih',
    },
    fadhilah:
      'Ummu Salamah radhiyallahu ‘anha menuturkan bahwa tidaklah Nabi ﷺ keluar dari rumahnya melainkan beliau mengarahkan pandangannya ke langit lalu membaca doa ini (HR. Abu Dawud no. 5094, At-Tirmidzi no. 3427, An-Nasa’i no. 5486 & Ibnu Majah no. 3884; dishahihkan Al-Albani).',
    status: 'reviewed',
  },
  {
    id: 'dzikir-masuk-rumah',
    judul: 'Bacaan Ketika Masuk Rumah',
    penggalan: [
      buildPenggalan(
        tAd5095.slice(37, 39),
        'Bismillāh.',
        'Dengan nama Allah.',
        ['Dengan nama', 'Allah'],
        'masuk-rumah-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2018',
      perawi: 'Jabir bin Abdillah',
    },
    derajat: 'shahih',
    fadhilah:
      'Apabila seseorang masuk ke rumahnya lalu menyebut nama Allah ("Bismillāh") ketika masuk dan ketika makan, setan berkata (kepada teman-temannya): "Tidak ada tempat bermalam dan tidak ada makan malam bagi kalian" (HR. Muslim no. 2018), kemudian dilanjutkan mengucapkan salam kepada penghuni rumah (QS. An-Nur: 61).',
    catatan:
      'Adapun hadits populer "Bismillāhi walajnā, wa bismillāhi kharajnā, wa ‘alā Rabbinā tawakkalnā" (HR. Abu Dawud no. 5096) dinilai dha‘if oleh Syaikh Al-Albani dalam Dha‘if Sunan Abi Dawud no. 5096 & Silsilah Al-Ahadits Adh-Dha‘ifah no. 5832 sehingga tidak dimasukkan.',
    status: 'reviewed',
  },
  {
    id: 'doa-untuk-pengantin',
    judul: 'Doa untuk Pengantin Baru',
    penggalan: [
      buildPenggalan(
        tAd2130.slice(30, 35),
        'Bārakallāhu laka wa bāraka ‘alayka,',
        'Semoga Allah memberkahimu di kala bahagia dan memberkahimu di kala menghadapi ujian,',
        ['Semoga memberkahi', 'Allah', 'bagimu', 'dan memberkahi', 'atasmu'],
        'pengantin-1'
      ),
      buildPenggalan(
        tAd2130.slice(35, 39),
        'wa jama‘a baynakumā fī khayr.',
        'serta menghimpun kalian berdua dalam kebaikan.',
        ['dan menghimpun', 'di antara kalian berdua', 'dalam', 'kebaikan'],
        'pengantin-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '2130',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '2130',
      hukum: 'shahih',
    },
    catatan: 'Juga diriwayatkan dalam Sunan At-Tirmidzi no. 1091 & Sunan Ibni Majah no. 1905 (dishahihkan Al-Albani). Untuk mendoakan mempelai perempuan dapat dibaca "Bārakallāhu laki wa bāraka ‘alayki…".',
    status: 'reviewed',
  },
  {
    id: 'doa-hubungan-suami-istri',
    judul: 'Doa Sebelum Berhubungan Suami Istri',
    penggalan: [
      buildPenggalan(
        tBuk141.slice(35, 40),
        'Bismillāh, Allāhumma jannibnasy-syaythāna,',
        'Dengan nama Allah. Ya Allah, jauhkanlah kami dari gangguan setan,',
        ['Dengan nama', 'Allah', 'Ya Allah', 'jauhkanlah kami', 'dari setan'],
        'jima-1'
      ),
      buildPenggalan(
        tBuk141.slice(40, 44),
        'wa jannibisy-syaythāna mā razaqtanā.',
        'dan jauhkanlah setan dari rezeki (anak) yang Engkau anugerahkan kepada kami.',
        ['dan jauhkanlah', 'setan', 'dari apa (anak) yang', 'Engkau rezekikan kepada kami'],
        'jima-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '141',
      perawi: 'Abdullah bin Abbas',
    },
    derajat: 'shahih',
    fadhilah:
      'Jika ditakdirkan lahir seorang anak dari hubungan keduanya saat itu, maka setan tidak akan dapat mencelakakannya selamanya (HR. Al-Bukhari no. 141, 6388 & Muslim no. 1434).',
    status: 'reviewed',
  },
  {
    id: 'doa-perlindungan-anak',
    judul: 'Doa Memohon Perlindungan untuk Anak',
    penggalan: [
      buildPenggalan(
        tAd4737.slice(30, 34),
        'U‘īdzukumā bikalimātillāhit-tāmmah,',
        'Aku memohonkan perlindungan untuk kalian berdua dengan kalimat-kalimat Allah yang sempurna,',
        ['Aku memohonkan perlindungan untuk kalian berdua', 'dengan kalimat-kalimat', 'Allah', 'yang sempurna'],
        'anak-1'
      ),
      buildPenggalan(
        tAd4737.slice(34, 38),
        'min kulli syaythānin wa hāmmah,',
        'dari setiap gangguan setan dan binatang berbisa,',
        ['dari', 'setiap', 'setan', 'dan binatang berbisa (mematikan)'],
        'anak-2'
      ),
      buildPenggalan(
        tAd4737.slice(38, 42),
        'wa min kulli ‘aynin lāmmah.',
        'serta dari setiap pandangan mata yang buruk (‘ain).',
        ['dan dari', 'setiap', 'pandangan mata', 'yang menimpakan keburukan (‘ain)'],
        'anak-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '3371',
      perawi: 'Abdullah bin Abbas',
    },
    derajat: 'shahih',
    fadhilah:
      'Nabi ﷺ biasa memohonkan perlindungan dengan doa ini untuk Al-Hasan dan Al-Husain, seraya bersabda bahwa Nabi Ibrahim ‘alaihis-salam dahulu memohonkan perlindungan dengannya untuk Isma‘il dan Ishaq (HR. Al-Bukhari no. 3371).',
    catatan:
      'Lafaz "U‘īdzukumā" mengikuti riwayat Abu Dzarr dalam Shahih Al-Bukhari no. 3371 (lihat Fathul Bari) serta Sunan Abi Dawud no. 4737 & At-Tirmidzi no. 2060 (dishahihkan Al-Albani). Untuk satu anak laki-laki dibaca "U‘īdzuka…", satu anak perempuan "U‘īdzuki…", dan tiga anak atau lebih "U‘īdzukum…".',
    status: 'reviewed',
  },
  {
    id: 'doa-kafaratul-majelis',
    judul: 'Doa Penutup Majelis (Kafaratul Majelis)',
    penggalan: [
      buildPenggalan(
        tTir3433.slice(57, 60),
        'Subhānakallāhumma wa bihamdika,',
        'Mahasuci Engkau ya Allah, dan dengan memuji-Mu,',
        ['Mahasuci Engkau', 'ya Allah', 'dan dengan memuji-Mu'],
        'majelis-1'
      ),
      buildPenggalan(
        tTir3433.slice(60, 66),
        'asyhadu an lā ilāha illā anta,',
        'aku bersaksi bahwa tidak ada tuhan yang berhak disembah selain Engkau,',
        ['aku bersaksi', 'bahwa', 'tidak ada', 'tuhan (yang berhak disembah)', 'selain', 'Engkau'],
        'majelis-2'
      ),
      buildPenggalan(
        tTir3433.slice(66, 69),
        'astaghfiruka wa atūbu ilayk.',
        'aku memohon ampun kepada-Mu dan bertaubat kepada-Mu.',
        ['aku memohon ampun kepada-Mu', 'dan aku bertaubat', 'kepada-Mu'],
        'majelis-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan At-Tirmidzi',
      nomor: '3433',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan At-Tirmidzi',
      nomor: '3433',
      hukum: 'shahih',
    },
    fadhilah:
      'Barang siapa duduk di suatu majelis lalu banyak senda gurau atau kekeliruan ucapan di dalamnya, kemudian sebelum bangkit dari majelis itu ia membaca doa ini, niscaya diampuni kesalahan yang terjadi di majelis tersebut (HR. At-Tirmidzi no. 3433 & Abu Dawud no. 4859; dishahihkan Al-Albani).',
    status: 'reviewed',
  },

  // ==========================================================================
  // 3. MAKAN & MINUM (`makan-minum`)
  // ==========================================================================
  {
    id: 'doa-sebelum-makan',
    judul: 'Bacaan Sebelum Makan dan Minum',
    penggalan: [
      buildPenggalan(
        tAd3767.slice(58, 60),
        'Bismillāh.',
        'Dengan nama Allah.',
        ['Dengan nama', 'Allah'],
        'sebelum-makan-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '5376',
      perawi: 'Umar bin Abi Salamah',
    },
    derajat: 'shahih',
    fadhilah:
      'Rasulullah ﷺ bersabda kepada Umar bin Abi Salamah: "Wahai anakku, sebutlah nama Allah (ucapkanlah Bismillāh), makanlah dengan tangan kananmu, dan makanlah dari makanan yang terdekat darimu" (HR. Al-Bukhari no. 5376 & Muslim no. 2022).',
    catatan:
      'Adapun doa populer sebelum makan "Allāhumma bārik lanā fīmā razaqtanā wa qinā ‘adzāban-nār" dinilai dha‘if jiddan oleh Syaikh Al-Albani (Dha‘if Al-Jami‘ no. 4311), sehingga sunnah yang shahih adalah mengucapkan "Bismillāh".',
    status: 'reviewed',
  },
  {
    id: 'doa-lupa-bismillah-makan',
    judul: 'Bacaan Ketika Lupa Mengucap Bismillah di Awal Makan',
    penggalan: [
      buildPenggalan(
        tAd3767.slice(58, 62),
        'Bismillāhi awwalahū wa ākhirah.',
        'Dengan nama Allah pada awalnya dan pada akhirnya.',
        ['Dengan nama', 'Allah', 'pada awalnya', 'dan pada akhirnya'],
        'lupa-bismillah-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '3767',
      perawi: 'Aisyah',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '3767',
      hukum: 'shahih',
    },
    catatan:
      'Lafaz mengikuti Sunan Abi Dawud no. 3767 ("Bismillāhi awwalahū wa ākhirah"); terdapat pula varian shahih dalam Sunan At-Tirmidzi no. 1858 ("Bismillāhi fī awwalihī wa ākhirih", dishahihkan Al-Albani dalam Irwa’ul Ghalil no. 1965).',
    status: 'reviewed',
  },
  {
    id: 'doa-sesudah-makan',
    judul: 'Doa Sesudah Makan dan Minum',
    penggalan: [
      buildPenggalan(
        tBuk5458.slice(25, 31),
        'Al-hamdulillāhi katsīran thayyiban mubārakan fīhi,',
        'Segala puji bagi Allah dengan pujian yang banyak, baik, lagi penuh keberkahan di dalamnya,',
        ['Segala puji', 'bagi Allah', 'dengan pujian yang banyak', 'yang baik (tulus)', 'lagi diberkahi', 'di dalamnya'],
        'sesudah-makan-1'
      ),
      buildPenggalan(
        tBuk5458.slice(31, 39),
        'ghayra makfiyyin wa lā muwadda‘in wa lā mustaghnan ‘anhu Rabbanā.',
        'pujian yang tidak pernah dianggap cukup, tidak ditinggalkan, dan tidak pernah tidak dibutuhkan, wahai Tuhan kami.',
        [
          'bukan (karunia/pujian) yang',
          'dianggap sudah cukup (ditolak)',
          'dan tidak pula',
          'ditinggalkan',
          'serta tidak pernah',
          'merasa tidak butuh',
          'kepada-Nya',
          'wahai Tuhan kami',
        ],
        'sesudah-makan-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '5458',
      perawi: 'Abu Umamah Al-Bahili',
    },
    derajat: 'shahih',
    fadhilah:
      'Sesungguhnya Allah ridha kepada seorang hamba yang memakan makanan lalu memuji-Nya atas makanan itu, dan meminum minuman lalu memuji-Nya atas minuman itu (HR. Muslim no. 2734).',
    catatan:
      'Dipilih dari Shahih Al-Bukhari no. 5458 karena hadits populer "Al-hamdulillāhilladzī ath‘amanī hādzā wa razaqanīhi min ghayri hawlin minnī wa lā quwwah" (HR. At-Tirmidzi no. 3458 & Abu Dawud no. 4023) dinilai hasan saja oleh Syaikh Al-Albani (dikecualikan sesuai standar minimal Hasan Shahih / Shahih).',
    status: 'reviewed',
  },
  {
    id: 'doa-untuk-pemberi-makan',
    judul: 'Doa Tamu untuk Tuan Rumah yang Memberi Makan dan Minum',
    penggalan: [
      buildPenggalan(
        tMus5328.slice(81, 87),
        'Allāhumma bārik lahum fī mā razaqtahum,',
        'Ya Allah, berkahilah mereka pada rezeki yang telah Engkau anugerahkan kepada mereka,',
        ['Ya Allah', 'berkahilah', 'mereka', 'pada', 'apa yang', 'telah Engkau rezekikan kepada mereka'],
        'pemberi-makan-1'
      ),
      buildPenggalan(
        tMus5328.slice(87, 90),
        'waghfir lahum warhamhum.',
        'ampunilah mereka, dan rahmatilah mereka.',
        ['dan ampunilah', 'mereka', 'serta rahmatilah mereka'],
        'pemberi-makan-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2042',
      perawi: 'Abdullah bin Busr',
    },
    derajat: 'shahih',
    status: 'reviewed',
  },
  {
    id: 'doa-berbuka-di-rumah-orang',
    judul: 'Doa untuk Tuan Rumah yang Menghidangkan Jamuan Berbuka / Makan',
    penggalan: [
      buildPenggalan(
        tAd3854.slice(35, 38),
        'Afthara ‘indakumush-shā’imūn,',
        'Semoga orang-orang yang berpuasa berbuka di tempat kalian,',
        ['Telah (semoga) berbuka', 'di tempat kalian', 'orang-orang yang berpuasa'],
        'jamuan-buka-1'
      ),
      buildPenggalan(
        tAd3854.slice(38, 41),
        'wa akala tha‘āmakumul-abrār,',
        'orang-orang yang shalih menyantap hidangan kalian,',
        ['dan menyantap', 'makanan kalian', 'orang-orang yang baik (shalih)'],
        'jamuan-buka-2'
      ),
      buildPenggalan(
        tAd3854.slice(41, 44),
        'wa shallat ‘alaykumul-malā’ikah.',
        'dan para malaikat mendoakan ampunan serta keberkahan bagi kalian.',
        ['serta mendoakan', 'atas kalian', 'para malaikat'],
        'jamuan-buka-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '3854',
      perawi: 'Anas bin Malik',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '3854',
      hukum: 'shahih',
    },
    catatan:
      'Juga dishahihkan Al-Albani dalam Shahih Al-Jami‘ no. 1137. Adapun doa buka puasa pribadi "Dzahabazh-zhama’u…" (HR. Abu Dawud no. 2357) dinilai hasan saja oleh Al-Albani, dan "Allāhumma laka shumtu…" (HR. Abu Dawud no. 2358) dinilai dha‘if; rinciannya dicantumkan pada lampiran transparansi review.',
    status: 'reviewed',
  },

  // ==========================================================================
  // 4. PAKAIAN (`pakaian`)
  // ==========================================================================
  {
    id: 'doa-memakai-pakaian-baru',
    judul: 'Doa Memakai Pakaian Baru',
    penggalan: [
      buildPenggalan(
        tAd4020.slice(35, 40),
        'Allāhumma lakal-hamdu anta kasawtanīhi,',
        'Ya Allah, hanya bagi-Mu segala puji; Engkaulah yang telah memakaikan pakaian ini kepadaku.',
        ['Ya Allah', 'bagi-Mu', 'segala puji', 'Engkaulah', 'yang memakaikannya kepadaku'],
        'pakaian-baru-1'
      ),
      buildPenggalan(
        tAd4020.slice(40, 47),
        'as’aluka min khayrihī wa khayri mā shuni‘a lah,',
        'Aku memohon kepada-Mu kebaikan pakaian ini dan kebaikan tujuan pakaian ini dibuat,',
        ['aku memohon kepada-Mu', 'dari', 'kebaikannya', 'dan kebaikan', 'apa (tujuan) yang', 'ia dibuat', 'untuknya'],
        'pakaian-baru-2'
      ),
      buildPenggalan(
        tAd4020.slice(47, 55),
        'wa a‘ūdzu bika min syarrihī wa syarri mā shuni‘a lah.',
        'dan aku berlindung kepada-Mu dari keburukan pakaian ini serta keburukan tujuan pakaian ini dibuat.',
        ['dan aku berlindung', 'kepada-Mu', 'dari', 'keburukannya', 'dan keburukan', 'apa (tujuan) yang', 'ia dibuat', 'untuknya'],
        'pakaian-baru-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '4020',
      perawi: 'Abu Sa‘id Al-Khudri',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '4020',
      hukum: 'shahih',
    },
    catatan:
      'Juga diriwayatkan dalam Sunan At-Tirmidzi no. 1767 (dishahihkan Al-Albani). Adapun doa memakai pakaian harian "Al-hamdulillāhilladzī kasānī hādzā…" (HR. Abu Dawud no. 4023) dinilai hasan saja oleh Syaikh Al-Albani sehingga tidak dimasukkan.',
    status: 'reviewed',
  },
  {
    id: 'doa-untuk-pemakai-pakaian-baru-tubli',
    judul: 'Doa untuk Orang yang Memakai Pakaian Baru (Tublī wa Yukhlifullāh)',
    penggalan: [
      buildPenggalan(
        tAd4020.slice(72, 76),
        'Tublī wa yukhlifullāhu ta‘ālā.',
        'Semoga engkau memakainya hingga usang dan semoga Allah Ta‘ala menggantinya dengan yang baru.',
        ['Semoga engkau memakainya hingga usang', 'dan semoga menggantinya', 'Allah', 'Yang Mahatinggi'],
        'tubli-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '4020',
      perawi: 'Abu Nadhirah dari para sahabat Nabi ﷺ',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '4020',
      hukum: 'shahih',
    },
    catatan: 'Bila ditujukan kepada perempuan, dhamir mukhathabahnya dapat dibaca "Tublīna wa yukhlifullāhu ta‘ālā".',
    status: 'reviewed',
  },
  {
    id: 'doa-untuk-pemakai-pakaian-baru-ilbas',
    judul: 'Doa untuk Orang yang Memakai Pakaian Baru (Ilbas Jadīdan)',
    penggalan: [
      buildPenggalan(
        tIbm3558.slice(39, 45),
        'Ilbas jadīdan, wa ‘isy hamīdan, wa mut syahīdā.',
        'Pakailah pakaian yang baru, hiduplah dengan terpuji, dan wafatlah dalam keadaan syahid.',
        [
          'Pakailah',
          'pakaian yang baru',
          'dan hiduplah',
          'dalam keadaan terpuji',
          'serta wafatlah',
          'dalam keadaan syahid',
        ],
        'ilbas-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Ibni Majah',
      nomor: '3558',
      perawi: 'Abdullah bin Umar',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Ibni Majah',
      nomor: '2878',
      hukum: 'shahih',
    },
    catatan: 'Bila ditujukan kepada perempuan, dapat dibaca "Ilbasī jadīdan, wa ‘īsyī hamīdan, wa mūtī syahīdah".',
    status: 'reviewed',
  },
  {
    id: 'dzikir-melepas-pakaian',
    judul: 'Bacaan Ketika Melepas Pakaian',
    penggalan: [
      buildPenggalan(
        tTir606.slice(56, 58),
        'Bismillāh.',
        'Dengan nama Allah.',
        ['Dengan nama', 'Allah'],
        'melepas-pakaian-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan At-Tirmidzi',
      nomor: '606',
      perawi: 'Anas bin Malik & Ali bin Abi Thalib',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: "Shahih Al-Jami'",
      nomor: '3610',
      hukum: 'shahih',
    },
    fadhilah:
      'Rasulullah ﷺ bersabda: "Penghalang antara pandangan jin dan aurat anak Adam ketika seseorang melepas pakaiannya adalah mengucapkan: Bismillāh" (HR. Ath-Thabarani dalam Al-Mu‘jam Al-Ausath dari Anas bin Malik; dishahihkan Al-Albani dalam Shahih Al-Jami‘ no. 3610 & Irwa’ul Ghalil no. 50).',
    status: 'reviewed',
  },

  // ==========================================================================
  // 5. SAFAR & KENDARAAN (`safar-kendaraan`)
  // ==========================================================================
  {
    id: 'doa-naik-kendaraan',
    judul: 'Doa Naik Kendaraan',
    penggalan: [
      buildPenggalan(
        [...tAd2602.slice(28, 30), ...tAd2602.slice(35, 37)],
        'Bismillāh. Al-hamdulillāh.',
        'Dengan nama Allah (saat naik). Segala puji bagi Allah (saat telah duduk tenang).',
        ['Dengan nama', 'Allah', 'Segala puji', 'bagi Allah'],
        'kendaraan-1'
      ),
      buildPenggalan(
        tAd2602.slice(39, 44),
        'Subhānalladzī sakhkhara lanā hādzā',
        'Mahasuci Tuhan yang telah menundukkan kendaraan ini untuk kami,',
        ['Mahasuci', 'Tuhan yang', 'telah menundukkan', 'untuk kami', 'kendaraan ini'],
        'kendaraan-2'
      ),
      buildPenggalan(
        tAd2602.slice(44, 52),
        'wa mā kunnā lahū muqrinīn, wa innā ilā Rabbinā lamunqalibūn.',
        'padahal kami sebelumnya tidak mampu menguasainya, dan sesungguhnya kami pasti akan kembali kepada Tuhan kami.',
        [
          'padahal tidaklah',
          'kami sebelumnya',
          'terhadapnya',
          'mampu menguasai',
          'dan sesungguhnya kami',
          'kepada',
          'Tuhan kami',
          'benar-benar akan kembali',
        ],
        'kendaraan-3'
      ),
      buildPenggalan(
        [tAd2602[35], tAd2602[36], tAd2602[35], tAd2602[36], tAd2602[35], tAd2602[36]],
        'Al-hamdulillāh, Al-hamdulillāh, Al-hamdulillāh,',
        'Segala puji bagi Allah, segala puji bagi Allah, segala puji bagi Allah,',
        ['Segala puji', 'bagi Allah', 'segala puji', 'bagi Allah', 'segala puji', 'bagi Allah'],
        'kendaraan-4'
      ),
      buildPenggalan(
        [tAd2602[60], tAd2602[61], tAd2602[60], tAd2602[61], tAd2602[60], tAd2602[61]],
        'Allāhu akbar, Allāhu akbar, Allāhu akbar,',
        'Allah Mahabesar, Allah Mahabesar, Allah Mahabesar,',
        ['Allah', 'Mahabesar', 'Allah', 'Mahabesar', 'Allah', 'Mahabesar'],
        'kendaraan-5'
      ),
      buildPenggalan(
        tAd2602.slice(66, 72),
        'Subhānaka innī zhalamtu nafsī faghfir lī,',
        'Mahasuci Engkau (ya Allah), sesungguhnya aku telah menzalimi diriku sendiri, maka ampunilah aku;',
        ['Mahasuci Engkau', 'sesungguhnya aku', 'telah menzalimi', 'diriku sendiri', 'maka ampunilah', 'aku'],
        'kendaraan-6'
      ),
      buildPenggalan(
        tAd2602.slice(72, 78),
        'fa-innahū lā yaghfirudz-dzunūba illā anta.',
        'karena sesungguhnya tidak ada yang dapat mengampuni dosa-dosa selain Engkau.',
        ['karena sesungguhnya', 'tidak ada', 'yang mengampuni', 'dosa-dosa', 'selain', 'Engkau'],
        'kendaraan-7'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '2602',
      perawi: 'Ali bin Abi Thalib',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '2602',
      hukum: 'shahih',
    },
    fadhilah:
      'Nabi ﷺ tersenyum seusai membacanya, lalu bersabda: "Sesungguhnya Tuhanmu kagum (ridha) kepada hamba-Nya apabila ia berdoa: Ampunilah dosa-dosaku, karena ia tahu bahwa tidak ada yang dapat mengampuni dosa selain Aku" (HR. Abu Dawud no. 2602 & At-Tirmidzi no. 3446; dishahihkan Al-Albani).',
    status: 'reviewed',
  },
  {
    id: 'doa-safar',
    judul: 'Doa Bepergian (Safar)',
    penggalan: [
      buildPenggalan(
        [tAd2602[60], tAd2602[61], tAd2602[60], tAd2602[61], tAd2602[60], tAd2602[61]],
        'Allāhu akbar, Allāhu akbar, Allāhu akbar.',
        'Allah Mahabesar, Allah Mahabesar, Allah Mahabesar.',
        ['Allah', 'Mahabesar', 'Allah', 'Mahabesar', 'Allah', 'Mahabesar'],
        'safar-1'
      ),
      buildPenggalan(
        tMus3275.slice(43, 48),
        'Subhānalladzī sakhkhara lanā hādzā',
        'Mahasuci Tuhan yang telah menundukkan kendaraan ini untuk kami,',
        ['Mahasuci', 'Tuhan yang', 'telah menundukkan', 'untuk kami', 'kendaraan ini'],
        'safar-2'
      ),
      buildPenggalan(
        tMus3275.slice(48, 56),
        'wa mā kunnā lahū muqrinīn, wa innā ilā Rabbinā lamunqalibūn.',
        'padahal kami sebelumnya tidak mampu menguasainya, dan sesungguhnya kami pasti akan kembali kepada Tuhan kami.',
        [
          'padahal tidaklah',
          'kami sebelumnya',
          'terhadapnya',
          'mampu menguasai',
          'dan sesungguhnya kami',
          'kepada',
          'Tuhan kami',
          'benar-benar akan kembali',
        ],
        'safar-3'
      ),
      buildPenggalan(
        tMus3275.slice(56, 64),
        'Allāhumma innā nas’aluka fī safarinā hādzal-birra wat-taqwā,',
        'Ya Allah, sesungguhnya kami memohon kepada-Mu dalam perjalanan kami ini kebajikan dan ketakwaan,',
        [
          'Ya Allah',
          'sesungguhnya kami',
          'memohon kepada-Mu',
          'dalam',
          'perjalanan kami',
          'ini',
          'kebajikan',
          'dan ketakwaan',
        ],
        'safar-4'
      ),
      buildPenggalan(
        tMus3275.slice(64, 68),
        'wa minal-‘amali mā tardhā.',
        'serta amal perbuatan yang Engkau ridhai.',
        ['dan dari', 'amal perbuatan', 'apa yang', 'Engkau ridhai'],
        'safar-5'
      ),
      buildPenggalan(
        tMus3275.slice(68, 76),
        'Allāhumma hawwin ‘alaynā safaranā hādzā wathwi ‘annā bu‘dah.',
        'Ya Allah, mudahkanlah perjalanan kami ini bagi kami dan dekatkanlah jaraknya yang jauh dari kami.',
        [
          'Ya Allah',
          'mudahkanlah (ringankanlah)',
          'atas kami',
          'perjalanan kami',
          'ini',
          'dan lipatlah (dekatkanlah)',
          'dari kami',
          'jauhnya jaraknya',
        ],
        'safar-6'
      ),
      buildPenggalan(
        tMus3275.slice(76, 84),
        'Allāhumma antash-shāhibu fis-safari wal-khalīfatu fil-ahl.',
        'Ya Allah, Engkaulah teman pelindung dalam perjalanan dan penjaga pengganti bagi keluarga yang ditinggalkan.',
        [
          'Ya Allah',
          'Engkaulah',
          'pendamping (pelindung)',
          'dalam',
          'perjalanan',
          'dan pengganti (penjaga)',
          'pada',
          'keluarga',
        ],
        'safar-7'
      ),
      buildPenggalan(
        tMus3275.slice(84, 91),
        'Allāhumma innī a‘ūdzu bika min wa‘tsā’is-safar,',
        'Ya Allah, sesungguhnya aku berlindung kepada-Mu dari beratnya kesulitan perjalanan,',
        ['Ya Allah', 'sesungguhnya aku', 'berlindung', 'kepada-Mu', 'dari', 'beratnya kesulitan', 'perjalanan'],
        'safar-8'
      ),
      buildPenggalan(
        tMus3275.slice(91, 98),
        'wa ka’ābatil-manzhari wa sū’il-munqalabi fil-māli wal-ahl.',
        'pemandangan yang menyedihkan, serta buruknya keadaan saat kembali pada harta dan keluarga.',
        [
          'dan kesedihan',
          'pemandangan',
          'serta buruknya',
          'tempat/keadaan kembali',
          'pada',
          'harta',
          'dan keluarga',
        ],
        'safar-9'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '1342',
      perawi: 'Abdullah bin Umar',
    },
    derajat: 'shahih',
    catatan:
      'Ketika kembali dari safar, Nabi ﷺ membaca doa ini pula lalu menambahkan: "Āyibūna tā’ibūna ‘ābidūna lirabbinā hāmidūn" (HR. Muslim no. 1342).',
    status: 'reviewed',
  },
  {
    id: 'doa-pulang-safar',
    judul: 'Dzikir Ketika Kembali / Pulang dari Safar',
    penggalan: [
      buildPenggalan(
        tBuk1797.slice(43, 51),
        'Lā ilāha illallāhu wahdahū lā syarīka lah,',
        'Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.',
        [
          'Tidak ada',
          'tuhan (yang berhak disembah)',
          'selain',
          'Allah',
          'semata',
          'tidak ada',
          'sekutu',
          'bagi-Nya',
        ],
        'pulang-safar-1'
      ),
      buildPenggalan(
        tBuk1797.slice(51, 60),
        'lahul-mulku wa lahul-hamdu wa huwa ‘alā kulli syay’in qadīr.',
        'Milik-Nya kerajaan dan bagi-Nya segala pujian, dan Dia Mahakuasa atas segala sesuatu.',
        [
          'milik-Nya',
          'kerajaan',
          'dan bagi-Nya',
          'segala pujian',
          'dan Dia',
          'atas',
          'segala',
          'sesuatu',
          'Mahakuasa',
        ],
        'pulang-safar-2'
      ),
      buildPenggalan(
        tBuk1797.slice(60, 66),
        'Āyibūna tā’ibūna ‘ābidūna sājidūna lirabbinā hāmidūn.',
        'Kami kembali dalam keadaan bertaubat, beribadah, bersujud, dan memuji Tuhan kami.',
        [
          'kami kembali',
          'dalam keadaan bertaubat',
          'beribadah',
          'bersujud',
          'kepada Tuhan kami',
          'memuji',
        ],
        'pulang-safar-3'
      ),
      buildPenggalan(
        tBuk1797.slice(66, 74),
        'Shadaqallāhu wa‘dah, wa nashara ‘abdah, wa hazamal-ahzāba wahdah.',
        'Allah telah menepati janji-Nya, menolong hamba-Nya, dan mengalahkan pasukan sekutu sendirian.',
        [
          'telah menepati',
          'Allah',
          'janji-Nya',
          'dan menolong',
          'hamba-Nya',
          'serta mengalahkan',
          'pasukan sekutu',
          'sendirian',
        ],
        'pulang-safar-4'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '1797',
      perawi: 'Abdullah bin Umar',
    },
    derajat: 'shahih',
    catatan:
      'Dibaca Nabi ﷺ seusai bertakbir 3× di setiap tanah tinggi ketika kembali dari perjalanan jauh, haji, atau umrah (HR. Al-Bukhari no. 1797 & Muslim no. 1344).',
    status: 'reviewed',
  },
  {
    id: 'doa-singgah-di-suatu-tempat',
    judul: 'Doa Ketika Singgah di Suatu Tempat',
    penggalan: [
      buildPenggalan(
        tMus6878.slice(61, 65),
        'A‘ūdzu bikalimātillāhit-tāmmāti',
        'Aku berlindung dengan kalimat-kalimat Allah yang sempurna',
        ['Aku berlindung', 'dengan kalimat-kalimat', 'Allah', 'yang sempurna'],
        'singgah-1'
      ),
      buildPenggalan(
        tMus6878.slice(65, 69),
        'min syarri mā khalaq.',
        'dari kejahatan makhluk yang Dia ciptakan.',
        ['dari', 'kejahatan', 'apa yang', 'Dia ciptakan'],
        'singgah-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2708',
      perawi: 'Khaulah binti Hakim As-Sulamiyyah',
    },
    derajat: 'shahih',
    fadhilah:
      'Barang siapa singgah di suatu tempat lalu mengucapkan doa ini, maka tidak ada sesuatu pun yang membahayakannya hingga ia beranjak pergi dari tempat persinggahannya itu (HR. Muslim no. 2708).',
    catatan:
      'Dipisahkan dari butir Dzikir Petang (`audzu-bikalimatillah-petang`, 3×) karena saat singgah di suatu tempat dalam perjalanan maupun di luar rumah dibaca 1× sesuai lafaz Shahih Muslim no. 2708.',
    status: 'reviewed',
  },
  {
    id: 'doa-melepas-musafir',
    judul: 'Doa Orang yang Ditinggalkan untuk Musafir',
    penggalan: [
      buildPenggalan(
        tAd2600.slice(33, 39),
        'Astawdi‘ullāha dīnaka wa amānataka wa khawātīma ‘amalik.',
        'Aku menitipkan kepada Allah agamamu, amanahmu, dan penutup-penutup amal perbuatanmu.',
        ['Aku menitipkan', 'kepada Allah', 'agamamu', 'dan amanahmu', 'serta penutup-penutup', 'amalmu'],
        'melepas-musafir-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '2600',
      perawi: 'Abdullah bin Umar',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '2600',
      hukum: 'shahih',
    },
    catatan: 'Juga diriwayatkan dalam Sunan At-Tirmidzi no. 3443 (dishahihkan Al-Albani). Untuk musafir perempuan, harakat kaf dapat dibaca kasrah ("dīnaki wa amānataki wa khawātīma ‘amalik").',
    status: 'reviewed',
  },
  {
    id: 'doa-bekal-taqwa-musafir',
    judul: 'Doa Mendoakan Bekal Takwa dan Kemudahan Kebaikan bagi Musafir',
    penggalan: [
      buildPenggalan(
        [...tTir3444.slice(34, 37), ...tTir3444.slice(40, 42)],
        'Zawwadakallāhut-taqwā, wa ghafara dzanbaka,',
        'Semoga Allah membekalimu dengan ketakwaan, mengampuni dosamu,',
        ['Semoga membekalimu', 'Allah', 'ketakwaan', 'dan mengampuni', 'dosamu'],
        'bekal-musafir-1'
      ),
      buildPenggalan(
        tTir3444.slice(48, 53),
        'wa yassara lakal-khayra haytsumā kunta.',
        'dan memudahkan kebaikan bagimu di mana pun engkau berada.',
        ['serta memudahkan', 'bagimu', 'kebaikan', 'di mana pun', 'engkau berada'],
        'bekal-musafir-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan At-Tirmidzi',
      nomor: '3444',
      perawi: 'Anas bin Malik',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan At-Tirmidzi',
      nomor: '3444',
      hukum: 'hasan shahih',
    },
    status: 'reviewed',
  },

  // ==========================================================================
  // 6. CUACA (`cuaca`)
  // ==========================================================================
  {
    id: 'doa-angin-kencang',
    judul: 'Doa Ketika Angin Bertiup Kencang',
    penggalan: [
      buildPenggalan(
        tMus2085.slice(36, 40),
        'Allāhumma innī as’aluka khayrahā,',
        'Ya Allah, sesungguhnya aku memohon kepada-Mu kebaikan angin ini,',
        ['Ya Allah', 'sesungguhnya aku', 'memohon kepada-Mu', 'kebaikannya (angin ini)'],
        'angin-1'
      ),
      buildPenggalan(
        tMus2085.slice(40, 47),
        'wa khayra mā fīhā, wa khayra mā ursilat bih,',
        'kebaikan apa yang terkandung di dalamnya, dan kebaikan tujuan angin ini diembuskan;',
        ['dan kebaikan', 'apa yang', 'ada di dalamnya', 'serta kebaikan', 'apa yang', 'ia dikirim', 'dengannya'],
        'angin-2'
      ),
      buildPenggalan(
        tMus2085.slice(47, 51),
        'wa a‘ūdzu bika min syarrihā,',
        'dan aku berlindung kepada-Mu dari keburukan angin ini,',
        ['dan aku berlindung', 'kepada-Mu', 'dari', 'keburukannya (angin ini)'],
        'angin-3'
      ),
      buildPenggalan(
        tMus2085.slice(51, 58),
        'wa syarri mā fīhā, wa syarri mā ursilat bih.',
        'keburukan apa yang terkandung di dalamnya, serta keburukan tujuan angin ini diembuskan.',
        ['dan keburukan', 'apa yang', 'ada di dalamnya', 'serta keburukan', 'apa yang', 'ia dikirim', 'dengannya'],
        'angin-4'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '899',
      perawi: 'Aisyah',
    },
    derajat: 'shahih',
    status: 'reviewed',
  },
  {
    id: 'doa-memohon-hujan-aghitsna',
    judul: 'Doa Memohon Turunnya Hujan (Allāhumma Aghitsnā)',
    penggalan: [
      buildPenggalan(
        tBuk1014.slice(65, 67),
        'Allāhumma aghitsnā.',
        'Ya Allah, turunkanlah hujan (pertolongan) kepada kami.',
        ['Ya Allah', 'turunkanlah hujan (tolonglah) kami'],
        'aghitsna-1'
      ),
    ],
    ulang: 3,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '1014',
      perawi: 'Anas bin Malik',
    },
    derajat: 'shahih',
    catatan: 'Nabi ﷺ mengangkat kedua tangannya lalu mengulanginya 3× dalam Shahih Al-Bukhari no. 1014 & Shahih Muslim no. 897.',
    status: 'reviewed',
  },
  {
    id: 'doa-memohon-hujan-ghaytsan',
    judul: 'Doa Memohon Hujan yang Bermanfaat dan Menyuburkan',
    penggalan: [
      buildPenggalan(
        tAd1169.slice(27, 33),
        'Allāhummasqinā ghaytsan mughītsan marī’an marī‘an,',
        'Ya Allah, siramilah kami dengan hujan yang menyelamatkan, menyejukkan, lagi menyuburkan,',
        [
          'Ya Allah',
          'siramilah kami',
          'hujan',
          'yang menolong (melepas dahaga)',
          'yang nyaman (baik akibatnya)',
          'lagi menyuburkan tanaman',
        ],
        'ghaytsan-1'
      ),
      buildPenggalan(
        tAd1169.slice(33, 39),
        'nāfi‘an ghayra dhārrin, ‘ājilan ghayra ājil.',
        'yang bermanfaat tanpa membawa mudarat, segera dan tidak ditunda.',
        ['yang bermanfaat', 'tidak', 'membahayakan', 'segera', 'tidak', 'tertunda'],
        'ghaytsan-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '1169',
      perawi: 'Jabir bin Abdillah',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '1169',
      hukum: 'shahih',
    },
    status: 'reviewed',
  },
  {
    id: 'doa-turun-hujan',
    judul: 'Doa Ketika Turun Hujan',
    penggalan: [
      buildPenggalan(
        [tBuk1014[65], ...tBuk1032.slice(36, 38)],
        'Allāhumma shayyiban nāfi‘ā.',
        'Ya Allah, jadikanlah hujan ini hujan yang lebat lagi membawa manfaat.',
        ['Ya Allah', '(jadikanlah) curahan hujan', 'yang bermanfaat'],
        'turun-hujan-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '1032',
      perawi: 'Aisyah',
    },
    derajat: 'shahih',
    catatan:
      'Lafaz "Allāhumma shayyiban nāfi‘ā" terdapat pada riwayat Al-Kasymihani dalam Shahih Al-Bukhari no. 1032 (lihat Fathul Bari; pada riwayat Abu Dzarr tertulis "Shayyiban nāfi‘ā"), serta diriwayatkan pula dalam Sunan An-Nasa’i no. 1523 (dishahihkan Al-Albani): "Allāhummaj‘alhu shayyiban nāfi‘ā".',
    status: 'reviewed',
  },
  {
    id: 'dzikir-setelah-hujan',
    judul: 'Dzikir Syukur Setelah Hujan Turun',
    penggalan: [
      buildPenggalan(
        tBuk846.slice(70, 74),
        'Muthirnā bifadhlillāhi wa rahmatih.',
        'Kita diberi hujan semata-mata karena karunia Allah dan rahmat-Nya.',
        ['Kita diberi hujan', 'karena karunia', 'Allah', 'dan rahmat-Nya'],
        'setelah-hujan-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '846',
      perawi: 'Zaid bin Khalid Al-Juhani',
    },
    derajat: 'shahih',
    fadhilah:
      'Allah Ta‘ala berfirman ( dalam hadits qudsi ): "Adapun orang yang berkata: Muthirnā bifadhlillāhi wa rahmatih, maka dialah orang yang beriman kepada-Ku dan mengingkari (pengaruh) bintang" (HR. Al-Bukhari no. 846 & Muslim no. 71).',
    status: 'reviewed',
  },
  {
    id: 'doa-hujan-lebat',
    judul: 'Doa Ketika Hujan Sangat Lebat dan Dikhawatirkan Membahayakan',
    penggalan: [
      buildPenggalan(
        tBuk1014.slice(151, 155),
        'Allāhumma hawālaynā wa lā ‘alaynā,',
        'Ya Allah, turunkanlah hujan di sekitar kami dan jangan menimpa (merusak) kami.',
        ['Ya Allah', 'di sekitar kami', 'dan jangan', 'menimpa atas kami'],
        'hujan-lebat-1'
      ),
      buildPenggalan(
        tBuk1014.slice(155, 159),
        'Allāhumma ‘alal-ākāmi wazh-zhirāb,',
        'Ya Allah, turunkanlah di atas bukit-bukit dan pegunungan kecil,',
        ['Ya Allah', 'di atas', 'dataran tinggi (bukit tanah)', 'dan perbukitan kecil'],
        'hujan-lebat-2'
      ),
      buildPenggalan(
        tBuk1014.slice(159, 163),
        'wa buthūnil-awdiyati wa manābitisy-syajar.',
        'di dasar-dasar lembah, serta di tempat-tempat tumbuhnya pepohonan.',
        ['dan dasar-dasar', 'lembah', 'serta tempat-tempat tumbuh', 'pepohonan'],
        'hujan-lebat-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '1014',
      perawi: 'Anas bin Malik',
    },
    derajat: 'shahih',
    catatan: 'Juga diriwayatkan dalam Shahih Muslim no. 897.',
    status: 'reviewed',
  },

  // ==========================================================================
  // 7. SAKIT & MUSIBAH (`sakit-musibah`)
  // ==========================================================================
  {
    id: 'doa-ruqyah-orang-sakit',
    judul: 'Doa Ruqyah Memohon Kesembuhan bagi Keluarga / Orang Sakit',
    penggalan: [
      buildPenggalan(
        tBuk5743.slice(33, 38),
        'Allāhumma Rabban-nāsi, adzhibil-bāsa,',
        'Ya Allah, Tuhan seluruh manusia, hilangkanlah penyakit ini,',
        ['Ya Allah', 'Tuhan', 'seluruh manusia', 'hilangkanlah', 'penyakit (kesakitan)'],
        'ruqyah-sakit-1'
      ),
      buildPenggalan(
        tBuk5743.slice(38, 45),
        'isyfihī wa antasy-Syāfī, lā syifā’a illā syifā’uka,',
        'sembuhkanlah ia karena Engkaulah Yang Maha Menyembuhkan; tidak ada kesembuhan melainkan kesembuhan dari-Mu,',
        [
          'sembuhkanlah ia',
          'dan Engkaulah',
          'Yang Maha Menyembuhkan',
          'tidak ada',
          'kesembuhan',
          'melainkan',
          'kesembuhan dari-Mu',
        ],
        'ruqyah-sakit-2'
      ),
      buildPenggalan(
        tBuk5743.slice(45, 49),
        'syifā’an lā yughādiru saqamā.',
        'kesembuhan sempurna yang tidak meninggalkan penyakit sedikit pun.',
        ['kesembuhan', 'yang tidak', 'meninggalkan', 'penyakit'],
        'ruqyah-sakit-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '5743',
      perawi: 'Aisyah',
    },
    derajat: 'shahih',
    catatan:
      'Nabi ﷺ membacanya sambil mengusap anggota keluarga yang sakit dengan tangan kanan beliau (HR. Al-Bukhari no. 5743 & Muslim no. 2191). Dalam Shahih Al-Bukhari no. 5675 juga terdapat lafaz "isyfi wa antasy-Syāfī" (tanpa dhamir "-hī", berlaku umum untuk laki-laki maupun perempuan).',
    status: 'reviewed',
  },
  {
    id: 'doa-menjenguk-orang-sakit-la-basa',
    judul: 'Ucapan Penghibur Ketika Menjenguk Orang Sakit (Lā Ba’sa Thahūr)',
    penggalan: [
      buildPenggalan(
        tBuk3616.slice(42, 48),
        'Lā ba’sa, thahūrun in syā’allāh.',
        'Tidak mengapa, semoga sakit ini menjadi penyuci dosa, insya Allah.',
        ['Tidak', 'mengapa (bahaya)', 'penyuci dosa', 'jika', 'menghendaki', 'Allah'],
        'la-basa-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '3616',
      perawi: 'Abdullah bin Abbas',
    },
    derajat: 'shahih',
    status: 'reviewed',
  },
  {
    id: 'doa-menjenguk-orang-sakit-7x',
    judul: 'Doa Menjenguk Orang Sakit (Dibaca 7× di Sisinya)',
    penggalan: [
      buildPenggalan(
        tAd3106.slice(38, 46),
        'As’alullāhal-‘Azhīma Rabbal-‘arsyil-‘azhīmi an yasyfiyak.',
        'Aku memohon kepada Allah Yang Mahaagung, Tuhan pemilik ‘Arsy yang agung, agar Dia menyembuhkanmu.',
        [
          'Aku memohon',
          'kepada Allah',
          'Yang Mahaagung',
          'Tuhan pemilik',
          '‘Arsy',
          'yang agung',
          'agar',
          'Dia menyembuhkanmu',
        ],
        'jenguk-7x-1'
      ),
    ],
    ulang: 7,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '3106',
      perawi: 'Abdullah bin Abbas',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '3106',
      hukum: 'shahih',
    },
    fadhilah:
      'Tidaklah seorang hamba muslim menjenguk orang sakit yang belum tiba ajalnya lalu mengucapkan doa ini 7× di sisinya, melainkan Allah akan menyembuhkannya dari penyakit tersebut (HR. Abu Dawud no. 3106 & At-Tirmidzi no. 2083; dishahihkan Al-Albani).',
    catatan: 'Untuk pasien perempuan, harakat kaf di akhir dapat dibaca kasrah ("an yasyfiyaki").',
    status: 'reviewed',
  },
  {
    id: 'doa-pegang-bagian-tubuh-sakit',
    judul: 'Doa Saat Merasakan Sakit pada Bagian Tubuh',
    penggalan: [
      buildPenggalan(
        tMus5737.slice(64, 67),
        'A‘ūdzu billāhi wa qudratihī',
        'Aku berlindung kepada Allah dan kekuasaan-Nya',
        ['Aku berlindung', 'kepada Allah', 'dan kekuasaan-Nya'],
        'pegang-sakit-1'
      ),
      buildPenggalan(
        tMus5737.slice(67, 72),
        'min syarri mā ajidu wa uhādzir.',
        'dari keburukan rasa sakit yang aku rasakan dan aku khawatirkan.',
        ['dari', 'keburukan', 'apa (rasa sakit) yang', 'aku rasakan', 'dan aku khawatirkan'],
        'pegang-sakit-2'
      ),
    ],
    ulang: 7,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2202',
      perawi: 'Utsman bin Abil ‘Ash Ats-Tsaqafi',
    },
    derajat: 'shahih',
    fadhilah:
      'Rasulullah ﷺ mengajarkan: "Letakkanlah tanganmu pada bagian tubuhmu yang terasa sakit, lalu ucapkanlah: Bismillāh (3×), dan ucapkanlah 7×: A‘ūdzu billāhi wa qudratihī min syarri mā ajidu wa uhādzir" (HR. Muslim no. 2202).',
    status: 'reviewed',
  },
  {
    id: 'doa-tertimpa-musibah',
    judul: 'Doa Ketika Tertimpa Musibah (Istirja‘)',
    penggalan: [
      buildPenggalan(
        tMus2126.slice(52, 57),
        'Innā lillāhi wa innā ilayhi rāji‘ūn,',
        'Sesungguhnya kami adalah milik Allah dan sesungguhnya hanya kepada-Nya kami akan kembali.',
        ['Sesungguhnya kami', 'milik Allah', 'dan sesungguhnya kami', 'kepada-Nya', 'akan kembali'],
        'musibah-1'
      ),
      buildPenggalan(
        tMus2126.slice(57, 65),
        'Allāhumma’jurnī fī mushībatī wa akhlif lī khayran minhā.',
        'Ya Allah, berilah aku pahala dalam musibahku ini dan gantilah untukku dengan yang lebih baik darinya.',
        [
          'Ya Allah',
          'berilah aku pahala',
          'dalam',
          'musibahku',
          'dan gantilah',
          'untukku',
          'yang lebih baik',
          'darinya',
        ],
        'musibah-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '918',
      perawi: 'Ummu Salamah',
    },
    derajat: 'shahih',
    fadhilah:
      'Tidaklah seorang muslim tertimpa suatu musibah lalu mengucapkan doa ini melainkan Allah memberinya pahala atas musibahnya dan menggantikan baginya dengan yang lebih baik darinya (HR. Muslim no. 918).',
    status: 'reviewed',
  },
  {
    id: 'doa-takziyah',
    judul: 'Ucapan Takziyah kepada Keluarga yang Berduka',
    penggalan: [
      buildPenggalan(
        tBuk1284.slice(40, 47),
        'Inna lillāhi mā akhadza wa lahū mā a‘thā,',
        'Sesungguhnya milik Allah apa yang Dia ambil dan milik-Nya pula apa yang Dia berikan,',
        ['Sesungguhnya', 'milik Allah', 'apa yang', 'Dia ambil', 'dan milik-Nya', 'apa yang', 'Dia berikan'],
        'takziyah-1'
      ),
      buildPenggalan(
        tBuk1284.slice(47, 53),
        'wa kullun ‘indahū bi-ajalin musammā, faltashbir waltahtasib.',
        'dan segala sesuatu di sisi-Nya memiliki batas waktu yang telah ditetapkan; maka hendaklah bersabar dan mengharap pahala Allah.',
        [
          'dan segala sesuatu',
          'di sisi-Nya',
          'dengan batas waktu',
          'yang ditetapkan',
          'maka hendaklah bersabar',
          'dan mengharap pahala',
        ],
        'takziyah-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '1284',
      perawi: 'Usamah bin Zaid',
    },
    derajat: 'shahih',
    catatan:
      'Juga diriwayatkan dalam Shahih Muslim no. 923. Pada akhir pesan Nabi ﷺ kepada putrinya digunakan bentuk orang ketiga ("faltashbir waltahtasib"); apabila diucapkan langsung di hadapan orang yang ditakziyahi, para ulama menjelaskan boleh pula memakai bentuk sapaan langsung "fashbir wahtasib" (laki-laki) atau "fashbirī wahtasibī" (perempuan).',
    status: 'reviewed',
  },
  {
    id: 'ucapan-ketika-qadar-tak-sesuai-harapan',
    judul: 'Ucapan Saat Menghadapi Hal yang Tidak Disukai (Qadarullāh)',
    penggalan: [
      buildPenggalan(
        tMus6774.slice(70, 75),
        'Qadarullāhi wa mā syā’a fa‘al.',
        'Ini adalah takdir Allah, dan apa pun yang Dia kehendaki pasti Dia lakukan.',
        ['Takdir', 'Allah', 'dan apa yang', 'Dia kehendaki', 'pasti Dia lakukan'],
        'qadarullah-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Muslim',
      nomor: '2664',
      perawi: 'Abu Hurairah',
    },
    derajat: 'shahih',
    fadhilah:
      'Rasulullah ﷺ bersabda: "Bersemangatlah atas hal yang bermanfaat bagimu, mohonlah pertolongan kepada Allah dan jangan lemah. Jika sesuatu menimpamu, janganlah berkata: Seandainya aku berbuat begini tentu akan begini; tetapi katakanlah: Qadarullāhi wa mā syā’a fa‘al, karena kata seandainya membuka pintu amalan setan" (HR. Muslim no. 2664).',
    status: 'reviewed',
  },
  {
    id: 'doa-melihat-orang-tertimpa-cobaan',
    judul: 'Doa Ketika Melihat Orang Lain Tertimpa Cobaan / Penyakit',
    penggalan: [
      buildPenggalan(
        tTir3432.slice(41, 48),
        'Al-hamdulillāhilladzī ‘āfānī mimmabtalāka bih,',
        'Segala puji bagi Allah yang telah menyelamatkanku dari cobaan yang Dia timpakan kepadamu,',
        [
          'Segala puji',
          'bagi Allah',
          'yang',
          'telah menyelamatkanku',
          'dari apa yang',
          'Dia mengujimu',
          'dengannya',
        ],
        'cobaan-1'
      ),
      buildPenggalan(
        tTir3432.slice(48, 54),
        'wa fadhdhalanī ‘alā katsīrin mimman khalaqa tafdhīlā.',
        'dan telah melebihkanku dengan kelebihan yang nyata atas banyak makhluk yang Dia ciptakan.',
        [
          'dan telah melebihkanku',
          'atas',
          'banyak',
          'dari makhluk yang',
          'Dia ciptakan',
          'dengan kelebihan yang sempurna',
        ],
        'cobaan-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan At-Tirmidzi',
      nomor: '3432',
      perawi: 'Abu Hurairah & Abdullah bin Umar',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan At-Tirmidzi',
      nomor: '3432',
      hukum: 'shahih',
    },
    fadhilah:
      'Barang siapa melihat orang yang tertimpa cobaan lalu mengucapkan doa ini (dengan suara lirih tanpa terdengar oleh orang yang diuji agar tidak melukai perasaannya), maka ia tidak akan tertimpa cobaan tersebut (HR. At-Tirmidzi no. 3431 & 3432; dishahihkan Al-Albani dalam Silsilah Ash-Shahihah no. 602).',
    status: 'reviewed',
  },

  // ==========================================================================
  // 8. KESEDIHAN & HUTANG (`kesedihan-hutang`)
  // ==========================================================================
  {
    id: 'doa-berlindung-gelisah-sedih-lilitan-hutang',
    judul: 'Doa Berlindung dari Kegelisahan, Kesedihan, Kelemahan, dan Lilitan Hutang',
    penggalan: [
      buildPenggalan(
        tBuk6369.slice(23, 30),
        'Allāhumma innī a‘ūdzu bika minal-hammi wal-hazan,',
        'Ya Allah, sesungguhnya aku berlindung kepada-Mu dari kegelisahan (akan masa depan) dan kesedihan (atas masa lalu),',
        ['Ya Allah', 'sesungguhnya aku', 'berlindung', 'kepada-Mu', 'dari', 'kegelisahan', 'dan kesedihan'],
        'hamm-1'
      ),
      buildPenggalan(
        tBuk6369.slice(30, 34),
        'wal-‘ajzi wal-kasali, wal-jubni wal-bukhl,',
        'dari kelemahan dan kemalasan, serta dari sifat pengecut dan kikir,',
        ['dan kelemahan', 'serta kemalasan', 'dan sifat pengecut', 'serta kekikiran'],
        'hamm-2'
      ),
      buildPenggalan(
        tBuk6369.slice(34, 38),
        'wa dhala‘id-dayni wa ghalabatir-rijāl.',
        'dan dari beratnya lilitan hutang serta penindasan (tekanan) orang-orang.',
        ['dan beratnya beban', 'hutang', 'serta penguasaan (tekanan)', 'orang-orang'],
        'hamm-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '6369',
      perawi: 'Anas bin Malik',
    },
    derajat: 'shahih',
    fadhilah:
      'Anas bin Malik radhiyallahu ‘anhu menuturkan bahwa ia sangat sering mendengar Rasulullah ﷺ memanjatkan doa perlindungan ini (HR. Al-Bukhari no. 2893 & 6369).',
    catatan:
      'Urutan "wal-jubni wal-bukhl" mengikuti Shahih Al-Bukhari no. 6369 (dalam Bukhari no. 2893 tertulis "wal-bukhli wal-jubn"). Adapun doa populer pelunas hutang "Allāhummakfinī bihalālika ‘an harāmika…" (HR. At-Tirmidzi no. 3563) dinilai hasan saja oleh Syaikh Al-Albani sehingga disaring keluar.',
    status: 'reviewed',
  },
  {
    id: 'doa-penghilang-kesedihan-al-quran-rabi-qalbi',
    judul: 'Doa Memohon agar Al-Qur’an Menjadi Penyejuk Hati dan Penghilang Kesedihan',
    penggalan: [
      buildPenggalan(
        tAhmad3712.slice(0, 7),
        'Allāhumma innī ‘abduka wabnu ‘abdika wabnu amatik,',
        'Ya Allah, sesungguhnya aku adalah hamba-Mu, anak dari hamba laki-laki-Mu, dan anak dari hamba perempuan-Mu,',
        [
          'Ya Allah',
          'sesungguhnya aku',
          'hamba-Mu',
          'anak dari',
          'hamba laki-laki-Mu',
          'anak dari',
          'hamba perempuan-Mu',
        ],
        'rabi-qalbi-1'
      ),
      buildPenggalan(
        tAhmad3712.slice(7, 15),
        'nāshiyatī biyadika, mādhin fiyya hukmuka, ‘adlun fiyya qadhā’uk,',
        'ubun-ubunku berada di tangan-Mu, berlaku padaku ketetapan hukum-Mu, dan adil padaku keputusan takdir-Mu.',
        [
          'ubun-ubunku',
          'di tangan-Mu',
          'berlaku pasti',
          'padaku',
          'hukum-Mu',
          'adil',
          'padaku',
          'ketetapan takdir-Mu',
        ],
        'rabi-qalbi-2'
      ),
      buildPenggalan(
        tAhmad3712.slice(15, 23),
        'as’aluka bikullismin huwa laka sammayta bihī nafsak,',
        'Aku memohon kepada-Mu dengan setiap nama yang menjadi milik-Mu, yang Engkau namakan diri-Mu dengannya,',
        [
          'aku memohon kepada-Mu',
          'dengan setiap',
          'nama',
          'yang ia',
          'milik-Mu',
          'yang Engkau namakan',
          'dengannya',
          'diri-Mu',
        ],
        'rabi-qalbi-3'
      ),
      buildPenggalan(
        tAhmad3712.slice(23, 32),
        'aw anzaltahū fī kitābika, aw ‘allamtahū ahadan min khalqik,',
        'atau yang Engkau turunkan di dalam kitab-Mu, atau yang Engkau ajarkan kepada seseorang dari makhluk-Mu,',
        [
          'atau',
          'Engkau menurunkannya',
          'di dalam',
          'kitab-Mu',
          'atau',
          'Engkau mengajarkannya',
          'kepada seseorang',
          'dari',
          'makhluk-Mu',
        ],
        'rabi-qalbi-4'
      ),
      buildPenggalan(
        tAhmad3712.slice(32, 39),
        'awista’tsarta bihī fī ‘ilmil-ghaybi ‘indak,',
        'atau yang Engkau khususkan penyimpanannya dalam ilmu ghaib di sisi-Mu,',
        ['atau', 'Engkau khususkan untuk diri-Mu', 'dengannya', 'di dalam', 'ilmu', 'ghaib', 'di sisi-Mu'],
        'rabi-qalbi-5'
      ),
      buildPenggalan(
        tAhmad3712.slice(39, 46),
        'an taj‘alal-Qur’āna rabī‘a qalbī wa nūra shadrī,',
        'agar Engkau menjadikan Al-Qur’an sebagai musim semi (penyejuk) hatiku dan cahaya dadaku,',
        [
          'agar',
          'Engkau menjadikan',
          'Al-Qur’an',
          'musim semi (penyejuk)',
          'hatiku',
          'dan cahaya',
          'dadaku',
        ],
        'rabi-qalbi-6'
      ),
      buildPenggalan(
        tAhmad3712.slice(46, 50),
        'wa jalā’a huznī wa dzahāba hammī.',
        'serta pelenyap kesedihanku dan penghilang kegelisahanku.',
        ['serta pelenyap', 'kesedihanku', 'dan penghilang', 'kegelisahanku'],
        'rabi-qalbi-7'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Musnad Ahmad',
      nomor: '3712',
      perawi: 'Abdullah bin Mas‘ud',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Silsilah Al-Ahadits Ash-Shahihah',
      nomor: '199',
      hukum: 'shahih',
    },
    fadhilah:
      'Tidaklah seseorang tertimpa kegelisahan dan kesedihan lalu membaca doa ini, melainkan Allah akan menghilangkan kegelisahan dan kesedihannya serta menggantikannya dengan kelapangan; dan Rasulullah ﷺ bersabda: "Sudah sepantasnya bagi siapa saja yang mendengarnya untuk mempelajarinya" (HR. Ahmad no. 3712; dishahihkan Al-Albani dalam Silsilah Ash-Shahihah no. 199 & Shahih Al-Kalim Ath-Thayyib no. 124).',
    catatan:
      'Bagi perempuan yang berdoa sendirian, sebagian ulama menjelaskan boleh tetap memakai lafaz aslinya ("‘abduka" bermakna hamba secara umum) atau menyesuaikan menjadi "Allāhumma innī amatuka wabnatu ‘abdika wabnatu amatik…".',
    status: 'reviewed',
  },
  {
    id: 'doa-kesulitan-hebat-karb',
    judul: 'Doa Ketika Menghadapi Kesulitan Berat (Doa Al-Karb)',
    penggalan: [
      buildPenggalan(
        tBuk6346.slice(29, 35),
        'Lā ilāha illallāhul-‘Azhīmul-Halīm,',
        'Tidak ada tuhan yang berhak disembah selain Allah Yang Mahaagung lagi Maha Penyantun,',
        ['Tidak ada', 'tuhan (yang berhak disembah)', 'selain', 'Allah', 'Yang Mahaagung', 'lagi Maha Penyantun'],
        'karb-1'
      ),
      buildPenggalan(
        tBuk6346.slice(35, 42),
        'lā ilāha illallāhu Rabbul-‘arsyil-‘azhīm,',
        'tidak ada tuhan yang berhak disembah selain Allah, Tuhan pemilik ‘Arsy yang agung,',
        ['tidak ada', 'tuhan (yang berhak disembah)', 'selain', 'Allah', 'Tuhan pemilik', '‘Arsy', 'yang agung'],
        'karb-2'
      ),
      buildPenggalan(
        tBuk6346.slice(42, 53),
        'lā ilāha illallāhu Rabbus-samāwāti wa Rabbul-ardhi wa Rabbul-‘arsyil-karīm.',
        'tidak ada tuhan yang berhak disembah selain Allah, Tuhan langit, Tuhan bumi, dan Tuhan pemilik ‘Arsy yang mulia.',
        [
          'tidak ada',
          'tuhan (yang berhak disembah)',
          'selain',
          'Allah',
          'Tuhan',
          'langit',
          'dan Tuhan',
          'bumi',
          'serta Tuhan pemilik',
          '‘Arsy',
          'yang mulia',
        ],
        'karb-3'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '6346',
      perawi: 'Abdullah bin Abbas',
    },
    derajat: 'shahih',
    catatan: 'Juga diriwayatkan dalam Shahih Al-Bukhari no. 6345 & Shahih Muslim no. 2730.',
    status: 'reviewed',
  },
  {
    id: 'doa-kesempitan-allahu-rabbi',
    judul: 'Dzikir Tauhid Saat Kesempitan dan Kesusahan (Allāhu Allāhu Rabbī)',
    penggalan: [
      buildPenggalan(
        tAd1525.slice(44, 51),
        'Allāhu Allāhu Rabbī, lā usyriku bihī syay’ā.',
        'Allah, Allah adalah Tuhanku; aku tidak mempersekutukan-Nya dengan sesuatu apa pun.',
        ['Allah', 'Allah', 'Tuhanku', 'tidaklah', 'aku mempersekutukan', 'dengan-Nya', 'sesuatu apa pun'],
        'allahu-rabbi-1'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Sunan Abi Dawud',
      nomor: '1525',
      perawi: 'Asma’ binti ‘Umais',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Shahih Sunan Abi Dawud',
      nomor: '1525',
      hukum: 'shahih',
    },
    catatan: 'Juga diriwayatkan dalam Sunan Ibni Majah no. 3882 & dishahihkan Al-Albani dalam Shahih Al-Jami‘ no. 2620.',
    status: 'reviewed',
  },
  {
    id: 'doa-kemudahan-urusan-sulit',
    judul: 'Doa Ketika Menghadapi Urusan yang Sulit (Allāhumma Lā Sahla)',
    penggalan: [
      buildPenggalan(
        tIbnuHibban974.slice(0, 7),
        'Allāhumma lā sahla illā mā ja‘altahū sahlā,',
        'Ya Allah, tidak ada kemudahan selain apa yang Engkau jadikan mudah,',
        ['Ya Allah', 'tidak ada', 'kemudahan', 'selain', 'apa yang', 'Engkau menjadikannya', 'mudah'],
        'la-sahla-1'
      ),
      buildPenggalan(
        tIbnuHibban974.slice(7, 13),
        'wa anta taj‘alul-hazna idzā syi’ta sahlā.',
        'dan Engkaulah yang dapat menjadikan tanah yang keras (kesulitan) menjadi mudah apabila Engkau kehendaki.',
        ['dan Engkau', 'menjadikan', 'tanah keras (kesulitan)', 'apabila', 'Engkau kehendaki', 'menjadi mudah'],
        'la-sahla-2'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Ibnu Hibban',
      nomor: '974',
      perawi: 'Anas bin Malik',
    },
    derajat: 'shahih',
    penilaian: {
      ulama: 'Al-Albani',
      kitab: 'Silsilah Al-Ahadits Ash-Shahihah',
      nomor: '2886',
      hukum: 'shahih',
    },
    status: 'reviewed',
  },

  // ==========================================================================
  // 9. ISTIKHARAH (`istikharah`)
  // ==========================================================================
  {
    id: 'doa-shalat-istikharah',
    judul: 'Doa Shalat Istikharah',
    penggalan: [
      buildPenggalan(
        tBuk1166.slice(50, 56),
        'Allāhumma innī astakhīruka bi‘ilmika, wa astaqdiruka biqudratika,',
        'Ya Allah, sesungguhnya aku memohon pilihan terbaik kepada-Mu dengan ilmu-Mu, dan memohon kemampuan kepada-Mu dengan kekuasaan-Mu,',
        [
          'Ya Allah',
          'sesungguhnya aku',
          'memohon pilihan terbaik kepada-Mu',
          'dengan ilmu-Mu',
          'dan memohon kemampuan kepada-Mu',
          'dengan kekuasaan-Mu',
        ],
        'istikharah-1'
      ),
      buildPenggalan(
        tBuk1166.slice(56, 60),
        'wa as’aluka min fadhlikal-‘azhīm,',
        'serta aku memohon kepada-Mu sebagian dari karunia-Mu yang agung;',
        ['dan aku memohon kepada-Mu', 'dari', 'karunia-Mu', 'yang agung'],
        'istikharah-2'
      ),
      buildPenggalan(
        tBuk1166.slice(60, 67),
        'fa-innaka taqdiru wa lā aqdiru, wa ta‘lamu wa lā a‘lamu,',
        'karena sesungguhnya Engkau Mahakuasa sedangkan aku tidak kuasa, Engkau Maha Mengetahui sedangkan aku tidak mengetahui,',
        [
          'karena sesungguhnya Engkau',
          'Mahakuasa',
          'sedangkan tidaklah',
          'aku kuasa',
          'dan Engkau Maha Mengetahui',
          'sedangkan tidaklah',
          'aku mengetahui',
        ],
        'istikharah-3'
      ),
      buildPenggalan(
        tBuk1166.slice(67, 70),
        'wa anta ‘Allāmul-ghuyūb.',
        'dan Engkaulah Yang Maha Mengetahui segala perkara yang ghaib.',
        ['dan Engkaulah', 'Yang Maha Mengetahui', 'perkara-perkara ghaib'],
        'istikharah-4'
      ),
      buildPenggalan(
        tBuk1166.slice(70, 79),
        'Allāhumma in kunta ta‘lamu anna hādzal-amra khayrun lī',
        'Ya Allah, jika Engkau mengetahui bahwa urusan ini baik bagiku',
        ['Ya Allah', 'jika', 'Engkau', 'mengetahui', 'bahwa', 'ini', 'urusan', 'baik', 'bagiku'],
        'istikharah-5'
      ),
      buildPenggalan(
        tBuk1166.slice(79, 84),
        'fī dīnī wa ma‘āsyī wa ‘āqibati amrī,',
        'dalam agamaku, penghidupanku, dan akibat akhir urusanku,',
        ['dalam', 'agamaku', 'dan penghidupanku', 'serta akibat akhir', 'urusanku'],
        'istikharah-6'
      ),
      buildPenggalan(
        tBuk1166.slice(89, 97),
        'faqdurhu lī wa yassirhu lī tsumma bārik lī fīh.',
        'maka takdirkanlah ia untukku, mudahkanlah ia bagiku, kemudian berkahilah aku di dalamnya.',
        [
          'maka takdirkanlah ia',
          'untukku',
          'dan mudahkanlah ia',
          'bagiku',
          'kemudian',
          'berkahilah',
          'aku',
          'di dalamnya',
        ],
        'istikharah-7'
      ),
      buildPenggalan(
        tBuk1166.slice(97, 105),
        'Wa in kunta ta‘lamu anna hādzal-amra syarrun lī',
        'Dan jika Engkau mengetahui bahwa urusan ini buruk bagiku',
        ['Dan jika', 'Engkau', 'mengetahui', 'bahwa', 'ini', 'urusan', 'buruk', 'bagiku'],
        'istikharah-8'
      ),
      buildPenggalan(
        tBuk1166.slice(105, 110),
        'fī dīnī wa ma‘āsyī wa ‘āqibati amrī,',
        'dalam agamaku, penghidupanku, dan akibat akhir urusanku,',
        ['dalam', 'agamaku', 'dan penghidupanku', 'serta akibat akhir', 'urusanku'],
        'istikharah-9'
      ),
      buildPenggalan(
        tBuk1166.slice(116, 120),
        'fashrifhu ‘annī washrifnī ‘anhu,',
        'maka palingkanlah urusan itu dariku dan palingkanlah aku darinya,',
        ['maka palingkanlah ia', 'dariku', 'dan palingkanlah aku', 'darinya'],
        'istikharah-10'
      ),
      buildPenggalan(
        tBuk1166.slice(120, 128),
        'waqdur liyal-khayra haytsu kāna tsumma ardhinī bih.',
        'serta takdirkanlah kebaikan untukku di mana pun kebaikan itu berada, kemudian jadikanlah hatiku ridha menerimanya.',
        [
          'dan takdirkanlah',
          'untukku',
          'kebaikan',
          'di mana pun',
          'ia berada',
          'kemudian',
          'jadikanlah aku ridha',
          'dengannya',
        ],
        'istikharah-11'
      ),
    ],
    ulang: 1,
    sumber: {
      jenis: 'hadits',
      kitab: 'Shahih Al-Bukhari',
      nomor: '1166',
      perawi: 'Jabir bin Abdillah',
    },
    derajat: 'shahih',
    fadhilah:
      'Jabir bin Abdillah radhiyallahu ‘anhuma berkata: "Rasulullah ﷺ mengajarkan kepada kami istikharah dalam segala urusan sebagaimana beliau mengajarkan surah dari Al-Qur’an: apabila salah seorang dari kalian hendak melakukan suatu urusan, hendaklah ia shalat dua rakaat selain shalat fardhu kemudian membaca doa ini dan menyebutkan keperluannya" (HR. Al-Bukhari no. 1166, 6382 & 7390).',
    catatan:
      'Sisipan keraguan perawi "aw qāla: ‘ājili amrī wa ājilih" (atau beliau bersabda: cepat atau lambatnya urusanku) tidak dimasukkan ke dalam penggalan bacaan agar tidak ikut terucap saat berdoa maupun dihafal di Tikrar. Ketika sampai pada kata "hādzal-amra" (urusan ini), orang yang berdoa menyebutkan atau menghadirkan hajatnya.',
    status: 'reviewed',
  },
];

const out = `/**
 * DIHASILKAN OTOMATIS oleh scripts/doa-dzikir-hadits-doa-seed.mjs — jangan edit teks Arab secara manual.
 * Sumber teks Arab & derajat Al-Albani: korpus hadits Kutubus Sittah (hadith-api@1) & Hisnul Muslim (adhkar.json).
 */
import type { DzikirItem } from './types';

export const HADITS_DOA_ITEMS: DzikirItem[] = ${JSON.stringify(items, null, 2)};
`;

writeFileSync(OUT, out, 'utf8');
console.log(`Menulis ${items.length} butir hadits Hi Doa ke ${path.relative(process.cwd(), OUT)}`);
