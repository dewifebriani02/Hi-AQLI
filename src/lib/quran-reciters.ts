export type ReciterProvider = "mp3quran" | "everyayah" | "quran_api";

export interface Reciter {
  id: number;
  name: string;
  style?: string | null;
  provider?: ReciterProvider;
  everyAyahFolder?: string;
  mp3QuranServer?: string;
  mp3QuranTimingReadId?: number;
  tikrarFeatured?: boolean;
  tikrarDescription?: string;
}

/**
 * Default Qari utama seluruh aplikasi Hi Aqli:
 * Syaikh Muhammad Barhaji (Imam Masjid Nabawi) — MP3Quran ID 21181, Timing Read ID 340.
 */
export const DEFAULT_RECITER_ID = 21181;

/**
 * Kunci migrasi versi default qari agar perangkat lama yang sebelumnya otomatis
 * tersimpan ke qari default lama (7 / 21203) ikut berpindah ke Syaikh Muhammad Barhaji
 * satu kali, tanpa menimpa pilihan manual pengguna setelahnya.
 */
const RECITER_DEFAULT_VERSION_KEY = "aqli_reciter_default_v";
const CURRENT_RECITER_DEFAULT_VERSION = "barhaji_21181_v1";

export const RECITERS: Reciter[] = [
  {
    id: 21181,
    name: "Syaikh Muhammad Barhaji",
    style: "Imam Masjid Nabawi (Default)",
    provider: "mp3quran",
    mp3QuranServer: "https://cdn.mp3quran.net/audio/muhammad-burhaji/r1/",
    mp3QuranTimingReadId: 340,
    tikrarFeatured: true,
    tikrarDescription: "Imam Masjid Nabawi • Audio Per Ayat & Per Halaman (Default)",
  },
  {
    id: 21203,
    name: "Dr. Syaikh Ayman Rusydi Suwaid",
    style: "Tajwid & Murottal Standar",
    provider: "everyayah",
    everyAyahFolder: "Ayman_Sowaid_64kbps",
    tikrarFeatured: true,
    tikrarDescription: "Audio Per Ayat (Tajwid & Murottal Standar • Sinkron Per Halaman)",
  },
  {
    id: 21001,
    name: "Syaikh Ibrahim Al-Akhdar",
    style: "Imam Masjid Nabawi",
    provider: "everyayah",
    everyAyahFolder: "Ibrahim_Akhdar_32kbps",
    tikrarFeatured: true,
    tikrarDescription: "Imam Masjid Nabawi (Audio Per Ayat • Sinkron Per Halaman)",
  },
  {
    id: 6,
    name: "Syaikh Mahmoud Khalil Al-Husary",
    style: "Standar Tahfiz Internasional",
    provider: "everyayah",
    everyAyahFolder: "Husary_128kbps",
    tikrarFeatured: true,
    tikrarDescription: "Standar Tahfiz Internasional (Audio Per Ayat • Sinkron Per Halaman)",
  },
  {
    id: 12,
    name: "Syaikh Mahmoud Khalil Al-Husary (Muallim)",
    style: "Muallim",
    provider: "everyayah",
    everyAyahFolder: "Husary_Muallim_128kbps",
    tikrarFeatured: true,
    tikrarDescription: "Metode Talaqqi Muallim (Audio Per Ayat • Sinkron Per Halaman)",
  },
  {
    id: 7,
    name: "Syaikh Mishary Rashid Alafasy",
    style: "Murattal Populer",
    provider: "everyayah",
    everyAyahFolder: "Alafasy_128kbps",
    tikrarFeatured: true,
    tikrarDescription: "Audio Per Ayat Populer (Sinkron Per Halaman)",
  },
  {
    id: 3,
    name: "Syaikh Abdur-Rahman As-Sudais",
    style: "Imam Masjidil Haram",
    provider: "everyayah",
    everyAyahFolder: "Abdurrahmaan_As-Sudais_192kbps",
    tikrarFeatured: true,
    tikrarDescription: "Imam Masjidil Haram (Audio Per Ayat)",
  },
  {
    id: 10,
    name: "Syaikh Sa'ud Ash-Shuraim",
    style: "Imam Masjidil Haram",
    provider: "everyayah",
    everyAyahFolder: "Saood_ash-Shuraym_128kbps",
    tikrarFeatured: true,
    tikrarDescription: "Imam Masjidil Haram (Audio Per Ayat)",
  },
  {
    id: 9,
    name: "Syaikh Muhammad Siddiq Al-Minshawi",
    style: "Murattal",
    provider: "everyayah",
    everyAyahFolder: "Minshawy_Murattal_128kbps",
    tikrarFeatured: true,
    tikrarDescription: "Murattal Al-Minshawi (Audio Per Ayat)",
  },
  {
    id: 8,
    name: "Syaikh Muhammad Siddiq Al-Minshawi (Mujawwad)",
    style: "Mujawwad",
    provider: "everyayah",
    everyAyahFolder: "Minshawy_Mujawwad_192kbps",
  },
  {
    id: 2,
    name: "Syaikh AbdulBaset AbdulSamad",
    style: "Murattal",
    provider: "everyayah",
    everyAyahFolder: "Abdul_Basit_Murattal_192kbps",
  },
  {
    id: 1,
    name: "Syaikh AbdulBaset AbdulSamad (Mujawwad)",
    style: "Mujawwad",
    provider: "everyayah",
    everyAyahFolder: "Abdul_Basit_Mujawwad_128kbps",
  },
  {
    id: 4,
    name: "Syaikh Abu Bakr Ash-Shatri",
    style: "Murattal",
    provider: "everyayah",
    everyAyahFolder: "Abu_Bakr_Ash-Shaatree_128kbps",
  },
  {
    id: 5,
    name: "Syaikh Hani Ar-Rifai",
    style: "Murattal",
    provider: "everyayah",
    everyAyahFolder: "Hani_Rifai_192kbps",
  },
  {
    id: 172,
    name: "Syaikh Maher Al-Muaiqly",
    style: "Imam Masjidil Haram",
    provider: "everyayah",
    everyAyahFolder: "MaherAlMuaiqly128kbps",
    tikrarFeatured: true,
    tikrarDescription: "Imam Masjidil Haram (Audio Per Ayat)",
  },
  {
    id: 130,
    name: "Syaikh Yasser Ad-Dussary",
    style: "Imam Masjidil Haram",
    provider: "everyayah",
    everyAyahFolder: "Yasser_Ad-Dussary_128kbps",
    tikrarFeatured: true,
    tikrarDescription: "Imam Masjidil Haram (Audio Per Ayat)",
  },
  {
    id: 171,
    name: "Syaikh Nasser Al-Qatami",
    style: "Murattal",
    provider: "everyayah",
    everyAyahFolder: "Nasser_Alqatami_128kbps",
  },
  {
    id: 173,
    name: "Syaikh Ahmed Al-Ajmi",
    style: "Murattal",
    provider: "everyayah",
    everyAyahFolder: "ahmed_ibn_ali_al_ajamy_128kbps",
  },
  {
    id: 175,
    name: "Syaikh Abdullah Al-Juhany",
    style: "Imam Masjidil Haram",
    provider: "everyayah",
    everyAyahFolder: "Abdullaah_3awwaad_Al-Juhaynee_128kbps",
    tikrarFeatured: true,
    tikrarDescription: "Imam Masjidil Haram (Audio Per Ayat)",
  },
  {
    id: 176,
    name: "Syaikh Fares Abbad",
    style: "Murattal",
    provider: "everyayah",
    everyAyahFolder: "Fares_Abbad_64kbps",
  },
  {
    id: 13,
    name: "Syaikh Ali Jaber",
    style: "Imam Masjidil Haram",
    provider: "everyayah",
    everyAyahFolder: "Ali_Jaber_64kbps",
    tikrarFeatured: true,
    tikrarDescription: "Imam Masjidil Haram (Audio Per Ayat)",
  },
  {
    id: 11,
    name: "Syaikh Mohamed Al-Tablawi",
    style: "Murattal",
    provider: "everyayah",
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

export function getReciterById(reciterId: number | null | undefined): Reciter {
  if (reciterId) {
    const found = RECITERS.find((r) => r.id === reciterId);
    if (found) return found;
  }
  return RECITERS[0];
}

/**
 * Membaca pilihan qari tersimpan dari localStorage sekaligus melakukan migrasi
 * satu kali ke default baru (Syaikh Muhammad Barhaji - 21181).
 */
export function getStoredReciterId(): number {
  if (typeof window === "undefined") return DEFAULT_RECITER_ID;
  try {
    const migratedVersion = localStorage.getItem(RECITER_DEFAULT_VERSION_KEY);
    if (migratedVersion !== CURRENT_RECITER_DEFAULT_VERSION) {
      localStorage.setItem(RECITER_DEFAULT_VERSION_KEY, CURRENT_RECITER_DEFAULT_VERSION);
      localStorage.setItem("aqli_reciter_id", String(DEFAULT_RECITER_ID));
      return DEFAULT_RECITER_ID;
    }

    const raw = localStorage.getItem("aqli_reciter_id");
    const parsed = parseInt(raw || "", 10);
    if (!isNaN(parsed) && RECITERS.some((r) => r.id === parsed)) {
      return parsed;
    }
    localStorage.setItem("aqli_reciter_id", String(DEFAULT_RECITER_ID));
  } catch {
    // Abaikan error akses storage (mis. private mode)
  }
  return DEFAULT_RECITER_ID;
}

export function setStoredReciterId(reciterId: number): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RECITER_DEFAULT_VERSION_KEY, CURRENT_RECITER_DEFAULT_VERSION);
    localStorage.setItem("aqli_reciter_id", String(reciterId));
  } catch {
    // Abaikan error akses storage
  }
}

