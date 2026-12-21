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
  'Barang siapa membaca Qul huwallāhu aḥad dan Al-Mu‘awwidzatain (Al-Falaq & An-Nas) tiga kali ketika petang dan pagi, maka itu mencukupinya dari segala sesuatu (HR. Abu Dawud no. 5082 & At-Tirmidzi no. 3575; dinilai hasan shahih oleh Al-Albani dalam Shahih Al-Kalim Ath-Thayyib no. 18).';

/**
 * penggalan: 'per-ayat' → satu penggalan per ayat, terjemah = terjemah ayat.
 * Atau daftar { ayat, kata: [awal, akhir] (posisi kata 1-based), terjemah } —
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
      'Barang siapa membacanya ketika pagi maka ia dilindungi dari gangguan jin hingga petang, dan barang siapa membacanya ketika petang maka ia dilindungi hingga pagi (HR. Ath-Thabarani & Al-Hakim dari Ubay bin Ka‘b; dishahihkan Al-Albani dalam Shahih At-Targhib wat-Tarhib no. 662). Juga dibaca setiap selesai shalat fardhu (dishahihkan Al-Albani dalam Silsilah Al-Ahadits Ash-Shahihah no. 972).',
    catatan:
      `${CATATAN} Pemotongan 8 penggalan mengikuti tanda waqaf mushaf (4–8 kata per penggalan). ` +
      'Catatan untuk pemeriksa: hadits Ubay bin Ka‘b tentang Ayat Kursi pagi/petang dishahihkan Al-Albani dalam Shahih At-Targhib no. 662 (ed. Al-Ma‘arif; no. 658 ed. lama) dan Tamamul Minnah hlm. 289, namun dalam As-Silsilah Ash-Shahihah no. 3245 beliau memberi catatan kritis atas jalur Abu Basyir; mohon konfirmasi pemeriksa.',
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
    catatan: `${CATATAN} Dibaca 3× pada sesi Dzikir Pagi & Petang (HR. Abu Dawud no. 5082, At-Tirmidzi no. 3575; hasan shahih menurut Al-Albani dalam Shahih Al-Kalim Ath-Thayyib no. 18), serta 1× setelah shalat fardhu.`,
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
    catatan: `${CATATAN} Dibaca 3× pada sesi Dzikir Pagi & Petang (HR. Abu Dawud no. 5082, At-Tirmidzi no. 3575; hasan shahih menurut Al-Albani dalam Shahih Al-Kalim Ath-Thayyib no. 18), serta 1× setelah shalat fardhu.`,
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
    catatan: `${CATATAN} Dibaca 3× pada sesi Dzikir Pagi & Petang (HR. Abu Dawud no. 5082, At-Tirmidzi no. 3575; hasan shahih menurut Al-Albani dalam Shahih Al-Kalim Ath-Thayyib no. 18), serta 1× setelah shalat fardhu.`,
  },
  {
    id: 'doa-kebaikan-dunia-akhirat',
    judul: 'Doa Kebaikan Dunia dan Akhirat',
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
  },
  {
    id: 'doa-keteguhan-hati',
    judul: 'Doa Keteguhan Hati',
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
          return toPenggalan(v.words.slice(p.kata[0] - 1, p.kata[1]), p.terjemah);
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
    status: 'draft',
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
