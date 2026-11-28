export interface Reciter {
  id: number;
  name: string;
  style?: string | null;
  everyAyahFolder?: string;
}

export const RECITERS: Reciter[] = [
  {
    id: 7,
    name: "Syaikh Mishary Rashid Alafasy",
    style: "Murattal Populer",
    everyAyahFolder: "Alafasy_128kbps",
  },
  {
    id: 21203,
    name: "Dr. Syaikh Ayman Rusydi Suwaid",
    style: "Tajwid & Murottal Standar",
    everyAyahFolder: "Ayman_Sowaid_64kbps",
  },
  {
    id: 6,
    name: "Syaikh Mahmoud Khalil Al-Husary",
    style: "Standar Tahfiz Internasional",
    everyAyahFolder: "Husary_128kbps",
  },
  {
    id: 12,
    name: "Syaikh Mahmoud Khalil Al-Husary (Muallim)",
    style: "Muallim",
    everyAyahFolder: "Husary_Muallim_128kbps",
  },
  {
    id: 3,
    name: "Syaikh Abdur-Rahman As-Sudais",
    style: "Imam Masjidil Haram",
    everyAyahFolder: "Abdurrahmaan_As-Sudais_192kbps",
  },
  {
    id: 10,
    name: "Syaikh Sa'ud Ash-Shuraim",
    style: "Imam Masjidil Haram",
    everyAyahFolder: "Saood_ash-Shuraym_128kbps",
  },
  {
    id: 9,
    name: "Syaikh Muhammad Siddiq Al-Minshawi",
    style: "Murattal",
    everyAyahFolder: "Minshawy_Murattal_128kbps",
  },
  {
    id: 8,
    name: "Syaikh Muhammad Siddiq Al-Minshawi (Mujawwad)",
    style: "Mujawwad",
    everyAyahFolder: "Minshawy_Mujawwad_192kbps",
  },
  {
    id: 2,
    name: "Syaikh AbdulBaset AbdulSamad",
    style: "Murattal",
    everyAyahFolder: "Abdul_Basit_Murattal_192kbps",
  },
  {
    id: 1,
    name: "Syaikh AbdulBaset AbdulSamad (Mujawwad)",
    style: "Mujawwad",
    everyAyahFolder: "Abdul_Basit_Mujawwad_128kbps",
  },
  {
    id: 4,
    name: "Syaikh Abu Bakr Ash-Shatri",
    style: "Murattal",
    everyAyahFolder: "Abu_Bakr_Ash-Shaatree_128kbps",
  },
  {
    id: 5,
    name: "Syaikh Hani Ar-Rifai",
    style: "Murattal",
    everyAyahFolder: "Hani_Rifai_192kbps",
  },
  {
    id: 21001,
    name: "Syaikh Ibrahim Al-Akhdar",
    style: "Imam Masjid Nabawi",
    everyAyahFolder: "Ibrahim_Akhdar_32kbps",
  },
  {
    id: 172,
    name: "Syaikh Maher Al-Muaiqly",
    style: "Imam Masjidil Haram",
    everyAyahFolder: "MaherAlMuaiqly128kbps",
  },
  {
    id: 130,
    name: "Syaikh Yasser Ad-Dussary",
    style: "Imam Masjidil Haram",
    everyAyahFolder: "Yasser_Ad-Dussary_128kbps",
  },
  {
    id: 171,
    name: "Syaikh Nasser Al-Qatami",
    style: "Murattal",
    everyAyahFolder: "Nasser_Alqatami_128kbps",
  },
  {
    id: 173,
    name: "Syaikh Ahmed Al-Ajmi",
    style: "Murattal",
    everyAyahFolder: "ahmed_ibn_ali_al_ajamy_128kbps",
  },
  {
    id: 175,
    name: "Syaikh Abdullah Al-Juhany",
    style: "Imam Masjidil Haram",
    everyAyahFolder: "Abdullaah_3awwaad_Al-Juhaynee_128kbps",
  },
  {
    id: 176,
    name: "Syaikh Fares Abbad",
    style: "Murattal",
    everyAyahFolder: "Fares_Abbad_64kbps",
  },
  {
    id: 13,
    name: "Syaikh Ali Jaber",
    style: "Imam Masjidil Haram",
    everyAyahFolder: "Ali_Jaber_64kbps",
  },
  {
    id: 11,
    name: "Syaikh Mohamed Al-Tablawi",
    style: "Murattal",
    everyAyahFolder: "Mohammad_al_Tablaway_128kbps",
  },
];

const EVERYAYAH_FOLDER_BY_ID: Record<number, string> = {
  7: "Alafasy_128kbps",
  119: "Alafasy_128kbps",
  21203: "Ayman_Sowaid_64kbps",
  128: "Ayman_Sowaid_64kbps",
  6: "Husary_128kbps",
  54: "Husary_128kbps",
  12: "Husary_Muallim_128kbps",
  3: "Abdurrahmaan_As-Sudais_192kbps",
  10: "Saood_ash-Shuraym_128kbps",
  9: "Minshawy_Murattal_128kbps",
  8: "Minshawy_Mujawwad_192kbps",
  2: "Abdul_Basit_Murattal_192kbps",
  1: "Abdul_Basit_Mujawwad_128kbps",
  4: "Abu_Bakr_Ash-Shaatree_128kbps",
  5: "Hani_Rifai_192kbps",
  21001: "Ibrahim_Akhdar_32kbps",
  172: "MaherAlMuaiqly128kbps",
  130: "Yasser_Ad-Dussary_128kbps",
  171: "Nasser_Alqatami_128kbps",
  173: "ahmed_ibn_ali_al_ajamy_128kbps",
  175: "Abdullaah_3awwaad_Al-Juhaynee_128kbps",
  176: "Fares_Abbad_64kbps",
  13: "Ali_Jaber_64kbps",
  11: "Mohammad_al_Tablaway_128kbps",
};

/**
 * Mengembalikan URL MP3 ayat secara sinkron (langsung dari CDN EveryAyah)
 * agar pemutaran audio pada mobile Safari/Chrome tidak terblokir oleh async fetch.
 */
export function getDirectAyahAudioUrl(reciterId: number | null | undefined, verseKey: string): string {
  const [surahStr, ayahStr] = (verseKey || "1:1").split(":");
  const fileKey = `${(surahStr || "1").padStart(3, "0")}${(ayahStr || "1").padStart(3, "0")}.mp3`;
  const folder = (reciterId && EVERYAYAH_FOLDER_BY_ID[reciterId]) || "Alafasy_128kbps";
  return `https://everyayah.com/data/${folder}/${fileKey}`;
}

export async function getAyahAudioUrl(reciterId: number, verseKey: string): Promise<string | null> {
  const folder = EVERYAYAH_FOLDER_BY_ID[reciterId];
  if (folder) {
    return getDirectAyahAudioUrl(reciterId, verseKey);
  }

  try {
    const res = await fetch(`https://api.quran.com/api/v4/recitations/${reciterId}/by_ayah/${verseKey}`);
    if (res.ok) {
      const data = await res.json();
      const audioUrl = data.audio_files?.[0]?.url;
      if (audioUrl) {
        return audioUrl.startsWith("//")
          ? `https:${audioUrl}`
          : audioUrl.startsWith("http")
          ? audioUrl
          : `https://audio.qurancdn.com/${audioUrl}`;
      }
    }
  } catch {
    // Fallback to EveryAyah Alafasy below
  }

  return getDirectAyahAudioUrl(7, verseKey);
}