export interface Mp3QuranAyahTiming {
  ayah: number;
  startSec: number;
  endSec: number;
}

const mp3QuranTimingCache = new Map<string, Map<number, Mp3QuranAyahTiming>>();
const mp3QuranTimingInflight = new Map<string, Promise<Map<number, Mp3QuranAyahTiming>>>();

/**
 * Mengambil dan menyimpan cache timestamp per ayat (detik) dari MP3Quran API v3.
 */
export async function fetchMp3QuranSurahTimings(
  timingReadId: number,
  surahId: number
): Promise<Map<number, Mp3QuranAyahTiming>> {
  const cacheKey = `${timingReadId}:${surahId}`;
  const cached = mp3QuranTimingCache.get(cacheKey);
  if (cached) return cached;

  const inflight = mp3QuranTimingInflight.get(cacheKey);
  if (inflight) return inflight;

  const promise = (async () => {
    const map = new Map<number, Mp3QuranAyahTiming>();
    try {
      const res = await fetch(
        `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surahId}&read=${timingReadId}`
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) {
          for (const row of rows) {
            const ayahNum = Number(row?.ayah);
            const startMs = Number(row?.start_time);
            const endMs = Number(row?.end_time);
            if (ayahNum >= 1 && !isNaN(startMs) && !isNaN(endMs) && endMs > startMs) {
              map.set(ayahNum, {
                ayah: ayahNum,
                startSec: Math.max(0, startMs / 1000),
                endSec: endMs / 1000,
              });
            }
          }
        }
      }
    } catch {
      // Biarkan kosong agar caller bisa fallback jika offline
    }
    if (map.size > 0) {
      mp3QuranTimingCache.set(cacheKey, map);
    }
    mp3QuranTimingInflight.delete(cacheKey);
    return map;
  })();

  mp3QuranTimingInflight.set(cacheKey, promise);
  return promise;
}

