#!/usr/bin/env node
/**
 * Menghasilkan src/lib/doa-dzikir/quran-seed.ts dari api.quran.com.
 *
 * Teks Arab (Utsmani), arti per kata (bahasa Indonesia) dan transliterasi diambil
 * dari endpoint kata per kata yang sama dengan Hi Tikrar; terjemah ayat dari
 * terjemah Kemenag (resource 33). Teks Arab TIDAK diketik manual.
 *
 * Jalankan: node scripts/doa-dzikir-quran-seed.mjs
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/lib/doa-dzikir/quran-seed.ts');
const TRANSLATION_ID = 33; // Kemenag (Indonesia)

const CATATAN =
  'Draf seed. Teks Arab, arti per kata dan terjemah dari api.quran.com (Utsmani, Kemenag). ' +
  'Latin = transliterasi kata quran.com, perlu diselaraskan ke pedoman latin Hi AQLI saat kurasi.';

const FADHILAH_MUAWWIDZAT =
  'Barang siapa membaca Qul huwallāhu aḥad dan Al-Mu‘awwidzatain (Al-Falaq & An-Nas) tiga kali ketika petang dan pagi, maka itu mencukupinya dari segala sesuatu (HR. Abu Dawud no. 5082 & At-Tirmidzi no. 3575; dinilai hasan shahih oleh Al-Albani dalam Shahih Al-Kalim Ath-Thayyib no. 18). Nabi ﷺ juga membacanya 1× setiap selesai shalat fardhu (HR. Abu Dawud no. 1523; dishahihkan Al-Albani) dan 3× sambil meniup kedua telapak tangan lalu mengusap tubuh sebelum tidur (HR. Al-Bukhari no. 5017).';

/**
 * penggalan: 'per-ayat' → satu penggalan per ayat, terjemah = terjemah ayat.
 * Atau daftar { ayat, kata: [awal, akhir] (posisi kata 1-based), terjemah, artiOverrides?: Record<number, string> } —
 * terjemah wajib potongan persis dari terjemah Kemenag ayat tersebut.
 */
