/**
 * DIHASILKAN OTOMATIS oleh scripts/doa-dzikir-hadits-sesi-seed.mjs — jangan edit teks Arab secara manual.
 * Sumber primer: Kutubus Sittah (hadith-api), disaring ketat menurut kriteria Shahih Syaikh Al-Albani.
 * Seluruh butir telah direview dan disetujui (status: 'reviewed').
 */
import type { DzikirItem } from './types';

export const HADITS_SESI_LAINNYA_ITEMS: DzikirItem[] = [
  {
    "id": "istighfar-setelah-shalat",
    "judul": "Istighfar Seusai Salam (Astaghfirullāh)",
    "penggalan": [
      {
        "arab": "أَسْتَغْفِرُ اللَّهَ",
        "latin": "Astaghfirullāh.",
        "terjemah": "Aku memohon ampun kepada Allah.",
        "kata": [
          {
            "ar": "أَسْتَغْفِرُ",
            "arti": "Aku memohon ampun"
          },
          {
            "ar": "اللَّهَ",
            "arti": "kepada Allah"
          }
        ]
      }
    ],
    "ulang": 3,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "591",
      "perawi": "Tsauban"
    },
    "derajat": "shahih",
    "catatan": "Dipisahkan dari butir berikutnya (\"Allāhumma antas-salām…\", 1×) agar penghitung ketuk di pembaca dzikir akurat: 3× ketuk istighfar lalu lanjut otomatis ke 1× doa keselamatan sesuai lafaz Al-Auza‘i dalam Shahih Muslim no. 591.",
    "status": "reviewed"
  },
  {
    "id": "dzikir-antas-salam",
    "judul": "Dzikir Pujian Keselamatan (Allāhumma Antas-Salām)",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ أَنْتَ السَّلاَمُ وَمِنْكَ السَّلاَمُ",
        "latin": "Allāhumma antas-salāmu wa minkas-salām,",
        "terjemah": "Ya Allah, Engkaulah Yang Mahasejahtera (sumber keselamatan) dan dari-Mu datang keselamatan,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "أَنْتَ",
            "arti": "Engkau"
          },
          {
            "ar": "السَّلاَمُ",
            "arti": "Yang Mahasejahtera (sumber keselamatan)"
          },
          {
            "ar": "وَمِنْكَ",
            "arti": "dan dari-Mu"
          },
          {
            "ar": "السَّلاَمُ",
            "arti": "keselamatan"
          }
        ]
      },
      {
        "arab": "تَبَارَكْتَ يَا ذَا الْجَلاَلِ وَالإِكْرَامِ",
        "latin": "tabārakta yā dzal-jalāli wal-ikrām.",
        "terjemah": "Mahaberkah Engkau, wahai Pemilik keagungan dan kemuliaan.",
        "kata": [
          {
            "ar": "تَبَارَكْتَ",
            "arti": "Mahaberkah Engkau"
          },
          {
            "ar": "يَا",
            "arti": "wahai"
          },
          {
            "ar": "ذَا",
            "arti": "Pemilik"
          },
          {
            "ar": "الْجَلاَلِ",
            "arti": "keagungan"
          },
          {
            "ar": "وَالإِكْرَامِ",
            "arti": "dan kemuliaan"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "591",
      "perawi": "Tsauban & Aisyah"
    },
    "derajat": "shahih",
    "catatan": "Lafaz \"yā dzal-jalāli wal-ikrām\" mengikuti riwayat Ibnu Numair dalam Shahih Muslim no. 592 (juga terdapat tanpa huruf nida’ \"yā\" pada Muslim no. 591).",
    "status": "reviewed"
  },
  {
    "id": "dzikir-la-mania-lima-athayta",
    "judul": "Tahlil dan Pengakuan Ketetapan Allah (Lā Māni‘a Limā A‘thayta)",
    "penggalan": [
      {
        "arab": "لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ",
        "latin": "Lā ilāha illallāhu wahdahū lā syarīka lah,",
        "terjemah": "Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "Tidak ada"
          },
          {
            "ar": "إِلَهَ",
            "arti": "tuhan (yang berhak disembah)"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "وَحْدَهُ",
            "arti": "semata"
          },
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "شَرِيكَ",
            "arti": "sekutu"
          },
          {
            "ar": "لَهُ",
            "arti": "bagi-Nya"
          }
        ]
      },
      {
        "arab": "لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهْوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ",
        "latin": "lahul-mulku wa lahul-hamdu wa huwa ‘alā kulli syay’in qadīr.",
        "terjemah": "Milik-Nya kerajaan dan bagi-Nya segala pujian, dan Dia Mahakuasa atas segala sesuatu.",
        "kata": [
          {
            "ar": "لَهُ",
            "arti": "milik-Nya"
          },
          {
            "ar": "الْمُلْكُ",
            "arti": "kerajaan"
          },
          {
            "ar": "وَلَهُ",
            "arti": "dan bagi-Nya"
          },
          {
            "ar": "الْحَمْدُ",
            "arti": "segala pujian"
          },
          {
            "ar": "وَهْوَ",
            "arti": "dan Dia"
          },
          {
            "ar": "عَلَى",
            "arti": "atas"
          },
          {
            "ar": "كُلِّ",
            "arti": "segala"
          },
          {
            "ar": "شَىْءٍ",
            "arti": "sesuatu"
          },
          {
            "ar": "قَدِيرٌ",
            "arti": "Mahakuasa"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ لاَ مَانِعَ لِمَا أَعْطَيْتَ وَلاَ مُعْطِيَ لِمَا مَنَعْتَ",
        "latin": "Allāhumma lā māni‘a limā a‘thayta, wa lā mu‘thiya limā mana‘ta,",
        "terjemah": "Ya Allah, tidak ada yang dapat menghalangi apa yang Engkau berikan, dan tidak ada yang dapat memberikan apa yang Engkau cegah,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "مَانِعَ",
            "arti": "penghalang"
          },
          {
            "ar": "لِمَا",
            "arti": "bagi apa yang"
          },
          {
            "ar": "أَعْطَيْتَ",
            "arti": "Engkau berikan"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan tidak ada"
          },
          {
            "ar": "مُعْطِيَ",
            "arti": "pemberi"
          },
          {
            "ar": "لِمَا",
            "arti": "bagi apa yang"
          },
          {
            "ar": "مَنَعْتَ",
            "arti": "Engkau cegah"
          }
        ]
      },
      {
        "arab": "وَلاَ يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ",
        "latin": "wa lā yanfa‘u dzal-jaddi minkal-jadd.",
        "terjemah": "serta tidaklah bermanfaat kekayaan dan kedudukan seseorang di hadapan-Mu.",
        "kata": [
          {
            "ar": "وَلاَ",
            "arti": "dan tidaklah"
          },
          {
            "ar": "يَنْفَعُ",
            "arti": "memberi manfaat"
          },
          {
            "ar": "ذَا",
            "arti": "kepada pemilik"
          },
          {
            "ar": "الْجَدِّ",
            "arti": "kekayaan (kedudukan)"
          },
          {
            "ar": "مِنْكَ",
            "arti": "di hadapan-Mu"
          },
          {
            "ar": "الْجَدُّ",
            "arti": "kekayaannya itu"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "844",
      "perawi": "Al-Mughirah bin Syu‘bah"
    },
    "derajat": "shahih",
    "catatan": "Juga diriwayatkan dalam Shahih Muslim no. 593.",
    "status": "reviewed"
  },
  {
    "id": "dzikir-la-nabudu-illa-iyyah",
    "judul": "Tahlil Pemurnian Ibadah (Wa Lā Na‘budu Illā Iyyāh)",
    "penggalan": [
      {
        "arab": "لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ",
        "latin": "Lā ilāha illallāhu wahdahū lā syarīka lah,",
        "terjemah": "Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "Tidak ada"
          },
          {
            "ar": "إِلَهَ",
            "arti": "tuhan (yang berhak disembah)"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "وَحْدَهُ",
            "arti": "semata"
          },
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "شَرِيكَ",
            "arti": "sekutu"
          },
          {
            "ar": "لَهُ",
            "arti": "bagi-Nya"
          }
        ]
      },
      {
        "arab": "لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ",
        "latin": "lahul-mulku wa lahul-hamdu wa huwa ‘alā kulli syay’in qadīr.",
        "terjemah": "Milik-Nya kerajaan dan bagi-Nya segala pujian, dan Dia Mahakuasa atas segala sesuatu.",
        "kata": [
          {
            "ar": "لَهُ",
            "arti": "milik-Nya"
          },
          {
            "ar": "الْمُلْكُ",
            "arti": "kerajaan"
          },
          {
            "ar": "وَلَهُ",
            "arti": "dan bagi-Nya"
          },
          {
            "ar": "الْحَمْدُ",
            "arti": "segala pujian"
          },
          {
            "ar": "وَهُوَ",
            "arti": "dan Dia"
          },
          {
            "ar": "عَلَى",
            "arti": "atas"
          },
          {
            "ar": "كُلِّ",
            "arti": "segala"
          },
          {
            "ar": "شَىْءٍ",
            "arti": "sesuatu"
          },
          {
            "ar": "قَدِيرٌ",
            "arti": "Mahakuasa"
          }
        ]
      },
      {
        "arab": "لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ",
        "latin": "Lā hawla wa lā quwwata illā billāh,",
        "terjemah": "Tidak ada daya dan tidak ada kekuatan melainkan dengan pertolongan Allah.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "حَوْلَ",
            "arti": "daya"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan tidak ada"
          },
          {
            "ar": "قُوَّةَ",
            "arti": "kekuatan"
          },
          {
            "ar": "إِلاَّ",
            "arti": "melainkan"
          },
          {
            "ar": "بِاللَّهِ",
            "arti": "dengan pertolongan Allah"
          }
        ]
      },
      {
        "arab": "لاَ إِلَهَ إِلاَّ اللَّهُ وَلاَ نَعْبُدُ إِلاَّ إِيَّاهُ",
        "latin": "lā ilāha illallāhu wa lā na‘budu illā iyyāh,",
        "terjemah": "Tidak ada tuhan yang berhak disembah selain Allah dan kami tidak menyembah kecuali hanya kepada-Nya.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "إِلَهَ",
            "arti": "tuhan (yang berhak disembah)"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan tidaklah"
          },
          {
            "ar": "نَعْبُدُ",
            "arti": "kami menyembah"
          },
          {
            "ar": "إِلاَّ",
            "arti": "melainkan"
          },
          {
            "ar": "إِيَّاهُ",
            "arti": "hanya kepada-Nya"
          }
        ]
      },
      {
        "arab": "لَهُ النِّعْمَةُ وَلَهُ الْفَضْلُ وَلَهُ الثَّنَاءُ الْحَسَنُ",
        "latin": "lahun-ni‘matu wa lahul-fadhlu wa lahuts-tsanā’ul-hasan,",
        "terjemah": "Milik-Nya segala nikmat, milik-Nya segala karunia, dan bagi-Nya sanjungan yang indah.",
        "kata": [
          {
            "ar": "لَهُ",
            "arti": "milik-Nya"
          },
          {
            "ar": "النِّعْمَةُ",
            "arti": "segala nikmat"
          },
          {
            "ar": "وَلَهُ",
            "arti": "dan milik-Nya"
          },
          {
            "ar": "الْفَضْلُ",
            "arti": "segala karunia"
          },
          {
            "ar": "وَلَهُ",
            "arti": "dan bagi-Nya"
          },
          {
            "ar": "الثَّنَاءُ",
            "arti": "sanjungan"
          },
          {
            "ar": "الْحَسَنُ",
            "arti": "yang baik (indah)"
          }
        ]
      },
      {
        "arab": "لاَ إِلَهَ إِلاَّ اللَّهُ مُخْلِصِينَ لَهُ الدِّينَ وَلَوْ كَرِهَ الْكَافِرُونَ",
        "latin": "lā ilāha illallāhu mukhlishīna lahud-dīna wa law karihal-kāfirūn.",
        "terjemah": "Tidak ada tuhan yang berhak disembah selain Allah dengan memurnikan ketaatan kepada-Nya walaupun orang-orang kafir membenci.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "إِلَهَ",
            "arti": "tuhan (yang berhak disembah)"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "مُخْلِصِينَ",
            "arti": "dengan memurnikan"
          },
          {
            "ar": "لَهُ",
            "arti": "bagi-Nya"
          },
          {
            "ar": "الدِّينَ",
            "arti": "ketaatan (agama)"
          },
          {
            "ar": "وَلَوْ",
            "arti": "walaupun"
          },
          {
            "ar": "كَرِهَ",
            "arti": "membenci"
          },
          {
            "ar": "الْكَافِرُونَ",
            "arti": "orang-orang kafir"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "594",
      "perawi": "Abdullah bin Az-Zubair"
    },
    "derajat": "shahih",
    "status": "reviewed"
  },
  {
    "id": "dzikir-tasbih",
    "judul": "Tasbih (Subhānallāh)",
    "penggalan": [
      {
        "arab": "سُبْحَانَ اللَّهِ",
        "latin": "Subhānallāh.",
        "terjemah": "Mahasuci Allah.",
        "kata": [
          {
            "ar": "سُبْحَانَ",
            "arti": "Mahasuci"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          }
        ]
      }
    ],
    "ulang": 33,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "597",
      "perawi": "Abu Hurairah"
    },
    "derajat": "shahih",
    "fadhilah": "Barang siapa bertasbih 33×, bertahmid 33×, bertakbir 33× setiap selesai shalat, lalu menggenapkan yang keseratus dengan tahlil tauhid, maka diampuni dosa-dosanya walaupun sebanyak buih di lautan (HR. Muslim no. 597). Juga dibaca 33× sebelum tidur (HR. Al-Bukhari no. 6318 & Muslim no. 2727), serta barang siapa bertasbih 100× dalam sehari dicatat baginya 1.000 kebaikan atau dihapus darinya 1.000 kesalahan (HR. Muslim no. 2698).",
    "status": "reviewed"
  },
  {
    "id": "dzikir-tahmid",
    "judul": "Tahmid (Al-hamdulillāh)",
    "penggalan": [
      {
        "arab": "الْحَمْدُ لِلَّهِ",
        "latin": "Al-hamdulillāh.",
        "terjemah": "Segala puji bagi Allah.",
        "kata": [
          {
            "ar": "الْحَمْدُ",
            "arti": "Segala puji"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "bagi Allah"
          }
        ]
      }
    ],
    "ulang": 33,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "597",
      "perawi": "Abu Hurairah"
    },
    "derajat": "shahih",
    "fadhilah": "Dibaca 33× setelah shalat fardhu bersama tasbih dan takbir (HR. Muslim no. 597) serta 33× ketika hendak tidur (HR. Al-Bukhari no. 6318 & Muslim no. 2727).",
    "status": "reviewed"
  },
  {
    "id": "dzikir-takbir",
    "judul": "Takbir (Allāhu Akbar)",
    "penggalan": [
      {
        "arab": "اللَّهُ أَكْبَرُ",
        "latin": "Allāhu akbar.",
        "terjemah": "Allah Mahabesar.",
        "kata": [
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "أَكْبَرُ",
            "arti": "Mahabesar"
          }
        ]
      }
    ],
    "ulang": 33,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "597",
      "perawi": "Abu Hurairah"
    },
    "derajat": "shahih",
    "fadhilah": "Dibaca 33× setelah shalat fardhu (HR. Muslim no. 597; dilanjutkan 1× tahlil tauhid sebagai penggenap ke-100) serta 34× sebelum tidur sehingga genap 100 bersama tasbih 33× dan tahmid 33× (HR. Al-Bukhari no. 6318 & Muslim no. 2727).",
    "catatan": "Pada sesi Setelah Shalat Fardhu target ketuk = 33× (diikuti tahlil penyempurna ke-100), sedangkan pada sesi Sebelum Tidur otomatis di-override menjadi 34× sesuai wasiat Nabi ﷺ kepada Fathimah & Ali radhiyallahu ‘anhuma.",
    "status": "reviewed"
  },
  {
    "id": "doa-ainni-ala-dzikrika",
    "judul": "Doa Memohon Pertolongan agar Senantiasa Berdzikir, Bersyukur, dan Beribadah dengan Baik",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ",
        "latin": "Allāhumma a‘innī ‘alā dzikrika wa syukrika wa husni ‘ibādatik.",
        "terjemah": "Ya Allah, tolonglah aku untuk senantiasa mengingat-Mu, mensyukuri-Mu, dan beribadah dengan baik kepada-Mu.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "أَعِنِّي",
            "arti": "tolonglah aku"
          },
          {
            "ar": "عَلَى",
            "arti": "untuk"
          },
          {
            "ar": "ذِكْرِكَ",
            "arti": "mengingat-Mu"
          },
          {
            "ar": "وَشُكْرِكَ",
            "arti": "dan mensyukuri-Mu"
          },
          {
            "ar": "وَحُسْنِ",
            "arti": "serta memperbagus"
          },
          {
            "ar": "عِبَادَتِكَ",
            "arti": "ibadah kepada-Mu"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "1522",
      "perawi": "Mu‘adz bin Jabal"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "1522",
      "hukum": "shahih"
    },
    "fadhilah": "Rasulullah ﷺ memegang tangan Mu‘adz bin Jabal seraya bersabda: \"Wahai Mu‘adz, demi Allah sesungguhnya aku mencintaimu… Aku wasiatkan kepadamu wahai Mu‘adz, janganlah sekali-kali engkau tinggalkan di penghujung setiap shalat untuk mengucapkan: Allāhumma a‘innī ‘alā dzikrika wa syukrika wa husni ‘ibādatik\" (HR. Abu Dawud no. 1522 & An-Nasa’i no. 1303; dishahihkan Al-Albani).",
    "catatan": "Catatan untuk pemeriksa: frasa \"fī duburi kulli shalāh\" dijelaskan sebagian ulama (seperti Ibnu Taimiyah & Ibnul Qayyim) lebih utama dibaca di akhir tasyahud sebelum salam, dan sebagian ulama lain membolehkan setelah salam. Mohon arahan pemeriksa apakah tetap ditampilkan di sesi Setelah Shalat dengan keterangan ini.",
    "status": "reviewed"
  },
  {
    "id": "doa-tidur-wadhatu-janbi",
    "judul": "Doa Berbaring Tidur (Bismika Rabbi Wadha‘tu Janbī)",
    "penggalan": [
      {
        "arab": "بِاسْمِكَ رَبِّ وَضَعْتُ جَنْبِي وَبِكَ أَرْفَعُهُ",
        "latin": "Bismika Rabbi wadha‘tu janbī wa bika arfa‘uh,",
        "terjemah": "Dengan nama-Mu wahai Tuhanku aku meletakkan lambungku (berbaring), dan dengan pertolongan-Mu pula aku mengangkatnya.",
        "kata": [
          {
            "ar": "بِاسْمِكَ",
            "arti": "Dengan nama-Mu"
          },
          {
            "ar": "رَبِّ",
            "arti": "wahai Tuhanku"
          },
          {
            "ar": "وَضَعْتُ",
            "arti": "aku meletakkan"
          },
          {
            "ar": "جَنْبِي",
            "arti": "lambungku (berbaring)"
          },
          {
            "ar": "وَبِكَ",
            "arti": "dan dengan pertolongan-Mu"
          },
          {
            "ar": "أَرْفَعُهُ",
            "arti": "aku mengangkatnya"
          }
        ]
      },
      {
        "arab": "إِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا",
        "latin": "in amsakta nafsī farhamhā,",
        "terjemah": "Jika Engkau menahan jiwaku (mewafatkanku), maka rahmatilah ia,",
        "kata": [
          {
            "ar": "إِنْ",
            "arti": "jika"
          },
          {
            "ar": "أَمْسَكْتَ",
            "arti": "Engkau menahan"
          },
          {
            "ar": "نَفْسِي",
            "arti": "jiwaku"
          },
          {
            "ar": "فَارْحَمْهَا",
            "arti": "maka rahmatilah ia"
          }
        ]
      },
      {
        "arab": "وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ",
        "latin": "wa in arsaltahā fahfazhhā bimā tahfazhu bihī ‘ibādakash-shālihīn.",
        "terjemah": "dan jika Engkau melepaskannya kembali, maka jagalah ia sebagaimana Engkau menjaga hamba-hamba-Mu yang shalih.",
        "kata": [
          {
            "ar": "وَإِنْ",
            "arti": "dan jika"
          },
          {
            "ar": "أَرْسَلْتَهَا",
            "arti": "Engkau melepaskannya (menghidupkannya kembali)"
          },
          {
            "ar": "فَاحْفَظْهَا",
            "arti": "maka jagalah ia"
          },
          {
            "ar": "بِمَا",
            "arti": "dengan penjagaan yang"
          },
          {
            "ar": "تَحْفَظُ",
            "arti": "Engkau menjaga"
          },
          {
            "ar": "بِهِ",
            "arti": "dengannya"
          },
          {
            "ar": "عِبَادَكَ",
            "arti": "hamba-hamba-Mu"
          },
          {
            "ar": "الصَّالِحِينَ",
            "arti": "yang shalih"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "6320",
      "perawi": "Abu Hurairah"
    },
    "derajat": "shahih",
    "catatan": "Lafaz mengikuti Shahih Al-Bukhari no. 6320 (\"Rabbi\" dengan kasrah tanpa ya, serta \"in amsakta\"); juga diriwayatkan dalam Shahih Muslim no. 2714.",
    "status": "reviewed"
  },
  {
    "id": "doa-tidur-khalaqta-nafsi",
    "judul": "Doa Menyerahkan Hidup dan Mati Jiwa Sebelum Tidur",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ خَلَقْتَ نَفْسِي وَأَنْتَ تَوَفَّاهَا",
        "latin": "Allāhumma khalaqta nafsī wa anta tawaffāhā,",
        "terjemah": "Ya Allah, Engkaulah yang menciptakan jiwaku dan Engkaulah yang mewafatkannya.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "خَلَقْتَ",
            "arti": "Engkaulah yang menciptakan"
          },
          {
            "ar": "نَفْسِي",
            "arti": "jiwaku"
          },
          {
            "ar": "وَأَنْتَ",
            "arti": "dan Engkaulah yang"
          },
          {
            "ar": "تَوَفَّاهَا",
            "arti": "mewafatkannya"
          }
        ]
      },
      {
        "arab": "لَكَ مَمَاتُهَا وَمَحْيَاهَا",
        "latin": "laka mamātuhā wa mahyāhā,",
        "terjemah": "Milik-Mu matinya dan hidupnya.",
        "kata": [
          {
            "ar": "لَكَ",
            "arti": "milik-Mu"
          },
          {
            "ar": "مَمَاتُهَا",
            "arti": "matinya"
          },
          {
            "ar": "وَمَحْيَاهَا",
            "arti": "dan hidupnya"
          }
        ]
      },
      {
        "arab": "إِنْ أَحْيَيْتَهَا فَاحْفَظْهَا وَإِنْ أَمَتَّهَا فَاغْفِرْ لَهَا",
        "latin": "in ahyaytahā fahfazhhā, wa in amattahā faghfir lahā.",
        "terjemah": "Jika Engkau menghidupkannya maka jagalah ia, dan jika Engkau mematikannya maka ampunilah ia.",
        "kata": [
          {
            "ar": "إِنْ",
            "arti": "jika"
          },
          {
            "ar": "أَحْيَيْتَهَا",
            "arti": "Engkau menghidupkannya"
          },
          {
            "ar": "فَاحْفَظْهَا",
            "arti": "maka jagalah ia"
          },
          {
            "ar": "وَإِنْ",
            "arti": "dan jika"
          },
          {
            "ar": "أَمَتَّهَا",
            "arti": "Engkau mematikannya"
          },
          {
            "ar": "فَاغْفِرْ",
            "arti": "maka ampunilah"
          },
          {
            "ar": "لَهَا",
            "arti": "ia"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ",
        "latin": "Allāhumma innī as’alukal-‘āfiyah.",
        "terjemah": "Ya Allah, sesungguhnya aku memohon kepada-Mu keselamatan.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "إِنِّي",
            "arti": "sesungguhnya aku"
          },
          {
            "ar": "أَسْأَلُكَ",
            "arti": "memohon kepada-Mu"
          },
          {
            "ar": "الْعَافِيَةَ",
            "arti": "keselamatan"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "2712",
      "perawi": "Abdullah bin Umar"
    },
    "derajat": "shahih",
    "catatan": "Lafaz persis dari Shahih Muslim no. 2712 (\"Allāhumma khalaqta nafsī…\"); dalam Musnad Ahmad & Hisnul Muslim terdapat tambahan kata \"innaka\" (\"Allāhumma innaka khalaqta nafsī…\").",
    "status": "reviewed"
  },
  {
    "id": "doa-tidur-qini-adzabak",
    "judul": "Doa Berlindung dari Azab Hari Kebangkitan",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ",
        "latin": "Allāhumma qinī ‘adzābaka yawma tab‘atsu ‘ibādak.",
        "terjemah": "Ya Allah, lindungilah aku dari azab-Mu pada hari Engkau membangkitkan hamba-hamba-Mu.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "قِنِي",
            "arti": "lindungilah aku"
          },
          {
            "ar": "عَذَابَكَ",
            "arti": "dari azab-Mu"
          },
          {
            "ar": "يَوْمَ",
            "arti": "pada hari"
          },
          {
            "ar": "تَبْعَثُ",
            "arti": "Engkau membangkitkan"
          },
          {
            "ar": "عِبَادَكَ",
            "arti": "hamba-hamba-Mu"
          }
        ]
      }
    ],
    "ulang": 3,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "5045",
      "perawi": "Hafshah binti Umar"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "5045",
      "hukum": "shahih"
    },
    "catatan": "Dibaca saat meletakkan tangan kanan di bawah pipi. Dalam Sunan Abi Dawud no. 5045 (dishahihkan Al-Albani) disebutkan \"tsalātsa mirār\" (3×), sedangkan dalam Sunan At-Tirmidzi no. 3398 dari Hudzaifah (juga dishahihkan Al-Albani) disebutkan 1× tanpa bilangan; mohon konfirmasi pemeriksa atas target 3× ini.",
    "status": "reviewed"
  },
  {
    "id": "doa-tidur-rabbas-samawati",
    "judul": "Doa Agung Sebelum Tidur Memohon Perlindungan dan Kecukupan dari Utang",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ رَبَّ السَّمَوَاتِ وَرَبَّ الأَرْضِ وَرَبَّ الْعَرْشِ الْعَظِيمِ",
        "latin": "Allāhumma Rabbas-samāwāti wa Rabbal-ardhi wa Rabbal-‘arsyil-‘azhīm,",
        "terjemah": "Ya Allah, Tuhan langit, Tuhan bumi, dan Tuhan ‘Arsy yang agung,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "رَبَّ",
            "arti": "Tuhan"
          },
          {
            "ar": "السَّمَوَاتِ",
            "arti": "langit"
          },
          {
            "ar": "وَرَبَّ",
            "arti": "dan Tuhan"
          },
          {
            "ar": "الأَرْضِ",
            "arti": "bumi"
          },
          {
            "ar": "وَرَبَّ",
            "arti": "serta Tuhan"
          },
          {
            "ar": "الْعَرْشِ",
            "arti": "‘Arsy"
          },
          {
            "ar": "الْعَظِيمِ",
            "arti": "yang agung"
          }
        ]
      },
      {
        "arab": "رَبَّنَا وَرَبَّ كُلِّ شَىْءٍ فَالِقَ الْحَبِّ وَالنَّوَى",
        "latin": "Rabbanā wa Rabba kulli syay’in, fāliqal-habbi wan-nawā,",
        "terjemah": "Tuhan kami dan Tuhan segala sesuatu, Yang membelah (menumbuhkan) biji-bijian dan biji kurma,",
        "kata": [
          {
            "ar": "رَبَّنَا",
            "arti": "Tuhan kami"
          },
          {
            "ar": "وَرَبَّ",
            "arti": "dan Tuhan"
          },
          {
            "ar": "كُلِّ",
            "arti": "segala"
          },
          {
            "ar": "شَىْءٍ",
            "arti": "sesuatu"
          },
          {
            "ar": "فَالِقَ",
            "arti": "Yang membelah (menumbuhkan)"
          },
          {
            "ar": "الْحَبِّ",
            "arti": "biji-bijian"
          },
          {
            "ar": "وَالنَّوَى",
            "arti": "dan biji kurma"
          }
        ]
      },
      {
        "arab": "وَمُنْزِلَ التَّوْرَاةِ وَالإِنْجِيلِ وَالْفُرْقَانِ",
        "latin": "wa munzilat-Tawrāti wal-Injīli wal-Furqān,",
        "terjemah": "serta Yang menurunkan Taurat, Injil, dan Al-Furqan (Al-Qur’an),",
        "kata": [
          {
            "ar": "وَمُنْزِلَ",
            "arti": "dan Yang menurunkan"
          },
          {
            "ar": "التَّوْرَاةِ",
            "arti": "Taurat"
          },
          {
            "ar": "وَالإِنْجِيلِ",
            "arti": "dan Injil"
          },
          {
            "ar": "وَالْفُرْقَانِ",
            "arti": "serta Al-Furqan (Al-Qur’an)"
          }
        ]
      },
      {
        "arab": "أَعُوذُ بِكَ مِنْ شَرِّ كُلِّ شَىْءٍ أَنْتَ آخِذٌ بِنَاصِيَتِهِ",
        "latin": "a‘ūdzu bika min syarri kulli syay’in anta ākhidzun bināshiyatih.",
        "terjemah": "aku berlindung kepada-Mu dari keburukan segala sesuatu yang Engkau memegang ubun-ubunnya (menguasainya).",
        "kata": [
          {
            "ar": "أَعُوذُ",
            "arti": "aku berlindung"
          },
          {
            "ar": "بِكَ",
            "arti": "kepada-Mu"
          },
          {
            "ar": "مِنْ",
            "arti": "dari"
          },
          {
            "ar": "شَرِّ",
            "arti": "keburukan"
          },
          {
            "ar": "كُلِّ",
            "arti": "segala"
          },
          {
            "ar": "شَىْءٍ",
            "arti": "sesuatu"
          },
          {
            "ar": "أَنْتَ",
            "arti": "yang Engkau"
          },
          {
            "ar": "آخِذٌ",
            "arti": "memegang (menguasai)"
          },
          {
            "ar": "بِنَاصِيَتِهِ",
            "arti": "ubun-ubunnya"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ أَنْتَ الأَوَّلُ فَلَيْسَ قَبْلَكَ شَىْءٌ",
        "latin": "Allāhumma antal-Awwalu falaysa qablaka syay’,",
        "terjemah": "Ya Allah, Engkaulah Yang Mahaawal, maka tidak ada sesuatu pun sebelum-Mu,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "أَنْتَ",
            "arti": "Engkaulah"
          },
          {
            "ar": "الأَوَّلُ",
            "arti": "Yang Mahaawal"
          },
          {
            "ar": "فَلَيْسَ",
            "arti": "maka tidak ada"
          },
          {
            "ar": "قَبْلَكَ",
            "arti": "sebelum-Mu"
          },
          {
            "ar": "شَىْءٌ",
            "arti": "sesuatu pun"
          }
        ]
      },
      {
        "arab": "وَأَنْتَ الآخِرُ فَلَيْسَ بَعْدَكَ شَىْءٌ",
        "latin": "wa antal-Ākhiru falaysa ba‘daka syay’,",
        "terjemah": "dan Engkaulah Yang Mahaakhir, maka tidak ada sesuatu pun setelah-Mu,",
        "kata": [
          {
            "ar": "وَأَنْتَ",
            "arti": "dan Engkaulah"
          },
          {
            "ar": "الآخِرُ",
            "arti": "Yang Mahaakhir"
          },
          {
            "ar": "فَلَيْسَ",
            "arti": "maka tidak ada"
          },
          {
            "ar": "بَعْدَكَ",
            "arti": "setelah-Mu"
          },
          {
            "ar": "شَىْءٌ",
            "arti": "sesuatu pun"
          }
        ]
      },
      {
        "arab": "وَأَنْتَ الظَّاهِرُ فَلَيْسَ فَوْقَكَ شَىْءٌ",
        "latin": "wa antazh-Zhāhiru falaysa fawqaka syay’,",
        "terjemah": "dan Engkaulah Yang Mahazhahir (Mahatinggi), maka tidak ada sesuatu pun di atas-Mu,",
        "kata": [
          {
            "ar": "وَأَنْتَ",
            "arti": "dan Engkaulah"
          },
          {
            "ar": "الظَّاهِرُ",
            "arti": "Yang Mahazhahir (Mahatinggi)"
          },
          {
            "ar": "فَلَيْسَ",
            "arti": "maka tidak ada"
          },
          {
            "ar": "فَوْقَكَ",
            "arti": "di atas-Mu"
          },
          {
            "ar": "شَىْءٌ",
            "arti": "sesuatu pun"
          }
        ]
      },
      {
        "arab": "وَأَنْتَ الْبَاطِنُ فَلَيْسَ دُونَكَ شَىْءٌ",
        "latin": "wa antal-Bāthinu falaysa dūnaka syay’,",
        "terjemah": "dan Engkaulah Yang Mahabatin (Mahadekat), maka tidak ada sesuatu pun yang tersembunyi dari-Mu,",
        "kata": [
          {
            "ar": "وَأَنْتَ",
            "arti": "dan Engkaulah"
          },
          {
            "ar": "الْبَاطِنُ",
            "arti": "Yang Mahabatin (Mahadekat)"
          },
          {
            "ar": "فَلَيْسَ",
            "arti": "maka tidak ada"
          },
          {
            "ar": "دُونَكَ",
            "arti": "yang tersembunyi dari-Mu"
          },
          {
            "ar": "شَىْءٌ",
            "arti": "sesuatu pun"
          }
        ]
      },
      {
        "arab": "اقْضِ عَنَّا الدَّيْنَ وَأَغْنِنَا مِنَ الْفَقْرِ",
        "latin": "iqdhi ‘annad-dayna wa aghninā minal-faqr.",
        "terjemah": "lunasilah utang-utang kami dan cukupkanlah kami dari kefakiran.",
        "kata": [
          {
            "ar": "اقْضِ",
            "arti": "lunasilah"
          },
          {
            "ar": "عَنَّا",
            "arti": "dari kami"
          },
          {
            "ar": "الدَّيْنَ",
            "arti": "utang"
          },
          {
            "ar": "وَأَغْنِنَا",
            "arti": "dan cukupkanlah kami"
          },
          {
            "ar": "مِنَ",
            "arti": "dari"
          },
          {
            "ar": "الْفَقْرِ",
            "arti": "kefakiran"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "2713",
      "perawi": "Abu Hurairah"
    },
    "derajat": "shahih",
    "catatan": "Lafaz mengikuti Shahih Muslim no. 2713 (\"Rabbas-samāwāti wa Rabbal-ardhi\"); dalam Sunan Abi Dawud no. 5051 terdapat tambahan kata \"as-sab‘\" (\"Rabbas-samāwātis-sab‘\").",
    "status": "reviewed"
  },
  {
    "id": "doa-tidur-ath-amana-wa-saqana",
    "judul": "Doa Syukur Sebelum Tidur atas Makan, Minum, Kecukupan, dan Tempat Berteduh",
    "penggalan": [
      {
        "arab": "الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنَا وَسَقَانَا وَكَفَانَا وَآوَانَا",
        "latin": "Al-hamdulillāhilladzī ath‘amanā wa saqānā, wa kafānā wa āwānā,",
        "terjemah": "Segala puji bagi Allah yang telah memberi makan dan minum kepada kami, mencukupi kami, serta memberi tempat berteduh bagi kami,",
        "kata": [
          {
            "ar": "الْحَمْدُ",
            "arti": "Segala puji"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "bagi Allah"
          },
          {
            "ar": "الَّذِي",
            "arti": "yang"
          },
          {
            "ar": "أَطْعَمَنَا",
            "arti": "telah memberi makan kami"
          },
          {
            "ar": "وَسَقَانَا",
            "arti": "dan memberi minum kami"
          },
          {
            "ar": "وَكَفَانَا",
            "arti": "serta mencukupi kami"
          },
          {
            "ar": "وَآوَانَا",
            "arti": "dan memberi tempat berteduh bagi kami"
          }
        ]
      },
      {
        "arab": "فَكَمْ مِمَّنْ لاَ كَافِيَ لَهُ وَلاَ مُؤْوِيَ",
        "latin": "fakam mimman lā kāfiya lahū wa lā mu’wiya.",
        "terjemah": "betapa banyak orang yang tidak memiliki pencukup dan tidak pula pemberi tempat berteduh.",
        "kata": [
          {
            "ar": "فَكَمْ",
            "arti": "maka betapa banyak"
          },
          {
            "ar": "مِمَّنْ",
            "arti": "orang yang"
          },
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "كَافِيَ",
            "arti": "yang mencukupi"
          },
          {
            "ar": "لَهُ",
            "arti": "baginya"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan tidak ada pula"
          },
          {
            "ar": "مُؤْوِيَ",
            "arti": "yang memberinya tempat berteduh"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "2715",
      "perawi": "Anas bin Malik"
    },
    "derajat": "shahih",
    "catatan": "Kata terakhir menggunakan rasm hamzah di atas wawu (\"mu’wiya\") dari Sunan At-Tirmidzi no. 3396 (dishahihkan Al-Albani) agar lebih mudah dibaca dibanding rasm cetakan lama pada Muslim no. 2715.",
    "status": "reviewed"
  },
  {
    "id": "doa-tidur-bismikallahumma",
    "judul": "Doa Menjelang Tidur (Bismikallāhumma Amūtu wa Ahyā)",
    "penggalan": [
      {
        "arab": "بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا",
        "latin": "Bismikallāhumma amūtu wa ahyā.",
        "terjemah": "Dengan nama-Mu ya Allah, aku mati (tidur) dan aku hidup (bangun).",
        "kata": [
          {
            "ar": "بِاسْمِكَ",
            "arti": "Dengan nama-Mu"
          },
          {
            "ar": "اللَّهُمَّ",
            "arti": "ya Allah"
          },
          {
            "ar": "أَمُوتُ",
            "arti": "aku mati (tidur)"
          },
          {
            "ar": "وَأَحْيَا",
            "arti": "dan aku hidup (bangun)"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "6324",
      "perawi": "Hudzaifah bin Al-Yaman"
    },
    "derajat": "shahih",
    "status": "reviewed"
  },
  {
    "id": "doa-tidur-aslamtu-nafsi",
    "judul": "Doa Penutup Sebelum Tidur di Atas Fitrah (Allāhumma Aslamtu Nafsī Ilayka)",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ أَسْلَمْتُ نَفْسِي إِلَيْكَ وَفَوَّضْتُ أَمْرِي إِلَيْكَ",
        "latin": "Allāhumma aslamtu nafsī ilayka, wa fawwadhtu amrī ilayka,",
        "terjemah": "Ya Allah, aku menyerahkan jiwaku kepada-Mu dan aku menyerahkan segala urusanku kepada-Mu,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "أَسْلَمْتُ",
            "arti": "aku menyerahkan"
          },
          {
            "ar": "نَفْسِي",
            "arti": "jiwaku"
          },
          {
            "ar": "إِلَيْكَ",
            "arti": "kepada-Mu"
          },
          {
            "ar": "وَفَوَّضْتُ",
            "arti": "dan aku menyerahkan"
          },
          {
            "ar": "أَمْرِي",
            "arti": "urusanku"
          },
          {
            "ar": "إِلَيْكَ",
            "arti": "kepada-Mu"
          }
        ]
      },
      {
        "arab": "وَوَجَّهْتُ وَجْهِي إِلَيْكَ وَأَلْجَأْتُ ظَهْرِي إِلَيْكَ",
        "latin": "wa wajjahtu wajhiya ilayka, wa alja’tu zhahrī ilayka,",
        "terjemah": "aku menghadapkan wajahku kepada-Mu dan aku menyandarkan punggungku kepada-Mu,",
        "kata": [
          {
            "ar": "وَوَجَّهْتُ",
            "arti": "dan aku menghadapkan"
          },
          {
            "ar": "وَجْهِي",
            "arti": "wajahku"
          },
          {
            "ar": "إِلَيْكَ",
            "arti": "kepada-Mu"
          },
          {
            "ar": "وَأَلْجَأْتُ",
            "arti": "serta aku menyandarkan"
          },
          {
            "ar": "ظَهْرِي",
            "arti": "punggungku"
          },
          {
            "ar": "إِلَيْكَ",
            "arti": "kepada-Mu"
          }
        ]
      },
      {
        "arab": "رَغْبَةً وَرَهْبَةً إِلَيْكَ",
        "latin": "raghbatan wa rahbatan ilayka,",
        "terjemah": "dengan penuh harap dan rasa takut kepada-Mu.",
        "kata": [
          {
            "ar": "رَغْبَةً",
            "arti": "dengan penuh harap"
          },
          {
            "ar": "وَرَهْبَةً",
            "arti": "dan rasa takut"
          },
          {
            "ar": "إِلَيْكَ",
            "arti": "kepada-Mu"
          }
        ]
      },
      {
        "arab": "لاَ مَلْجَأَ وَلاَ مَنْجَا مِنْكَ إِلاَّ إِلَيْكَ",
        "latin": "lā malja’a wa lā manjā minka illā ilayka,",
        "terjemah": "Tidak ada tempat berlindung dan tidak ada tempat menyelamatkan diri dari (azab)-Mu kecuali hanya kepada-Mu.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "مَلْجَأَ",
            "arti": "tempat berlindung"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan tidak ada"
          },
          {
            "ar": "مَنْجَا",
            "arti": "tempat selamat"
          },
          {
            "ar": "مِنْكَ",
            "arti": "dari (azab)-Mu"
          },
          {
            "ar": "إِلاَّ",
            "arti": "melainkan"
          },
          {
            "ar": "إِلَيْكَ",
            "arti": "hanya kepada-Mu"
          }
        ]
      },
      {
        "arab": "آمَنْتُ بِكِتَابِكَ الَّذِي أَنْزَلْتَ وَبِنَبِيِّكَ الَّذِي أَرْسَلْتَ",
        "latin": "āmantu bikitābikalladzī anzalta wa binabiyyikalladzī arsalta.",
        "terjemah": "Aku beriman kepada kitab-Mu yang telah Engkau turunkan dan kepada Nabi-Mu yang telah Engkau utus.",
        "kata": [
          {
            "ar": "آمَنْتُ",
            "arti": "aku beriman"
          },
          {
            "ar": "بِكِتَابِكَ",
            "arti": "kepada kitab-Mu"
          },
          {
            "ar": "الَّذِي",
            "arti": "yang"
          },
          {
            "ar": "أَنْزَلْتَ",
            "arti": "Engkau turunkan"
          },
          {
            "ar": "وَبِنَبِيِّكَ",
            "arti": "dan kepada Nabi-Mu"
          },
          {
            "ar": "الَّذِي",
            "arti": "yang"
          },
          {
            "ar": "أَرْسَلْتَ",
            "arti": "Engkau utus"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "6313",
      "perawi": "Al-Bara’ bin ‘Azib"
    },
    "derajat": "shahih",
    "fadhilah": "Rasulullah ﷺ bersabda: \"Jadikanlah doa itu sebagai ucapan terakhirmu (sebelum tidur); jika engkau wafat pada malam itu, maka engkau wafat di atas fitrah\" (HR. Al-Bukhari no. 247, 6311, 6313 & Muslim no. 2710).",
    "status": "reviewed"
  },
  {
    "id": "doa-bangun-tidur",
    "judul": "Doa Bangun Tidur (Al-hamdulillāhilladzī Ahyānā)",
    "penggalan": [
      {
        "arab": "الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا",
        "latin": "Al-hamdulillāhilladzī ahyānā",
        "terjemah": "Segala puji bagi Allah yang telah menghidupkan kami kembali",
        "kata": [
          {
            "ar": "الْحَمْدُ",
            "arti": "Segala puji"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "bagi Allah"
          },
          {
            "ar": "الَّذِي",
            "arti": "yang"
          },
          {
            "ar": "أَحْيَانَا",
            "arti": "telah menghidupkan kami"
          }
        ]
      },
      {
        "arab": "بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ",
        "latin": "ba‘da mā amātanā wa ilayhin-nusyūr.",
        "terjemah": "setelah Dia mematikan (menidurkan) kami, dan hanya kepada-Nya kebangkitan.",
        "kata": [
          {
            "ar": "بَعْدَ",
            "arti": "setelah"
          },
          {
            "ar": "مَا",
            "arti": "apa yang (sebelumnya)"
          },
          {
            "ar": "أَمَاتَنَا",
            "arti": "Dia mematikan (menidurkan) kami"
          },
          {
            "ar": "وَإِلَيْهِ",
            "arti": "dan hanya kepada-Nya"
          },
          {
            "ar": "النُّشُورُ",
            "arti": "kebangkitan"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "6324",
      "perawi": "Hudzaifah bin Al-Yaman"
    },
    "derajat": "shahih",
    "catatan": "Juga diriwayatkan dalam Shahih Al-Bukhari no. 6312 & Shahih Muslim no. 2711.",
    "status": "reviewed"
  },
  {
    "id": "dzikir-terbangun-malam",
    "judul": "Dzikir Ketika Terbangun di Malam Hari (Man Ta‘ārra Minal-Layl)",
    "penggalan": [
      {
        "arab": "لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ",
        "latin": "Lā ilāha illallāhu wahdahū lā syarīka lah,",
        "terjemah": "Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "Tidak ada"
          },
          {
            "ar": "إِلَهَ",
            "arti": "tuhan (yang berhak disembah)"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "وَحْدَهُ",
            "arti": "semata"
          },
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "شَرِيكَ",
            "arti": "sekutu"
          },
          {
            "ar": "لَهُ",
            "arti": "bagi-Nya"
          }
        ]
      },
      {
        "arab": "لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَىْءٍ قَدِيرٌ",
        "latin": "lahul-mulku wa lahul-hamdu wa huwa ‘alā kulli syay’in qadīr.",
        "terjemah": "Milik-Nya kerajaan dan bagi-Nya segala pujian, dan Dia Mahakuasa atas segala sesuatu.",
        "kata": [
          {
            "ar": "لَهُ",
            "arti": "milik-Nya"
          },
          {
            "ar": "الْمُلْكُ",
            "arti": "kerajaan"
          },
          {
            "ar": "وَلَهُ",
            "arti": "dan bagi-Nya"
          },
          {
            "ar": "الْحَمْدُ",
            "arti": "segala pujian"
          },
          {
            "ar": "وَهُوَ",
            "arti": "dan Dia"
          },
          {
            "ar": "عَلَى",
            "arti": "atas"
          },
          {
            "ar": "كُلِّ",
            "arti": "segala"
          },
          {
            "ar": "شَىْءٍ",
            "arti": "sesuatu"
          },
          {
            "ar": "قَدِيرٌ",
            "arti": "Mahakuasa"
          }
        ]
      },
      {
        "arab": "الْحَمْدُ لِلَّهِ وَسُبْحَانَ اللَّهِ وَلاَ إِلَهَ إِلاَّ اللَّهُ وَاللَّهُ أَكْبَرُ",
        "latin": "Al-hamdulillāh, wa subhānallāh, wa lā ilāha illallāh, wallāhu akbar,",
        "terjemah": "Segala puji bagi Allah, Mahasuci Allah, tidak ada tuhan yang berhak disembah selain Allah, dan Allah Mahabesar,",
        "kata": [
          {
            "ar": "الْحَمْدُ",
            "arti": "Segala puji"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "bagi Allah"
          },
          {
            "ar": "وَسُبْحَانَ",
            "arti": "dan Mahasuci"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan tidak ada"
          },
          {
            "ar": "إِلَهَ",
            "arti": "tuhan (yang berhak disembah)"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "وَاللَّهُ",
            "arti": "dan Allah"
          },
          {
            "ar": "أَكْبَرُ",
            "arti": "Mahabesar"
          }
        ]
      },
      {
        "arab": "وَلاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ اللَّهُمَّ اغْفِرْ لِي",
        "latin": "wa lā hawla wa lā quwwata illā billāh. Allāhummaghfir lī.",
        "terjemah": "dan tidak ada daya serta tidak ada kekuatan melainkan dengan pertolongan Allah. Ya Allah, ampunilah aku.",
        "kata": [
          {
            "ar": "وَلاَ",
            "arti": "dan tidak ada"
          },
          {
            "ar": "حَوْلَ",
            "arti": "daya"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan tidak ada"
          },
          {
            "ar": "قُوَّةَ",
            "arti": "kekuatan"
          },
          {
            "ar": "إِلاَّ",
            "arti": "melainkan"
          },
          {
            "ar": "بِاللَّهِ",
            "arti": "dengan pertolongan Allah"
          },
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "اغْفِرْ",
            "arti": "ampunilah"
          },
          {
            "ar": "لِي",
            "arti": "aku"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "1154",
      "perawi": "Ubadah bin Ash-Shamit"
    },
    "derajat": "shahih",
    "fadhilah": "Barang siapa terbangun di malam hari lalu mengucapkan dzikir ini, kemudian mengucapkan \"Allāhummaghfir lī\" atau berdoa, niscaya dikabulkan doanya; dan jika ia berwudhu lalu shalat, niscaya diterima shalatnya (HR. Al-Bukhari no. 1154).",
    "catatan": "Lafaz mengikuti Shahih Al-Bukhari no. 1154 (\"Al-hamdulillāh, wa subhānallāh… illā billāh. Allāhummaghfir lī\"). Dalam Sunan Ibni Majah no. 3878 (juga dishahihkan Al-Albani) terdapat varian \"Subhānallāh, wal-hamdulillāh… illā billāhil-‘Aliyyil-‘Azhīm, Rabbighfir lī\" sebagaimana di Hisnul Muslim no. 2.",
    "status": "reviewed"
  },
  {
    "id": "kalimatani-khafifatani",
    "judul": "Dua Kalimat Ringan di Lisan dan Berat di Timbangan Amal",
    "penggalan": [
      {
        "arab": "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ سُبْحَانَ اللَّهِ الْعَظِيمِ",
        "latin": "Subhānallāhi wa bihamdih, Subhānallāhil-‘Azhīm.",
        "terjemah": "Mahasuci Allah dan dengan memuji-Nya, Mahasuci Allah Yang Mahaagung.",
        "kata": [
          {
            "ar": "سُبْحَانَ",
            "arti": "Mahasuci"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "وَبِحَمْدِهِ",
            "arti": "dan dengan memuji-Nya"
          },
          {
            "ar": "سُبْحَانَ",
            "arti": "Mahasuci"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "الْعَظِيمِ",
            "arti": "Yang Mahaagung"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "7563",
      "perawi": "Abu Hurairah"
    },
    "derajat": "shahih",
    "fadhilah": "Dua kalimat yang dicintai Ar-Rahman, ringan di lisan, dan berat di timbangan amal pada hari kiamat (HR. Al-Bukhari no. 6406, 7563 & Muslim no. 2694).",
    "catatan": "Dzikir mutlak tanpa batasan bilangan tertentu; dapat diulang kapan saja.",
    "status": "reviewed"
  },
  {
    "id": "empat-kalimat-dicintai-allah",
    "judul": "Empat Kalimat yang Paling Dicintai Allah",
    "penggalan": [
      {
        "arab": "سُبْحَانَ اللَّهِ وَالْحَمْدُ لِلَّهِ",
        "latin": "Subhānallāh, wal-hamdulillāh,",
        "terjemah": "Mahasuci Allah, dan segala puji bagi Allah,",
        "kata": [
          {
            "ar": "سُبْحَانَ",
            "arti": "Mahasuci"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "وَالْحَمْدُ",
            "arti": "dan segala puji"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "bagi Allah"
          }
        ]
      },
      {
        "arab": "وَلاَ إِلَهَ إِلاَّ اللَّهُ وَاللَّهُ أَكْبَرُ",
        "latin": "wa lā ilāha illallāh, wallāhu akbar.",
        "terjemah": "dan tidak ada tuhan yang berhak disembah selain Allah, dan Allah Mahabesar.",
        "kata": [
          {
            "ar": "وَلاَ",
            "arti": "dan tidak ada"
          },
          {
            "ar": "إِلَهَ",
            "arti": "tuhan (yang berhak disembah)"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "وَاللَّهُ",
            "arti": "dan Allah"
          },
          {
            "ar": "أَكْبَرُ",
            "arti": "Mahabesar"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "2137",
      "perawi": "Samurah bin Jundab & Abu Hurairah"
    },
    "derajat": "shahih",
    "fadhilah": "Rasulullah ﷺ bersabda: \"Perkataan yang paling dicintai Allah ada empat: Subhānallāh, wal-hamdulillāh, wa lā ilāha illallāh, wallāhu akbar; tidak mengapa dari yang mana pun engkau memulai\" (HR. Muslim no. 2137), dan membacanya lebih beliau cintai daripada segala yang disinari matahari (HR. Muslim no. 2695).",
    "catatan": "Dzikir mutlak tanpa batasan bilangan tertentu.",
    "status": "reviewed"
  },
  {
    "id": "tasbih-azhim-wa-bihamdih",
    "judul": "Tasbih Tanaman Kurma di Surga (Subhānallāhil-‘Azhīmi wa Bihamdih)",
    "penggalan": [
      {
        "arab": "سُبْحَانَ اللَّهِ الْعَظِيمِ وَبِحَمْدِهِ",
        "latin": "Subhānallāhil-‘Azhīmi wa bihamdih.",
        "terjemah": "Mahasuci Allah Yang Mahaagung dan dengan memuji-Nya.",
        "kata": [
          {
            "ar": "سُبْحَانَ",
            "arti": "Mahasuci"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "الْعَظِيمِ",
            "arti": "Yang Mahaagung"
          },
          {
            "ar": "وَبِحَمْدِهِ",
            "arti": "dan dengan memuji-Nya"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan At-Tirmidzi",
      "nomor": "3464",
      "perawi": "Jabir bin Abdillah"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan At-Tirmidzi",
      "nomor": "3464",
      "hukum": "shahih"
    },
    "fadhilah": "Barang siapa mengucapkan \"Subhānallāhil-‘Azhīmi wa bihamdih\", maka ditanamkan baginya sebatang pohon kurma di surga (HR. At-Tirmidzi no. 3464; dishahihkan Al-Albani juga dalam Shahih Al-Kalim Ath-Thayyib no. 8).",
    "catatan": "Dzikir mutlak tanpa batasan bilangan tertentu.",
    "status": "reviewed"
  },
  {
    "id": "hauqalah-kanzul-jannah",
    "judul": "Hauqalah — Perbendaharaan Surga (Lā Hawla wa Lā Quwwata Illā Billāh)",
    "penggalan": [
      {
        "arab": "لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ",
        "latin": "Lā hawla wa lā quwwata illā billāh.",
        "terjemah": "Tidak ada daya dan tidak ada kekuatan melainkan dengan pertolongan Allah.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "Tidak ada"
          },
          {
            "ar": "حَوْلَ",
            "arti": "daya"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan tidak ada"
          },
          {
            "ar": "قُوَّةَ",
            "arti": "kekuatan"
          },
          {
            "ar": "إِلاَّ",
            "arti": "melainkan"
          },
          {
            "ar": "بِاللَّهِ",
            "arti": "dengan pertolongan Allah"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "6384",
      "perawi": "Abu Musa Al-Asy‘ari"
    },
    "derajat": "shahih",
    "fadhilah": "Rasulullah ﷺ bersabda kepada Abu Musa Al-Asy‘ari: \"Ucapkanlah Lā hawla wa lā quwwata illā billāh, karena sesungguhnya kalimat itu adalah salah satu perbendaharaan dari perbendaharaan surga\" (HR. Al-Bukhari no. 6384 & Muslim no. 2704).",
    "catatan": "Dzikir mutlak tanpa batasan bilangan tertentu.",
    "status": "reviewed"
  },
  {
    "id": "dzikir-kalimat-mulia-arabiy",
    "judul": "Dzikir Pengagungan Allah (Allāhu Akbaru Kabīrā wal-Hamdulillāhi Katsīrā)",
    "penggalan": [
      {
        "arab": "لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ",
        "latin": "Lā ilāha illallāhu wahdahū lā syarīka lah,",
        "terjemah": "Tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "Tidak ada"
          },
          {
            "ar": "إِلَهَ",
            "arti": "tuhan (yang berhak disembah)"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "وَحْدَهُ",
            "arti": "semata"
          },
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "شَرِيكَ",
            "arti": "sekutu"
          },
          {
            "ar": "لَهُ",
            "arti": "bagi-Nya"
          }
        ]
      },
      {
        "arab": "اللَّهُ أَكْبَرُ كَبِيرًا وَالْحَمْدُ لِلَّهِ كَثِيرًا",
        "latin": "Allāhu akbaru kabīrā, wal-hamdulillāhi katsīrā,",
        "terjemah": "Allah Mahabesar dengan sebesar-besarnya, dan segala puji bagi Allah dengan pujian yang banyak,",
        "kata": [
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "أَكْبَرُ",
            "arti": "Mahabesar"
          },
          {
            "ar": "كَبِيرًا",
            "arti": "dengan sebesar-besarnya"
          },
          {
            "ar": "وَالْحَمْدُ",
            "arti": "dan segala puji"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "bagi Allah"
          },
          {
            "ar": "كَثِيرًا",
            "arti": "dengan pujian yang banyak"
          }
        ]
      },
      {
        "arab": "سُبْحَانَ اللَّهِ رَبِّ الْعَالَمِينَ",
        "latin": "subhānallāhi Rabbil-‘ālamīn,",
        "terjemah": "Mahasuci Allah, Tuhan seluruh alam,",
        "kata": [
          {
            "ar": "سُبْحَانَ",
            "arti": "Mahasuci"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "رَبِّ",
            "arti": "Tuhan"
          },
          {
            "ar": "الْعَالَمِينَ",
            "arti": "seluruh alam"
          }
        ]
      },
      {
        "arab": "لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ الْعَزِيزِ الْحَكِيمِ",
        "latin": "lā hawla wa lā quwwata illā billāhil-‘Azīzil-Hakīm.",
        "terjemah": "tidak ada daya dan tidak ada kekuatan melainkan dengan pertolongan Allah Yang Mahaperkasa lagi Mahabijaksana.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "حَوْلَ",
            "arti": "daya"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan tidak ada"
          },
          {
            "ar": "قُوَّةَ",
            "arti": "kekuatan"
          },
          {
            "ar": "إِلاَّ",
            "arti": "melainkan"
          },
          {
            "ar": "بِاللَّهِ",
            "arti": "dengan pertolongan Allah"
          },
          {
            "ar": "الْعَزِيزِ",
            "arti": "Yang Mahaperkasa"
          },
          {
            "ar": "الْحَكِيمِ",
            "arti": "lagi Mahabijaksana"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "2696",
      "perawi": "Sa‘ad bin Abi Waqqash"
    },
    "derajat": "shahih",
    "status": "reviewed"
  },
  {
    "id": "istighfar-al-hayyul-qayyum",
    "judul": "Istighfar Agung (Astaghfirullāhal-‘Azhīmalladzī Lā Ilāha Illā Huwal-Hayyul-Qayyūm)",
    "penggalan": [
      {
        "arab": "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لاَ إِلَهَ إِلاَّ هُوَ",
        "latin": "Astaghfirullāhal-‘Azhīmalladzī lā ilāha illā huwa",
        "terjemah": "Aku memohon ampun kepada Allah Yang Mahaagung, yang tidak ada tuhan yang berhak disembah selain Dia,",
        "kata": [
          {
            "ar": "أَسْتَغْفِرُ",
            "arti": "Aku memohon ampun"
          },
          {
            "ar": "اللَّهَ",
            "arti": "kepada Allah"
          },
          {
            "ar": "الْعَظِيمَ",
            "arti": "Yang Mahaagung"
          },
          {
            "ar": "الَّذِي",
            "arti": "yang"
          },
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "إِلَهَ",
            "arti": "tuhan (yang berhak disembah)"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "هُوَ",
            "arti": "Dia"
          }
        ]
      },
      {
        "arab": "الْحَىُّ الْقَيُّومُ وَأَتُوبُ إِلَيْهِ",
        "latin": "al-Hayyul-Qayyūmu wa atūbu ilayh.",
        "terjemah": "Yang Mahahidup, Yang terus-menerus mengurus makhluk-Nya, dan aku bertaubat kepada-Nya.",
        "kata": [
          {
            "ar": "الْحَىُّ",
            "arti": "Yang Mahahidup"
          },
          {
            "ar": "الْقَيُّومُ",
            "arti": "Yang terus-menerus mengurus makhluk-Nya"
          },
          {
            "ar": "وَأَتُوبُ",
            "arti": "dan aku bertaubat"
          },
          {
            "ar": "إِلَيْهِ",
            "arti": "kepada-Nya"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan At-Tirmidzi",
      "nomor": "3577",
      "perawi": "Zaid maula Nabi ﷺ"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan At-Tirmidzi",
      "nomor": "3577",
      "hukum": "shahih"
    },
    "fadhilah": "Barang siapa mengucapkannya, niscaya Allah mengampuninya walaupun ia pernah lari dari medan pertempuran (HR. Abu Dawud no. 1517 & At-Tirmidzi no. 3577; dishahihkan Al-Albani juga dalam Shahih Al-Kalim Ath-Thayyib no. 5).",
    "catatan": "Penggalan 1 dari Sunan At-Tirmidzi no. 3577 (memuat sifat \"al-‘Azhīm\"), sedangkan i‘rab rafa‘ pada penggalan 2 (\"al-Hayyul-Qayyūmu\") mengikuti Sunan Abi Dawud no. 1517 & Hisnul Muslim no. 250 (pada cetakan At-Tirmidzi no. 3577 dibaca nashab \"al-Hayyal-Qayyūma\" sebagai na‘at). Adapun riwayat yang mengkhususkan 3× pada pagi hari Jumat dinilai dha‘if oleh Al-Albani (Tamamul Minnah hlm. 234), sehingga ditempatkan sebagai dzikir mutlak.",
    "status": "reviewed"
  },
  {
    "id": "shalawat-ibrahimiyah",
    "judul": "Shalawat Ibrahimiyah",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ",
        "latin": "Allāhumma shalli ‘alā Muhammadin wa ‘alā āli Muhammad,",
        "terjemah": "Ya Allah, limpahkanlah shalawat kepada Muhammad dan kepada keluarga Muhammad,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "صَلِّ",
            "arti": "limpahkanlah shalawat"
          },
          {
            "ar": "عَلَى",
            "arti": "kepada"
          },
          {
            "ar": "مُحَمَّدٍ",
            "arti": "Muhammad"
          },
          {
            "ar": "وَعَلَى",
            "arti": "dan kepada"
          },
          {
            "ar": "آلِ",
            "arti": "keluarga"
          },
          {
            "ar": "مُحَمَّدٍ",
            "arti": "Muhammad"
          }
        ]
      },
      {
        "arab": "كَمَا صَلَّيْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ",
        "latin": "kamā shallayta ‘alā Ibrāhīma wa ‘alā āli Ibrāhīm, innaka Hamīdun Majīd.",
        "terjemah": "sebagaimana Engkau telah melimpahkan shalawat kepada Ibrahim dan kepada keluarga Ibrahim; sesungguhnya Engkau Maha Terpuji lagi Mahaagung.",
        "kata": [
          {
            "ar": "كَمَا",
            "arti": "sebagaimana"
          },
          {
            "ar": "صَلَّيْتَ",
            "arti": "Engkau telah melimpahkan shalawat"
          },
          {
            "ar": "عَلَى",
            "arti": "kepada"
          },
          {
            "ar": "إِبْرَاهِيمَ",
            "arti": "Ibrahim"
          },
          {
            "ar": "وَعَلَى",
            "arti": "dan kepada"
          },
          {
            "ar": "آلِ",
            "arti": "keluarga"
          },
          {
            "ar": "إِبْرَاهِيمَ",
            "arti": "Ibrahim"
          },
          {
            "ar": "إِنَّكَ",
            "arti": "sesungguhnya Engkau"
          },
          {
            "ar": "حَمِيدٌ",
            "arti": "Maha Terpuji"
          },
          {
            "ar": "مَجِيدٌ",
            "arti": "lagi Mahaagung"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ بَارِكْ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ",
        "latin": "Allāhumma bārik ‘alā Muhammadin wa ‘alā āli Muhammad,",
        "terjemah": "Ya Allah, limpahkanlah keberkahan kepada Muhammad dan kepada keluarga Muhammad,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "بَارِكْ",
            "arti": "limpahkanlah keberkahan"
          },
          {
            "ar": "عَلَى",
            "arti": "kepada"
          },
          {
            "ar": "مُحَمَّدٍ",
            "arti": "Muhammad"
          },
          {
            "ar": "وَعَلَى",
            "arti": "dan kepada"
          },
          {
            "ar": "آلِ",
            "arti": "keluarga"
          },
          {
            "ar": "مُحَمَّدٍ",
            "arti": "Muhammad"
          }
        ]
      },
      {
        "arab": "كَمَا بَارَكْتَ عَلَى إِبْرَاهِيمَ وَعَلَى آلِ إِبْرَاهِيمَ إِنَّكَ حَمِيدٌ مَجِيدٌ",
        "latin": "kamā bārakta ‘alā Ibrāhīma wa ‘alā āli Ibrāhīm, innaka Hamīdun Majīd.",
        "terjemah": "sebagaimana Engkau telah melimpahkan keberkahan kepada Ibrahim dan kepada keluarga Ibrahim; sesungguhnya Engkau Maha Terpuji lagi Mahaagung.",
        "kata": [
          {
            "ar": "كَمَا",
            "arti": "sebagaimana"
          },
          {
            "ar": "بَارَكْتَ",
            "arti": "Engkau telah melimpahkan keberkahan"
          },
          {
            "ar": "عَلَى",
            "arti": "kepada"
          },
          {
            "ar": "إِبْرَاهِيمَ",
            "arti": "Ibrahim"
          },
          {
            "ar": "وَعَلَى",
            "arti": "dan kepada"
          },
          {
            "ar": "آلِ",
            "arti": "keluarga"
          },
          {
            "ar": "إِبْرَاهِيمَ",
            "arti": "Ibrahim"
          },
          {
            "ar": "إِنَّكَ",
            "arti": "sesungguhnya Engkau"
          },
          {
            "ar": "حَمِيدٌ",
            "arti": "Maha Terpuji"
          },
          {
            "ar": "مَجِيدٌ",
            "arti": "lagi Mahaagung"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "3370",
      "perawi": "Ka‘ab bin ‘Ujrah"
    },
    "derajat": "shahih",
    "fadhilah": "Barang siapa bershalawat kepada Nabi ﷺ satu kali, niscaya Allah bershalawat (melimpahkan rahmat dan pujian) kepadanya sepuluh kali (HR. Muslim no. 408).",
    "status": "reviewed"
  }
];