/**
 * Preload timestamp MP3Quran di latar belakang agar klik ayat berikutnya semakin instan.
 */
export function prefetchMp3QuranSurahTimings(
  reciterId: number | null | undefined,
  surahId: number
): void {
  const reciter = getReciterById(reciterId);
  if (reciter.provider === "mp3quran" && reciter.mp3QuranTimingReadId && surahId >= 1 && surahId <= 114) {
    void fetchMp3QuranSurahTimings(reciter.mp3QuranTimingReadId, surahId);
  }
}

export function getMp3QuranChapterUrl(
  reciter: Reciter,
  surahId: number
): string | null {
  if (!reciter.mp3QuranServer) return null;
  const base = reciter.mp3QuranServer.endsWith("/")
    ? reciter.mp3QuranServer
    : `${reciter.mp3QuranServer}/`;
  return `${base}${String(surahId).padStart(3, "0")}.mp3`;
}

/**
 * Mengembalikan URL MP3 ayat secara sinkron.
 * - Untuk Qari MP3Quran (mis. Syaikh Muhammad Barhaji), mengembalikan URL MP3 surah CDN.
 * - Untuk Qari EveryAyah, mengembalikan URL MP3 ayat langsung dari CDN EveryAyah.
 */
export function getDirectAyahAudioUrl(
  reciterId: number | null | undefined,
  verseKey: string
): string {
  const [surahStr, ayahStr] = (verseKey || "1:1").split(":");
  const surahId = Math.max(1, parseInt(surahStr || "1", 10) || 1);
  const reciter = getReciterById(reciterId);

  if (reciter.provider === "mp3quran") {
    const chapterUrl = getMp3QuranChapterUrl(reciter, surahId);
    if (chapterUrl) return chapterUrl;
  }

  const fileKey = `${String(surahId).padStart(3, "0")}${(ayahStr || "1").padStart(3, "0")}.mp3`;
  const folder =
    (reciterId && EVERYAYAH_FOLDER_BY_ID[reciterId]) ||
    reciter.everyAyahFolder ||
    "Alafasy_128kbps";
  return `https://everyayah.com/data/${folder}/${fileKey}`;
}