const SPEC = [
  {
    id: 'ayat-kursi',
    judul: 'Ayat Kursi',
    surah: 2,
    namaSurah: 'Al-Baqarah',
    ayatAwal: 255,
    ayatAkhir: 255,
    ulang: 1,
    penggalan: [
      {
        ayat: 255,
        kata: [1, 7],
        terjemah: 'Allah, tidak ada tuhan selain Dia. Yang Mahahidup, Yang terus menerus mengurus (makhluk-Nya),',
      },
      {
        ayat: 255,
        kata: [8, 12],
        terjemah: 'tidak mengantuk dan tidak tidur.',
      },
      {
        ayat: 255,
        kata: [13, 19],
        terjemah: 'Milik-Nya apa yang ada di langit dan apa yang ada di bumi.',
      },
      {
        ayat: 255,
        kata: [20, 26],
        terjemah: 'Tidak ada yang dapat memberi syafaat di sisi-Nya tanpa izin-Nya.',
      },
      {
        ayat: 255,
        kata: [27, 32],
        terjemah: 'Dia mengetahui apa yang dihadapan mereka dan apa yang di belakang mereka,',
      },
      {
        ayat: 255,
        kata: [33, 40],
        terjemah: 'dan mereka tidak mengetahui sesuatu apa pun tentang ilmu-Nya melainkan apa yang Dia kehendaki.',
      },
      {
        ayat: 255,
        kata: [41, 44],
        terjemah: 'Kursi-Nya meliputi langit dan bumi.',
      },
      {
        ayat: 255,
        kata: [45, 50],
        terjemah: 'Dan Dia tidak merasa berat memelihara keduanya, dan Dia Mahatinggi, Mahabesar.',
      },
    ],
    fadhilah:
      'Barang siapa membacanya ketika pagi maka ia dilindungi dari gangguan jin hingga petang, dan barang siapa membacanya ketika petang maka ia dilindungi hingga pagi (HR. Ath-Thabarani & Al-Hakim dari Ubay bin Ka‘b; dishahihkan Al-Albani dalam Shahih At-Targhib wat-Tarhib no. 662). Juga dibaca setiap selesai shalat fardhu (dishahihkan Al-Albani dalam Silsilah Al-Ahadits Ash-Shahihah no. 972) serta sebelum tidur agar senantiasa dijaga penjaga dari Allah dan tidak didekati setan hingga pagi (HR. Al-Bukhari no. 2311 & 5010).',
    catatan:
      `${CATATAN} Pemotongan 8 penggalan mengikuti tanda waqaf mushaf (4–8 kata per penggalan). ` +
      'Catatan untuk pemeriksa: hadits Ubay bin Ka‘b tentang Ayat Kursi pagi/petang dishahihkan Al-Albani dalam Shahih At-Targhib no. 662 (ed. Al-Ma‘arif; no. 658 ed. lama) dan Tamamul Minnah hlm. 289, namun dalam As-Silsilah Ash-Shahihah no. 3245 beliau memberi catatan kritis atas jalur Abu Basyir; mohon konfirmasi pemeriksa.',
  },
  {
    id: 'akhir-al-baqarah',
    judul: 'Dua Ayat Terakhir Surah Al-Baqarah',
    surah: 2,
    namaSurah: 'Al-Baqarah',
    ayatAwal: 285,
    ayatAkhir: 286,
    ulang: 1,
    penggalan: [
      {
        ayat: 285,
        kata: [1, 8],
        terjemah:
          'Rasul (Muhammad) beriman kepada apa yang diturunkan kepadanya (Alquran) dari Tuhannya, demikian pula orang-orang yang beriman.',
      },
      {
        ayat: 285,
        kata: [9, 14],
        terjemah: 'Semua beriman kepada Allah, malaikat-malaikat-Nya, kitab-kitab-Nya, dan rasul-rasul-Nya.',
      },
      {
        ayat: 285,
        kata: [15, 20],
        terjemah: '(Mereka berkata), "Kami tidak membeda-bedakan seorang pun dari rasul-rasul-Nya."',
      },
      {
        ayat: 285,
        kata: [21, 27],
        terjemah:
          'Dan mereka berkata, "Kami dengar dan kami taat. Ampunilah kami Ya Tuhan kami, dan kepada-Mu tempat (kami) kembali."',
      },
      {
        ayat: 286,
        kata: [1, 6],
        terjemah: 'Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya.',
      },
      {
        ayat: 286,
        kata: [7, 12],
        terjemah:
          'Dia mendapat (pahala) dari kebajikan yang dikerjakannya dan dia mendapat (siksa) dari (kejahatan) yang diperbuatnya.',
      },
      {
        ayat: 286,
        kata: [13, 19],
        terjemah: '(Mereka berdoa), "Ya Tuhan kami, janganlah Engkau hukum kami jika kami lupa atau kami melakukan kesalahan.',
      },
      {
        ayat: 286,
        kata: [20, 30],
        terjemah:
          'Ya Tuhan kami, janganlah Engkau bebani kami dengan beban yang berat sebagaimana Engkau bebankan kepada orang-orang sebelum kami.',
      },
      {
        ayat: 286,
        kata: [31, 38],
        terjemah: 'Ya Tuhan kami, janganlah Engkau pikulkan kepada kami apa yang tidak sanggup kami memikulnya.',
      },
      {
        ayat: 286,
        kata: [39, 43],
        terjemah: 'Maafkanlah kami, ampunilah kami, dan rahmatilah kami.',
      },
      {
        ayat: 286,
        kata: [44, 49],
        terjemah: 'Engkaulah pelindung kami, maka tolonglah kami menghadapi orang-orang kafir."',
      },
    ],
    fadhilah:
      'Barang siapa membaca dua ayat dari akhir Surah Al-Baqarah pada malam hari, maka keduanya telah mencukupinya (dari keburukan dan gangguan malam itu) (HR. Al-Bukhari no. 5009 & Muslim no. 808).',
    catatan: `${CATATAN} Pemotongan 11 penggalan mengikuti tanda waqaf mushaf pada QS. Al-Baqarah: 285–286 (5–11 kata per penggalan) agar nyaman dibaca maupun dihafal dengan Tikrar.`,
  },
  {
    id: 'surah-al-kafirun',
    judul: 'Surah Al-Kafirun',
    surah: 109,
    namaSurah: 'Al-Kafirun',
    ayatAwal: 1,
    ayatAkhir: 6,
    ulang: 1,
    penggalan: 'per-ayat',
    fadhilah:
      'Rasulullah ﷺ bersabda kepada Naufal Al-Asyja‘i: "Bacalah Qul yā ayyuhal-kāfirūn, kemudian tidurlah setelah selesai membacanya, karena sesungguhnya surah itu adalah pembebas dari kesyirikan" (HR. Abu Dawud no. 5055 & At-Tirmidzi no. 3403; dishahihkan Al-Albani dalam Shahih Sunan Abi Dawud no. 5055 & Shahih Al-Kalim Ath-Thayyib no. 31).',
    catatan: `${CATATAN} Dibaca 1× sebelum tidur berdasarkan HR. Abu Dawud no. 5055 (dishahihkan Al-Albani).`,
  },
  {
    id: 'surah-al-ikhlas',
    judul: 'Surah Al-Ikhlas',
    surah: 112,
    namaSurah: 'Al-Ikhlas',
    ayatAwal: 1,
    ayatAkhir: 4,
    ulang: 1,
    penggalan: 'per-ayat',
    fadhilah: FADHILAH_MUAWWIDZAT,
    catatan: `${CATATAN} Dibaca 3× pada sesi Dzikir Pagi, Petang, dan Sebelum Tidur, serta 1× setelah shalat fardhu.`,
  },
  {
    id: 'surah-al-falaq',
    judul: 'Surah Al-Falaq',
    surah: 113,
    namaSurah: 'Al-Falaq',
    ayatAwal: 1,
    ayatAkhir: 5,
    ulang: 1,
    penggalan: 'per-ayat',
    fadhilah: FADHILAH_MUAWWIDZAT,
    catatan: `${CATATAN} Dibaca 3× pada sesi Dzikir Pagi, Petang, dan Sebelum Tidur, serta 1× setelah shalat fardhu.`,
  },
  {
    id: 'surah-an-nas',
    judul: 'Surah An-Nas',
    surah: 114,
    namaSurah: 'An-Nas',
    ayatAwal: 1,
    ayatAkhir: 6,
    ulang: 1,
    penggalan: 'per-ayat',
    fadhilah: FADHILAH_MUAWWIDZAT,
    catatan: `${CATATAN} Dibaca 3× pada sesi Dzikir Pagi, Petang, dan Sebelum Tidur, serta 1× setelah shalat fardhu.`,
  },
  {
    id: 'doa-kebaikan-dunia-akhirat',
    judul: 'Doa Kebaikan Dunia dan Akhirat (Sapu Jagat)',
    surah: 2,
    namaSurah: 'Al-Baqarah',
    ayatAwal: 201,
    ayatAkhir: 201,
    ulang: 1,
    penggalan: [
      { ayat: 201, kata: [4, 8], terjemah: 'Ya Tuhan kami, berilah kami kebaikan di dunia' },
      { ayat: 201, kata: [9, 11], terjemah: 'dan kebaikan di akhirat,' },
      { ayat: 201, kata: [12, 14], terjemah: 'dan lindungilah kami dari azab neraka.' },
    ],
    fadhilah:
      'Anas bin Malik radhiyallahu ‘anhu meriwayatkan bahwa doa yang paling sering dipanjatkan Nabi ﷺ adalah: "Rabbanā ātinā fid-dunyā hasanah, wa fil-ākhirati hasanah, wa qinā ‘adzāban-nār" (HR. Al-Bukhari no. 6389 & Muslim no. 2690).',
  },
  {
    id: 'doa-keteguhan-hati',
    judul: 'Doa Keteguhan Hati di Atas Hidayah',
    surah: 3,
    namaSurah: 'Ali Imran',
    ayatAwal: 8,
    ayatAkhir: 8,
    ulang: 1,
    penggalan: [
      { ayat: 8, kata: [1, 4], terjemah: 'Ya Tuhan kami, janganlah Engkau condongkan hati kami kepada kesesatan' },
      { ayat: 8, kata: [5, 7], terjemah: 'setelah Engkau berikan petunjuk kepada kami,' },
      { ayat: 8, kata: [8, 12], terjemah: 'dan karuniakanlah kepada kami rahmat dari sisi-Mu,' },
      { ayat: 8, kata: [13, 15], terjemah: 'sesungguhnya Engkau Maha Pemberi.' },
    ],
  },
  {
    id: 'doa-taubat-adam-hawa',
    judul: 'Doa Taubat dan Pengakuan Diri (Doa Nabi Adam & Hawa)',
    surah: 7,
    namaSurah: "Al-A'raf",
    ayatAwal: 23,
    ayatAkhir: 23,
    ulang: 1,
    penggalan: [
      { ayat: 23, kata: [2, 4], terjemah: 'Ya Tuhan kami, kami telah menzalimi diri kami sendiri.' },
      { ayat: 23, kata: [5, 9], terjemah: 'Jika Engkau tidak mengampuni kami dan memberi rahmat kepada kami,' },
      { ayat: 23, kata: [10, 12], terjemah: 'niscaya kami termasuk orang-orang yang rugi.' },
    ],
  },
  {
    id: 'doa-keluarga-penegak-shalat',
    judul: 'Doa agar Diri, Keturunan, dan Orang Tua Tegak Shalat serta Diampuni',
    surah: 14,
    namaSurah: 'Ibrahim',
    ayatAwal: 40,
    ayatAkhir: 41,
    ulang: 1,
    penggalan: [
      {
        ayat: 40,
        kata: [1, 6],
        terjemah: 'Ya Tuhanku, jadikanlah aku dan anak cucuku orang yang tetap melaksanakan salat,',
      },
      {
        ayat: 40,
        kata: [7, 9],
        terjemah: 'ya Tuhan kami, perkenankanlah doaku.',
      },
      {
        ayat: 41,
        kata: [1, 5],
        terjemah: 'Ya Tuhan kami, ampunilah aku dan kedua ibu bapakku dan semua orang yang beriman',
      },
      {
        ayat: 41,
        kata: [6, 8],
        terjemah: 'pada hari diadakan perhitungan (hari Kiamat).',
        artiOverrides: { 7: 'diadakan (berdiri)' },
      },
    ],
    catatan:
      `${CATATAN} Koreksi arti kata: pada data api.quran.com QS. Ibrahim: 41 kata ke-7 (يَقُومُ) tertulis keliru "wahai kaumku" ` +
      '(tertukar dengan يَا قَوْمِ), sehingga dikoreksi menjadi "diadakan (berdiri)" sesuai konteks terjemah Kemenag.',
  },
  {
    id: 'doa-kasih-sayang-orang-tua',
    judul: 'Doa Memohon Kasih Sayang bagi Kedua Orang Tua',
    surah: 17,
    namaSurah: "Al-Isra'",
    ayatAwal: 24,
    ayatAkhir: 24,
    ulang: 1,
    penggalan: [
      {
        ayat: 24,
        kata: [8, 12],
        terjemah: 'Wahai Tuhanku! Sayangilah keduanya sebagaimana mereka berdua telah mendidik aku pada waktu kecil.',
      },
    ],
  },
  {
    id: 'doa-rahmat-dan-petunjuk-urusan',
    judul: 'Doa Memohon Rahmat dan Petunjuk Lurus dalam Urusan (Doa Ashabul Kahfi)',
    surah: 18,
    namaSurah: 'Al-Kahf',
    ayatAwal: 10,
    ayatAkhir: 10,
    ulang: 1,
    penggalan: [
      { ayat: 10, kata: [7, 11], terjemah: 'Ya Tuhan kami. Berikanlah rahmat kepada kami dari sisi-Mu' },
      { ayat: 10, kata: [12, 16], terjemah: 'dan sempurnakanlah petunjuk yang lurus bagi kami dalam urusan kami.' },
    ],
  },
  {
    id: 'doa-kelapangan-dada-musa',
    judul: 'Doa Kelapangan Dada dan Kemudahan Urusan (Doa Nabi Musa)',
    surah: 20,
    namaSurah: 'Thaha',
    ayatAwal: 25,
    ayatAkhir: 28,
    ulang: 1,
    penggalan: [
      { ayat: 25, kata: [2, 5], terjemah: 'Ya Tuhanku, lapangkanlah dadaku,' },
      { ayat: 26, kata: [1, 3], terjemah: 'dan mudahkanlah untukku urusanku,' },
      { ayat: 27, kata: [1, 4], terjemah: 'dan lepaskanlah kekakuan dari lidahku,' },
      { ayat: 28, kata: [1, 2], terjemah: 'agar mereka mengerti perkataanku,' },
    ],
  },
  {
    id: 'doa-tambahan-ilmu',
    judul: 'Doa Memohon Tambahan Ilmu',
    surah: 20,
    namaSurah: 'Thaha',
    ayatAwal: 114,
    ayatAkhir: 114,
    ulang: 1,
    penggalan: [{ ayat: 114, kata: [15, 17], terjemah: 'Ya Tuhanku, tambahkanlah ilmu kepadaku.' }],
  },
  {
    id: 'doa-dzun-nun',
    judul: 'Doa Nabi Yunus (Dzun Nun) Saat Kesulitan dan Kesedihan',
    surah: 21,
    namaSurah: "Al-Anbiya'",
    ayatAwal: 87,
    ayatAkhir: 87,
    ulang: 1,
    penggalan: [
      { ayat: 87, kata: [15, 19], terjemah: 'Tidak ada tuhan selain Engkau, Mahasuci Engkau.' },
      { ayat: 87, kata: [20, 23], terjemah: 'Sungguh, aku termasuk orang-orang yang zalim.' },
    ],
    fadhilah:
      'Rasulullah ﷺ bersabda: "Doa Dzun Nun (Nabi Yunus) ketika ia berdoa di dalam perut ikan paus: Lā ilāha illā anta subhānaka innī kuntu minazh-zhālimīn; sesungguhnya tidaklah seorang muslim pun berdoa dengannya dalam suatu urusan apa saja melainkan Allah mengabulkan doanya" (HR. At-Tirmidzi no. 3505; dishahihkan Al-Albani dalam Shahih Sunan At-Tirmidzi no. 3505 & Shahih Al-Jami‘ no. 3383).',
  },
  {
    id: 'doa-pasangan-keturunan-penyejuk-mata',
    judul: 'Doa Memohon Pasangan dan Keturunan Penyejuk Hati',
    surah: 25,
    namaSurah: 'Al-Furqan',
    ayatAwal: 74,
    ayatAkhir: 74,
    ulang: 1,
    penggalan: [
      {
        ayat: 74,
        kata: [3, 10],
        terjemah:
          'Ya Tuhan kami, anugerahkanlah kepada kami pasangan kami dan keturunan kami sebagai penyenang hati (kami),',
      },
      {
        ayat: 74,
        kata: [11, 13],
        terjemah: 'dan jadikanlah kami pemimpin bagi orang-orang yang bertakwa.',
      },
    ],
  },
  {
    id: 'doa-ampunan-dan-bersih-hati-dari-dengki',
    judul: 'Doa Memohon Ampunan bagi Saudara Seiman dan Hati yang Bersih dari Dengki',
    surah: 59,
    namaSurah: 'Al-Hasyr',
    ayatAwal: 10,
    ayatAkhir: 10,
    ulang: 1,
    penggalan: [
      {
        ayat: 10,
        kata: [6, 12],
        terjemah: 'Ya Tuhan kami, ampunilah kami dan saudara-saudara kami yang telah beriman lebih dahulu dari kami,',
      },
      {
        ayat: 10,
        kata: [13, 19],
        terjemah: 'dan janganlah Engkau tanamkan kedengkian dalam hati kami terhadap orang-orang yang beriman.',
      },
      {
        ayat: 10,
        kata: [20, 23],
        terjemah: 'Ya Tuhan kami, sungguh, Engkau Maha Penyantun, Maha Penyayang.',
      },
    ],
  },
  {
    id: 'doa-penyempurna-cahaya-dan-ampunan',
    judul: 'Doa Memohon Penyempurnaan Cahaya dan Ampunan',
    surah: 66,
    namaSurah: 'At-Tahrim',
    ayatAwal: 8,
    ayatAkhir: 8,
    ulang: 1,
    penggalan: [
      {
        ayat: 8,
        kata: [35, 40],
        terjemah: 'Ya Tuhan kami, sempurnakanlah untuk kami cahaya kami dan ampunilah kami;',
      },
      {
        ayat: 8,
        kata: [41, 45],
        terjemah: 'sungguh, Engkau Mahakuasa atas segala sesuatu.',
      },
    ],
  },
];

