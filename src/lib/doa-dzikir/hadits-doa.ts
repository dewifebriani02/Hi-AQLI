/**
 * DIHASILKAN OTOMATIS oleh scripts/doa-dzikir-hadits-doa-seed.mjs — jangan edit teks Arab secara manual.
 * Sumber teks Arab & derajat Al-Albani: korpus hadits Kutubus Sittah (hadith-api@1) & Hisnul Muslim (adhkar.json).
 */
import type { DzikirItem } from './types';

export const HADITS_DOA_ITEMS: DzikirItem[] = [
  {
    "id": "doa-masuk-wc",
    "judul": "Doa Sebelum Masuk Kamar Mandi / WC",
    "penggalan": [
      {
        "arab": "بِسْمِ اللَّهِ اللَّهُمَّ إِنِّي أَعُوذُ بِكَ",
        "latin": "Bismillāh, Allāhumma innī a‘ūdzu bika",
        "terjemah": "Dengan nama Allah. Ya Allah, sesungguhnya aku berlindung kepada-Mu",
        "kata": [
          {
            "ar": "بِسْمِ",
            "arti": "Dengan nama"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "إِنِّي",
            "arti": "sesungguhnya aku"
          },
          {
            "ar": "أَعُوذُ",
            "arti": "berlindung"
          },
          {
            "ar": "بِكَ",
            "arti": "kepada-Mu"
          }
        ]
      },
      {
        "arab": "مِنَ الْخُبُثِ وَالْخَبَائِثِ",
        "latin": "minal-khubutsi wal-khabā’its.",
        "terjemah": "dari godaan setan laki-laki dan setan perempuan.",
        "kata": [
          {
            "ar": "مِنَ",
            "arti": "dari"
          },
          {
            "ar": "الْخُبُثِ",
            "arti": "setan laki-laki (keburukan)"
          },
          {
            "ar": "وَالْخَبَائِثِ",
            "arti": "dan setan perempuan"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "142",
      "perawi": "Anas bin Malik & Ali bin Abi Thalib"
    },
    "derajat": "shahih",
    "fadhilah": "Penghalang antara pandangan jin dan aurat anak Adam ketika seseorang masuk ke tempat buang hajat adalah mengucapkan: \"Bismillāh\" (HR. At-Tirmidzi no. 606; dishahihkan Al-Albani dalam Shahih Sunan At-Tirmidzi no. 606 & Irwa’ul Ghalil no. 50).",
    "catatan": "Penggabungan \"Bismillāh\" (HR. At-Tirmidzi no. 606, dishahihkan Al-Albani) dengan \"Allāhumma innī a‘ūdzu bika minal-khubutsi wal-khabā’its\" (HR. Al-Bukhari no. 142 & Muslim no. 375) mengikuti rangkuman Hisnul Muslim no. 10 dan terdapat pula secara tergabung dalam Mushannaf Ibnu Abi Syaibah no. 5 yang dishahihkan sanadnya oleh Al-Albani.",
    "status": "reviewed"
  },
  {
    "id": "doa-keluar-wc",
    "judul": "Doa Keluar dari Kamar Mandi / WC",
    "penggalan": [
      {
        "arab": "غُفْرَانَكَ",
        "latin": "Ghufrānak.",
        "terjemah": "Aku memohon ampunan-Mu (ya Allah).",
        "kata": [
          {
            "ar": "غُفْرَانَكَ",
            "arti": "Aku memohon ampunan-Mu"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "30",
      "perawi": "Aisyah"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "30",
      "hukum": "shahih"
    },
    "catatan": "Juga diriwayatkan dalam Sunan At-Tirmidzi no. 7 & Sunan Ibni Majah no. 300 (dishahihkan Al-Albani dalam Irwa’ul Ghalil no. 52).",
    "status": "reviewed"
  },
  {
    "id": "dzikir-sebelum-wudhu",
    "judul": "Bacaan Sebelum Berwudhu",
    "penggalan": [
      {
        "arab": "بِسْمِ اللَّهِ",
        "latin": "Bismillāh.",
        "terjemah": "Dengan nama Allah.",
        "kata": [
          {
            "ar": "بِسْمِ",
            "arti": "Dengan nama"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "101",
      "perawi": "Abu Hurairah"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "101",
      "hukum": "shahih"
    },
    "fadhilah": "Rasulullah ﷺ bersabda: \"Tidak ada shalat bagi orang yang tidak berwudhu, dan tidak ada wudhu (yang sempurna) bagi orang yang tidak menyebut nama Allah padanya\" (HR. Abu Dawud no. 101 & Ibnu Majah no. 399; dishahihkan Al-Albani dalam Irwa’ul Ghalil no. 81).",
    "status": "reviewed"
  },
  {
    "id": "doa-setelah-wudhu",
    "judul": "Doa Setelah Berwudhu",
    "penggalan": [
      {
        "arab": "أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ وَحْدَهُ لاَ شَرِيكَ لَهُ",
        "latin": "Asyhadu an lā ilāha illallāhu wahdahū lā syarīka lah,",
        "terjemah": "Aku bersaksi bahwa tidak ada tuhan yang berhak disembah selain Allah semata, tidak ada sekutu bagi-Nya,",
        "kata": [
          {
            "ar": "أَشْهَدُ",
            "arti": "Aku bersaksi"
          },
          {
            "ar": "أَنْ",
            "arti": "bahwa"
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
        "arab": "وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ",
        "latin": "wa asyhadu anna Muhammadan ‘abduhū wa rasūluh.",
        "terjemah": "dan aku bersaksi bahwa Muhammad adalah hamba-Nya dan utusan-Nya.",
        "kata": [
          {
            "ar": "وَأَشْهَدُ",
            "arti": "dan aku bersaksi"
          },
          {
            "ar": "أَنَّ",
            "arti": "bahwa"
          },
          {
            "ar": "مُحَمَّدًا",
            "arti": "Muhammad"
          },
          {
            "ar": "عَبْدُهُ",
            "arti": "hamba-Nya"
          },
          {
            "ar": "وَرَسُولُهُ",
            "arti": "dan utusan-Nya"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ اجْعَلْنِي مِنَ التَّوَّابِينَ وَاجْعَلْنِي مِنَ الْمُتَطَهِّرِينَ",
        "latin": "Allāhummaj‘alnī minat-tawwābīna waj‘alnī minal-mutathahhirīn.",
        "terjemah": "Ya Allah, jadikanlah aku termasuk orang-orang yang banyak bertaubat dan jadikanlah aku termasuk orang-orang yang menyucikan diri.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "اجْعَلْنِي",
            "arti": "jadikanlah aku"
          },
          {
            "ar": "مِنَ",
            "arti": "termasuk"
          },
          {
            "ar": "التَّوَّابِينَ",
            "arti": "orang-orang yang banyak bertaubat"
          },
          {
            "ar": "وَاجْعَلْنِي",
            "arti": "dan jadikanlah aku"
          },
          {
            "ar": "مِنَ",
            "arti": "termasuk"
          },
          {
            "ar": "الْمُتَطَهِّرِينَ",
            "arti": "orang-orang yang menyucikan diri"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan At-Tirmidzi",
      "nomor": "55",
      "perawi": "Umar bin Al-Khaththab"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan At-Tirmidzi",
      "nomor": "55",
      "hukum": "shahih"
    },
    "fadhilah": "Barang siapa menyempurnakan wudhu lalu mengucapkan doa ini, maka dibukakan baginya delapan pintu surga, ia dapat masuk dari pintu mana saja yang ia kehendaki (HR. Muslim no. 234 & At-Tirmidzi no. 55; dishahihkan Al-Albani).",
    "catatan": "Dua penggalan syahadat awal terdapat dalam Shahih Muslim no. 234, dan tambahan penggalan ke-3 (\"Allāhummaj‘alnī minat-tawwābīna…\") terdapat dalam Sunan At-Tirmidzi no. 55 yang dishahihkan Al-Albani dalam Shahih Sunan At-Tirmidzi no. 55 & Irwa’ul Ghalil no. 96.",
    "status": "reviewed"
  },
  {
    "id": "doa-pergi-ke-masjid",
    "judul": "Doa Pergi Menuju Masjid (Memohon Cahaya)",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُورًا",
        "latin": "Allāhummaj‘al fī qalbī nūrā,",
        "terjemah": "Ya Allah, jadikanlah cahaya di dalam hatiku,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "اجْعَلْ",
            "arti": "jadikanlah"
          },
          {
            "ar": "فِي",
            "arti": "di dalam"
          },
          {
            "ar": "قَلْبِي",
            "arti": "hatiku"
          },
          {
            "ar": "نُورًا",
            "arti": "cahaya"
          }
        ]
      },
      {
        "arab": "وَفِي بَصَرِي نُورًا وَفِي سَمْعِي نُورًا",
        "latin": "wa fī basharī nūran, wa fī sam‘ī nūrā,",
        "terjemah": "cahaya pada penglihatanku, dan cahaya pada pendengaranku,",
        "kata": [
          {
            "ar": "وَفِي",
            "arti": "dan pada"
          },
          {
            "ar": "بَصَرِي",
            "arti": "penglihatanku"
          },
          {
            "ar": "نُورًا",
            "arti": "cahaya"
          },
          {
            "ar": "وَفِي",
            "arti": "dan pada"
          },
          {
            "ar": "سَمْعِي",
            "arti": "pendengaranku"
          },
          {
            "ar": "نُورًا",
            "arti": "cahaya"
          }
        ]
      },
      {
        "arab": "وَعَنْ يَمِينِي نُورًا وَعَنْ يَسَارِي نُورًا",
        "latin": "wa ‘an yamīnī nūran, wa ‘an yasārī nūrā,",
        "terjemah": "cahaya di sebelah kananku, dan cahaya di sebelah kiriku,",
        "kata": [
          {
            "ar": "وَعَنْ",
            "arti": "dan di sebelah"
          },
          {
            "ar": "يَمِينِي",
            "arti": "kananku"
          },
          {
            "ar": "نُورًا",
            "arti": "cahaya"
          },
          {
            "ar": "وَعَنْ",
            "arti": "dan di sebelah"
          },
          {
            "ar": "يَسَارِي",
            "arti": "kiriku"
          },
          {
            "ar": "نُورًا",
            "arti": "cahaya"
          }
        ]
      },
      {
        "arab": "وَفَوْقِي نُورًا وَتَحْتِي نُورًا",
        "latin": "wa fawqī nūran, wa tahtī nūrā,",
        "terjemah": "cahaya di atasku, dan cahaya di bawahku,",
        "kata": [
          {
            "ar": "وَفَوْقِي",
            "arti": "dan di atasku"
          },
          {
            "ar": "نُورًا",
            "arti": "cahaya"
          },
          {
            "ar": "وَتَحْتِي",
            "arti": "dan di bawahku"
          },
          {
            "ar": "نُورًا",
            "arti": "cahaya"
          }
        ]
      },
      {
        "arab": "وَأَمَامِي نُورًا وَخَلْفِي نُورًا وَاجْعَلْ لِي نُورًا",
        "latin": "wa amāmī nūran, wa khalfī nūran, waj‘al lī nūrā.",
        "terjemah": "cahaya di hadapanku, cahaya di belakangku, dan jadikanlah cahaya untukku.",
        "kata": [
          {
            "ar": "وَأَمَامِي",
            "arti": "dan di hadapanku"
          },
          {
            "ar": "نُورًا",
            "arti": "cahaya"
          },
          {
            "ar": "وَخَلْفِي",
            "arti": "dan di belakangku"
          },
          {
            "ar": "نُورًا",
            "arti": "cahaya"
          },
          {
            "ar": "وَاجْعَلْ",
            "arti": "serta jadikanlah"
          },
          {
            "ar": "لِي",
            "arti": "untukku"
          },
          {
            "ar": "نُورًا",
            "arti": "cahaya"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "6316",
      "perawi": "Abdullah bin Abbas"
    },
    "derajat": "shahih",
    "catatan": "Lafaz mengikuti Shahih Al-Bukhari no. 6316 (ketika Bilal mengumandangkan adzan Subuh dan Nabi ﷺ keluar menuju shalat). Juga diriwayatkan dengan beberapa variasi tambahan anggota tubuh dalam Shahih Muslim no. 763.",
    "status": "reviewed"
  },
  {
    "id": "doa-masuk-masjid-perlindungan",
    "judul": "Doa Masuk Masjid (Perlindungan dari Setan Sepanjang Hari)",
    "penggalan": [
      {
        "arab": "أَعُوذُ بِاللَّهِ الْعَظِيمِ وَبِوَجْهِهِ الْكَرِيمِ",
        "latin": "A‘ūdzu billāhil-‘Azhīm, wa biwajhihil-Karīm,",
        "terjemah": "Aku berlindung kepada Allah Yang Mahaagung, dengan wajah-Nya Yang Mahamulia,",
        "kata": [
          {
            "ar": "أَعُوذُ",
            "arti": "Aku berlindung"
          },
          {
            "ar": "بِاللَّهِ",
            "arti": "kepada Allah"
          },
          {
            "ar": "الْعَظِيمِ",
            "arti": "Yang Mahaagung"
          },
          {
            "ar": "وَبِوَجْهِهِ",
            "arti": "dan dengan wajah-Nya"
          },
          {
            "ar": "الْكَرِيمِ",
            "arti": "Yang Mahamulia"
          }
        ]
      },
      {
        "arab": "وَسُلْطَانِهِ الْقَدِيمِ مِنَ الشَّيْطَانِ الرَّجِيمِ",
        "latin": "wa sulthānihil-qadīm, minasy-syaythānir-rajīm.",
        "terjemah": "dan kekuasaan-Nya yang azali, dari godaan setan yang terkutuk.",
        "kata": [
          {
            "ar": "وَسُلْطَانِهِ",
            "arti": "serta kekuasaan-Nya"
          },
          {
            "ar": "الْقَدِيمِ",
            "arti": "yang azali (terdahulu)"
          },
          {
            "ar": "مِنَ",
            "arti": "dari"
          },
          {
            "ar": "الشَّيْطَانِ",
            "arti": "setan"
          },
          {
            "ar": "الرَّجِيمِ",
            "arti": "yang terkutuk"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "466",
      "perawi": "Abdullah bin Amr bin Al-‘Ash"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "466",
      "hukum": "shahih"
    },
    "fadhilah": "Apabila seorang hamba mengucapkan doa ini ketika masuk masjid, setan berkata: \"Ia telah dijaga dariku sepanjang sisa hari ini\" (HR. Abu Dawud no. 466; dishahihkan Al-Albani dalam Shahih Sunan Abi Dawud no. 466 & Shahih Al-Kalim Ath-Thayyib no. 61).",
    "status": "reviewed"
  },
  {
    "id": "doa-masuk-masjid",
    "judul": "Doa Masuk Masjid (Memohon Pintu Rahmat)",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ",
        "latin": "Allāhummaftah lī abwāba rahmatik.",
        "terjemah": "Ya Allah, bukakanlah untukku pintu-pintu rahmat-Mu.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "افْتَحْ",
            "arti": "bukakanlah"
          },
          {
            "ar": "لِي",
            "arti": "untukku"
          },
          {
            "ar": "أَبْوَابَ",
            "arti": "pintu-pintu"
          },
          {
            "ar": "رَحْمَتِكَ",
            "arti": "rahmat-Mu"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "713",
      "perawi": "Abu Humaid atau Abu Usaid As-Sa‘idi"
    },
    "derajat": "shahih",
    "catatan": "Disunnahkan mendahulukan kaki kanan serta bershalawat dan mengucapkan salam kepada Nabi ﷺ sebelum membaca doa ini berdasarkan HR. Abu Dawud no. 465 & Ibnu Majah no. 772 (dishahihkan Al-Albani).",
    "status": "reviewed"
  },
  {
    "id": "doa-keluar-masjid",
    "judul": "Doa Keluar Masjid",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ",
        "latin": "Allāhumma innī as’aluka min fadhlik.",
        "terjemah": "Ya Allah, sesungguhnya aku memohon kepada-Mu sebagian dari karunia-Mu.",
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
            "ar": "مِنْ",
            "arti": "dari"
          },
          {
            "ar": "فَضْلِكَ",
            "arti": "karunia-Mu"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ اعْصِمْنِي مِنَ الشَّيْطَانِ الرَّجِيمِ",
        "latin": "Allāhumma‘shimnī minasy-syaythānir-rajīm.",
        "terjemah": "Ya Allah, lindungilah aku dari godaan setan yang terkutuk.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "اعْصِمْنِي",
            "arti": "lindungilah (jagalah) aku"
          },
          {
            "ar": "مِنَ",
            "arti": "dari"
          },
          {
            "ar": "الشَّيْطَانِ",
            "arti": "setan"
          },
          {
            "ar": "الرَّجِيمِ",
            "arti": "yang terkutuk"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "713",
      "perawi": "Abu Humaid / Abu Usaid & Abu Hurairah"
    },
    "derajat": "shahih",
    "catatan": "Penggalan 1 berasal dari Shahih Muslim no. 713, sedangkan penggalan 2 berasal dari Sunan Ibni Majah no. 773 (dishahihkan Al-Albani dalam Shahih Sunan Ibni Majah no. 627), sebagaimana dihimpun dalam Hisnul Muslim no. 21. Disunnahkan pula bershalawat dan salam kepada Nabi ﷺ ketika keluar masjid.",
    "status": "reviewed"
  },
  {
    "id": "dzikir-saat-adzan",
    "judul": "Dzikir Ketika Mendengar Muadzin Mengucapkan Syahadat Adzan",
    "penggalan": [
      {
        "arab": "وَأَنَا أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ اللَّهُ",
        "latin": "Wa anā asyhadu an lā ilāha illallāhu",
        "terjemah": "Dan aku pun bersaksi bahwa tidak ada tuhan yang berhak disembah selain Allah",
        "kata": [
          {
            "ar": "وَأَنَا",
            "arti": "Dan aku"
          },
          {
            "ar": "أَشْهَدُ",
            "arti": "bersaksi"
          },
          {
            "ar": "أَنْ",
            "arti": "bahwa"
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
            "ar": "اللَّهُ",
            "arti": "Allah"
          }
        ]
      },
      {
        "arab": "وَحْدَهُ لاَ شَرِيكَ لَهُ وَأَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ",
        "latin": "wahdahū lā syarīka lah, wa anna Muhammadan ‘abduhū wa rasūluh,",
        "terjemah": "semata, tidak ada sekutu bagi-Nya, dan bahwa Muhammad adalah hamba-Nya dan utusan-Nya.",
        "kata": [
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
          },
          {
            "ar": "وَأَنَّ",
            "arti": "dan bahwa"
          },
          {
            "ar": "مُحَمَّدًا",
            "arti": "Muhammad"
          },
          {
            "ar": "عَبْدُهُ",
            "arti": "hamba-Nya"
          },
          {
            "ar": "وَرَسُولُهُ",
            "arti": "dan utusan-Nya"
          }
        ]
      },
      {
        "arab": "رَضِيتُ بِاللَّهِ رَبًّا وَبِمُحَمَّدٍ رَسُولاً وَبِالإِسْلاَمِ دِينًا",
        "latin": "radhītu billāhi Rabban, wa bi-Muhammadin rasūlan, wa bil-Islāmi dīnā.",
        "terjemah": "Aku ridha Allah sebagai Tuhan, Muhammad sebagai Rasul, dan Islam sebagai agama.",
        "kata": [
          {
            "ar": "رَضِيتُ",
            "arti": "aku ridha"
          },
          {
            "ar": "بِاللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "رَبًّا",
            "arti": "sebagai Tuhan"
          },
          {
            "ar": "وَبِمُحَمَّدٍ",
            "arti": "dan Muhammad"
          },
          {
            "ar": "رَسُولاً",
            "arti": "sebagai Rasul"
          },
          {
            "ar": "وَبِالإِسْلاَمِ",
            "arti": "serta Islam"
          },
          {
            "ar": "دِينًا",
            "arti": "sebagai agama"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "386",
      "perawi": "Sa‘ad bin Abi Waqqash"
    },
    "derajat": "shahih",
    "fadhilah": "Barang siapa mengucapkannya ketika mendengar muadzin (seusai muadzin mengumandangkan syahadat), maka diampuni dosanya (HR. Muslim no. 386). Sebelumnya, pendengar adzan menirukan ucapan muadzin kecuali pada \"Hayya ‘alash-shalāh\" dan \"Hayya ‘alal-falāh\" dijawab dengan \"Lā hawla wa lā quwwata illā billāh\" (HR. Al-Bukhari no. 611 & Muslim no. 385).",
    "status": "reviewed"
  },
  {
    "id": "doa-setelah-adzan",
    "judul": "Doa Setelah Adzan",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلاَةِ الْقَائِمَةِ",
        "latin": "Allāhumma Rabba hādzihid-da‘watit-tāmmati wash-shalātil-qā’imah,",
        "terjemah": "Ya Allah, Tuhan pemilik panggilan yang sempurna ini dan shalat yang akan didirikan,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "رَبَّ",
            "arti": "Tuhan pemilik"
          },
          {
            "ar": "هَذِهِ",
            "arti": "ini"
          },
          {
            "ar": "الدَّعْوَةِ",
            "arti": "panggilan (adzan)"
          },
          {
            "ar": "التَّامَّةِ",
            "arti": "yang sempurna"
          },
          {
            "ar": "وَالصَّلاَةِ",
            "arti": "dan shalat"
          },
          {
            "ar": "الْقَائِمَةِ",
            "arti": "yang akan didirikan"
          }
        ]
      },
      {
        "arab": "آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ",
        "latin": "āti Muhammadanil-wasīlata wal-fadhīlah,",
        "terjemah": "berikanlah kepada Muhammad Al-Wasilah (derajat tertinggi di surga) dan keutamaan,",
        "kata": [
          {
            "ar": "آتِ",
            "arti": "berikanlah"
          },
          {
            "ar": "مُحَمَّدًا",
            "arti": "kepada Muhammad"
          },
          {
            "ar": "الْوَسِيلَةَ",
            "arti": "Al-Wasilah (kedudukan tertinggi di surga)"
          },
          {
            "ar": "وَالْفَضِيلَةَ",
            "arti": "dan keutamaan"
          }
        ]
      },
      {
        "arab": "وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ",
        "latin": "wab‘atshu maqāman mahmūdanilladzī wa‘adtah.",
        "terjemah": "serta bangkitkanlah beliau pada kedudukan terpuji yang telah Engkau janjikan kepadanya.",
        "kata": [
          {
            "ar": "وَابْعَثْهُ",
            "arti": "dan bangkitkanlah beliau"
          },
          {
            "ar": "مَقَامًا",
            "arti": "pada kedudukan"
          },
          {
            "ar": "مَحْمُودًا",
            "arti": "yang terpuji"
          },
          {
            "ar": "الَّذِي",
            "arti": "yang"
          },
          {
            "ar": "وَعَدْتَهُ",
            "arti": "telah Engkau janjikan kepadanya"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "614",
      "perawi": "Jabir bin Abdillah"
    },
    "derajat": "shahih",
    "fadhilah": "Didahului dengan bershalawat kepada Nabi ﷺ setelah menjawab muadzin (HR. Muslim no. 384). Barang siapa membaca doa ini seusai mendengar adzan, maka ia berhak mendapatkan syafaat Nabi ﷺ pada hari kiamat (HR. Al-Bukhari no. 614).",
    "catatan": "Tambahan populer di masyarakat \"innaka lā tukhliful-mī‘ād\" di akhir doa setelah adzan dinilai syadz (tidak shahih) oleh Syaikh Al-Albani dalam Irwa’ul Ghalil no. 243, sehingga tidak dimasukkan.",
    "status": "reviewed"
  },
  {
    "id": "doa-keluar-rumah-tawakkal",
    "judul": "Doa Keluar Rumah (Bertawakkal kepada Allah)",
    "penggalan": [
      {
        "arab": "بِسْمِ اللَّهِ تَوَكَّلْتُ عَلَى اللَّهِ",
        "latin": "Bismillāhi tawakkaltu ‘alallāh,",
        "terjemah": "Dengan nama Allah, aku bertawakkal kepada Allah,",
        "kata": [
          {
            "ar": "بِسْمِ",
            "arti": "Dengan nama"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "تَوَكَّلْتُ",
            "arti": "aku bertawakkal"
          },
          {
            "ar": "عَلَى",
            "arti": "kepada"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          }
        ]
      },
      {
        "arab": "لاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ",
        "latin": "lā hawla wa lā quwwata illā billāh.",
        "terjemah": "tidak ada daya dan tidak ada kekuatan melainkan dengan pertolongan Allah.",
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
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "5095",
      "perawi": "Anas bin Malik"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "5095",
      "hukum": "shahih"
    },
    "fadhilah": "Dikatakan kepadanya saat itu: \"Engkau telah diberi petunjuk, telah dicukupi, dan telah dilindungi,\" sehingga setan-setan menyingkir darinya (HR. Abu Dawud no. 5095 & At-Tirmidzi no. 3426; dishahihkan Al-Albani).",
    "status": "reviewed"
  },
  {
    "id": "doa-keluar-rumah-perlindungan",
    "judul": "Doa Keluar Rumah (Berlindung dari Kesesatan dan Kezaliman)",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ أَنْ أَضِلَّ أَوْ أُضَلَّ",
        "latin": "Allāhumma innī a‘ūdzu bika an adhilla aw udhalla,",
        "terjemah": "Ya Allah, sesungguhnya aku berlindung kepada-Mu agar aku tidak tersesat atau disesatkan,",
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
            "ar": "أَعُوذُ",
            "arti": "berlindung"
          },
          {
            "ar": "بِكَ",
            "arti": "kepada-Mu"
          },
          {
            "ar": "أَنْ",
            "arti": "agar tidak"
          },
          {
            "ar": "أَضِلَّ",
            "arti": "aku tersesat"
          },
          {
            "ar": "أَوْ",
            "arti": "atau"
          },
          {
            "ar": "أُضَلَّ",
            "arti": "aku disesatkan"
          }
        ]
      },
      {
        "arab": "أَوْ أَزِلَّ أَوْ أُزَلَّ أَوْ أَظْلِمَ أَوْ أُظْلَمَ",
        "latin": "aw azilla aw uzalla, aw azhlima aw uzhlama,",
        "terjemah": "atau tergelincir atau digelincirkan, atau berbuat zalim atau dizalimi,",
        "kata": [
          {
            "ar": "أَوْ",
            "arti": "atau"
          },
          {
            "ar": "أَزِلَّ",
            "arti": "aku tergelincir"
          },
          {
            "ar": "أَوْ",
            "arti": "atau"
          },
          {
            "ar": "أُزَلَّ",
            "arti": "aku digelincirkan"
          },
          {
            "ar": "أَوْ",
            "arti": "atau"
          },
          {
            "ar": "أَظْلِمَ",
            "arti": "aku menzalimi"
          },
          {
            "ar": "أَوْ",
            "arti": "atau"
          },
          {
            "ar": "أُظْلَمَ",
            "arti": "aku dizalimi"
          }
        ]
      },
      {
        "arab": "أَوْ أَجْهَلَ أَوْ يُجْهَلَ عَلَىَّ",
        "latin": "aw ajhala aw yujhala ‘alayya.",
        "terjemah": "atau berbuat bodoh (kasar) atau diperlakukan bodoh oleh orang lain.",
        "kata": [
          {
            "ar": "أَوْ",
            "arti": "atau"
          },
          {
            "ar": "أَجْهَلَ",
            "arti": "aku berbuat bodoh"
          },
          {
            "ar": "أَوْ",
            "arti": "atau"
          },
          {
            "ar": "يُجْهَلَ",
            "arti": "diperlakukan bodoh"
          },
          {
            "ar": "عَلَىَّ",
            "arti": "terhadapku"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "5094",
      "perawi": "Ummu Salamah"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "5094",
      "hukum": "shahih"
    },
    "fadhilah": "Ummu Salamah radhiyallahu ‘anha menuturkan bahwa tidaklah Nabi ﷺ keluar dari rumahnya melainkan beliau mengarahkan pandangannya ke langit lalu membaca doa ini (HR. Abu Dawud no. 5094, At-Tirmidzi no. 3427, An-Nasa’i no. 5486 & Ibnu Majah no. 3884; dishahihkan Al-Albani).",
    "status": "reviewed"
  },
  {
    "id": "dzikir-masuk-rumah",
    "judul": "Bacaan Ketika Masuk Rumah",
    "penggalan": [
      {
        "arab": "بِسْمِ اللَّهِ",
        "latin": "Bismillāh.",
        "terjemah": "Dengan nama Allah.",
        "kata": [
          {
            "ar": "بِسْمِ",
            "arti": "Dengan nama"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "2018",
      "perawi": "Jabir bin Abdillah"
    },
    "derajat": "shahih",
    "fadhilah": "Apabila seseorang masuk ke rumahnya lalu menyebut nama Allah (\"Bismillāh\") ketika masuk dan ketika makan, setan berkata (kepada teman-temannya): \"Tidak ada tempat bermalam dan tidak ada makan malam bagi kalian\" (HR. Muslim no. 2018), kemudian dilanjutkan mengucapkan salam kepada penghuni rumah (QS. An-Nur: 61).",
    "catatan": "Adapun hadits populer \"Bismillāhi walajnā, wa bismillāhi kharajnā, wa ‘alā Rabbinā tawakkalnā\" (HR. Abu Dawud no. 5096) dinilai dha‘if oleh Syaikh Al-Albani dalam Dha‘if Sunan Abi Dawud no. 5096 & Silsilah Al-Ahadits Adh-Dha‘ifah no. 5832 sehingga tidak dimasukkan.",
    "status": "reviewed"
  },
  {
    "id": "doa-untuk-pengantin",
    "judul": "Doa untuk Pengantin Baru",
    "penggalan": [
      {
        "arab": "بَارَكَ اللَّهُ لَكَ وَبَارَكَ عَلَيْكَ",
        "latin": "Bārakallāhu laka wa bāraka ‘alayka,",
        "terjemah": "Semoga Allah memberkahimu di kala bahagia dan memberkahimu di kala menghadapi ujian,",
        "kata": [
          {
            "ar": "بَارَكَ",
            "arti": "Semoga memberkahi"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "لَكَ",
            "arti": "bagimu"
          },
          {
            "ar": "وَبَارَكَ",
            "arti": "dan memberkahi"
          },
          {
            "ar": "عَلَيْكَ",
            "arti": "atasmu"
          }
        ]
      },
      {
        "arab": "وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ",
        "latin": "wa jama‘a baynakumā fī khayr.",
        "terjemah": "serta menghimpun kalian berdua dalam kebaikan.",
        "kata": [
          {
            "ar": "وَجَمَعَ",
            "arti": "dan menghimpun"
          },
          {
            "ar": "بَيْنَكُمَا",
            "arti": "di antara kalian berdua"
          },
          {
            "ar": "فِي",
            "arti": "dalam"
          },
          {
            "ar": "خَيْرٍ",
            "arti": "kebaikan"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "2130",
      "perawi": "Abu Hurairah"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "2130",
      "hukum": "shahih"
    },
    "catatan": "Juga diriwayatkan dalam Sunan At-Tirmidzi no. 1091 & Sunan Ibni Majah no. 1905 (dishahihkan Al-Albani). Untuk mendoakan mempelai perempuan dapat dibaca \"Bārakallāhu laki wa bāraka ‘alayki…\".",
    "status": "reviewed"
  },
  {
    "id": "doa-hubungan-suami-istri",
    "judul": "Doa Sebelum Berhubungan Suami Istri",
    "penggalan": [
      {
        "arab": "بِسْمِ اللَّهِ اللَّهُمَّ جَنِّبْنَا الشَّيْطَانَ",
        "latin": "Bismillāh, Allāhumma jannibnasy-syaythāna,",
        "terjemah": "Dengan nama Allah. Ya Allah, jauhkanlah kami dari gangguan setan,",
        "kata": [
          {
            "ar": "بِسْمِ",
            "arti": "Dengan nama"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "جَنِّبْنَا",
            "arti": "jauhkanlah kami"
          },
          {
            "ar": "الشَّيْطَانَ",
            "arti": "dari setan"
          }
        ]
      },
      {
        "arab": "وَجَنِّبِ الشَّيْطَانَ مَا رَزَقْتَنَا",
        "latin": "wa jannibisy-syaythāna mā razaqtanā.",
        "terjemah": "dan jauhkanlah setan dari rezeki (anak) yang Engkau anugerahkan kepada kami.",
        "kata": [
          {
            "ar": "وَجَنِّبِ",
            "arti": "dan jauhkanlah"
          },
          {
            "ar": "الشَّيْطَانَ",
            "arti": "setan"
          },
          {
            "ar": "مَا",
            "arti": "dari apa (anak) yang"
          },
          {
            "ar": "رَزَقْتَنَا",
            "arti": "Engkau rezekikan kepada kami"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "141",
      "perawi": "Abdullah bin Abbas"
    },
    "derajat": "shahih",
    "fadhilah": "Jika ditakdirkan lahir seorang anak dari hubungan keduanya saat itu, maka setan tidak akan dapat mencelakakannya selamanya (HR. Al-Bukhari no. 141, 6388 & Muslim no. 1434).",
    "status": "reviewed"
  },
  {
    "id": "doa-perlindungan-anak",
    "judul": "Doa Memohon Perlindungan untuk Anak",
    "penggalan": [
      {
        "arab": "أُعِيذُكُمَا بِكَلِمَاتِ اللَّهِ التَّامَّةِ",
        "latin": "U‘īdzukumā bikalimātillāhit-tāmmah,",
        "terjemah": "Aku memohonkan perlindungan untuk kalian berdua dengan kalimat-kalimat Allah yang sempurna,",
        "kata": [
          {
            "ar": "أُعِيذُكُمَا",
            "arti": "Aku memohonkan perlindungan untuk kalian berdua"
          },
          {
            "ar": "بِكَلِمَاتِ",
            "arti": "dengan kalimat-kalimat"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "التَّامَّةِ",
            "arti": "yang sempurna"
          }
        ]
      },
      {
        "arab": "مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ",
        "latin": "min kulli syaythānin wa hāmmah,",
        "terjemah": "dari setiap gangguan setan dan binatang berbisa,",
        "kata": [
          {
            "ar": "مِنْ",
            "arti": "dari"
          },
          {
            "ar": "كُلِّ",
            "arti": "setiap"
          },
          {
            "ar": "شَيْطَانٍ",
            "arti": "setan"
          },
          {
            "ar": "وَهَامَّةٍ",
            "arti": "dan binatang berbisa (mematikan)"
          }
        ]
      },
      {
        "arab": "وَمِنْ كُلِّ عَيْنٍ لاَمَّةٍ",
        "latin": "wa min kulli ‘aynin lāmmah.",
        "terjemah": "serta dari setiap pandangan mata yang buruk (‘ain).",
        "kata": [
          {
            "ar": "وَمِنْ",
            "arti": "dan dari"
          },
          {
            "ar": "كُلِّ",
            "arti": "setiap"
          },
          {
            "ar": "عَيْنٍ",
            "arti": "pandangan mata"
          },
          {
            "ar": "لاَمَّةٍ",
            "arti": "yang menimpakan keburukan (‘ain)"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "3371",
      "perawi": "Abdullah bin Abbas"
    },
    "derajat": "shahih",
    "fadhilah": "Nabi ﷺ biasa memohonkan perlindungan dengan doa ini untuk Al-Hasan dan Al-Husain, seraya bersabda bahwa Nabi Ibrahim ‘alaihis-salam dahulu memohonkan perlindungan dengannya untuk Isma‘il dan Ishaq (HR. Al-Bukhari no. 3371).",
    "catatan": "Lafaz \"U‘īdzukumā\" mengikuti riwayat Abu Dzarr dalam Shahih Al-Bukhari no. 3371 (lihat Fathul Bari) serta Sunan Abi Dawud no. 4737 & At-Tirmidzi no. 2060 (dishahihkan Al-Albani). Untuk satu anak laki-laki dibaca \"U‘īdzuka…\", satu anak perempuan \"U‘īdzuki…\", dan tiga anak atau lebih \"U‘īdzukum…\".",
    "status": "reviewed"
  },
  {
    "id": "doa-kafaratul-majelis",
    "judul": "Doa Penutup Majelis (Kafaratul Majelis)",
    "penggalan": [
      {
        "arab": "سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ",
        "latin": "Subhānakallāhumma wa bihamdika,",
        "terjemah": "Mahasuci Engkau ya Allah, dan dengan memuji-Mu,",
        "kata": [
          {
            "ar": "سُبْحَانَكَ",
            "arti": "Mahasuci Engkau"
          },
          {
            "ar": "اللَّهُمَّ",
            "arti": "ya Allah"
          },
          {
            "ar": "وَبِحَمْدِكَ",
            "arti": "dan dengan memuji-Mu"
          }
        ]
      },
      {
        "arab": "أَشْهَدُ أَنْ لاَ إِلَهَ إِلاَّ أَنْتَ",
        "latin": "asyhadu an lā ilāha illā anta,",
        "terjemah": "aku bersaksi bahwa tidak ada tuhan yang berhak disembah selain Engkau,",
        "kata": [
          {
            "ar": "أَشْهَدُ",
            "arti": "aku bersaksi"
          },
          {
            "ar": "أَنْ",
            "arti": "bahwa"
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
            "ar": "أَنْتَ",
            "arti": "Engkau"
          }
        ]
      },
      {
        "arab": "أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ",
        "latin": "astaghfiruka wa atūbu ilayk.",
        "terjemah": "aku memohon ampun kepada-Mu dan bertaubat kepada-Mu.",
        "kata": [
          {
            "ar": "أَسْتَغْفِرُكَ",
            "arti": "aku memohon ampun kepada-Mu"
          },
          {
            "ar": "وَأَتُوبُ",
            "arti": "dan aku bertaubat"
          },
          {
            "ar": "إِلَيْكَ",
            "arti": "kepada-Mu"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan At-Tirmidzi",
      "nomor": "3433",
      "perawi": "Abu Hurairah"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan At-Tirmidzi",
      "nomor": "3433",
      "hukum": "shahih"
    },
    "fadhilah": "Barang siapa duduk di suatu majelis lalu banyak senda gurau atau kekeliruan ucapan di dalamnya, kemudian sebelum bangkit dari majelis itu ia membaca doa ini, niscaya diampuni kesalahan yang terjadi di majelis tersebut (HR. At-Tirmidzi no. 3433 & Abu Dawud no. 4859; dishahihkan Al-Albani).",
    "status": "reviewed"
  },
  {
    "id": "doa-sebelum-makan",
    "judul": "Bacaan Sebelum Makan dan Minum",
    "penggalan": [
      {
        "arab": "بِسْمِ اللَّهِ",
        "latin": "Bismillāh.",
        "terjemah": "Dengan nama Allah.",
        "kata": [
          {
            "ar": "بِسْمِ",
            "arti": "Dengan nama"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "5376",
      "perawi": "Umar bin Abi Salamah"
    },
    "derajat": "shahih",
    "fadhilah": "Rasulullah ﷺ bersabda kepada Umar bin Abi Salamah: \"Wahai anakku, sebutlah nama Allah (ucapkanlah Bismillāh), makanlah dengan tangan kananmu, dan makanlah dari makanan yang terdekat darimu\" (HR. Al-Bukhari no. 5376 & Muslim no. 2022).",
    "catatan": "Adapun doa populer sebelum makan \"Allāhumma bārik lanā fīmā razaqtanā wa qinā ‘adzāban-nār\" dinilai dha‘if jiddan oleh Syaikh Al-Albani (Dha‘if Al-Jami‘ no. 4311), sehingga sunnah yang shahih adalah mengucapkan \"Bismillāh\".",
    "status": "reviewed"
  },
  {
    "id": "doa-lupa-bismillah-makan",
    "judul": "Bacaan Ketika Lupa Mengucap Bismillah di Awal Makan",
    "penggalan": [
      {
        "arab": "بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ",
        "latin": "Bismillāhi awwalahū wa ākhirah.",
        "terjemah": "Dengan nama Allah pada awalnya dan pada akhirnya.",
        "kata": [
          {
            "ar": "بِسْمِ",
            "arti": "Dengan nama"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "أَوَّلَهُ",
            "arti": "pada awalnya"
          },
          {
            "ar": "وَآخِرَهُ",
            "arti": "dan pada akhirnya"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "3767",
      "perawi": "Aisyah"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "3767",
      "hukum": "shahih"
    },
    "catatan": "Lafaz mengikuti Sunan Abi Dawud no. 3767 (\"Bismillāhi awwalahū wa ākhirah\"); terdapat pula varian shahih dalam Sunan At-Tirmidzi no. 1858 (\"Bismillāhi fī awwalihī wa ākhirih\", dishahihkan Al-Albani dalam Irwa’ul Ghalil no. 1965).",
    "status": "reviewed"
  },
  {
    "id": "doa-sesudah-makan",
    "judul": "Doa Sesudah Makan dan Minum",
    "penggalan": [
      {
        "arab": "الْحَمْدُ لِلَّهِ كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ",
        "latin": "Al-hamdulillāhi katsīran thayyiban mubārakan fīhi,",
        "terjemah": "Segala puji bagi Allah dengan pujian yang banyak, baik, lagi penuh keberkahan di dalamnya,",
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
            "ar": "كَثِيرًا",
            "arti": "dengan pujian yang banyak"
          },
          {
            "ar": "طَيِّبًا",
            "arti": "yang baik (tulus)"
          },
          {
            "ar": "مُبَارَكًا",
            "arti": "lagi diberkahi"
          },
          {
            "ar": "فِيهِ",
            "arti": "di dalamnya"
          }
        ]
      },
      {
        "arab": "غَيْرَ مَكْفِيٍّ وَلاَ مُوَدَّعٍ وَلاَ مُسْتَغْنًى عَنْهُ رَبَّنَا",
        "latin": "ghayra makfiyyin wa lā muwadda‘in wa lā mustaghnan ‘anhu Rabbanā.",
        "terjemah": "pujian yang tidak pernah dianggap cukup, tidak ditinggalkan, dan tidak pernah tidak dibutuhkan, wahai Tuhan kami.",
        "kata": [
          {
            "ar": "غَيْرَ",
            "arti": "bukan (karunia/pujian) yang"
          },
          {
            "ar": "مَكْفِيٍّ",
            "arti": "dianggap sudah cukup (ditolak)"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan tidak pula"
          },
          {
            "ar": "مُوَدَّعٍ",
            "arti": "ditinggalkan"
          },
          {
            "ar": "وَلاَ",
            "arti": "serta tidak pernah"
          },
          {
            "ar": "مُسْتَغْنًى",
            "arti": "merasa tidak butuh"
          },
          {
            "ar": "عَنْهُ",
            "arti": "kepada-Nya"
          },
          {
            "ar": "رَبَّنَا",
            "arti": "wahai Tuhan kami"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "5458",
      "perawi": "Abu Umamah Al-Bahili"
    },
    "derajat": "shahih",
    "fadhilah": "Sesungguhnya Allah ridha kepada seorang hamba yang memakan makanan lalu memuji-Nya atas makanan itu, dan meminum minuman lalu memuji-Nya atas minuman itu (HR. Muslim no. 2734).",
    "catatan": "Dipilih dari Shahih Al-Bukhari no. 5458 karena hadits populer \"Al-hamdulillāhilladzī ath‘amanī hādzā wa razaqanīhi min ghayri hawlin minnī wa lā quwwah\" (HR. At-Tirmidzi no. 3458 & Abu Dawud no. 4023) dinilai hasan saja oleh Syaikh Al-Albani (dikecualikan sesuai standar minimal Hasan Shahih / Shahih).",
    "status": "reviewed"
  },
  {
    "id": "doa-untuk-pemberi-makan",
    "judul": "Doa Tamu untuk Tuan Rumah yang Memberi Makan dan Minum",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ بَارِكْ لَهُمْ فِي مَا رَزَقْتَهُمْ",
        "latin": "Allāhumma bārik lahum fī mā razaqtahum,",
        "terjemah": "Ya Allah, berkahilah mereka pada rezeki yang telah Engkau anugerahkan kepada mereka,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "بَارِكْ",
            "arti": "berkahilah"
          },
          {
            "ar": "لَهُمْ",
            "arti": "mereka"
          },
          {
            "ar": "فِي",
            "arti": "pada"
          },
          {
            "ar": "مَا",
            "arti": "apa yang"
          },
          {
            "ar": "رَزَقْتَهُمْ",
            "arti": "telah Engkau rezekikan kepada mereka"
          }
        ]
      },
      {
        "arab": "وَاغْفِرْ لَهُمْ وَارْحَمْهُمْ",
        "latin": "waghfir lahum warhamhum.",
        "terjemah": "ampunilah mereka, dan rahmatilah mereka.",
        "kata": [
          {
            "ar": "وَاغْفِرْ",
            "arti": "dan ampunilah"
          },
          {
            "ar": "لَهُمْ",
            "arti": "mereka"
          },
          {
            "ar": "وَارْحَمْهُمْ",
            "arti": "serta rahmatilah mereka"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "2042",
      "perawi": "Abdullah bin Busr"
    },
    "derajat": "shahih",
    "status": "reviewed"
  },
  {
    "id": "doa-berbuka-di-rumah-orang",
    "judul": "Doa untuk Tuan Rumah yang Menghidangkan Jamuan Berbuka / Makan",
    "penggalan": [
      {
        "arab": "أَفْطَرَ عِنْدَكُمُ الصَّائِمُونَ",
        "latin": "Afthara ‘indakumush-shā’imūn,",
        "terjemah": "Semoga orang-orang yang berpuasa berbuka di tempat kalian,",
        "kata": [
          {
            "ar": "أَفْطَرَ",
            "arti": "Telah (semoga) berbuka"
          },
          {
            "ar": "عِنْدَكُمُ",
            "arti": "di tempat kalian"
          },
          {
            "ar": "الصَّائِمُونَ",
            "arti": "orang-orang yang berpuasa"
          }
        ]
      },
      {
        "arab": "وَأَكَلَ طَعَامَكُمُ الأَبْرَارُ",
        "latin": "wa akala tha‘āmakumul-abrār,",
        "terjemah": "orang-orang yang shalih menyantap hidangan kalian,",
        "kata": [
          {
            "ar": "وَأَكَلَ",
            "arti": "dan menyantap"
          },
          {
            "ar": "طَعَامَكُمُ",
            "arti": "makanan kalian"
          },
          {
            "ar": "الأَبْرَارُ",
            "arti": "orang-orang yang baik (shalih)"
          }
        ]
      },
      {
        "arab": "وَصَلَّتْ عَلَيْكُمُ الْمَلاَئِكَةُ",
        "latin": "wa shallat ‘alaykumul-malā’ikah.",
        "terjemah": "dan para malaikat mendoakan ampunan serta keberkahan bagi kalian.",
        "kata": [
          {
            "ar": "وَصَلَّتْ",
            "arti": "serta mendoakan"
          },
          {
            "ar": "عَلَيْكُمُ",
            "arti": "atas kalian"
          },
          {
            "ar": "الْمَلاَئِكَةُ",
            "arti": "para malaikat"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "3854",
      "perawi": "Anas bin Malik"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "3854",
      "hukum": "shahih"
    },
    "catatan": "Juga dishahihkan Al-Albani dalam Shahih Al-Jami‘ no. 1137. Adapun doa buka puasa pribadi \"Dzahabazh-zhama’u…\" (HR. Abu Dawud no. 2357) dinilai hasan saja oleh Al-Albani, dan \"Allāhumma laka shumtu…\" (HR. Abu Dawud no. 2358) dinilai dha‘if; rinciannya dicantumkan pada lampiran transparansi review.",
    "status": "reviewed"
  },
  {
    "id": "doa-memakai-pakaian-baru",
    "judul": "Doa Memakai Pakaian Baru",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ لَكَ الْحَمْدُ أَنْتَ كَسَوْتَنِيهِ",
        "latin": "Allāhumma lakal-hamdu anta kasawtanīhi,",
        "terjemah": "Ya Allah, hanya bagi-Mu segala puji; Engkaulah yang telah memakaikan pakaian ini kepadaku.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "لَكَ",
            "arti": "bagi-Mu"
          },
          {
            "ar": "الْحَمْدُ",
            "arti": "segala puji"
          },
          {
            "ar": "أَنْتَ",
            "arti": "Engkaulah"
          },
          {
            "ar": "كَسَوْتَنِيهِ",
            "arti": "yang memakaikannya kepadaku"
          }
        ]
      },
      {
        "arab": "أَسْأَلُكَ مِنْ خَيْرِهِ وَخَيْرِ مَا صُنِعَ لَهُ",
        "latin": "as’aluka min khayrihī wa khayri mā shuni‘a lah,",
        "terjemah": "Aku memohon kepada-Mu kebaikan pakaian ini dan kebaikan tujuan pakaian ini dibuat,",
        "kata": [
          {
            "ar": "أَسْأَلُكَ",
            "arti": "aku memohon kepada-Mu"
          },
          {
            "ar": "مِنْ",
            "arti": "dari"
          },
          {
            "ar": "خَيْرِهِ",
            "arti": "kebaikannya"
          },
          {
            "ar": "وَخَيْرِ",
            "arti": "dan kebaikan"
          },
          {
            "ar": "مَا",
            "arti": "apa (tujuan) yang"
          },
          {
            "ar": "صُنِعَ",
            "arti": "ia dibuat"
          },
          {
            "ar": "لَهُ",
            "arti": "untuknya"
          }
        ]
      },
      {
        "arab": "وَأَعُوذُ بِكَ مِنْ شَرِّهِ وَشَرِّ مَا صُنِعَ لَهُ",
        "latin": "wa a‘ūdzu bika min syarrihī wa syarri mā shuni‘a lah.",
        "terjemah": "dan aku berlindung kepada-Mu dari keburukan pakaian ini serta keburukan tujuan pakaian ini dibuat.",
        "kata": [
          {
            "ar": "وَأَعُوذُ",
            "arti": "dan aku berlindung"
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
            "ar": "شَرِّهِ",
            "arti": "keburukannya"
          },
          {
            "ar": "وَشَرِّ",
            "arti": "dan keburukan"
          },
          {
            "ar": "مَا",
            "arti": "apa (tujuan) yang"
          },
          {
            "ar": "صُنِعَ",
            "arti": "ia dibuat"
          },
          {
            "ar": "لَهُ",
            "arti": "untuknya"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "4020",
      "perawi": "Abu Sa‘id Al-Khudri"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "4020",
      "hukum": "shahih"
    },
    "catatan": "Juga diriwayatkan dalam Sunan At-Tirmidzi no. 1767 (dishahihkan Al-Albani). Adapun doa memakai pakaian harian \"Al-hamdulillāhilladzī kasānī hādzā…\" (HR. Abu Dawud no. 4023) dinilai hasan saja oleh Syaikh Al-Albani sehingga tidak dimasukkan.",
    "status": "reviewed"
  },
  {
    "id": "doa-untuk-pemakai-pakaian-baru-tubli",
    "judul": "Doa untuk Orang yang Memakai Pakaian Baru (Tublī wa Yukhlifullāh)",
    "penggalan": [
      {
        "arab": "تُبْلِي وَيُخْلِفُ اللَّهُ تَعَالَى",
        "latin": "Tublī wa yukhlifullāhu ta‘ālā.",
        "terjemah": "Semoga engkau memakainya hingga usang dan semoga Allah Ta‘ala menggantinya dengan yang baru.",
        "kata": [
          {
            "ar": "تُبْلِي",
            "arti": "Semoga engkau memakainya hingga usang"
          },
          {
            "ar": "وَيُخْلِفُ",
            "arti": "dan semoga menggantinya"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "تَعَالَى",
            "arti": "Yang Mahatinggi"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "4020",
      "perawi": "Abu Nadhirah dari para sahabat Nabi ﷺ"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "4020",
      "hukum": "shahih"
    },
    "catatan": "Bila ditujukan kepada perempuan, dhamir mukhathabahnya dapat dibaca \"Tublīna wa yukhlifullāhu ta‘ālā\".",
    "status": "reviewed"
  },
  {
    "id": "doa-untuk-pemakai-pakaian-baru-ilbas",
    "judul": "Doa untuk Orang yang Memakai Pakaian Baru (Ilbas Jadīdan)",
    "penggalan": [
      {
        "arab": "الْبَسْ جَدِيدًا وَعِشْ حَمِيدًا وَمُتْ شَهِيدًا",
        "latin": "Ilbas jadīdan, wa ‘isy hamīdan, wa mut syahīdā.",
        "terjemah": "Pakailah pakaian yang baru, hiduplah dengan terpuji, dan wafatlah dalam keadaan syahid.",
        "kata": [
          {
            "ar": "الْبَسْ",
            "arti": "Pakailah"
          },
          {
            "ar": "جَدِيدًا",
            "arti": "pakaian yang baru"
          },
          {
            "ar": "وَعِشْ",
            "arti": "dan hiduplah"
          },
          {
            "ar": "حَمِيدًا",
            "arti": "dalam keadaan terpuji"
          },
          {
            "ar": "وَمُتْ",
            "arti": "serta wafatlah"
          },
          {
            "ar": "شَهِيدًا",
            "arti": "dalam keadaan syahid"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Ibni Majah",
      "nomor": "3558",
      "perawi": "Abdullah bin Umar"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Ibni Majah",
      "nomor": "2878",
      "hukum": "shahih"
    },
    "catatan": "Bila ditujukan kepada perempuan, dapat dibaca \"Ilbasī jadīdan, wa ‘īsyī hamīdan, wa mūtī syahīdah\".",
    "status": "reviewed"
  },
  {
    "id": "dzikir-melepas-pakaian",
    "judul": "Bacaan Ketika Melepas Pakaian",
    "penggalan": [
      {
        "arab": "بِسْمِ اللَّهِ",
        "latin": "Bismillāh.",
        "terjemah": "Dengan nama Allah.",
        "kata": [
          {
            "ar": "بِسْمِ",
            "arti": "Dengan nama"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan At-Tirmidzi",
      "nomor": "606",
      "perawi": "Anas bin Malik & Ali bin Abi Thalib"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Al-Jami'",
      "nomor": "3610",
      "hukum": "shahih"
    },
    "fadhilah": "Rasulullah ﷺ bersabda: \"Penghalang antara pandangan jin dan aurat anak Adam ketika seseorang melepas pakaiannya adalah mengucapkan: Bismillāh\" (HR. Ath-Thabarani dalam Al-Mu‘jam Al-Ausath dari Anas bin Malik; dishahihkan Al-Albani dalam Shahih Al-Jami‘ no. 3610 & Irwa’ul Ghalil no. 50).",
    "status": "reviewed"
  },
  {
    "id": "doa-naik-kendaraan",
    "judul": "Doa Naik Kendaraan",
    "penggalan": [
      {
        "arab": "بِسْمِ اللَّهِ الْحَمْدُ لِلَّهِ",
        "latin": "Bismillāh. Al-hamdulillāh.",
        "terjemah": "Dengan nama Allah (saat naik). Segala puji bagi Allah (saat telah duduk tenang).",
        "kata": [
          {
            "ar": "بِسْمِ",
            "arti": "Dengan nama"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "الْحَمْدُ",
            "arti": "Segala puji"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "bagi Allah"
          }
        ]
      },
      {
        "arab": "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا",
        "latin": "Subhānalladzī sakhkhara lanā hādzā",
        "terjemah": "Mahasuci Tuhan yang telah menundukkan kendaraan ini untuk kami,",
        "kata": [
          {
            "ar": "سُبْحَانَ",
            "arti": "Mahasuci"
          },
          {
            "ar": "الَّذِي",
            "arti": "Tuhan yang"
          },
          {
            "ar": "سَخَّرَ",
            "arti": "telah menundukkan"
          },
          {
            "ar": "لَنَا",
            "arti": "untuk kami"
          },
          {
            "ar": "هَذَا",
            "arti": "kendaraan ini"
          }
        ]
      },
      {
        "arab": "وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ",
        "latin": "wa mā kunnā lahū muqrinīn, wa innā ilā Rabbinā lamunqalibūn.",
        "terjemah": "padahal kami sebelumnya tidak mampu menguasainya, dan sesungguhnya kami pasti akan kembali kepada Tuhan kami.",
        "kata": [
          {
            "ar": "وَمَا",
            "arti": "padahal tidaklah"
          },
          {
            "ar": "كُنَّا",
            "arti": "kami sebelumnya"
          },
          {
            "ar": "لَهُ",
            "arti": "terhadapnya"
          },
          {
            "ar": "مُقْرِنِينَ",
            "arti": "mampu menguasai"
          },
          {
            "ar": "وَإِنَّا",
            "arti": "dan sesungguhnya kami"
          },
          {
            "ar": "إِلَى",
            "arti": "kepada"
          },
          {
            "ar": "رَبِّنَا",
            "arti": "Tuhan kami"
          },
          {
            "ar": "لَمُنْقَلِبُونَ",
            "arti": "benar-benar akan kembali"
          }
        ]
      },
      {
        "arab": "الْحَمْدُ لِلَّهِ الْحَمْدُ لِلَّهِ الْحَمْدُ لِلَّهِ",
        "latin": "Al-hamdulillāh, Al-hamdulillāh, Al-hamdulillāh,",
        "terjemah": "Segala puji bagi Allah, segala puji bagi Allah, segala puji bagi Allah,",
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
            "ar": "الْحَمْدُ",
            "arti": "segala puji"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "bagi Allah"
          },
          {
            "ar": "الْحَمْدُ",
            "arti": "segala puji"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "bagi Allah"
          }
        ]
      },
      {
        "arab": "اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ",
        "latin": "Allāhu akbar, Allāhu akbar, Allāhu akbar,",
        "terjemah": "Allah Mahabesar, Allah Mahabesar, Allah Mahabesar,",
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
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "أَكْبَرُ",
            "arti": "Mahabesar"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "أَكْبَرُ",
            "arti": "Mahabesar"
          }
        ]
      },
      {
        "arab": "سُبْحَانَكَ إِنِّي ظَلَمْتُ نَفْسِي فَاغْفِرْ لِي",
        "latin": "Subhānaka innī zhalamtu nafsī faghfir lī,",
        "terjemah": "Mahasuci Engkau (ya Allah), sesungguhnya aku telah menzalimi diriku sendiri, maka ampunilah aku;",
        "kata": [
          {
            "ar": "سُبْحَانَكَ",
            "arti": "Mahasuci Engkau"
          },
          {
            "ar": "إِنِّي",
            "arti": "sesungguhnya aku"
          },
          {
            "ar": "ظَلَمْتُ",
            "arti": "telah menzalimi"
          },
          {
            "ar": "نَفْسِي",
            "arti": "diriku sendiri"
          },
          {
            "ar": "فَاغْفِرْ",
            "arti": "maka ampunilah"
          },
          {
            "ar": "لِي",
            "arti": "aku"
          }
        ]
      },
      {
        "arab": "فَإِنَّهُ لاَ يَغْفِرُ الذُّنُوبَ إِلاَّ أَنْتَ",
        "latin": "fa-innahū lā yaghfirudz-dzunūba illā anta.",
        "terjemah": "karena sesungguhnya tidak ada yang dapat mengampuni dosa-dosa selain Engkau.",
        "kata": [
          {
            "ar": "فَإِنَّهُ",
            "arti": "karena sesungguhnya"
          },
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "يَغْفِرُ",
            "arti": "yang mengampuni"
          },
          {
            "ar": "الذُّنُوبَ",
            "arti": "dosa-dosa"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "أَنْتَ",
            "arti": "Engkau"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "2602",
      "perawi": "Ali bin Abi Thalib"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "2602",
      "hukum": "shahih"
    },
    "fadhilah": "Nabi ﷺ tersenyum seusai membacanya, lalu bersabda: \"Sesungguhnya Tuhanmu kagum (ridha) kepada hamba-Nya apabila ia berdoa: Ampunilah dosa-dosaku, karena ia tahu bahwa tidak ada yang dapat mengampuni dosa selain Aku\" (HR. Abu Dawud no. 2602 & At-Tirmidzi no. 3446; dishahihkan Al-Albani).",
    "status": "reviewed"
  },
  {
    "id": "doa-safar",
    "judul": "Doa Bepergian (Safar)",
    "penggalan": [
      {
        "arab": "اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ",
        "latin": "Allāhu akbar, Allāhu akbar, Allāhu akbar.",
        "terjemah": "Allah Mahabesar, Allah Mahabesar, Allah Mahabesar.",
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
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "أَكْبَرُ",
            "arti": "Mahabesar"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "أَكْبَرُ",
            "arti": "Mahabesar"
          }
        ]
      },
      {
        "arab": "سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا",
        "latin": "Subhānalladzī sakhkhara lanā hādzā",
        "terjemah": "Mahasuci Tuhan yang telah menundukkan kendaraan ini untuk kami,",
        "kata": [
          {
            "ar": "سُبْحَانَ",
            "arti": "Mahasuci"
          },
          {
            "ar": "الَّذِي",
            "arti": "Tuhan yang"
          },
          {
            "ar": "سَخَّرَ",
            "arti": "telah menundukkan"
          },
          {
            "ar": "لَنَا",
            "arti": "untuk kami"
          },
          {
            "ar": "هَذَا",
            "arti": "kendaraan ini"
          }
        ]
      },
      {
        "arab": "وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ",
        "latin": "wa mā kunnā lahū muqrinīn, wa innā ilā Rabbinā lamunqalibūn.",
        "terjemah": "padahal kami sebelumnya tidak mampu menguasainya, dan sesungguhnya kami pasti akan kembali kepada Tuhan kami.",
        "kata": [
          {
            "ar": "وَمَا",
            "arti": "padahal tidaklah"
          },
          {
            "ar": "كُنَّا",
            "arti": "kami sebelumnya"
          },
          {
            "ar": "لَهُ",
            "arti": "terhadapnya"
          },
          {
            "ar": "مُقْرِنِينَ",
            "arti": "mampu menguasai"
          },
          {
            "ar": "وَإِنَّا",
            "arti": "dan sesungguhnya kami"
          },
          {
            "ar": "إِلَى",
            "arti": "kepada"
          },
          {
            "ar": "رَبِّنَا",
            "arti": "Tuhan kami"
          },
          {
            "ar": "لَمُنْقَلِبُونَ",
            "arti": "benar-benar akan kembali"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى",
        "latin": "Allāhumma innā nas’aluka fī safarinā hādzal-birra wat-taqwā,",
        "terjemah": "Ya Allah, sesungguhnya kami memohon kepada-Mu dalam perjalanan kami ini kebajikan dan ketakwaan,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "إِنَّا",
            "arti": "sesungguhnya kami"
          },
          {
            "ar": "نَسْأَلُكَ",
            "arti": "memohon kepada-Mu"
          },
          {
            "ar": "فِي",
            "arti": "dalam"
          },
          {
            "ar": "سَفَرِنَا",
            "arti": "perjalanan kami"
          },
          {
            "ar": "هَذَا",
            "arti": "ini"
          },
          {
            "ar": "الْبِرَّ",
            "arti": "kebajikan"
          },
          {
            "ar": "وَالتَّقْوَى",
            "arti": "dan ketakwaan"
          }
        ]
      },
      {
        "arab": "وَمِنَ الْعَمَلِ مَا تَرْضَى",
        "latin": "wa minal-‘amali mā tardhā.",
        "terjemah": "serta amal perbuatan yang Engkau ridhai.",
        "kata": [
          {
            "ar": "وَمِنَ",
            "arti": "dan dari"
          },
          {
            "ar": "الْعَمَلِ",
            "arti": "amal perbuatan"
          },
          {
            "ar": "مَا",
            "arti": "apa yang"
          },
          {
            "ar": "تَرْضَى",
            "arti": "Engkau ridhai"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ",
        "latin": "Allāhumma hawwin ‘alaynā safaranā hādzā wathwi ‘annā bu‘dah.",
        "terjemah": "Ya Allah, mudahkanlah perjalanan kami ini bagi kami dan dekatkanlah jaraknya yang jauh dari kami.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "هَوِّنْ",
            "arti": "mudahkanlah (ringankanlah)"
          },
          {
            "ar": "عَلَيْنَا",
            "arti": "atas kami"
          },
          {
            "ar": "سَفَرَنَا",
            "arti": "perjalanan kami"
          },
          {
            "ar": "هَذَا",
            "arti": "ini"
          },
          {
            "ar": "وَاطْوِ",
            "arti": "dan lipatlah (dekatkanlah)"
          },
          {
            "ar": "عَنَّا",
            "arti": "dari kami"
          },
          {
            "ar": "بُعْدَهُ",
            "arti": "jauhnya jaraknya"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ وَالْخَلِيفَةُ فِي الأَهْلِ",
        "latin": "Allāhumma antash-shāhibu fis-safari wal-khalīfatu fil-ahl.",
        "terjemah": "Ya Allah, Engkaulah teman pelindung dalam perjalanan dan penjaga pengganti bagi keluarga yang ditinggalkan.",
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
            "ar": "الصَّاحِبُ",
            "arti": "pendamping (pelindung)"
          },
          {
            "ar": "فِي",
            "arti": "dalam"
          },
          {
            "ar": "السَّفَرِ",
            "arti": "perjalanan"
          },
          {
            "ar": "وَالْخَلِيفَةُ",
            "arti": "dan pengganti (penjaga)"
          },
          {
            "ar": "فِي",
            "arti": "pada"
          },
          {
            "ar": "الأَهْلِ",
            "arti": "keluarga"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ وَعْثَاءِ السَّفَرِ",
        "latin": "Allāhumma innī a‘ūdzu bika min wa‘tsā’is-safar,",
        "terjemah": "Ya Allah, sesungguhnya aku berlindung kepada-Mu dari beratnya kesulitan perjalanan,",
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
            "ar": "أَعُوذُ",
            "arti": "berlindung"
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
            "ar": "وَعْثَاءِ",
            "arti": "beratnya kesulitan"
          },
          {
            "ar": "السَّفَرِ",
            "arti": "perjalanan"
          }
        ]
      },
      {
        "arab": "وَكَآبَةِ الْمَنْظَرِ وَسُوءِ الْمُنْقَلَبِ فِي الْمَالِ وَالأَهْلِ",
        "latin": "wa ka’ābatil-manzhari wa sū’il-munqalabi fil-māli wal-ahl.",
        "terjemah": "pemandangan yang menyedihkan, serta buruknya keadaan saat kembali pada harta dan keluarga.",
        "kata": [
          {
            "ar": "وَكَآبَةِ",
            "arti": "dan kesedihan"
          },
          {
            "ar": "الْمَنْظَرِ",
            "arti": "pemandangan"
          },
          {
            "ar": "وَسُوءِ",
            "arti": "serta buruknya"
          },
          {
            "ar": "الْمُنْقَلَبِ",
            "arti": "tempat/keadaan kembali"
          },
          {
            "ar": "فِي",
            "arti": "pada"
          },
          {
            "ar": "الْمَالِ",
            "arti": "harta"
          },
          {
            "ar": "وَالأَهْلِ",
            "arti": "dan keluarga"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "1342",
      "perawi": "Abdullah bin Umar"
    },
    "derajat": "shahih",
    "catatan": "Ketika kembali dari safar, Nabi ﷺ membaca doa ini pula lalu menambahkan: \"Āyibūna tā’ibūna ‘ābidūna lirabbinā hāmidūn\" (HR. Muslim no. 1342).",
    "status": "reviewed"
  },
  {
    "id": "doa-pulang-safar",
    "judul": "Dzikir Ketika Kembali / Pulang dari Safar",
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
        "arab": "آيِبُونَ تَائِبُونَ عَابِدُونَ سَاجِدُونَ لِرَبِّنَا حَامِدُونَ",
        "latin": "Āyibūna tā’ibūna ‘ābidūna sājidūna lirabbinā hāmidūn.",
        "terjemah": "Kami kembali dalam keadaan bertaubat, beribadah, bersujud, dan memuji Tuhan kami.",
        "kata": [
          {
            "ar": "آيِبُونَ",
            "arti": "kami kembali"
          },
          {
            "ar": "تَائِبُونَ",
            "arti": "dalam keadaan bertaubat"
          },
          {
            "ar": "عَابِدُونَ",
            "arti": "beribadah"
          },
          {
            "ar": "سَاجِدُونَ",
            "arti": "bersujud"
          },
          {
            "ar": "لِرَبِّنَا",
            "arti": "kepada Tuhan kami"
          },
          {
            "ar": "حَامِدُونَ",
            "arti": "memuji"
          }
        ]
      },
      {
        "arab": "صَدَقَ اللَّهُ وَعْدَهُ وَنَصَرَ عَبْدَهُ وَهَزَمَ الأَحْزَابَ وَحْدَهُ",
        "latin": "Shadaqallāhu wa‘dah, wa nashara ‘abdah, wa hazamal-ahzāba wahdah.",
        "terjemah": "Allah telah menepati janji-Nya, menolong hamba-Nya, dan mengalahkan pasukan sekutu sendirian.",
        "kata": [
          {
            "ar": "صَدَقَ",
            "arti": "telah menepati"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "وَعْدَهُ",
            "arti": "janji-Nya"
          },
          {
            "ar": "وَنَصَرَ",
            "arti": "dan menolong"
          },
          {
            "ar": "عَبْدَهُ",
            "arti": "hamba-Nya"
          },
          {
            "ar": "وَهَزَمَ",
            "arti": "serta mengalahkan"
          },
          {
            "ar": "الأَحْزَابَ",
            "arti": "pasukan sekutu"
          },
          {
            "ar": "وَحْدَهُ",
            "arti": "sendirian"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "1797",
      "perawi": "Abdullah bin Umar"
    },
    "derajat": "shahih",
    "catatan": "Dibaca Nabi ﷺ seusai bertakbir 3× di setiap tanah tinggi ketika kembali dari perjalanan jauh, haji, atau umrah (HR. Al-Bukhari no. 1797 & Muslim no. 1344).",
    "status": "reviewed"
  },
  {
    "id": "doa-singgah-di-suatu-tempat",
    "judul": "Doa Ketika Singgah di Suatu Tempat",
    "penggalan": [
      {
        "arab": "أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ",
        "latin": "A‘ūdzu bikalimātillāhit-tāmmāti",
        "terjemah": "Aku berlindung dengan kalimat-kalimat Allah yang sempurna",
        "kata": [
          {
            "ar": "أَعُوذُ",
            "arti": "Aku berlindung"
          },
          {
            "ar": "بِكَلِمَاتِ",
            "arti": "dengan kalimat-kalimat"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "التَّامَّاتِ",
            "arti": "yang sempurna"
          }
        ]
      },
      {
        "arab": "مِنْ شَرِّ مَا خَلَقَ",
        "latin": "min syarri mā khalaq.",
        "terjemah": "dari kejahatan makhluk yang Dia ciptakan.",
        "kata": [
          {
            "ar": "مِنْ",
            "arti": "dari"
          },
          {
            "ar": "شَرِّ",
            "arti": "kejahatan"
          },
          {
            "ar": "مَا",
            "arti": "apa yang"
          },
          {
            "ar": "خَلَقَ",
            "arti": "Dia ciptakan"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "2708",
      "perawi": "Khaulah binti Hakim As-Sulamiyyah"
    },
    "derajat": "shahih",
    "fadhilah": "Barang siapa singgah di suatu tempat lalu mengucapkan doa ini, maka tidak ada sesuatu pun yang membahayakannya hingga ia beranjak pergi dari tempat persinggahannya itu (HR. Muslim no. 2708).",
    "catatan": "Dipisahkan dari butir Dzikir Petang (`audzu-bikalimatillah-petang`, 3×) karena saat singgah di suatu tempat dalam perjalanan maupun di luar rumah dibaca 1× sesuai lafaz Shahih Muslim no. 2708.",
    "status": "reviewed"
  },
  {
    "id": "doa-melepas-musafir",
    "judul": "Doa Orang yang Ditinggalkan untuk Musafir",
    "penggalan": [
      {
        "arab": "أَسْتَوْدِعُ اللَّهَ دِينَكَ وَأَمَانَتَكَ وَخَوَاتِيمَ عَمَلِكَ",
        "latin": "Astawdi‘ullāha dīnaka wa amānataka wa khawātīma ‘amalik.",
        "terjemah": "Aku menitipkan kepada Allah agamamu, amanahmu, dan penutup-penutup amal perbuatanmu.",
        "kata": [
          {
            "ar": "أَسْتَوْدِعُ",
            "arti": "Aku menitipkan"
          },
          {
            "ar": "اللَّهَ",
            "arti": "kepada Allah"
          },
          {
            "ar": "دِينَكَ",
            "arti": "agamamu"
          },
          {
            "ar": "وَأَمَانَتَكَ",
            "arti": "dan amanahmu"
          },
          {
            "ar": "وَخَوَاتِيمَ",
            "arti": "serta penutup-penutup"
          },
          {
            "ar": "عَمَلِكَ",
            "arti": "amalmu"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "2600",
      "perawi": "Abdullah bin Umar"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "2600",
      "hukum": "shahih"
    },
    "catatan": "Juga diriwayatkan dalam Sunan At-Tirmidzi no. 3443 (dishahihkan Al-Albani). Untuk musafir perempuan, harakat kaf dapat dibaca kasrah (\"dīnaki wa amānataki wa khawātīma ‘amalik\").",
    "status": "reviewed"
  },
  {
    "id": "doa-bekal-taqwa-musafir",
    "judul": "Doa Mendoakan Bekal Takwa dan Kemudahan Kebaikan bagi Musafir",
    "penggalan": [
      {
        "arab": "زَوَّدَكَ اللَّهُ التَّقْوَى وَغَفَرَ ذَنْبَكَ",
        "latin": "Zawwadakallāhut-taqwā, wa ghafara dzanbaka,",
        "terjemah": "Semoga Allah membekalimu dengan ketakwaan, mengampuni dosamu,",
        "kata": [
          {
            "ar": "زَوَّدَكَ",
            "arti": "Semoga membekalimu"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "التَّقْوَى",
            "arti": "ketakwaan"
          },
          {
            "ar": "وَغَفَرَ",
            "arti": "dan mengampuni"
          },
          {
            "ar": "ذَنْبَكَ",
            "arti": "dosamu"
          }
        ]
      },
      {
        "arab": "وَيَسَّرَ لَكَ الْخَيْرَ حَيْثُمَا كُنْتَ",
        "latin": "wa yassara lakal-khayra haytsumā kunta.",
        "terjemah": "dan memudahkan kebaikan bagimu di mana pun engkau berada.",
        "kata": [
          {
            "ar": "وَيَسَّرَ",
            "arti": "serta memudahkan"
          },
          {
            "ar": "لَكَ",
            "arti": "bagimu"
          },
          {
            "ar": "الْخَيْرَ",
            "arti": "kebaikan"
          },
          {
            "ar": "حَيْثُمَا",
            "arti": "di mana pun"
          },
          {
            "ar": "كُنْتَ",
            "arti": "engkau berada"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan At-Tirmidzi",
      "nomor": "3444",
      "perawi": "Anas bin Malik"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan At-Tirmidzi",
      "nomor": "3444",
      "hukum": "hasan shahih"
    },
    "status": "reviewed"
  },
  {
    "id": "doa-angin-kencang",
    "judul": "Doa Ketika Angin Bertiup Kencang",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا",
        "latin": "Allāhumma innī as’aluka khayrahā,",
        "terjemah": "Ya Allah, sesungguhnya aku memohon kepada-Mu kebaikan angin ini,",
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
            "ar": "خَيْرَهَا",
            "arti": "kebaikannya (angin ini)"
          }
        ]
      },
      {
        "arab": "وَخَيْرَ مَا فِيهَا وَخَيْرَ مَا أُرْسِلَتْ بِهِ",
        "latin": "wa khayra mā fīhā, wa khayra mā ursilat bih,",
        "terjemah": "kebaikan apa yang terkandung di dalamnya, dan kebaikan tujuan angin ini diembuskan;",
        "kata": [
          {
            "ar": "وَخَيْرَ",
            "arti": "dan kebaikan"
          },
          {
            "ar": "مَا",
            "arti": "apa yang"
          },
          {
            "ar": "فِيهَا",
            "arti": "ada di dalamnya"
          },
          {
            "ar": "وَخَيْرَ",
            "arti": "serta kebaikan"
          },
          {
            "ar": "مَا",
            "arti": "apa yang"
          },
          {
            "ar": "أُرْسِلَتْ",
            "arti": "ia dikirim"
          },
          {
            "ar": "بِهِ",
            "arti": "dengannya"
          }
        ]
      },
      {
        "arab": "وَأَعُوذُ بِكَ مِنْ شَرِّهَا",
        "latin": "wa a‘ūdzu bika min syarrihā,",
        "terjemah": "dan aku berlindung kepada-Mu dari keburukan angin ini,",
        "kata": [
          {
            "ar": "وَأَعُوذُ",
            "arti": "dan aku berlindung"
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
            "ar": "شَرِّهَا",
            "arti": "keburukannya (angin ini)"
          }
        ]
      },
      {
        "arab": "وَشَرِّ مَا فِيهَا وَشَرِّ مَا أُرْسِلَتْ بِهِ",
        "latin": "wa syarri mā fīhā, wa syarri mā ursilat bih.",
        "terjemah": "keburukan apa yang terkandung di dalamnya, serta keburukan tujuan angin ini diembuskan.",
        "kata": [
          {
            "ar": "وَشَرِّ",
            "arti": "dan keburukan"
          },
          {
            "ar": "مَا",
            "arti": "apa yang"
          },
          {
            "ar": "فِيهَا",
            "arti": "ada di dalamnya"
          },
          {
            "ar": "وَشَرِّ",
            "arti": "serta keburukan"
          },
          {
            "ar": "مَا",
            "arti": "apa yang"
          },
          {
            "ar": "أُرْسِلَتْ",
            "arti": "ia dikirim"
          },
          {
            "ar": "بِهِ",
            "arti": "dengannya"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "899",
      "perawi": "Aisyah"
    },
    "derajat": "shahih",
    "status": "reviewed"
  },
  {
    "id": "doa-memohon-hujan-aghitsna",
    "judul": "Doa Memohon Turunnya Hujan (Allāhumma Aghitsnā)",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ أَغِثْنَا",
        "latin": "Allāhumma aghitsnā.",
        "terjemah": "Ya Allah, turunkanlah hujan (pertolongan) kepada kami.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "أَغِثْنَا",
            "arti": "turunkanlah hujan (tolonglah) kami"
          }
        ]
      }
    ],
    "ulang": 3,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "1014",
      "perawi": "Anas bin Malik"
    },
    "derajat": "shahih",
    "catatan": "Nabi ﷺ mengangkat kedua tangannya lalu mengulanginya 3× dalam Shahih Al-Bukhari no. 1014 & Shahih Muslim no. 897.",
    "status": "reviewed"
  },
  {
    "id": "doa-memohon-hujan-ghaytsan",
    "judul": "Doa Memohon Hujan yang Bermanfaat dan Menyuburkan",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ اسْقِنَا غَيْثًا مُغِيثًا مَرِيئًا مَرِيعاً",
        "latin": "Allāhummasqinā ghaytsan mughītsan marī’an marī‘an,",
        "terjemah": "Ya Allah, siramilah kami dengan hujan yang menyelamatkan, menyejukkan, lagi menyuburkan,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "اسْقِنَا",
            "arti": "siramilah kami"
          },
          {
            "ar": "غَيْثًا",
            "arti": "hujan"
          },
          {
            "ar": "مُغِيثًا",
            "arti": "yang menolong (melepas dahaga)"
          },
          {
            "ar": "مَرِيئًا",
            "arti": "yang nyaman (baik akibatnya)"
          },
          {
            "ar": "مَرِيعاً",
            "arti": "lagi menyuburkan tanaman"
          }
        ]
      },
      {
        "arab": "نَافِعًا غَيْرَ ضَارٍّ عَاجِلاً غَيْرَ آجِلٍ",
        "latin": "nāfi‘an ghayra dhārrin, ‘ājilan ghayra ājil.",
        "terjemah": "yang bermanfaat tanpa membawa mudarat, segera dan tidak ditunda.",
        "kata": [
          {
            "ar": "نَافِعًا",
            "arti": "yang bermanfaat"
          },
          {
            "ar": "غَيْرَ",
            "arti": "tidak"
          },
          {
            "ar": "ضَارٍّ",
            "arti": "membahayakan"
          },
          {
            "ar": "عَاجِلاً",
            "arti": "segera"
          },
          {
            "ar": "غَيْرَ",
            "arti": "tidak"
          },
          {
            "ar": "آجِلٍ",
            "arti": "tertunda"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "1169",
      "perawi": "Jabir bin Abdillah"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "1169",
      "hukum": "shahih"
    },
    "status": "reviewed"
  },
  {
    "id": "doa-turun-hujan",
    "judul": "Doa Ketika Turun Hujan",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ صَيِّبًا نَافِعًا",
        "latin": "Allāhumma shayyiban nāfi‘ā.",
        "terjemah": "Ya Allah, jadikanlah hujan ini hujan yang lebat lagi membawa manfaat.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "صَيِّبًا",
            "arti": "(jadikanlah) curahan hujan"
          },
          {
            "ar": "نَافِعًا",
            "arti": "yang bermanfaat"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "1032",
      "perawi": "Aisyah"
    },
    "derajat": "shahih",
    "catatan": "Lafaz \"Allāhumma shayyiban nāfi‘ā\" terdapat pada riwayat Al-Kasymihani dalam Shahih Al-Bukhari no. 1032 (lihat Fathul Bari; pada riwayat Abu Dzarr tertulis \"Shayyiban nāfi‘ā\"), serta diriwayatkan pula dalam Sunan An-Nasa’i no. 1523 (dishahihkan Al-Albani): \"Allāhummaj‘alhu shayyiban nāfi‘ā\".",
    "status": "reviewed"
  },
  {
    "id": "dzikir-setelah-hujan",
    "judul": "Dzikir Syukur Setelah Hujan Turun",
    "penggalan": [
      {
        "arab": "مُطِرْنَا بِفَضْلِ اللَّهِ وَرَحْمَتِهِ",
        "latin": "Muthirnā bifadhlillāhi wa rahmatih.",
        "terjemah": "Kita diberi hujan semata-mata karena karunia Allah dan rahmat-Nya.",
        "kata": [
          {
            "ar": "مُطِرْنَا",
            "arti": "Kita diberi hujan"
          },
          {
            "ar": "بِفَضْلِ",
            "arti": "karena karunia"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "وَرَحْمَتِهِ",
            "arti": "dan rahmat-Nya"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "846",
      "perawi": "Zaid bin Khalid Al-Juhani"
    },
    "derajat": "shahih",
    "fadhilah": "Allah Ta‘ala berfirman ( dalam hadits qudsi ): \"Adapun orang yang berkata: Muthirnā bifadhlillāhi wa rahmatih, maka dialah orang yang beriman kepada-Ku dan mengingkari (pengaruh) bintang\" (HR. Al-Bukhari no. 846 & Muslim no. 71).",
    "status": "reviewed"
  },
  {
    "id": "doa-hujan-lebat",
    "judul": "Doa Ketika Hujan Sangat Lebat dan Dikhawatirkan Membahayakan",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ حَوَالَيْنَا وَلاَ عَلَيْنَا",
        "latin": "Allāhumma hawālaynā wa lā ‘alaynā,",
        "terjemah": "Ya Allah, turunkanlah hujan di sekitar kami dan jangan menimpa (merusak) kami.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "حَوَالَيْنَا",
            "arti": "di sekitar kami"
          },
          {
            "ar": "وَلاَ",
            "arti": "dan jangan"
          },
          {
            "ar": "عَلَيْنَا",
            "arti": "menimpa atas kami"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ عَلَى الآكَامِ وَالظِّرَابِ",
        "latin": "Allāhumma ‘alal-ākāmi wazh-zhirāb,",
        "terjemah": "Ya Allah, turunkanlah di atas bukit-bukit dan pegunungan kecil,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "عَلَى",
            "arti": "di atas"
          },
          {
            "ar": "الآكَامِ",
            "arti": "dataran tinggi (bukit tanah)"
          },
          {
            "ar": "وَالظِّرَابِ",
            "arti": "dan perbukitan kecil"
          }
        ]
      },
      {
        "arab": "وَبُطُونِ الأَوْدِيَةِ وَمَنَابِتِ الشَّجَرِ",
        "latin": "wa buthūnil-awdiyati wa manābitisy-syajar.",
        "terjemah": "di dasar-dasar lembah, serta di tempat-tempat tumbuhnya pepohonan.",
        "kata": [
          {
            "ar": "وَبُطُونِ",
            "arti": "dan dasar-dasar"
          },
          {
            "ar": "الأَوْدِيَةِ",
            "arti": "lembah"
          },
          {
            "ar": "وَمَنَابِتِ",
            "arti": "serta tempat-tempat tumbuh"
          },
          {
            "ar": "الشَّجَرِ",
            "arti": "pepohonan"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "1014",
      "perawi": "Anas bin Malik"
    },
    "derajat": "shahih",
    "catatan": "Juga diriwayatkan dalam Shahih Muslim no. 897.",
    "status": "reviewed"
  },
  {
    "id": "doa-ruqyah-orang-sakit",
    "judul": "Doa Ruqyah Memohon Kesembuhan bagi Keluarga / Orang Sakit",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ رَبَّ النَّاسِ أَذْهِبِ الْبَاسَ",
        "latin": "Allāhumma Rabban-nāsi, adzhibil-bāsa,",
        "terjemah": "Ya Allah, Tuhan seluruh manusia, hilangkanlah penyakit ini,",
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
            "ar": "النَّاسِ",
            "arti": "seluruh manusia"
          },
          {
            "ar": "أَذْهِبِ",
            "arti": "hilangkanlah"
          },
          {
            "ar": "الْبَاسَ",
            "arti": "penyakit (kesakitan)"
          }
        ]
      },
      {
        "arab": "اشْفِهِ وَأَنْتَ الشَّافِي لاَ شِفَاءَ إِلاَّ شِفَاؤُكَ",
        "latin": "isyfihī wa antasy-Syāfī, lā syifā’a illā syifā’uka,",
        "terjemah": "sembuhkanlah ia karena Engkaulah Yang Maha Menyembuhkan; tidak ada kesembuhan melainkan kesembuhan dari-Mu,",
        "kata": [
          {
            "ar": "اشْفِهِ",
            "arti": "sembuhkanlah ia"
          },
          {
            "ar": "وَأَنْتَ",
            "arti": "dan Engkaulah"
          },
          {
            "ar": "الشَّافِي",
            "arti": "Yang Maha Menyembuhkan"
          },
          {
            "ar": "لاَ",
            "arti": "tidak ada"
          },
          {
            "ar": "شِفَاءَ",
            "arti": "kesembuhan"
          },
          {
            "ar": "إِلاَّ",
            "arti": "melainkan"
          },
          {
            "ar": "شِفَاؤُكَ",
            "arti": "kesembuhan dari-Mu"
          }
        ]
      },
      {
        "arab": "شِفَاءً لاَ يُغَادِرُ سَقَمًا",
        "latin": "syifā’an lā yughādiru saqamā.",
        "terjemah": "kesembuhan sempurna yang tidak meninggalkan penyakit sedikit pun.",
        "kata": [
          {
            "ar": "شِفَاءً",
            "arti": "kesembuhan"
          },
          {
            "ar": "لاَ",
            "arti": "yang tidak"
          },
          {
            "ar": "يُغَادِرُ",
            "arti": "meninggalkan"
          },
          {
            "ar": "سَقَمًا",
            "arti": "penyakit"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "5743",
      "perawi": "Aisyah"
    },
    "derajat": "shahih",
    "catatan": "Nabi ﷺ membacanya sambil mengusap anggota keluarga yang sakit dengan tangan kanan beliau (HR. Al-Bukhari no. 5743 & Muslim no. 2191). Dalam Shahih Al-Bukhari no. 5675 juga terdapat lafaz \"isyfi wa antasy-Syāfī\" (tanpa dhamir \"-hī\", berlaku umum untuk laki-laki maupun perempuan).",
    "status": "reviewed"
  },
  {
    "id": "doa-menjenguk-orang-sakit-la-basa",
    "judul": "Ucapan Penghibur Ketika Menjenguk Orang Sakit (Lā Ba’sa Thahūr)",
    "penggalan": [
      {
        "arab": "لاَ بَأْسَ طَهُورٌ إِنْ شَاءَ اللَّهُ",
        "latin": "Lā ba’sa, thahūrun in syā’allāh.",
        "terjemah": "Tidak mengapa, semoga sakit ini menjadi penyuci dosa, insya Allah.",
        "kata": [
          {
            "ar": "لاَ",
            "arti": "Tidak"
          },
          {
            "ar": "بَأْسَ",
            "arti": "mengapa (bahaya)"
          },
          {
            "ar": "طَهُورٌ",
            "arti": "penyuci dosa"
          },
          {
            "ar": "إِنْ",
            "arti": "jika"
          },
          {
            "ar": "شَاءَ",
            "arti": "menghendaki"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "3616",
      "perawi": "Abdullah bin Abbas"
    },
    "derajat": "shahih",
    "status": "reviewed"
  },
  {
    "id": "doa-menjenguk-orang-sakit-7x",
    "judul": "Doa Menjenguk Orang Sakit (Dibaca 7× di Sisinya)",
    "penggalan": [
      {
        "arab": "أَسْأَلُ اللَّهَ الْعَظِيمَ رَبَّ الْعَرْشِ الْعَظِيمِ أَنْ يَشْفِيَكَ",
        "latin": "As’alullāhal-‘Azhīma Rabbal-‘arsyil-‘azhīmi an yasyfiyak.",
        "terjemah": "Aku memohon kepada Allah Yang Mahaagung, Tuhan pemilik ‘Arsy yang agung, agar Dia menyembuhkanmu.",
        "kata": [
          {
            "ar": "أَسْأَلُ",
            "arti": "Aku memohon"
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
            "ar": "رَبَّ",
            "arti": "Tuhan pemilik"
          },
          {
            "ar": "الْعَرْشِ",
            "arti": "‘Arsy"
          },
          {
            "ar": "الْعَظِيمِ",
            "arti": "yang agung"
          },
          {
            "ar": "أَنْ",
            "arti": "agar"
          },
          {
            "ar": "يَشْفِيَكَ",
            "arti": "Dia menyembuhkanmu"
          }
        ]
      }
    ],
    "ulang": 7,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "3106",
      "perawi": "Abdullah bin Abbas"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "3106",
      "hukum": "shahih"
    },
    "fadhilah": "Tidaklah seorang hamba muslim menjenguk orang sakit yang belum tiba ajalnya lalu mengucapkan doa ini 7× di sisinya, melainkan Allah akan menyembuhkannya dari penyakit tersebut (HR. Abu Dawud no. 3106 & At-Tirmidzi no. 2083; dishahihkan Al-Albani).",
    "catatan": "Untuk pasien perempuan, harakat kaf di akhir dapat dibaca kasrah (\"an yasyfiyaki\").",
    "status": "reviewed"
  },
  {
    "id": "doa-pegang-bagian-tubuh-sakit",
    "judul": "Doa Saat Merasakan Sakit pada Bagian Tubuh",
    "penggalan": [
      {
        "arab": "أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ",
        "latin": "A‘ūdzu billāhi wa qudratihī",
        "terjemah": "Aku berlindung kepada Allah dan kekuasaan-Nya",
        "kata": [
          {
            "ar": "أَعُوذُ",
            "arti": "Aku berlindung"
          },
          {
            "ar": "بِاللَّهِ",
            "arti": "kepada Allah"
          },
          {
            "ar": "وَقُدْرَتِهِ",
            "arti": "dan kekuasaan-Nya"
          }
        ]
      },
      {
        "arab": "مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ",
        "latin": "min syarri mā ajidu wa uhādzir.",
        "terjemah": "dari keburukan rasa sakit yang aku rasakan dan aku khawatirkan.",
        "kata": [
          {
            "ar": "مِنْ",
            "arti": "dari"
          },
          {
            "ar": "شَرِّ",
            "arti": "keburukan"
          },
          {
            "ar": "مَا",
            "arti": "apa (rasa sakit) yang"
          },
          {
            "ar": "أَجِدُ",
            "arti": "aku rasakan"
          },
          {
            "ar": "وَأُحَاذِرُ",
            "arti": "dan aku khawatirkan"
          }
        ]
      }
    ],
    "ulang": 7,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "2202",
      "perawi": "Utsman bin Abil ‘Ash Ats-Tsaqafi"
    },
    "derajat": "shahih",
    "fadhilah": "Rasulullah ﷺ mengajarkan: \"Letakkanlah tanganmu pada bagian tubuhmu yang terasa sakit, lalu ucapkanlah: Bismillāh (3×), dan ucapkanlah 7×: A‘ūdzu billāhi wa qudratihī min syarri mā ajidu wa uhādzir\" (HR. Muslim no. 2202).",
    "status": "reviewed"
  },
  {
    "id": "doa-tertimpa-musibah",
    "judul": "Doa Ketika Tertimpa Musibah (Istirja‘)",
    "penggalan": [
      {
        "arab": "إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ",
        "latin": "Innā lillāhi wa innā ilayhi rāji‘ūn,",
        "terjemah": "Sesungguhnya kami adalah milik Allah dan sesungguhnya hanya kepada-Nya kami akan kembali.",
        "kata": [
          {
            "ar": "إِنَّا",
            "arti": "Sesungguhnya kami"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "milik Allah"
          },
          {
            "ar": "وَإِنَّا",
            "arti": "dan sesungguhnya kami"
          },
          {
            "ar": "إِلَيْهِ",
            "arti": "kepada-Nya"
          },
          {
            "ar": "رَاجِعُونَ",
            "arti": "akan kembali"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي وَأَخْلِفْ لِي خَيْرًا مِنْهَا",
        "latin": "Allāhumma’jurnī fī mushībatī wa akhlif lī khayran minhā.",
        "terjemah": "Ya Allah, berilah aku pahala dalam musibahku ini dan gantilah untukku dengan yang lebih baik darinya.",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "أْجُرْنِي",
            "arti": "berilah aku pahala"
          },
          {
            "ar": "فِي",
            "arti": "dalam"
          },
          {
            "ar": "مُصِيبَتِي",
            "arti": "musibahku"
          },
          {
            "ar": "وَأَخْلِفْ",
            "arti": "dan gantilah"
          },
          {
            "ar": "لِي",
            "arti": "untukku"
          },
          {
            "ar": "خَيْرًا",
            "arti": "yang lebih baik"
          },
          {
            "ar": "مِنْهَا",
            "arti": "darinya"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "918",
      "perawi": "Ummu Salamah"
    },
    "derajat": "shahih",
    "fadhilah": "Tidaklah seorang muslim tertimpa suatu musibah lalu mengucapkan doa ini melainkan Allah memberinya pahala atas musibahnya dan menggantikan baginya dengan yang lebih baik darinya (HR. Muslim no. 918).",
    "status": "reviewed"
  },
  {
    "id": "doa-takziyah",
    "judul": "Ucapan Takziyah kepada Keluarga yang Berduka",
    "penggalan": [
      {
        "arab": "إِنَّ لِلَّهِ مَا أَخَذَ وَلَهُ مَا أَعْطَى",
        "latin": "Inna lillāhi mā akhadza wa lahū mā a‘thā,",
        "terjemah": "Sesungguhnya milik Allah apa yang Dia ambil dan milik-Nya pula apa yang Dia berikan,",
        "kata": [
          {
            "ar": "إِنَّ",
            "arti": "Sesungguhnya"
          },
          {
            "ar": "لِلَّهِ",
            "arti": "milik Allah"
          },
          {
            "ar": "مَا",
            "arti": "apa yang"
          },
          {
            "ar": "أَخَذَ",
            "arti": "Dia ambil"
          },
          {
            "ar": "وَلَهُ",
            "arti": "dan milik-Nya"
          },
          {
            "ar": "مَا",
            "arti": "apa yang"
          },
          {
            "ar": "أَعْطَى",
            "arti": "Dia berikan"
          }
        ]
      },
      {
        "arab": "وَكُلٌّ عِنْدَهُ بِأَجَلٍ مُسَمًّى فَلْتَصْبِرْ وَلْتَحْتَسِبْ",
        "latin": "wa kullun ‘indahū bi-ajalin musammā, faltashbir waltahtasib.",
        "terjemah": "dan segala sesuatu di sisi-Nya memiliki batas waktu yang telah ditetapkan; maka hendaklah bersabar dan mengharap pahala Allah.",
        "kata": [
          {
            "ar": "وَكُلٌّ",
            "arti": "dan segala sesuatu"
          },
          {
            "ar": "عِنْدَهُ",
            "arti": "di sisi-Nya"
          },
          {
            "ar": "بِأَجَلٍ",
            "arti": "dengan batas waktu"
          },
          {
            "ar": "مُسَمًّى",
            "arti": "yang ditetapkan"
          },
          {
            "ar": "فَلْتَصْبِرْ",
            "arti": "maka hendaklah bersabar"
          },
          {
            "ar": "وَلْتَحْتَسِبْ",
            "arti": "dan mengharap pahala"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "1284",
      "perawi": "Usamah bin Zaid"
    },
    "derajat": "shahih",
    "catatan": "Juga diriwayatkan dalam Shahih Muslim no. 923. Pada akhir pesan Nabi ﷺ kepada putrinya digunakan bentuk orang ketiga (\"faltashbir waltahtasib\"); apabila diucapkan langsung di hadapan orang yang ditakziyahi, para ulama menjelaskan boleh pula memakai bentuk sapaan langsung \"fashbir wahtasib\" (laki-laki) atau \"fashbirī wahtasibī\" (perempuan).",
    "status": "reviewed"
  },
  {
    "id": "ucapan-ketika-qadar-tak-sesuai-harapan",
    "judul": "Ucapan Saat Menghadapi Hal yang Tidak Disukai (Qadarullāh)",
    "penggalan": [
      {
        "arab": "قَدَرُ اللَّهِ وَمَا شَاءَ فَعَلَ",
        "latin": "Qadarullāhi wa mā syā’a fa‘al.",
        "terjemah": "Ini adalah takdir Allah, dan apa pun yang Dia kehendaki pasti Dia lakukan.",
        "kata": [
          {
            "ar": "قَدَرُ",
            "arti": "Takdir"
          },
          {
            "ar": "اللَّهِ",
            "arti": "Allah"
          },
          {
            "ar": "وَمَا",
            "arti": "dan apa yang"
          },
          {
            "ar": "شَاءَ",
            "arti": "Dia kehendaki"
          },
          {
            "ar": "فَعَلَ",
            "arti": "pasti Dia lakukan"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Muslim",
      "nomor": "2664",
      "perawi": "Abu Hurairah"
    },
    "derajat": "shahih",
    "fadhilah": "Rasulullah ﷺ bersabda: \"Bersemangatlah atas hal yang bermanfaat bagimu, mohonlah pertolongan kepada Allah dan jangan lemah. Jika sesuatu menimpamu, janganlah berkata: Seandainya aku berbuat begini tentu akan begini; tetapi katakanlah: Qadarullāhi wa mā syā’a fa‘al, karena kata seandainya membuka pintu amalan setan\" (HR. Muslim no. 2664).",
    "status": "reviewed"
  },
  {
    "id": "doa-melihat-orang-tertimpa-cobaan",
    "judul": "Doa Ketika Melihat Orang Lain Tertimpa Cobaan / Penyakit",
    "penggalan": [
      {
        "arab": "الْحَمْدُ لِلَّهِ الَّذِي عَافَانِي مِمَّا ابْتَلاَكَ بِهِ",
        "latin": "Al-hamdulillāhilladzī ‘āfānī mimmabtalāka bih,",
        "terjemah": "Segala puji bagi Allah yang telah menyelamatkanku dari cobaan yang Dia timpakan kepadamu,",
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
            "ar": "عَافَانِي",
            "arti": "telah menyelamatkanku"
          },
          {
            "ar": "مِمَّا",
            "arti": "dari apa yang"
          },
          {
            "ar": "ابْتَلاَكَ",
            "arti": "Dia mengujimu"
          },
          {
            "ar": "بِهِ",
            "arti": "dengannya"
          }
        ]
      },
      {
        "arab": "وَفَضَّلَنِي عَلَى كَثِيرٍ مِمَّنْ خَلَقَ تَفْضِيلاً",
        "latin": "wa fadhdhalanī ‘alā katsīrin mimman khalaqa tafdhīlā.",
        "terjemah": "dan telah melebihkanku dengan kelebihan yang nyata atas banyak makhluk yang Dia ciptakan.",
        "kata": [
          {
            "ar": "وَفَضَّلَنِي",
            "arti": "dan telah melebihkanku"
          },
          {
            "ar": "عَلَى",
            "arti": "atas"
          },
          {
            "ar": "كَثِيرٍ",
            "arti": "banyak"
          },
          {
            "ar": "مِمَّنْ",
            "arti": "dari makhluk yang"
          },
          {
            "ar": "خَلَقَ",
            "arti": "Dia ciptakan"
          },
          {
            "ar": "تَفْضِيلاً",
            "arti": "dengan kelebihan yang sempurna"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan At-Tirmidzi",
      "nomor": "3432",
      "perawi": "Abu Hurairah & Abdullah bin Umar"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan At-Tirmidzi",
      "nomor": "3432",
      "hukum": "shahih"
    },
    "fadhilah": "Barang siapa melihat orang yang tertimpa cobaan lalu mengucapkan doa ini (dengan suara lirih tanpa terdengar oleh orang yang diuji agar tidak melukai perasaannya), maka ia tidak akan tertimpa cobaan tersebut (HR. At-Tirmidzi no. 3431 & 3432; dishahihkan Al-Albani dalam Silsilah Ash-Shahihah no. 602).",
    "status": "reviewed"
  },
  {
    "id": "doa-berlindung-gelisah-sedih-lilitan-hutang",
    "judul": "Doa Berlindung dari Kegelisahan, Kesedihan, Kelemahan, dan Lilitan Hutang",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ",
        "latin": "Allāhumma innī a‘ūdzu bika minal-hammi wal-hazan,",
        "terjemah": "Ya Allah, sesungguhnya aku berlindung kepada-Mu dari kegelisahan (akan masa depan) dan kesedihan (atas masa lalu),",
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
            "ar": "أَعُوذُ",
            "arti": "berlindung"
          },
          {
            "ar": "بِكَ",
            "arti": "kepada-Mu"
          },
          {
            "ar": "مِنَ",
            "arti": "dari"
          },
          {
            "ar": "الْهَمِّ",
            "arti": "kegelisahan"
          },
          {
            "ar": "وَالْحَزَنِ",
            "arti": "dan kesedihan"
          }
        ]
      },
      {
        "arab": "وَالْعَجْزِ وَالْكَسَلِ وَالْجُبْنِ وَالْبُخْلِ",
        "latin": "wal-‘ajzi wal-kasali, wal-jubni wal-bukhl,",
        "terjemah": "dari kelemahan dan kemalasan, serta dari sifat pengecut dan kikir,",
        "kata": [
          {
            "ar": "وَالْعَجْزِ",
            "arti": "dan kelemahan"
          },
          {
            "ar": "وَالْكَسَلِ",
            "arti": "serta kemalasan"
          },
          {
            "ar": "وَالْجُبْنِ",
            "arti": "dan sifat pengecut"
          },
          {
            "ar": "وَالْبُخْلِ",
            "arti": "serta kekikiran"
          }
        ]
      },
      {
        "arab": "وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ",
        "latin": "wa dhala‘id-dayni wa ghalabatir-rijāl.",
        "terjemah": "dan dari beratnya lilitan hutang serta penindasan (tekanan) orang-orang.",
        "kata": [
          {
            "ar": "وَضَلَعِ",
            "arti": "dan beratnya beban"
          },
          {
            "ar": "الدَّيْنِ",
            "arti": "hutang"
          },
          {
            "ar": "وَغَلَبَةِ",
            "arti": "serta penguasaan (tekanan)"
          },
          {
            "ar": "الرِّجَالِ",
            "arti": "orang-orang"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "6369",
      "perawi": "Anas bin Malik"
    },
    "derajat": "shahih",
    "fadhilah": "Anas bin Malik radhiyallahu ‘anhu menuturkan bahwa ia sangat sering mendengar Rasulullah ﷺ memanjatkan doa perlindungan ini (HR. Al-Bukhari no. 2893 & 6369).",
    "catatan": "Urutan \"wal-jubni wal-bukhl\" mengikuti Shahih Al-Bukhari no. 6369 (dalam Bukhari no. 2893 tertulis \"wal-bukhli wal-jubn\"). Adapun doa populer pelunas hutang \"Allāhummakfinī bihalālika ‘an harāmika…\" (HR. At-Tirmidzi no. 3563) dinilai hasan saja oleh Syaikh Al-Albani sehingga disaring keluar.",
    "status": "reviewed"
  },
  {
    "id": "doa-penghilang-kesedihan-al-quran-rabi-qalbi",
    "judul": "Doa Memohon agar Al-Qur’an Menjadi Penyejuk Hati dan Penghilang Kesedihan",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ إِنِّي عَبْدُكَ ابْنُ عَبْدِكَ ابْنُ أَمَتِكَ",
        "latin": "Allāhumma innī ‘abduka wabnu ‘abdika wabnu amatik,",
        "terjemah": "Ya Allah, sesungguhnya aku adalah hamba-Mu, anak dari hamba laki-laki-Mu, dan anak dari hamba perempuan-Mu,",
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
            "ar": "عَبْدُكَ",
            "arti": "hamba-Mu"
          },
          {
            "ar": "ابْنُ",
            "arti": "anak dari"
          },
          {
            "ar": "عَبْدِكَ",
            "arti": "hamba laki-laki-Mu"
          },
          {
            "ar": "ابْنُ",
            "arti": "anak dari"
          },
          {
            "ar": "أَمَتِكَ",
            "arti": "hamba perempuan-Mu"
          }
        ]
      },
      {
        "arab": "نَاصِيَتِي بِيَدِكَ مَاضٍ فِيَّ حُكْمُكَ عَدْلٌ فِيَّ قَضَاؤُكَ",
        "latin": "nāshiyatī biyadika, mādhin fiyya hukmuka, ‘adlun fiyya qadhā’uk,",
        "terjemah": "ubun-ubunku berada di tangan-Mu, berlaku padaku ketetapan hukum-Mu, dan adil padaku keputusan takdir-Mu.",
        "kata": [
          {
            "ar": "نَاصِيَتِي",
            "arti": "ubun-ubunku"
          },
          {
            "ar": "بِيَدِكَ",
            "arti": "di tangan-Mu"
          },
          {
            "ar": "مَاضٍ",
            "arti": "berlaku pasti"
          },
          {
            "ar": "فِيَّ",
            "arti": "padaku"
          },
          {
            "ar": "حُكْمُكَ",
            "arti": "hukum-Mu"
          },
          {
            "ar": "عَدْلٌ",
            "arti": "adil"
          },
          {
            "ar": "فِيَّ",
            "arti": "padaku"
          },
          {
            "ar": "قَضَاؤُكَ",
            "arti": "ketetapan takdir-Mu"
          }
        ]
      },
      {
        "arab": "أَسْأَلُكَ بِكُلِّ اسْمٍ هُوَ لَكَ سَمَّيْتَ بِهِ نَفْسَكَ",
        "latin": "as’aluka bikullismin huwa laka sammayta bihī nafsak,",
        "terjemah": "Aku memohon kepada-Mu dengan setiap nama yang menjadi milik-Mu, yang Engkau namakan diri-Mu dengannya,",
        "kata": [
          {
            "ar": "أَسْأَلُكَ",
            "arti": "aku memohon kepada-Mu"
          },
          {
            "ar": "بِكُلِّ",
            "arti": "dengan setiap"
          },
          {
            "ar": "اسْمٍ",
            "arti": "nama"
          },
          {
            "ar": "هُوَ",
            "arti": "yang ia"
          },
          {
            "ar": "لَكَ",
            "arti": "milik-Mu"
          },
          {
            "ar": "سَمَّيْتَ",
            "arti": "yang Engkau namakan"
          },
          {
            "ar": "بِهِ",
            "arti": "dengannya"
          },
          {
            "ar": "نَفْسَكَ",
            "arti": "diri-Mu"
          }
        ]
      },
      {
        "arab": "أَوْ أَنْزَلْتَهُ فِي كِتَابِكَ أَوْ عَلَّمْتَهُ أَحَداً مِنْ خَلْقِكَ",
        "latin": "aw anzaltahū fī kitābika, aw ‘allamtahū ahadan min khalqik,",
        "terjemah": "atau yang Engkau turunkan di dalam kitab-Mu, atau yang Engkau ajarkan kepada seseorang dari makhluk-Mu,",
        "kata": [
          {
            "ar": "أَوْ",
            "arti": "atau"
          },
          {
            "ar": "أَنْزَلْتَهُ",
            "arti": "Engkau menurunkannya"
          },
          {
            "ar": "فِي",
            "arti": "di dalam"
          },
          {
            "ar": "كِتَابِكَ",
            "arti": "kitab-Mu"
          },
          {
            "ar": "أَوْ",
            "arti": "atau"
          },
          {
            "ar": "عَلَّمْتَهُ",
            "arti": "Engkau mengajarkannya"
          },
          {
            "ar": "أَحَداً",
            "arti": "kepada seseorang"
          },
          {
            "ar": "مِنْ",
            "arti": "dari"
          },
          {
            "ar": "خَلْقِكَ",
            "arti": "makhluk-Mu"
          }
        ]
      },
      {
        "arab": "أَوِ اسْتَأْثَرْتَ بِهِ فِي عِلْمِ الغَيْبِ عِنْدَكَ",
        "latin": "awista’tsarta bihī fī ‘ilmil-ghaybi ‘indak,",
        "terjemah": "atau yang Engkau khususkan penyimpanannya dalam ilmu ghaib di sisi-Mu,",
        "kata": [
          {
            "ar": "أَوِ",
            "arti": "atau"
          },
          {
            "ar": "اسْتَأْثَرْتَ",
            "arti": "Engkau khususkan untuk diri-Mu"
          },
          {
            "ar": "بِهِ",
            "arti": "dengannya"
          },
          {
            "ar": "فِي",
            "arti": "di dalam"
          },
          {
            "ar": "عِلْمِ",
            "arti": "ilmu"
          },
          {
            "ar": "الغَيْبِ",
            "arti": "ghaib"
          },
          {
            "ar": "عِنْدَكَ",
            "arti": "di sisi-Mu"
          }
        ]
      },
      {
        "arab": "أَنْ تَجْعَلَ القُرْآنَ رَبِيعَ قَلْبِي وَنُورَ صَدْرِي",
        "latin": "an taj‘alal-Qur’āna rabī‘a qalbī wa nūra shadrī,",
        "terjemah": "agar Engkau menjadikan Al-Qur’an sebagai musim semi (penyejuk) hatiku dan cahaya dadaku,",
        "kata": [
          {
            "ar": "أَنْ",
            "arti": "agar"
          },
          {
            "ar": "تَجْعَلَ",
            "arti": "Engkau menjadikan"
          },
          {
            "ar": "القُرْآنَ",
            "arti": "Al-Qur’an"
          },
          {
            "ar": "رَبِيعَ",
            "arti": "musim semi (penyejuk)"
          },
          {
            "ar": "قَلْبِي",
            "arti": "hatiku"
          },
          {
            "ar": "وَنُورَ",
            "arti": "dan cahaya"
          },
          {
            "ar": "صَدْرِي",
            "arti": "dadaku"
          }
        ]
      },
      {
        "arab": "وَجَلاَءَ حُزْنِي وَذَهَابَ هَمِّي",
        "latin": "wa jalā’a huznī wa dzahāba hammī.",
        "terjemah": "serta pelenyap kesedihanku dan penghilang kegelisahanku.",
        "kata": [
          {
            "ar": "وَجَلاَءَ",
            "arti": "serta pelenyap"
          },
          {
            "ar": "حُزْنِي",
            "arti": "kesedihanku"
          },
          {
            "ar": "وَذَهَابَ",
            "arti": "dan penghilang"
          },
          {
            "ar": "هَمِّي",
            "arti": "kegelisahanku"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Musnad Ahmad",
      "nomor": "3712",
      "perawi": "Abdullah bin Mas‘ud"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Silsilah Al-Ahadits Ash-Shahihah",
      "nomor": "199",
      "hukum": "shahih"
    },
    "fadhilah": "Tidaklah seseorang tertimpa kegelisahan dan kesedihan lalu membaca doa ini, melainkan Allah akan menghilangkan kegelisahan dan kesedihannya serta menggantikannya dengan kelapangan; dan Rasulullah ﷺ bersabda: \"Sudah sepantasnya bagi siapa saja yang mendengarnya untuk mempelajarinya\" (HR. Ahmad no. 3712; dishahihkan Al-Albani dalam Silsilah Ash-Shahihah no. 199 & Shahih Al-Kalim Ath-Thayyib no. 124).",
    "catatan": "Bagi perempuan yang berdoa sendirian, sebagian ulama menjelaskan boleh tetap memakai lafaz aslinya (\"‘abduka\" bermakna hamba secara umum) atau menyesuaikan menjadi \"Allāhumma innī amatuka wabnatu ‘abdika wabnatu amatik…\".",
    "status": "reviewed"
  },
  {
    "id": "doa-kesulitan-hebat-karb",
    "judul": "Doa Ketika Menghadapi Kesulitan Berat (Doa Al-Karb)",
    "penggalan": [
      {
        "arab": "لاَ إِلَهَ إِلاَّ اللَّهُ الْعَظِيمُ الْحَلِيمُ",
        "latin": "Lā ilāha illallāhul-‘Azhīmul-Halīm,",
        "terjemah": "Tidak ada tuhan yang berhak disembah selain Allah Yang Mahaagung lagi Maha Penyantun,",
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
            "ar": "الْعَظِيمُ",
            "arti": "Yang Mahaagung"
          },
          {
            "ar": "الْحَلِيمُ",
            "arti": "lagi Maha Penyantun"
          }
        ]
      },
      {
        "arab": "لاَ إِلَهَ إِلاَّ اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ",
        "latin": "lā ilāha illallāhu Rabbul-‘arsyil-‘azhīm,",
        "terjemah": "tidak ada tuhan yang berhak disembah selain Allah, Tuhan pemilik ‘Arsy yang agung,",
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
            "ar": "رَبُّ",
            "arti": "Tuhan pemilik"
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
        "arab": "لاَ إِلَهَ إِلاَّ اللَّهُ رَبُّ السَّمَوَاتِ وَرَبُّ الأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ",
        "latin": "lā ilāha illallāhu Rabbus-samāwāti wa Rabbul-ardhi wa Rabbul-‘arsyil-karīm.",
        "terjemah": "tidak ada tuhan yang berhak disembah selain Allah, Tuhan langit, Tuhan bumi, dan Tuhan pemilik ‘Arsy yang mulia.",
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
            "ar": "رَبُّ",
            "arti": "Tuhan"
          },
          {
            "ar": "السَّمَوَاتِ",
            "arti": "langit"
          },
          {
            "ar": "وَرَبُّ",
            "arti": "dan Tuhan"
          },
          {
            "ar": "الأَرْضِ",
            "arti": "bumi"
          },
          {
            "ar": "وَرَبُّ",
            "arti": "serta Tuhan pemilik"
          },
          {
            "ar": "الْعَرْشِ",
            "arti": "‘Arsy"
          },
          {
            "ar": "الْكَرِيمِ",
            "arti": "yang mulia"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "6346",
      "perawi": "Abdullah bin Abbas"
    },
    "derajat": "shahih",
    "catatan": "Juga diriwayatkan dalam Shahih Al-Bukhari no. 6345 & Shahih Muslim no. 2730.",
    "status": "reviewed"
  },
  {
    "id": "doa-kesempitan-allahu-rabbi",
    "judul": "Dzikir Tauhid Saat Kesempitan dan Kesusahan (Allāhu Allāhu Rabbī)",
    "penggalan": [
      {
        "arab": "اللَّهُ اللَّهُ رَبِّي لاَ أُشْرِكُ بِهِ شَيْئًا",
        "latin": "Allāhu Allāhu Rabbī, lā usyriku bihī syay’ā.",
        "terjemah": "Allah, Allah adalah Tuhanku; aku tidak mempersekutukan-Nya dengan sesuatu apa pun.",
        "kata": [
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "اللَّهُ",
            "arti": "Allah"
          },
          {
            "ar": "رَبِّي",
            "arti": "Tuhanku"
          },
          {
            "ar": "لاَ",
            "arti": "tidaklah"
          },
          {
            "ar": "أُشْرِكُ",
            "arti": "aku mempersekutukan"
          },
          {
            "ar": "بِهِ",
            "arti": "dengan-Nya"
          },
          {
            "ar": "شَيْئًا",
            "arti": "sesuatu apa pun"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Sunan Abi Dawud",
      "nomor": "1525",
      "perawi": "Asma’ binti ‘Umais"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Shahih Sunan Abi Dawud",
      "nomor": "1525",
      "hukum": "shahih"
    },
    "catatan": "Juga diriwayatkan dalam Sunan Ibni Majah no. 3882 & dishahihkan Al-Albani dalam Shahih Al-Jami‘ no. 2620.",
    "status": "reviewed"
  },
  {
    "id": "doa-kemudahan-urusan-sulit",
    "judul": "Doa Ketika Menghadapi Urusan yang Sulit (Allāhumma Lā Sahla)",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ لاَ سَهْلَ إِلاَّ مَا جَعَلْتَهُ سَهْلاً",
        "latin": "Allāhumma lā sahla illā mā ja‘altahū sahlā,",
        "terjemah": "Ya Allah, tidak ada kemudahan selain apa yang Engkau jadikan mudah,",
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
            "ar": "سَهْلَ",
            "arti": "kemudahan"
          },
          {
            "ar": "إِلاَّ",
            "arti": "selain"
          },
          {
            "ar": "مَا",
            "arti": "apa yang"
          },
          {
            "ar": "جَعَلْتَهُ",
            "arti": "Engkau menjadikannya"
          },
          {
            "ar": "سَهْلاً",
            "arti": "mudah"
          }
        ]
      },
      {
        "arab": "وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلاً",
        "latin": "wa anta taj‘alul-hazna idzā syi’ta sahlā.",
        "terjemah": "dan Engkaulah yang dapat menjadikan tanah yang keras (kesulitan) menjadi mudah apabila Engkau kehendaki.",
        "kata": [
          {
            "ar": "وَأَنْتَ",
            "arti": "dan Engkau"
          },
          {
            "ar": "تَجْعَلُ",
            "arti": "menjadikan"
          },
          {
            "ar": "الْحَزْنَ",
            "arti": "tanah keras (kesulitan)"
          },
          {
            "ar": "إِذَا",
            "arti": "apabila"
          },
          {
            "ar": "شِئْتَ",
            "arti": "Engkau kehendaki"
          },
          {
            "ar": "سَهْلاً",
            "arti": "menjadi mudah"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Ibnu Hibban",
      "nomor": "974",
      "perawi": "Anas bin Malik"
    },
    "derajat": "shahih",
    "penilaian": {
      "ulama": "Al-Albani",
      "kitab": "Silsilah Al-Ahadits Ash-Shahihah",
      "nomor": "2886",
      "hukum": "shahih"
    },
    "status": "reviewed"
  },
  {
    "id": "doa-shalat-istikharah",
    "judul": "Doa Shalat Istikharah",
    "penggalan": [
      {
        "arab": "اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ",
        "latin": "Allāhumma innī astakhīruka bi‘ilmika, wa astaqdiruka biqudratika,",
        "terjemah": "Ya Allah, sesungguhnya aku memohon pilihan terbaik kepada-Mu dengan ilmu-Mu, dan memohon kemampuan kepada-Mu dengan kekuasaan-Mu,",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "إِنِّي",
            "arti": "sesungguhnya aku"
          },
          {
            "ar": "أَسْتَخِيرُكَ",
            "arti": "memohon pilihan terbaik kepada-Mu"
          },
          {
            "ar": "بِعِلْمِكَ",
            "arti": "dengan ilmu-Mu"
          },
          {
            "ar": "وَأَسْتَقْدِرُكَ",
            "arti": "dan memohon kemampuan kepada-Mu"
          },
          {
            "ar": "بِقُدْرَتِكَ",
            "arti": "dengan kekuasaan-Mu"
          }
        ]
      },
      {
        "arab": "وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ",
        "latin": "wa as’aluka min fadhlikal-‘azhīm,",
        "terjemah": "serta aku memohon kepada-Mu sebagian dari karunia-Mu yang agung;",
        "kata": [
          {
            "ar": "وَأَسْأَلُكَ",
            "arti": "dan aku memohon kepada-Mu"
          },
          {
            "ar": "مِنْ",
            "arti": "dari"
          },
          {
            "ar": "فَضْلِكَ",
            "arti": "karunia-Mu"
          },
          {
            "ar": "الْعَظِيمِ",
            "arti": "yang agung"
          }
        ]
      },
      {
        "arab": "فَإِنَّكَ تَقْدِرُ وَلاَ أَقْدِرُ وَتَعْلَمُ وَلاَ أَعْلَمُ",
        "latin": "fa-innaka taqdiru wa lā aqdiru, wa ta‘lamu wa lā a‘lamu,",
        "terjemah": "karena sesungguhnya Engkau Mahakuasa sedangkan aku tidak kuasa, Engkau Maha Mengetahui sedangkan aku tidak mengetahui,",
        "kata": [
          {
            "ar": "فَإِنَّكَ",
            "arti": "karena sesungguhnya Engkau"
          },
          {
            "ar": "تَقْدِرُ",
            "arti": "Mahakuasa"
          },
          {
            "ar": "وَلاَ",
            "arti": "sedangkan tidaklah"
          },
          {
            "ar": "أَقْدِرُ",
            "arti": "aku kuasa"
          },
          {
            "ar": "وَتَعْلَمُ",
            "arti": "dan Engkau Maha Mengetahui"
          },
          {
            "ar": "وَلاَ",
            "arti": "sedangkan tidaklah"
          },
          {
            "ar": "أَعْلَمُ",
            "arti": "aku mengetahui"
          }
        ]
      },
      {
        "arab": "وَأَنْتَ عَلاَّمُ الْغُيُوبِ",
        "latin": "wa anta ‘Allāmul-ghuyūb.",
        "terjemah": "dan Engkaulah Yang Maha Mengetahui segala perkara yang ghaib.",
        "kata": [
          {
            "ar": "وَأَنْتَ",
            "arti": "dan Engkaulah"
          },
          {
            "ar": "عَلاَّمُ",
            "arti": "Yang Maha Mengetahui"
          },
          {
            "ar": "الْغُيُوبِ",
            "arti": "perkara-perkara ghaib"
          }
        ]
      },
      {
        "arab": "اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الأَمْرَ خَيْرٌ لِي",
        "latin": "Allāhumma in kunta ta‘lamu anna hādzal-amra khayrun lī",
        "terjemah": "Ya Allah, jika Engkau mengetahui bahwa urusan ini baik bagiku",
        "kata": [
          {
            "ar": "اللَّهُمَّ",
            "arti": "Ya Allah"
          },
          {
            "ar": "إِنْ",
            "arti": "jika"
          },
          {
            "ar": "كُنْتَ",
            "arti": "Engkau"
          },
          {
            "ar": "تَعْلَمُ",
            "arti": "mengetahui"
          },
          {
            "ar": "أَنَّ",
            "arti": "bahwa"
          },
          {
            "ar": "هَذَا",
            "arti": "ini"
          },
          {
            "ar": "الأَمْرَ",
            "arti": "urusan"
          },
          {
            "ar": "خَيْرٌ",
            "arti": "baik"
          },
          {
            "ar": "لِي",
            "arti": "bagiku"
          }
        ]
      },
      {
        "arab": "فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي",
        "latin": "fī dīnī wa ma‘āsyī wa ‘āqibati amrī,",
        "terjemah": "dalam agamaku, penghidupanku, dan akibat akhir urusanku,",
        "kata": [
          {
            "ar": "فِي",
            "arti": "dalam"
          },
          {
            "ar": "دِينِي",
            "arti": "agamaku"
          },
          {
            "ar": "وَمَعَاشِي",
            "arti": "dan penghidupanku"
          },
          {
            "ar": "وَعَاقِبَةِ",
            "arti": "serta akibat akhir"
          },
          {
            "ar": "أَمْرِي",
            "arti": "urusanku"
          }
        ]
      },
      {
        "arab": "فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ",
        "latin": "faqdurhu lī wa yassirhu lī tsumma bārik lī fīh.",
        "terjemah": "maka takdirkanlah ia untukku, mudahkanlah ia bagiku, kemudian berkahilah aku di dalamnya.",
        "kata": [
          {
            "ar": "فَاقْدُرْهُ",
            "arti": "maka takdirkanlah ia"
          },
          {
            "ar": "لِي",
            "arti": "untukku"
          },
          {
            "ar": "وَيَسِّرْهُ",
            "arti": "dan mudahkanlah ia"
          },
          {
            "ar": "لِي",
            "arti": "bagiku"
          },
          {
            "ar": "ثُمَّ",
            "arti": "kemudian"
          },
          {
            "ar": "بَارِكْ",
            "arti": "berkahilah"
          },
          {
            "ar": "لِي",
            "arti": "aku"
          },
          {
            "ar": "فِيهِ",
            "arti": "di dalamnya"
          }
        ]
      },
      {
        "arab": "وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الأَمْرَ شَرٌّ لِي",
        "latin": "Wa in kunta ta‘lamu anna hādzal-amra syarrun lī",
        "terjemah": "Dan jika Engkau mengetahui bahwa urusan ini buruk bagiku",
        "kata": [
          {
            "ar": "وَإِنْ",
            "arti": "Dan jika"
          },
          {
            "ar": "كُنْتَ",
            "arti": "Engkau"
          },
          {
            "ar": "تَعْلَمُ",
            "arti": "mengetahui"
          },
          {
            "ar": "أَنَّ",
            "arti": "bahwa"
          },
          {
            "ar": "هَذَا",
            "arti": "ini"
          },
          {
            "ar": "الأَمْرَ",
            "arti": "urusan"
          },
          {
            "ar": "شَرٌّ",
            "arti": "buruk"
          },
          {
            "ar": "لِي",
            "arti": "bagiku"
          }
        ]
      },
      {
        "arab": "فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي",
        "latin": "fī dīnī wa ma‘āsyī wa ‘āqibati amrī,",
        "terjemah": "dalam agamaku, penghidupanku, dan akibat akhir urusanku,",
        "kata": [
          {
            "ar": "فِي",
            "arti": "dalam"
          },
          {
            "ar": "دِينِي",
            "arti": "agamaku"
          },
          {
            "ar": "وَمَعَاشِي",
            "arti": "dan penghidupanku"
          },
          {
            "ar": "وَعَاقِبَةِ",
            "arti": "serta akibat akhir"
          },
          {
            "ar": "أَمْرِي",
            "arti": "urusanku"
          }
        ]
      },
      {
        "arab": "فَاصْرِفْهُ عَنِّي وَاصْرِفْنِي عَنْهُ",
        "latin": "fashrifhu ‘annī washrifnī ‘anhu,",
        "terjemah": "maka palingkanlah urusan itu dariku dan palingkanlah aku darinya,",
        "kata": [
          {
            "ar": "فَاصْرِفْهُ",
            "arti": "maka palingkanlah ia"
          },
          {
            "ar": "عَنِّي",
            "arti": "dariku"
          },
          {
            "ar": "وَاصْرِفْنِي",
            "arti": "dan palingkanlah aku"
          },
          {
            "ar": "عَنْهُ",
            "arti": "darinya"
          }
        ]
      },
      {
        "arab": "وَاقْدُرْ لِي الْخَيْرَ حَيْثُ كَانَ ثُمَّ أَرْضِنِي بِهِ",
        "latin": "waqdur liyal-khayra haytsu kāna tsumma ardhinī bih.",
        "terjemah": "serta takdirkanlah kebaikan untukku di mana pun kebaikan itu berada, kemudian jadikanlah hatiku ridha menerimanya.",
        "kata": [
          {
            "ar": "وَاقْدُرْ",
            "arti": "dan takdirkanlah"
          },
          {
            "ar": "لِي",
            "arti": "untukku"
          },
          {
            "ar": "الْخَيْرَ",
            "arti": "kebaikan"
          },
          {
            "ar": "حَيْثُ",
            "arti": "di mana pun"
          },
          {
            "ar": "كَانَ",
            "arti": "ia berada"
          },
          {
            "ar": "ثُمَّ",
            "arti": "kemudian"
          },
          {
            "ar": "أَرْضِنِي",
            "arti": "jadikanlah aku ridha"
          },
          {
            "ar": "بِهِ",
            "arti": "dengannya"
          }
        ]
      }
    ],
    "ulang": 1,
    "sumber": {
      "jenis": "hadits",
      "kitab": "Shahih Al-Bukhari",
      "nomor": "1166",
      "perawi": "Jabir bin Abdillah"
    },
    "derajat": "shahih",
    "fadhilah": "Jabir bin Abdillah radhiyallahu ‘anhuma berkata: \"Rasulullah ﷺ mengajarkan kepada kami istikharah dalam segala urusan sebagaimana beliau mengajarkan surah dari Al-Qur’an: apabila salah seorang dari kalian hendak melakukan suatu urusan, hendaklah ia shalat dua rakaat selain shalat fardhu kemudian membaca doa ini dan menyebutkan keperluannya\" (HR. Al-Bukhari no. 1166, 6382 & 7390).",
    "catatan": "Sisipan keraguan perawi \"aw qāla: ‘ājili amrī wa ājilih\" (atau beliau bersabda: cepat atau lambatnya urusanku) tidak dimasukkan ke dalam penggalan bacaan agar tidak ikut terucap saat berdoa maupun dihafal di Tikrar. Ketika sampai pada kata \"hādzal-amra\" (urusan ini), orang yang berdoa menyebutkan atau menghadirkan hajatnya.",
    "status": "reviewed"
  }
];