export async function getAyahAudioUrl(
  reciterId: number,
  verseKey: string
): Promise<string | null> {
  const reciter = getReciterById(reciterId);
  if (reciter.provider === "mp3quran") {
    const [surahStr] = (verseKey || "1:1").split(":");
    const surahId = Math.max(1, parseInt(surahStr || "1", 10) || 1);
    return getMp3QuranChapterUrl(reciter, surahId);
  }

  const folder = EVERYAYAH_FOLDER_BY_ID[reciterId] || reciter.everyAyahFolder;
  if (folder) {
    return getDirectAyahAudioUrl(reciterId, verseKey);
  }

  try {
    const res = await fetch(
      `https://api.quran.com/api/v4/recitations/${reciterId}/by_ayah/${verseKey}`
    );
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
    // Fallback ke EveryAyah Alafasy di bawah
  }

  return getDirectAyahAudioUrl(7, verseKey);
}

/**
 * Mengambil URL audio 1 surah penuh (untuk tombol Play di Daftar Surat).
 */
export async function getChapterAudioUrl(
  reciterId: number,
  surahId: number
): Promise<string | null> {
  const reciter = getReciterById(reciterId);
  if (reciter.provider === "mp3quran") {
    const url = getMp3QuranChapterUrl(reciter, surahId);
    if (url) return url;
  }

  try {
    const res = await fetch(
      `https://api.quran.com/api/v4/recitations/${reciterId}/by_chapter/${surahId}`
    );
    if (res.ok) {
      const data = await res.json();
      const audioUrl = data?.audio_file?.audio_url || data?.audio_files?.[0]?.url;
      if (audioUrl) {
        return audioUrl.startsWith("//")
          ? `https:${audioUrl}`
          : audioUrl.startsWith("http")
          ? audioUrl
          : `https://audio.qurancdn.com/${audioUrl}`;
      }
    }
  } catch {
    // Fallback ke ayat pertama surah di bawah
  }

  return getDirectAyahAudioUrl(reciterId, `${surahId}:1`);
}

export interface PlayAyahAudioOptions {
  reciterId: number | null | undefined;
  verseKey: string;
  audioElement?: HTMLAudioElement | null;
  onPlay?: () => void;
  onEnded?: () => void;
  onError?: () => void;
}

/**
 * Helper universal pemutar audio 1 ayat yang sinkron pada gesture klik (aman di iOS Safari & Android Chrome)
 * dan mendukung penuh:
 * 1. Qari MP3Quran bertimestamp ayat (Syaikh Muhammad Barhaji - read=340) dengan pemotongan presisi `startSec..endSec`
 *    serta reuse file surah yang sama tanpa re-download saat berpindah ayat berurutan.
 * 2. Qari EveryAyah per file ayat dengan fallback otomatis.
 */