const clean = (t) => (t || '').replace(/<sup[^>]*>.*?<\/sup>/g, '').replace(/<[^>]*>?/gm, '').replace(/\s+/g, ' ').trim();

async function fetchVerse(surah, ayat) {
  const url =
    `https://api.quran.com/api/v4/verses/by_key/${surah}:${ayat}?language=id&words=true` +
    `&word_fields=text_uthmani&word_translation_language=id&fields=text_uthmani&translations=${TRANSLATION_ID}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal mengambil ${surah}:${ayat} (${res.status})`);
  const { verse } = await res.json();
  const words = (verse.words || [])
    .filter((w) => w.char_type_name === 'word' && w.text_uthmani)
    .map((w) => ({ ar: w.text_uthmani, arti: clean(w.translation?.text), latin: clean(w.transliteration?.text) }));
  const terjemah = clean(verse.translations?.find((t) => t.resource_id === TRANSLATION_ID)?.text);
  if (!words.length || !terjemah) throw new Error(`Data ${surah}:${ayat} tidak lengkap`);
  return { words, terjemah };
}

function toPenggalan(words, terjemah) {
  return {
    arab: words.map((w) => w.ar).join(' '),
    latin: words.map((w) => w.latin).join(' '),
    terjemah,
    kata: words.map(({ ar, arti }) => ({ ar, arti })),
  };
}

