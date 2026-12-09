/**
 * DIHASILKAN OTOMATIS oleh scripts/doa-dzikir-quran-seed.mjs — jangan edit teks Arab secara manual.
 * Sumber: api.quran.com (teks Utsmani, arti per kata bahasa Indonesia, terjemah Kemenag).
 */
import type { DzikirItem } from './types';

export const QURAN_SEED_ITEMS: DzikirItem[] = [
  {
    "id": "surah-al-ikhlas",
    "judul": "Surah Al-Ikhlas",
    "penggalan": [
      {
        "arab": "قُلْ هُوَ ٱللَّهُ أَحَدٌ",
        "latin": "qul huwa l-lahu aḥadun",
        "terjemah": "Katakanlah (Muhammad), \"Dialah Allah, Yang Maha Esa.",
        "kata": [
          {
            "ar": "قُلْ",
            "arti": "katakanlah"
          },
          {
            "ar": "هُوَ",
            "arti": "Dia"
          },
          {
            "ar": "ٱللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "أَحَدٌ",
            "arti": "Esa"
          }
        ]
      },
      {
        "arab": "ٱللَّهُ ٱلصَّمَدُ",
        "latin": "al-lahu l-ṣamadu",
        "terjemah": "Allah tempat meminta segala sesuatu.",
        "kata": [
          {
            "ar": "ٱللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "ٱلصَّمَدُ",
            "arti": "tempat bergantung"
          }
        ]
      },
      {
        "arab": "لَمْ يَلِدْ وَلَمْ يُولَدْ",
        "latin": "lam yalid walam yūlad",
        "terjemah": "(Allah) tidak beranak dan tidak pula diperanakkan.",
        "kata": [
          {
            "ar": "لَمْ",
            "arti": "tidak"
          },
          {
            "ar": "يَلِدْ",
            "arti": "beranak"
          },
          {
            "ar": "وَلَمْ",
            "arti": "dan tidak"
          },
          {
            "ar": "يُولَدْ",
            "arti": "diperanakkan"
          }
        ]
      },
      {
        "arab": "وَلَمْ يَكُن لَّهُۥ كُفُوًا أَحَدٌۢ",
        "latin": "walam yakun lahu kufuwan aḥadun",
        "terjemah": "Dan tidak ada sesuatu yang setara dengan Dia.\"",
        "kata": [
          {
            "ar": "وَلَمْ",
            "arti": "dan tidak"
          },
          {
            "ar": "يَكُن",
            "arti": "ada"
          },
          {
            "ar": "لَّهُۥ",
            "arti": "baginya"
          },
          {
            "ar": "كُفُوًا",
            "arti": "menyamai/setara"
          },
          {
            "ar": "أَحَدٌۢ",
            "arti": "seorang"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "quran",
      "surah": 112,
      "namaSurah": "Al-Ikhlas",
      "ayatAwal": 1,
      "ayatAkhir": 4
    },
    "derajat": "quran",
    "catatan": "Draf seed. Teks Arab, arti per kata dan terjemah dari api.quran.com (Utsmani, Kemenag). Latin = transliterasi kata quran.com, perlu diselaraskan ke pedoman latin Hi AQLI saat kurasi.",
    "status": "draft"
  },
  {
    "id": "surah-al-falaq",
    "judul": "Surah Al-Falaq",
    "penggalan": [
      {
        "arab": "قُلْ أَعُوذُ بِرَبِّ ٱلْفَلَقِ",
        "latin": "qul aʿūdhu birabbi l-falaqi",
        "terjemah": "Katakanlah, \"Aku berlindung kepada Tuhan yang menguasai subuh (fajar),",
        "kata": [
          {
            "ar": "قُلْ",
            "arti": "katakanlah"
          },
          {
            "ar": "أَعُوذُ",
            "arti": "aku berlindung"
          },
          {
            "ar": "بِرَبِّ",
            "arti": "Tuhan/Pemelihara"
          },
          {
            "ar": "ٱلْفَلَقِ",
            "arti": "subuh"
          }
        ]
      },
      {
        "arab": "مِن شَرِّ مَا خَلَقَ",
        "latin": "min sharri mā khalaqa",
        "terjemah": "dari kejahatan (makhluk yang) Dia ciptakan,",
        "kata": [
          {
            "ar": "مِن",
            "arti": "dari"
          },
          {
            "ar": "شَرِّ",
            "arti": "kejahatan"
          },
          {
            "ar": "مَا",
            "arti": "apa"
          },
          {
            "ar": "خَلَقَ",
            "arti": "Dia ciptakan"
          }
        ]
      },
      {
        "arab": "وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ",
        "latin": "wamin sharri ghāsiqin idhā waqaba",
        "terjemah": "dan dari kejahatan malam apabila telah gelap gulita,",
        "kata": [
          {
            "ar": "وَمِن",
            "arti": "dan dari"
          },
          {
            "ar": "شَرِّ",
            "arti": "kejahatan"
          },
          {
            "ar": "غَاسِقٍ",
            "arti": "malam yang gelap"
          },
          {
            "ar": "إِذَا",
            "arti": "apabila"
          },
          {
            "ar": "وَقَبَ",
            "arti": "telah gelap/kelam"
          }
        ]
      },
      {
        "arab": "وَمِن شَرِّ ٱلنَّفَّـٰثَـٰتِ فِى ٱلْعُقَدِ",
        "latin": "wamin sharri l-nafāthāti fī l-ʿuqadi",
        "terjemah": "dan dari kejahatan (perempuan-perempuan) penyihir yang meniup pada buhul-buhul (talinya),",
        "kata": [
          {
            "ar": "وَمِن",
            "arti": "dan dari"
          },
          {
            "ar": "شَرِّ",
            "arti": "kejahatan"
          },
          {
            "ar": "ٱلنَّفَّـٰثَـٰتِ",
            "arti": "orang yang meniup-niup"
          },
          {
            "ar": "فِى",
            "arti": "dalam"
          },
          {
            "ar": "ٱلْعُقَدِ",
            "arti": "ikatan/simpul"
          }
        ]
      },
      {
        "arab": "وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ",
        "latin": "wamin sharri ḥāsidin idhā ḥasada",
        "terjemah": "dan dari kejahatan orang yang dengki apabila dia dengki.\"",
        "kata": [
          {
            "ar": "وَمِن",
            "arti": "dan dari"
          },
          {
            "ar": "شَرِّ",
            "arti": "kejahatan"
          },
          {
            "ar": "حَاسِدٍ",
            "arti": "orang yang dengki"
          },
          {
            "ar": "إِذَا",
            "arti": "apabila"
          },
          {
            "ar": "حَسَدَ",
            "arti": "ia dengki"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "quran",
      "surah": 113,
      "namaSurah": "Al-Falaq",
      "ayatAwal": 1,
      "ayatAkhir": 5
    },
    "derajat": "quran",
    "catatan": "Draf seed. Teks Arab, arti per kata dan terjemah dari api.quran.com (Utsmani, Kemenag). Latin = transliterasi kata quran.com, perlu diselaraskan ke pedoman latin Hi AQLI saat kurasi.",
    "status": "draft"
  },
  {
    "id": "surah-an-nas",
    "judul": "Surah An-Nas",
    "penggalan": [
      {
        "arab": "قُلْ أَعُوذُ بِرَبِّ ٱلنَّاسِ",
        "latin": "qul aʿūdhu birabbi l-nāsi",
        "terjemah": "Katakanlah, \"Aku berlindung kepada Tuhannya manusia,",
        "kata": [
          {
            "ar": "قُلْ",
            "arti": "katakanlah"
          },
          {
            "ar": "أَعُوذُ",
            "arti": "aku berlindung"
          },
          {
            "ar": "بِرَبِّ",
            "arti": "Tuhannya"
          },
          {
            "ar": "ٱلنَّاسِ",
            "arti": "manusia"
          }
        ]
      },
      {
        "arab": "مَلِكِ ٱلنَّاسِ",
        "latin": "maliki l-nāsi",
        "terjemah": "Raja manusia,",
        "kata": [
          {
            "ar": "مَلِكِ",
            "arti": "Rajanya"
          },
          {
            "ar": "ٱلنَّاسِ",
            "arti": "manusia"
          }
        ]
      },
      {
        "arab": "إِلَـٰهِ ٱلنَّاسِ",
        "latin": "ilāhi l-nāsi",
        "terjemah": "sembahan manusia,",
        "kata": [
          {
            "ar": "إِلَـٰهِ",
            "arti": "Tuhannya"
          },
          {
            "ar": "ٱلنَّاسِ",
            "arti": "manusia"
          }
        ]
      },
      {
        "arab": "مِن شَرِّ ٱلْوَسْوَاسِ ٱلْخَنَّاسِ",
        "latin": "min sharri l-waswāsi l-khanāsi",
        "terjemah": "dari kejahatan (bisikan) setan yang bersembunyi,",
        "kata": [
          {
            "ar": "مِن",
            "arti": "dari"
          },
          {
            "ar": "شَرِّ",
            "arti": "kejahatan"
          },
          {
            "ar": "ٱلْوَسْوَاسِ",
            "arti": "bisikkan"
          },
          {
            "ar": "ٱلْخَنَّاسِ",
            "arti": "menunggu-nunggu/bersembunyi"
          }
        ]
      },
      {
        "arab": "ٱلَّذِى يُوَسْوِسُ فِى صُدُورِ ٱلنَّاسِ",
        "latin": "alladhī yuwaswisu fī ṣudūri l-nāsi",
        "terjemah": "yang membisikkan (kejahatan) ke dalam dada manusia,",
        "kata": [
          {
            "ar": "ٱلَّذِى",
            "arti": "yang"
          },
          {
            "ar": "يُوَسْوِسُ",
            "arti": "membisik-bisikan"
          },
          {
            "ar": "فِى",
            "arti": "dalam"
          },
          {
            "ar": "صُدُورِ",
            "arti": "dada"
          },
          {
            "ar": "ٱلنَّاسِ",
            "arti": "manusia"
          }
        ]
      },
      {
        "arab": "مِنَ ٱلْجِنَّةِ وَٱلنَّاسِ",
        "latin": "mina l-jinati wal-nāsi",
        "terjemah": "dari (golongan) jin dan manusia.\"",
        "kata": [
          {
            "ar": "مِنَ",
            "arti": "dari"
          },
          {
            "ar": "ٱلْجِنَّةِ",
            "arti": "jin"
          },
          {
            "ar": "وَٱلنَّاسِ",
            "arti": "dan manusia"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "quran",
      "surah": 114,
      "namaSurah": "An-Nas",
      "ayatAwal": 1,
      "ayatAkhir": 6
    },
    "derajat": "quran",
    "catatan": "Draf seed. Teks Arab, arti per kata dan terjemah dari api.quran.com (Utsmani, Kemenag). Latin = transliterasi kata quran.com, perlu diselaraskan ke pedoman latin Hi AQLI saat kurasi.",
    "status": "draft"
  },
  {
    "id": "doa-kebaikan-dunia-akhirat",
    "judul": "Doa Kebaikan Dunia dan Akhirat",
    "penggalan": [
      {
        "arab": "رَبَّنَآ ءَاتِنَا فِى ٱلدُّنْيَا حَسَنَةًۭ",
        "latin": "rabbanā ātinā fī l-dun'yā ḥasanatan",
        "terjemah": "Ya Tuhan kami, berilah kami kebaikan di dunia",
        "kata": [
          {
            "ar": "رَبَّنَآ",
            "arti": "ya Tuhan kami"
          },
          {
            "ar": "ءَاتِنَا",
            "arti": "berilah kami"
          },
          {
            "ar": "فِى",
            "arti": "di"
          },
          {
            "ar": "ٱلدُّنْيَا",
            "arti": "dunia"
          },
          {
            "ar": "حَسَنَةًۭ",
            "arti": "kebaikan"
          }
        ]
      },
      {
        "arab": "وَفِى ٱلْـَٔاخِرَةِ حَسَنَةًۭ",
        "latin": "wafī l-ākhirati ḥasanatan",
        "terjemah": "dan kebaikan di akhirat,",
        "kata": [
          {
            "ar": "وَفِى",
            "arti": "dan di"
          },
          {
            "ar": "ٱلْـَٔاخِرَةِ",
            "arti": "akhirat"
          },
          {
            "ar": "حَسَنَةًۭ",
            "arti": "kebaikan"
          }
        ]
      },
      {
        "arab": "وَقِنَا عَذَابَ ٱلنَّارِ",
        "latin": "waqinā ʿadhāba l-nāri",
        "terjemah": "dan lindungilah kami dari azab neraka.",
        "kata": [
          {
            "ar": "وَقِنَا",
            "arti": "dan peliharalah kami"
          },
          {
            "ar": "عَذَابَ",
            "arti": "siksa"
          },
          {
            "ar": "ٱلنَّارِ",
            "arti": "neraka"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "quran",
      "surah": 2,
      "namaSurah": "Al-Baqarah",
      "ayatAwal": 201,
      "ayatAkhir": 201
    },
    "derajat": "quran",
    "catatan": "Draf seed. Teks Arab, arti per kata dan terjemah dari api.quran.com (Utsmani, Kemenag). Latin = transliterasi kata quran.com, perlu diselaraskan ke pedoman latin Hi AQLI saat kurasi.",
    "status": "draft"
  },
  {
    "id": "doa-keteguhan-hati",
    "judul": "Doa Keteguhan Hati",
    "penggalan": [
      {
        "arab": "رَبَّنَا لَا تُزِغْ قُلُوبَنَا",
        "latin": "rabbanā lā tuzigh qulūbanā",
        "terjemah": "Ya Tuhan kami, janganlah Engkau condongkan hati kami kepada kesesatan",
        "kata": [
          {
            "ar": "رَبَّنَا",
            "arti": "ya Tuhan kami"
          },
          {
            "ar": "لَا",
            "arti": "jangan"
          },
          {
            "ar": "تُزِغْ",
            "arti": "Engkau condongkan pada kesesatan"
          },
          {
            "ar": "قُلُوبَنَا",
            "arti": "hati kami"
          }
        ]
      },
      {
        "arab": "بَعْدَ إِذْ هَدَيْتَنَا",
        "latin": "baʿda idh hadaytanā",
        "terjemah": "setelah Engkau berikan petunjuk kepada kami,",
        "kata": [
          {
            "ar": "بَعْدَ",
            "arti": "sesudah"
          },
          {
            "ar": "إِذْ",
            "arti": "tatkala"
          },
          {
            "ar": "هَدَيْتَنَا",
            "arti": "Engkau beri petunjuk pada kami"
          }
        ]
      },
      {
        "arab": "وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ",
        "latin": "wahab lanā min ladunka raḥmatan",
        "terjemah": "dan karuniakanlah kepada kami rahmat dari sisi-Mu,",
        "kata": [
          {
            "ar": "وَهَبْ",
            "arti": "berilah"
          },
          {
            "ar": "لَنَا",
            "arti": "bagi kami"
          },
          {
            "ar": "مِن",
            "arti": "dari"
          },
          {
            "ar": "لَّدُنكَ",
            "arti": "sisi Engkau"
          },
          {
            "ar": "رَحْمَةً ۚ",
            "arti": "rahmat"
          }
        ]
      },
      {
        "arab": "إِنَّكَ أَنتَ ٱلْوَهَّابُ",
        "latin": "innaka anta l-wahābu",
        "terjemah": "sesungguhnya Engkau Maha Pemberi.",
        "kata": [
          {
            "ar": "إِنَّكَ",
            "arti": "sesungguhnya Engkau"
          },
          {
            "ar": "أَنتَ",
            "arti": "Engkau"
          },
          {
            "ar": "ٱلْوَهَّابُ",
            "arti": "Maha Pemberi"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "quran",
      "surah": 3,
      "namaSurah": "Ali Imran",
      "ayatAwal": 8,
      "ayatAkhir": 8
    },
    "derajat": "quran",
    "catatan": "Draf seed. Teks Arab, arti per kata dan terjemah dari api.quran.com (Utsmani, Kemenag). Latin = transliterasi kata quran.com, perlu diselaraskan ke pedoman latin Hi AQLI saat kurasi.",
    "status": "draft"
  }
];