export function playAyahAudio({
  reciterId,
  verseKey,
  audioElement,
  onPlay,
  onEnded,
  onError,
}: PlayAyahAudioOptions): HTMLAudioElement {
  const [surahStr, ayahStr] = (verseKey || "1:1").split(":");
  const surahId = Math.max(1, parseInt(surahStr || "1", 10) || 1);
  const ayahNum = Math.max(1, parseInt(ayahStr || "1", 10) || 1);
  const reciter = getReciterById(reciterId);

  const audio = audioElement || new Audio();
  audio.preload = "auto";
  audio.onplay = null;
  audio.onended = null;
  audio.onerror = null;
  audio.ontimeupdate = null;

  let cancelled = false;
  let finished = false;
  let fallbackAttempted = false;

  // Simpan fungsi pembatal internal pada instance audio agar pemanggilan berikutnya bersih
  const prevCancel = (audio as any).__aqliCancel as (() => void) | undefined;
  if (prevCancel) prevCancel();
  (audio as any).__aqliCancel = () => {
    cancelled = true;
    audio.ontimeupdate = null;
    audio.onended = null;
    audio.onerror = null;
    audio.onplay = null;
  };

  const triggerFallback = () => {
    if (cancelled || fallbackAttempted) {
      if (!cancelled) onError?.();
      return;
    }
    fallbackAttempted = true;
    const fallbackUrl = getDirectAyahAudioUrl(21203, verseKey);
    audio.ontimeupdate = null;
    audio.src = fallbackUrl;
    audio.onplay = () => {
      if (!cancelled) onPlay?.();
    };
    audio.onended = () => {
      if (!cancelled && !finished) {
        finished = true;
        onEnded?.();
      }
    };
    audio.onerror = () => {
      if (!cancelled) onError?.();
    };
    audio.play().catch(() => {
      if (!cancelled) onError?.();
    });
  };

  if (reciter.provider === "mp3quran" && reciter.mp3QuranServer && reciter.mp3QuranTimingReadId) {
    const chapterUrl = getMp3QuranChapterUrl(reciter, surahId)!;
    const readId = reciter.mp3QuranTimingReadId;
    const cachedMap = mp3QuranTimingCache.get(`${readId}:${surahId}`);
    const cachedTiming = cachedMap?.get(ayahNum);

    const isSameSrc = audio.src === chapterUrl;
    if (!isSameSrc) {
      audio.src = chapterUrl;
    } else {
      audio.pause();
    }

    const seekTo = (sec: number) => {
      const apply = () => {
        if (cancelled) return;
        try {
          if (Math.abs(audio.currentTime - sec) > 0.08) {
            audio.currentTime = sec;
          }
        } catch {
          // ignore if metadata belum siap
        }
      };
      if (audio.readyState >= 1) {
        apply();
      } else {
        audio.addEventListener("loadedmetadata", apply, { once: true });
      }
    };

    const attachEndWatcher = (endSec: number) => {
      audio.ontimeupdate = () => {
        if (cancelled || finished) return;
        // Sedikit toleransi 40ms sebelum batas ayat berikutnya agar tidak terdengar huruf awal ayat selanjutnya
        if (audio.currentTime >= Math.max(0, endSec - 0.04)) {
          finished = true;
          audio.ontimeupdate = null;
          audio.pause();
          onEnded?.();
        }
      };
    };

    if (cachedTiming) {
      seekTo(cachedTiming.startSec);
      attachEndWatcher(cachedTiming.endSec);
    }

    audio.onplay = () => {
      if (!cancelled) onPlay?.();
    };
    audio.onended = () => {
      if (!cancelled && !finished) {
        finished = true;
        audio.ontimeupdate = null;
        onEnded?.();
      }
    };
    audio.onerror = () => {
      triggerFallback();
    };

    // Jika timing belum ada di cache, mulai fetch paralel sekaligus panggil audio.play() sinkron
    // dalam user gesture agar browser mobile mengizinkan audio, lalu lompat ke startSec begitu siap.
    if (!cachedTiming) {
      let playNotified = false;
      audio.muted = true;
      audio.onplay = null;

      const playPromise = audio.play();
      void Promise.all([
        fetchMp3QuranSurahTimings(readId, surahId),
        playPromise.catch(() => null),
      ]).then(([timingsMap]) => {
        if (cancelled) return;
        const timing = timingsMap.get(ayahNum);
        if (!timing) {
          audio.muted = false;
          triggerFallback();
          return;
        }
        seekTo(timing.startSec);
        attachEndWatcher(timing.endSec);
        audio.muted = false;
        audio.onplay = () => {
          if (!cancelled && !playNotified) {
            playNotified = true;
            onPlay?.();
          }
        };
        if (audio.paused) {
          audio
            .play()
            .then(() => {
              if (!cancelled && !playNotified) {
                playNotified = true;
                onPlay?.();
              }
            })
            .catch(() => triggerFallback());
        } else if (!playNotified) {
          playNotified = true;
          onPlay?.();
        }
      });
    } else {
      audio.muted = false;
      audio.play().catch(() => {
        triggerFallback();
      });
    }

    return audio;
  }

  // Jalur standar EveryAyah / direct file per ayat
  const primaryUrl = getDirectAyahAudioUrl(reciter.id, verseKey);
  const fallbackUrl = getDirectAyahAudioUrl(7, verseKey);
  fallbackAttempted = primaryUrl === fallbackUrl;

  audio.muted = false;
  audio.src = primaryUrl;
  audio.onplay = () => {
    if (!cancelled) onPlay?.();
  };
  audio.onended = () => {
    if (!cancelled && !finished) {
      finished = true;
      onEnded?.();
    }
  };
  audio.onerror = () => {
    triggerFallback();
  };
  audio.play().catch(() => {
    triggerFallback();
  });

  return audio;
}