async function buildItem(spec) {
  const verses = {};
  for (let a = spec.ayatAwal; a <= spec.ayatAkhir; a++) verses[a] = await fetchVerse(spec.surah, a);

  const penggalan =
    spec.penggalan === 'per-ayat'
      ? Object.values(verses).map((v) => toPenggalan(v.words, v.terjemah))
      : spec.penggalan.map((p) => {
          const v = verses[p.ayat];
          if (!v.terjemah.includes(p.terjemah)) {
            throw new Error(`[${spec.id}] terjemah "${p.terjemah}" bukan potongan terjemah Kemenag: ${v.terjemah}`);
          }
          const sliced = v.words.slice(p.kata[0] - 1, p.kata[1]).map((w, idx) => {
            const wordPos = p.kata[0] + idx;
            const override = p.artiOverrides?.[wordPos];
            return override ? { ...w, arti: override } : w;
          });
          return toPenggalan(sliced, p.terjemah);
        });

  return {
    id: spec.id,
    judul: spec.judul,
    penggalan,
    ulang: spec.ulang,
    sumber: { jenis: 'quran', surah: spec.surah, namaSurah: spec.namaSurah, ayatAwal: spec.ayatAwal, ayatAkhir: spec.ayatAkhir },
    derajat: 'quran',
    ...(spec.fadhilah ? { fadhilah: spec.fadhilah } : {}),
    catatan: spec.catatan || CATATAN,
    status: 'reviewed',
  };
}

const items = [];
for (const spec of SPEC) items.push(await buildItem(spec));

const out = `/**
 * DIHASILKAN OTOMATIS oleh scripts/doa-dzikir-quran-seed.mjs — jangan edit teks Arab secara manual.
 * Sumber: api.quran.com (teks Utsmani, arti per kata bahasa Indonesia, terjemah Kemenag).
 */
import type { DzikirItem } from './types';

export const QURAN_SEED_ITEMS: DzikirItem[] = ${JSON.stringify(items, null, 2)};
`;
writeFileSync(OUT, out);
console.log(`Menulis ${items.length} butir ke ${path.relative(process.cwd(), OUT)}`);
