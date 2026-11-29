"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
  BookOpen,
  Play,
  Pause,
  Palette,
  Languages,
  Mic2,
  LayoutList,
  ScrollText,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Settings2,
  Check,
  Search,
  Navigation,
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  TooltipPortal,
} from "@/components/ui/tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useFontSize } from "@/contexts/font-size-context";
import { getDirectAyahAudioUrl, RECITERS } from "@/lib/quran-reciters";
import { QURAN_CHAPTERS } from "@/lib/quran-data";
import { SURAH_START_PAGES, getJuzForPage, getPagesForJuz } from "@/lib/quran-mapping";
import { renderTajwidWord, TajwidLegendBar } from "@/lib/tajwid-warna";

interface Word {
  id?: number;
  position?: number;
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  char_type_name?: string;
  line_number?: number;
  page_number?: number;
  translation?: { text: string };
}

interface Verse {
  id: number;
  verse_key: string;
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  translations: { text: string }[];
  words: Word[];
}

type MushafViewMode = "madinah" | "per_ayat";

type MushafLineItem =
  | {
      type: "surah_header";
      surahId: number;
    }
  | {
      type: "bismillah";
      surahId: number;
    }
  | {
      type: "words";
      tokens: Array<
        | {
            kind: "word";
            word: Word;
            verseKey: string;
            wordIndex: number;
          }
        | {
            kind: "end";
            verseKey: string;
            ayahNumber: string;
          }
      >;
    };

function toArabicIndicDigits(num: number | string): string {
  const digits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  return String(num).replace(/\d/g, (d) => digits[Number(d)] || d);
}

function getSurahIdForPage(page: number): number {
  let surahId = 1;
  Object.entries(SURAH_START_PAGES).forEach(([id, start]) => {
    if (start <= page) surahId = Number(id);
  });
  return surahId;
}

function getSurahNameForPage(page: number): string {
  const surahId = getSurahIdForPage(page);
  return QURAN_CHAPTERS.find((c) => c.id === surahId)?.name_simple || "Al-Qur'an";
}

function getPageSurahRangeLabel(verses: Verse[]): string {
  if (!verses || verses.length === 0) return "";
  const first = verses[0].verse_key;
  const last = verses[verses.length - 1].verse_key;
  const [s1, a1] = first.split(":");
  const [s2, a2] = last.split(":");
  const ch1 = QURAN_CHAPTERS.find((c) => c.id === Number(s1));
  const name1 = ch1 ? `${ch1.id}. ${ch1.name_simple}` : `QS. ${s1}`;
  if (s1 === s2) {
    return a1 === a2 ? `${name1}: ${a1}` : `${name1}: ${a1}–${a2}`;
  }
  const ch2 = QURAN_CHAPTERS.find((c) => c.id === Number(s2));
  const name2 = ch2 ? `${ch2.id}. ${ch2.name_simple}` : `QS. ${s2}`;
  return `${name1}: ${a1} – ${name2}: ${a2}`;
}

/**
 * Menyusun 15 baris standar Mushaf Madinah Rasm Utsmani dari line_number setiap kata.
 */
function buildMushafLines(verses: Verse[], page: number): Map<number, MushafLineItem> {
  const wordsByLine = new Map<
    number,
    Array<
      | { kind: "word"; word: Word; verseKey: string; wordIndex: number }
      | { kind: "end"; verseKey: string; ayahNumber: string }
    >
  >();

  const surahStartLine = new Map<number, number>();

  verses.forEach((v) => {
    const [surahStr, ayahStr] = v.verse_key.split(":");
    const surahId = Number(surahStr);
    const ayahNum = Number(ayahStr);

    let lastWordLine = 1;
    v.words.forEach((w, idx) => {
      const ln = w.line_number || lastWordLine || 1;
      lastWordLine = ln;

      if (ayahNum === 1 && !surahStartLine.has(surahId)) {
        surahStartLine.set(surahId, ln);
      }

      if (!wordsByLine.has(ln)) {
        wordsByLine.set(ln, []);
      }

      if (w.char_type_name === "end") {
        wordsByLine.get(ln)!.push({
          kind: "end",
          verseKey: v.verse_key,
          ayahNumber: ayahStr,
        });
      } else {
        wordsByLine.get(ln)!.push({
          kind: "word",
          word: w,
          verseKey: v.verse_key,
          wordIndex: idx,
        });
      }
    });
  });

  const lineItems = new Map<number, MushafLineItem>();

  surahStartLine.forEach((firstWordLine, surahId) => {
    const needsBismillah = surahId !== 1 && surahId !== 9;
    if (needsBismillah) {
      const headerLine = firstWordLine - 2;
      const bismillahLine = firstWordLine - 1;
      if (headerLine >= 1 && !wordsByLine.has(headerLine)) {
        lineItems.set(headerLine, { type: "surah_header", surahId });
      }
      if (bismillahLine >= 1 && !wordsByLine.has(bismillahLine)) {
        lineItems.set(bismillahLine, { type: "bismillah", surahId });
      }
    } else {
      const headerLine = firstWordLine - 1;
      if (headerLine >= 1 && !wordsByLine.has(headerLine)) {
        lineItems.set(headerLine, { type: "surah_header", surahId });
      }
    }
  });

  wordsByLine.forEach((tokens, ln) => {
    lineItems.set(ln, { type: "words", tokens });
  });

  void page;
  return lineItems;
}

const MUSHAF_CANVAS_WIDTH = 640;

export function MushafPage({
  isStudent = false,
  selectedReciterId: externalReciterId = null,
  onSelectReciter,
  onOpenReciterDialog,
}: {
  isStudent?: boolean;
  selectedReciterId?: number | null;
  onSelectReciter?: (reciterId: number) => void;
  onOpenReciterDialog?: () => void;
}) {
  void isStudent;
  void onOpenReciterDialog;
  const [page, setPage] = useState(1);
  const [juz, setJuz] = useState(1);
  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageCache, setPageCache] = useState<Record<number, Verse[]>>({});
  const [viewMode, setViewMode] = useState<MushafViewMode>("madinah");
  const [showTajwid, setShowTajwid] = useState(true);
  const [showPerKata, setShowPerKata] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const { fontSize } = useFontSize();

  // State Popover Murottal & Pengaturan & Lompat ke Ayat
  const [murottalPopoverOpen, setMurottalPopoverOpen] = useState(false);
  const [settingsPopoverOpen, setSettingsPopoverOpen] = useState(false);
  const [goToAyahPopoverOpen, setGoToAyahPopoverOpen] = useState(false);
  const [reciterSearch, setReciterSearch] = useState("");

  // State Lompat ke Surat & Ayat
  const [targetSurahId, setTargetSurahId] = useState<number>(1);
  const [targetAyahNum, setTargetAyahNum] = useState<number>(1);
  const [jumpingAyah, setJumpingAyah] = useState(false);
  const [highlightedVerseKey, setHighlightedVerseKey] = useState<string | null>(null);
  const pendingScrollVerseRef = useRef<string | null>(null);

  // Skala zoom halaman Mushaf Madinah (1.0 = 100% pas lebar layar)
  const [pageZoomFactor, setPageZoomFactor] = useState<number>(1);
  const prevFontSizeRef = useRef<number | null>(null);

  const { toast } = useToast();
  const [localReciterId, setLocalReciterId] = useState<number | null>(null);
  const selectedReciterId = externalReciterId ?? localReciterId ?? 7;

  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);
  const isAutoplayEnabledRef = useRef(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const versesRef = useRef<Verse[]>([]);
  versesRef.current = verses;

  // Word tooltip state
  const [openWord, setOpenWord] = useState<string | null>(null);
  const [pinnedWord, setPinnedWord] = useState<string | null>(null);
  const hideWordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Ukuran viewport Mushaf untuk menghitung skala proporsional halaman Mushaf Madinah 15 baris
  const mushafViewportRef = useRef<HTMLDivElement | null>(null);
  const mushafCanvasRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(360);
  const [canvasBaseHeight, setCanvasBaseHeight] = useState<number>(860);

  useEffect(() => {
    const savedPage = Number(localStorage.getItem("aqli_tilawah_last_page"));
    if (savedPage >= 1 && savedPage <= 604) {
      setPage(savedPage);
      setJuz(getJuzForPage(savedPage) || 1);
      setTargetSurahId(getSurahIdForPage(savedPage));
    }
    const savedTajwid = localStorage.getItem("aqli_tilawah_tajwid");
    if (savedTajwid !== null) {
      setShowTajwid(savedTajwid === "true");
    }
    const savedMode = localStorage.getItem("aqli_tilawah_view_mode");
    if (savedMode === "madinah" || savedMode === "per_ayat") {
      setViewMode(savedMode);
    }
    const savedReciter = Number(localStorage.getItem("aqli_reciter_id"));
    if (savedReciter) setLocalReciterId(savedReciter);
  }, []);

  // Sinkronkan default surat/ayat pada form "Ke Ayat" saat halaman berubah
  useEffect(() => {
    if (verses.length > 0) {
      const [s, a] = verses[0].verse_key.split(":");
      setTargetSurahId(Number(s) || 1);
      setTargetAyahNum(Number(a) || 1);
    } else {
      setTargetSurahId(getSurahIdForPage(page));
      setTargetAyahNum(1);
    }
  }, [verses, page]);

  // Jika ada ayat target setelah berpindah halaman, sorot & scroll ke ayat tersebut
  useEffect(() => {
    if (!loading && verses.length > 0 && pendingScrollVerseRef.current) {
      const targetKey = pendingScrollVerseRef.current;
      pendingScrollVerseRef.current = null;
      setHighlightedVerseKey(targetKey);

      setTimeout(() => {
        const el = document.querySelector(`[data-verse-key="${targetKey}"]`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 150);

      setTimeout(() => {
        setHighlightedVerseKey((cur) => (cur === targetKey ? null : cur));
      }, 5000);
    }
  }, [loading, verses]);

  // Hubungkan tombol - / + di header global ke zoom halaman saat berada di mode Mushaf Madinah
  useEffect(() => {
    if (prevFontSizeRef.current === null) {
      prevFontSizeRef.current = fontSize;
      return;
    }
    const delta = fontSize - prevFontSizeRef.current;
    prevFontSizeRef.current = fontSize;
    if (delta !== 0 && viewMode === "madinah") {
      setPageZoomFactor((prev) => {
        const next = prev + (delta / 2) * 0.12;
        return Math.max(0.85, Math.min(2.2, Number(next.toFixed(2))));
      });
    }
  }, [fontSize, viewMode]);

  const adjustPageZoom = (delta: number) => {
    setPageZoomFactor((prev) =>
      Math.max(0.85, Math.min(2.2, Number((prev + delta).toFixed(2))))
    );
  };

  // Pantau lebar container & tinggi asli kanvas Mushaf Madinah 15 baris
  useEffect(() => {
    const updateMeasurements = () => {
      if (mushafViewportRef.current) {
        const w = mushafViewportRef.current.clientWidth;
        if (w > 0) setViewportWidth(w);
      }
      if (mushafCanvasRef.current) {
        const h = mushafCanvasRef.current.offsetHeight;
        if (h > 0) setCanvasBaseHeight(h);
      }
    };

    updateMeasurements();
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(updateMeasurements)
        : null;
    if (ro && mushafViewportRef.current) ro.observe(mushafViewportRef.current);
    if (ro && mushafCanvasRef.current) ro.observe(mushafCanvasRef.current);
    window.addEventListener("resize", updateMeasurements);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateMeasurements);
    };
  }, [verses, viewMode, loading]);

  const handleViewModeChange = (mode: MushafViewMode) => {
    setViewMode(mode);
    localStorage.setItem("aqli_tilawah_view_mode", mode);
  };

  const toggleTajwid = () => {
    setShowTajwid((prev) => {
      const next = !prev;
      localStorage.setItem("aqli_tilawah_tajwid", String(next));
      return next;
    });
  };

  useEffect(() => {
    const derivedJuz = getJuzForPage(page) || 1;
    setJuz(derivedJuz);
    localStorage.setItem("aqli_tilawah_last_page", String(page));

    async function fetchPageVerses(p: number, isPrefetch = false) {
      if (!isPrefetch && pageCache[p]) {
        setVerses(pageCache[p]);
        setLoading(false);
        if (p < 604) fetchPageVerses(p + 1, true);
        return;
      }

      if (!isPrefetch) setLoading(true);
      try {
        const res = await fetch(
          `https://api.quran.com/api/v4/verses/by_page/${p}?language=id&words=true&word_fields=text_uthmani,text_uthmani_tajweed,line_number,page_number&word_translation_language=id&translations=33&fields=text_uthmani,text_uthmani_tajweed`
        );
        if (!res.ok) throw new Error("Gagal memuat halaman");
        const data = await res.json();

        if (isPrefetch) {
          setPageCache((prev) => ({ ...prev, [p]: data.verses }));
        } else {
          setVerses(data.verses);
          setPageCache((prev) => ({ ...prev, [p]: data.verses }));
          if (p < 604) fetchPageVerses(p + 1, true);
        }
      } catch (error) {
        console.error("Quran API Error:", error);
      } finally {
        if (!isPrefetch) setLoading(false);
      }
    }
    fetchPageVerses(page);
    setOpenWord(null);
    setPinnedWord(null);

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      setPlayingKey(null);
      setLoadingAudioKey(null);
    };
  }, [page]);

  useEffect(() => {
    return () => {
      if (hideWordTimerRef.current) clearTimeout(hideWordTimerRef.current);
    };
  }, []);

  const showWord = (wid: string) => {
    if (hideWordTimerRef.current) clearTimeout(hideWordTimerRef.current);
    setOpenWord(wid);
  };
  const hideWordLater = (wid: string) => {
    if (hideWordTimerRef.current) clearTimeout(hideWordTimerRef.current);
    hideWordTimerRef.current = setTimeout(() => {
      setOpenWord((cur) => (cur === wid ? null : cur));
    }, 120);
  };

  /**
   * Pemutaran audio sinkron (langsung membuat HTMLAudioElement di dalam click handler)
   * dengan fallback otomatis agar tidak pernah gagal di mobile/desktop maupun saat halaman di-zoom.
   */
  const playVerseAudio = (
    verseKey: string,
    continueChain = true,
    overrideReciterId?: number
  ) => {
    const reciterToUse = overrideReciterId ?? selectedReciterId;

    if (playingKey === verseKey && overrideReciterId === undefined) {
      audioRef.current?.pause();
      setPlayingKey(null);
      setLoadingAudioKey(null);
      return;
    }

    isAutoplayEnabledRef.current = continueChain;
    setLoadingAudioKey(verseKey);

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }

    const primaryUrl = getDirectAyahAudioUrl(reciterToUse, verseKey);
    const fallbackUrl = getDirectAyahAudioUrl(7, verseKey);
    let triedFallback = primaryUrl === fallbackUrl;

    const startAudio = (url: string) => {
      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onplay = () => {
        setPlayingKey(verseKey);
        setLoadingAudioKey(null);
      };

      audio.onended = () => {
        setPlayingKey(null);
        setLoadingAudioKey(null);
        if (isAutoplayEnabledRef.current) {
          const curList = versesRef.current;
          const currentIndex = curList.findIndex((v) => v.verse_key === verseKey);
          if (currentIndex !== -1 && currentIndex < curList.length - 1) {
            playVerseAudio(curList[currentIndex + 1].verse_key, true, reciterToUse);
          }
        }
      };

      audio.onerror = () => {
        if (!triedFallback) {
          triedFallback = true;
          startAudio(fallbackUrl);
          return;
        }
        setLoadingAudioKey(null);
        setPlayingKey(null);
        toast({
          variant: "destructive",
          title: "Audio Gagal Diputar",
          description: "Periksa koneksi internet Anda lalu coba kembali.",
        });
      };

      audio.play().catch(() => {
        if (!triedFallback) {
          triedFallback = true;
          startAudio(fallbackUrl);
        } else {
          setLoadingAudioKey(null);
          setPlayingKey(null);
        }
      });
    };

    startAudio(primaryUrl);
  };

  const handleChooseReciterAndPlay = (reciterId: number, autoStart = true) => {
    setLocalReciterId(reciterId);
    localStorage.setItem("aqli_reciter_id", String(reciterId));
    onSelectReciter?.(reciterId);
    setMurottalPopoverOpen(false);

    if (autoStart && verses.length > 0) {
      const targetKey = playingKey || verses[0].verse_key;
      playVerseAudio(targetKey, true, reciterId);
    }
  };

  const handleStopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingKey(null);
    setLoadingAudioKey(null);
    setMurottalPopoverOpen(false);
  };

  /**
   * Lompat langsung ke Surat & Ayat tertentu:
   * - Jika ayat berada di halaman saat ini, langsung sorot & scroll ke ayat tersebut.
   * - Jika ayat berada di halaman lain, ambil page_number dari API Quran.com lalu buka halaman tersebut.
   */
  const handleGoToSurahAyah = async (surahIdArg?: number, ayahNumArg?: number) => {
    const sId = surahIdArg ?? targetSurahId;
    const aNum = ayahNumArg ?? targetAyahNum;
    const verseKey = `${sId}:${aNum}`;

    // Cek apakah ayat sudah ada di halaman yang sedang tampil
    const existsOnCurrentPage = verses.some((v) => v.verse_key === verseKey);
    if (existsOnCurrentPage) {
      setGoToAyahPopoverOpen(false);
      setHighlightedVerseKey(verseKey);
      setTimeout(() => {
        const el = document.querySelector(`[data-verse-key="${verseKey}"]`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 80);
      setTimeout(() => {
        setHighlightedVerseKey((cur) => (cur === verseKey ? null : cur));
      }, 5000);
      return;
    }

    setJumpingAyah(true);
    try {
      const res = await fetch(
        `https://api.quran.com/api/v4/verses/by_key/${verseKey}?fields=page_number`
      );
      if (!res.ok) throw new Error("Gagal mencari halaman ayat");
      const data = await res.json();
      const targetPage = Number(data?.verse?.page_number) || SURAH_START_PAGES[sId] || 1;

      pendingScrollVerseRef.current = verseKey;
      setPage(targetPage);
      setJuz(getJuzForPage(targetPage) || 1);
      setGoToAyahPopoverOpen(false);
    } catch {
      const fallbackPage = SURAH_START_PAGES[sId] || 1;
      pendingScrollVerseRef.current = verseKey;
      setPage(fallbackPage);
      setJuz(getJuzForPage(fallbackPage) || 1);
      setGoToAyahPopoverOpen(false);
    } finally {
      setJumpingAyah(false);
    }
  };

  const juzPages = useMemo(() => getPagesForJuz(juz), [juz]);
  const startPage = juzPages[0] || 1;
  const endPage = juzPages[juzPages.length - 1] || 604;
  const surahName = useMemo(() => getSurahNameForPage(page), [page]);
  const pageSurahRangeLabel = useMemo(() => getPageSurahRangeLabel(verses), [verses]);
  const activeReciterName = useMemo(
    () => RECITERS.find((r) => r.id === selectedReciterId)?.name || "Mishary Rashid",
    [selectedReciterId]
  );

  const selectedTargetSurah = useMemo(
    () => QURAN_CHAPTERS.find((c) => c.id === targetSurahId) || QURAN_CHAPTERS[0],
    [targetSurahId]
  );

  const filteredReciters = useMemo(() => {
    const q = reciterSearch.trim().toLowerCase();
    if (!q) return RECITERS;
    return RECITERS.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        (r.style && r.style.toLowerCase().includes(q))
    );
  }, [reciterSearch]);

  // Susunan 15 baris standar Mushaf Madinah
  const mushafLines = useMemo(() => buildMushafLines(verses, page), [verses, page]);
  const lineNumbers = useMemo(() => {
    const maxLine = Math.max(15, ...Array.from(mushafLines.keys()));
    if (page === 1 || page === 2) {
      return Array.from(mushafLines.keys()).sort((a, b) => a - b);
    }
    return Array.from({ length: maxLine }, (_, i) => i + 1);
  }, [mushafLines, page]);

  const isCenteredSpecialPage = page === 1 || page === 2;

  const fitScale = useMemo(() => {
    const usableWidth = Math.max(280, Math.min(viewportWidth, 780));
    return usableWidth / MUSHAF_CANVAS_WIDTH;
  }, [viewportWidth]);

  const effectivePageScale = fitScale * pageZoomFactor;
  const scaledWidth = Math.round(MUSHAF_CANVAS_WIDTH * effectivePageScale);
  const scaledHeight = Math.round(canvasBaseHeight * effectivePageScale);
  const zoomPercentage = Math.round(pageZoomFactor * 100);

  return (
    <div className="flex flex-col gap-3.5">
      {/* Toolbar Tunggal Terpadu */}
      <div className="flex flex-col gap-2.5 bg-white p-2.5 sm:p-3.5 rounded-2xl border shadow-sm sm:sticky sm:top-20 z-20 backdrop-blur-md border-primary/10">
        {/* Baris 1: Navigasi Juz • Halaman & Surat • Tombol Go ke Ayat */}
        <div className="flex items-center gap-1.5 sm:gap-2 w-full flex-nowrap min-w-0">
          <select
            aria-label="Pilih Juz"
            value={juz}
            disabled={loading}
            onChange={(e) => {
              const j = Number(e.target.value);
              setJuz(j);
              const pages = getPagesForJuz(j);
              if (pages.length > 0) setPage(pages[0]);
            }}
            className="h-9 sm:h-10 rounded-xl border-2 border-primary/20 bg-white px-2 text-xs sm:text-sm font-black text-primary shrink-0 w-[76px] sm:w-auto"
          >
            {Array.from({ length: 30 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                Juz {i + 1}
              </option>
            ))}
          </select>

          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={loading || page <= 1}
            className="rounded-xl h-9 w-8 sm:h-10 sm:w-10 shrink-0 border-primary/20 hover:bg-primary/5"
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
          </Button>

          <select
            aria-label="Pilih Halaman Mushaf"
            value={page}
            disabled={loading}
            onChange={(e) => setPage(Number(e.target.value))}
            className="h-9 sm:h-10 rounded-xl border-2 border-primary/20 bg-stone-50 px-2 text-xs sm:text-sm font-black text-primary flex-1 min-w-0 truncate"
          >
            {Array.from({ length: endPage - startPage + 1 }, (_, idx) => {
              const pNum = startPage + idx;
              return (
                <option key={pNum} value={pNum}>
                  Hal. {pNum} • {getSurahNameForPage(pNum)}
                </option>
              );
            })}
          </select>

          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage((p) => Math.min(604, p + 1))}
            disabled={loading || page >= 604}
            className="rounded-xl h-9 w-8 sm:h-10 sm:w-10 shrink-0 border-primary/20 hover:bg-primary/5"
          >
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
          </Button>

          {/* Tombol Go ke Surat & Ayat di Samping Halaman & Surat */}
          <Popover open={goToAyahPopoverOpen} onOpenChange={setGoToAyahPopoverOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                disabled={loading}
                className="rounded-xl h-9 sm:h-10 px-2.5 sm:px-3 shrink-0 border-2 border-primary/20 bg-white text-primary hover:bg-primary/5 font-black text-xs gap-1"
                title="Lompat ke Surat & Ayat"
              >
                <Navigation className="w-3.5 h-3.5 shrink-0" />
                <span>Ayat</span>
                <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="w-80 p-3.5 rounded-2xl border-2 border-primary/15 bg-white shadow-xl space-y-3"
            >
              <div className="space-y-0.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-primary">
                  Menuju Surat &amp; Ayat
                </h4>
                <p className="text-[11px] text-muted-foreground">
                  Pilih surat dan nomor ayat untuk langsung membuka halamannya.
                </p>
              </div>

              {/* Ayat-ayat di Halaman Ini (Quick Jump) */}
              {verses.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-stone-500">
                    Ayat di Halaman {page} Ini
                  </span>
                  <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1">
                    {verses.map((v) => {
                      const [s, a] = v.verse_key.split(":");
                      const isHigh = highlightedVerseKey === v.verse_key;
                      return (
                        <button
                          key={`quick-${v.verse_key}`}
                          type="button"
                          onClick={() => handleGoToSurahAyah(Number(s), Number(a))}
                          className={cn(
                            "px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors",
                            isHigh
                              ? "bg-primary text-white border-primary"
                              : "bg-stone-50 text-stone-700 border-stone-200 hover:border-primary/40 hover:text-primary"
                          )}
                        >
                          {v.verse_key}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Pemilih Surat & Nomor Ayat */}
              <div className="grid grid-cols-1 gap-2 pt-1 border-t border-stone-100">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500">
                    Pilih Surat
                  </label>
                  <select
                    value={targetSurahId}
                    onChange={(e) => {
                      setTargetSurahId(Number(e.target.value));
                      setTargetAyahNum(1);
                    }}
                    className="w-full h-9 rounded-xl border border-primary/20 bg-stone-50 px-2.5 text-xs font-bold text-stone-800"
                  >
                    {QURAN_CHAPTERS.map((ch) => (
                      <option key={ch.id} value={ch.id}>
                        {ch.id}. {ch.name_simple} ({ch.verses_count} Ayat)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase tracking-wider text-stone-500">
                    Pilih Ayat (1 – {selectedTargetSurah.verses_count})
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      value={targetAyahNum}
                      onChange={(e) => setTargetAyahNum(Number(e.target.value))}
                      className="flex-1 h-9 rounded-xl border border-primary/20 bg-stone-50 px-2.5 text-xs font-bold text-stone-800"
                    >
                      {Array.from(
                        { length: selectedTargetSurah.verses_count },
                        (_, i) => i + 1
                      ).map((num) => (
                        <option key={num} value={num}>
                          Ayat {num}
                        </option>
                      ))}
                    </select>

                    <Button
                      type="button"
                      size="sm"
                      disabled={jumpingAyah}
                      onClick={() => handleGoToSurahAyah()}
                      className="h-9 px-4 rounded-xl bg-primary text-white font-black text-xs hover:bg-primary/90 shrink-0"
                    >
                      {jumpingAyah ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        "Buka Ayat"
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Baris 2: Mode Tampilan • Zoom Halaman • Murottal (dengan Pilihan Qari) • Pengaturan */}
        <div className="flex items-center justify-between gap-1.5 pt-0.5 flex-wrap sm:flex-nowrap">
          {/* Switcher Mode Tampilan */}
          <div className="inline-flex items-center bg-muted/60 p-0.5 rounded-xl border border-primary/15 shrink-0">
            <button
              type="button"
              onClick={() => handleViewModeChange("madinah")}
              className={cn(
                "inline-flex items-center gap-1 px-2.5 h-7 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap",
                viewMode === "madinah"
                  ? "bg-primary text-white shadow-sm"
                  : "text-stone-700 hover:text-primary"
              )}
            >
              <ScrollText className="w-3 h-3 shrink-0" />
              <span>Mushaf</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange("per_ayat")}
              className={cn(
                "inline-flex items-center gap-1 px-2.5 h-7 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap",
                viewMode === "per_ayat"
                  ? "bg-primary text-white shadow-sm"
                  : "text-stone-700 hover:text-primary"
              )}
            >
              <LayoutList className="w-3 h-3 shrink-0" />
              <span>Per Ayat</span>
            </button>
          </div>

          {/* Kanan: Zoom Halaman + Murottal (Pilih Qari & Putar) + Pengaturan */}
          <div className="flex items-center gap-1.5 shrink-0 ml-auto">
            {viewMode === "madinah" && (
              <div
                className="inline-flex items-center bg-stone-50 border border-primary/20 rounded-full h-8 px-1 shrink-0"
                title="Zoom Halaman Mushaf Madinah (Tanpa Mengubah Susunan 15 Baris)"
              >
                <button
                  type="button"
                  onClick={() => adjustPageZoom(-0.12)}
                  aria-label="Perkecil Halaman Mushaf"
                  className="w-6 h-6 inline-flex items-center justify-center rounded-full text-primary hover:bg-primary/10 transition-colors"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPageZoomFactor(1)}
                  title="Reset ukuran halaman ke 100%"
                  className="px-1 text-[11px] font-black text-primary hover:underline whitespace-nowrap"
                >
                  {zoomPercentage}%
                </button>
                <button
                  type="button"
                  onClick={() => adjustPageZoom(0.12)}
                  aria-label="Perbesar Halaman Mushaf"
                  className="w-6 h-6 inline-flex items-center justify-center rounded-full text-primary hover:bg-primary/10 transition-colors"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Tombol Murottal -> Membuka Pilihan Qari & Kontrol Putar Audio */}
            <Popover open={murottalPopoverOpen} onOpenChange={setMurottalPopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  disabled={loading || verses.length === 0}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 h-8 rounded-full text-[11px] font-black border transition-colors whitespace-nowrap shrink-0",
                    playingKey
                      ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                      : "bg-primary text-white border-primary hover:bg-primary/90"
                  )}
                >
                  {loadingAudioKey ? (
                    <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                  ) : playingKey ? (
                    <Pause className="w-3 h-3 shrink-0" />
                  ) : (
                    <Play className="w-3 h-3 shrink-0" />
                  )}
                  <span>{playingKey ? `QS ${playingKey}` : "Murottal"}</span>
                  <ChevronDown className="w-3 h-3 shrink-0 opacity-85" />
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-80 p-3.5 rounded-2xl border-2 border-primary/15 bg-white shadow-xl space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-xs font-black uppercase tracking-wider text-primary">
                      Murottal &amp; Pilihan Qari
                    </h4>
                    <p className="text-[11px] text-muted-foreground truncate">
                      Aktif: {activeReciterName}
                    </p>
                  </div>
                  {playingKey || loadingAudioKey ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={handleStopAudio}
                      className="h-8 px-3 rounded-xl text-[11px] font-black shrink-0"
                    >
                      <Pause className="w-3 h-3 mr-1" /> Berhenti
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        setMurottalPopoverOpen(false);
                        if (verses.length > 0) {
                          playVerseAudio(verses[0].verse_key, true);
                        }
                      }}
                      className="h-8 px-3 rounded-xl bg-primary text-white text-[11px] font-black shrink-0"
                    >
                      <Play className="w-3 h-3 mr-1" /> Putar Hal. {page}
                    </Button>
                  )}
                </div>

                {/* Pencarian Qari */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={reciterSearch}
                    onChange={(e) => setReciterSearch(e.target.value)}
                    placeholder="Cari nama Qari..."
                    className="w-full h-8 pl-8 pr-3 rounded-xl bg-stone-50 border border-stone-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                {/* Daftar Pilihan Qari (Klik langsung memutar murottal dengan Qari tersebut) */}
                <div className="max-h-56 overflow-y-auto space-y-1 pr-0.5">
                  {filteredReciters.map((r) => {
                    const isSelected = r.id === selectedReciterId;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => handleChooseReciterAndPlay(r.id, true)}
                        className={cn(
                          "w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors border",
                          isSelected
                            ? "bg-primary text-white border-primary"
                            : "bg-stone-50/70 hover:bg-primary/5 text-stone-800 border-stone-200/70"
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={cn(
                              "w-6 h-6 rounded-full flex items-center justify-center shrink-0",
                              isSelected
                                ? "bg-white text-primary"
                                : "bg-primary/10 text-primary"
                            )}
                          >
                            {isSelected ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Mic2 className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{r.name}</p>
                            {r.style && (
                              <p
                                className={cn(
                                  "text-[10px] truncate",
                                  isSelected ? "text-white/80" : "text-muted-foreground"
                                )}
                              >
                                {r.style}
                              </p>
                            )}
                          </div>
                        </div>
                        <span
                          className={cn(
                            "text-[10px] font-black px-2 py-0.5 rounded-full shrink-0",
                            isSelected
                              ? "bg-white/20 text-white"
                              : "bg-primary/10 text-primary"
                          )}
                        >
                          Putar
                        </span>
                      </button>
                    );
                  })}
                </div>
              </PopoverContent>
            </Popover>

            {/* Tombol Pengaturan di Samping Murottal (Tajwid, Terjemahan, Per Kata, Zoom) */}
            <Popover open={settingsPopoverOpen} onOpenChange={setSettingsPopoverOpen}>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-1 px-3 h-8 rounded-full text-[11px] font-black border border-primary/25 bg-white text-primary hover:bg-primary/5 transition-colors whitespace-nowrap shrink-0"
                  title="Pengaturan Tampilan Mushaf"
                >
                  <Settings2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Pengaturan</span>
                </button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-72 p-3.5 rounded-2xl border-2 border-primary/15 bg-white shadow-xl space-y-2.5"
              >
                <div className="space-y-0.5 pb-1 border-b border-stone-100">
                  <h4 className="text-xs font-black uppercase tracking-wider text-primary">
                    Pengaturan Mushaf
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Sesuaikan tajwid warna, terjemahan, dan tampilan ayat.
                  </p>
                </div>

                {/* Toggle Tajwid Warna */}
                <button
                  type="button"
                  onClick={toggleTajwid}
                  className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl border border-stone-200/80 hover:bg-stone-50 transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "w-7 h-7 rounded-lg flex items-center justify-center",
                        showTajwid
                          ? "bg-emerald-700 text-white"
                          : "bg-stone-100 text-stone-600"
                      )}
                    >
                      <Palette className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-stone-800">Tajwid Warna</p>
                      <p className="text-[10px] text-muted-foreground">
                        Warna hukum bacaan tajwid
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-black",
                      showTajwid
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-stone-100 text-stone-500"
                    )}
                  >
                    {showTajwid ? "Aktif" : "Nonaktif"}
                  </span>
                </button>

                {/* Toggle Terjemahan Ayat */}
                <button
                  type="button"
                  onClick={() => setShowTranslation((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl border border-stone-200/80 hover:bg-stone-50 transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "w-7 h-7 rounded-lg flex items-center justify-center",
                        showTranslation
                          ? "bg-primary text-white"
                          : "bg-stone-100 text-stone-600"
                      )}
                    >
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-stone-800">Terjemahan Ayat</p>
                      <p className="text-[10px] text-muted-foreground">
                        Tampilkan arti bahasa Indonesia
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-black",
                      showTranslation
                        ? "bg-primary/10 text-primary"
                        : "bg-stone-100 text-stone-500"
                    )}
                  >
                    {showTranslation ? "Aktif" : "Nonaktif"}
                  </span>
                </button>

                {/* Toggle Arti Per Kata */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !showPerKata;
                    setShowPerKata(next);
                    if (next && viewMode === "madinah") {
                      handleViewModeChange("per_ayat");
                    }
                  }}
                  className="w-full flex items-center justify-between gap-2 p-2.5 rounded-xl border border-stone-200/80 hover:bg-stone-50 transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={cn(
                        "w-7 h-7 rounded-lg flex items-center justify-center",
                        showPerKata
                          ? "bg-primary text-white"
                          : "bg-stone-100 text-stone-600"
                      )}
                    >
                      <Languages className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-stone-800">Arti Per Kata</p>
                      <p className="text-[10px] text-muted-foreground">
                        Terjemah di bawah tiap kata (Mode Per Ayat)
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-black",
                      showPerKata
                        ? "bg-primary/10 text-primary"
                        : "bg-stone-100 text-stone-500"
                    )}
                  >
                    {showPerKata ? "Aktif" : "Nonaktif"}
                  </span>
                </button>
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      {showTajwid && <TajwidLegendBar />}

      {/* Konten Mushaf */}
      <TooltipProvider delayDuration={0}>
        {loading || verses.length === 0 ? (
          <Card className="border-2 border-primary/15 bg-white shadow-sm rounded-2xl">
            <CardContent className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <span className="text-xs font-bold">
                Memuat ayat mushaf Halaman {page}...
              </span>
            </CardContent>
          </Card>
        ) : viewMode === "madinah" ? (
          /* =====================================================================
             MODE 1: MUSHAF MADINAH RASM UTSMANI (STANDAR 15 BARIS)
             Huruf per baris dikunci sesuai 15 baris standar Mushaf Madinah.
             Tombol - / + memperbesar/memperkecil HALAMAN Mushaf secara utuh
             (zoom halaman) tanpa mengubah susunan 15 baris standar Madinah.
             ===================================================================== */
          <div className="space-y-4">
            <div
              ref={mushafViewportRef}
              className="w-full overflow-x-auto pb-2"
            >
              <div
                className="mx-auto transition-[width,height] duration-150 ease-out"
                style={{
                  width: `${scaledWidth}px`,
                  height: `${scaledHeight}px`,
                }}
              >
                {/* Kanvas Tetap 640px Standar Mushaf Madinah 15 Baris */}
                <div
                  ref={mushafCanvasRef}
                  style={{
                    width: `${MUSHAF_CANVAS_WIDTH}px`,
                    transform: `scale(${effectivePageScale})`,
                    transformOrigin: "top left",
                  }}
                  className="rounded-2xl bg-[#FFFDF7] border-[3px] border-[#C59B27]/80 shadow-md p-2.5 select-none"
                >
                  <div className="rounded-xl border border-[#800000]/25 bg-[#FFFDF7] px-5 py-4 space-y-2.5">
                    {/* Header Atas Mushaf — 1 Baris Standar */}
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#C59B27]/40 text-xs font-black text-[#800000] whitespace-nowrap">
                      <span className="truncate">{pageSurahRangeLabel || surahName}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-stone-500">
                          Juz {juz} • Hal. {page}
                        </span>
                        {pageZoomFactor !== 1 && (
                          <button
                            type="button"
                            onClick={() => setPageZoomFactor(1)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#800000]/10 text-[#800000] text-[10px] font-black hover:bg-[#800000]/20"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>{zoomPercentage}%</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 15 Baris Standar Mushaf Madinah Rasm Utsmani */}
                    <div
                      className={cn(
                        "py-1 flex flex-col justify-between",
                        isCenteredSpecialPage ? "gap-3 py-6" : "gap-0.5"
                      )}
                      dir="rtl"
                    >
                      {lineNumbers.map((ln) => {
                        const item = mushafLines.get(ln);

                        if (!item) {
                          return <div key={`line-${ln}`} className="h-10" />;
                        }

                        if (item.type === "surah_header") {
                          const ch = QURAN_CHAPTERS.find((c) => c.id === item.surahId);
                          return (
                            <div
                              key={`line-${ln}`}
                              dir="ltr"
                              className="my-1 py-1.5 px-4 rounded-xl bg-gradient-to-r from-[#800000]/10 via-[#C59B27]/20 to-[#800000]/10 border border-[#C59B27]/60 flex items-center justify-between gap-2"
                            >
                              <span className="text-xs font-black uppercase tracking-wider text-[#800000] truncate">
                                {ch
                                  ? `${ch.id}. ${ch.name_simple} (${ch.verses_count} Ayat)`
                                  : `Surah ${item.surahId}`}
                              </span>
                              <span className="font-arabic text-xl font-bold text-[#800000] shrink-0">
                                سُورَةُ {ch?.name_arabic}
                              </span>
                            </div>
                          );
                        }

                        if (item.type === "bismillah") {
                          return (
                            <div
                              key={`line-${ln}`}
                              className="py-1 text-center font-arabic text-[22px] text-stone-900 leading-relaxed select-none"
                            >
                              بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                            </div>
                          );
                        }

                        return (
                          <div
                            key={`line-${ln}`}
                            className={cn(
                              "w-full flex items-center border-b border-stone-200/40 last:border-b-0 py-0.5",
                              isCenteredSpecialPage
                                ? "justify-center gap-2.5"
                                : "justify-between gap-0.5"
                            )}
                          >
                            {item.tokens.map((tok, idx) => {
                              if (tok.kind === "end") {
                                const isCurVerse = playingKey === tok.verseKey;
                                const isTargetVerse =
                                  highlightedVerseKey === tok.verseKey;
                                const isLoadingCurVerse =
                                  loadingAudioKey === tok.verseKey;
                                return (
                                  <button
                                    key={`end-${ln}-${idx}`}
                                    type="button"
                                    data-verse-key={tok.verseKey}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      playVerseAudio(tok.verseKey, true);
                                    }}
                                    title={
                                      isCurVerse
                                        ? `Hentikan audio QS ${tok.verseKey}`
                                        : `Putar murottal QS ${tok.verseKey}`
                                    }
                                    className={cn(
                                      "inline-flex items-center justify-center w-[24px] h-[24px] rounded-full border-2 text-[11px] font-arabic font-bold shrink-0 transition-all select-none cursor-pointer relative z-10",
                                      isCurVerse || isTargetVerse
                                        ? "bg-primary text-white border-primary shadow-sm scale-110"
                                        : "bg-[#FFF8E1] text-[#800000] border-[#C59B27]/85 hover:bg-[#800000] hover:text-white hover:border-[#800000]"
                                    )}
                                  >
                                    {isLoadingCurVerse ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <span className="leading-none">
                                        {toArabicIndicDigits(tok.ayahNumber)}
                                      </span>
                                    )}
                                  </button>
                                );
                              }

                              const wid = `madinah-p${page}-l${ln}-${tok.verseKey}-${tok.wordIndex}`;
                              const isCurVerse = playingKey === tok.verseKey;
                              const isTargetVerse =
                                highlightedVerseKey === tok.verseKey;

                              return (
                                <Tooltip
                                  key={wid}
                                  open={openWord === wid || pinnedWord === wid}
                                  onOpenChange={() => {}}
                                >
                                  <TooltipTrigger asChild>
                                    <span
                                      tabIndex={0}
                                      data-verse-key={
                                        tok.wordIndex === 0 ? tok.verseKey : undefined
                                      }
                                      onMouseEnter={() => showWord(wid)}
                                      onMouseLeave={() => hideWordLater(wid)}
                                      onFocus={() => showWord(wid)}
                                      onBlur={() => hideWordLater(wid)}
                                      onClick={() => {
                                        setPinnedWord((cur) =>
                                          cur === wid ? null : wid
                                        );
                                        showWord(wid);
                                      }}
                                      style={{
                                        fontSize: "20.5px",
                                        lineHeight: 1.85,
                                      }}
                                      className={cn(
                                        "font-arabic text-stone-950 cursor-help rounded px-0.5 outline-none transition-colors select-none whitespace-nowrap",
                                        isCurVerse || isTargetVerse
                                          ? "bg-amber-200/80 text-stone-950"
                                          : "hover:bg-[#D4AF37]/25",
                                        pinnedWord === wid &&
                                          "bg-[#D4AF37]/35 ring-1 ring-primary/40"
                                      )}
                                    >
                                      {renderTajwidWord(tok.word, showTajwid)}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipPortal>
                                    <TooltipContent className="bg-primary text-white border-none shadow-lg py-1.5 px-3 z-[100]">
                                      <p className="text-xs font-bold font-sans">
                                        {tok.word.translation?.text ||
                                          `QS ${tok.verseKey}`}
                                      </p>
                                    </TooltipContent>
                                  </TooltipPortal>
                                </Tooltip>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>

                    {/* Footer Bawah Nomor Halaman Mushaf */}
                    <div className="pt-2 border-t border-[#C59B27]/40 flex items-center justify-between text-[11px] text-stone-500 font-bold">
                      <span>Ketuk kata untuk arti</span>
                      <span className="inline-flex items-center justify-center px-4 py-0.5 rounded-full bg-[#800000] text-white text-xs font-black tracking-wider shadow-sm">
                        {page}
                      </span>
                      <span>Ketuk nomor ayat untuk audio</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Daftar Terjemahan Halaman di Bawah Mushaf Madinah */}
            {showTranslation && (
              <Card className="border border-primary/15 bg-white shadow-sm rounded-2xl">
                <CardContent className="p-3.5 sm:p-5 space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-black uppercase tracking-wider text-primary">
                      Terjemahan Halaman {page} ({verses.length} Ayat)
                    </span>
                  </div>
                  <div className="grid gap-2">
                    {verses.map((v) => {
                      const isCur = playingKey === v.verse_key;
                      const isTarget = highlightedVerseKey === v.verse_key;
                      const transText =
                        v.translations?.[0]?.text?.replace(/<[^>]*>?/gm, "") || "";
                      return (
                        <div
                          key={`trans-${v.verse_key}`}
                          onClick={() => playVerseAudio(v.verse_key, true)}
                          className={cn(
                            "rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer",
                            isCur || isTarget
                              ? "bg-amber-50 border-amber-400"
                              : "bg-[#FAF7F5]/70 border-stone-200/80 hover:bg-stone-100/70"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-[10px] font-black text-primary bg-white px-2 py-0.5 rounded-full border border-primary/15">
                              QS {v.verse_key}
                            </span>
                            <span className="text-[10px] font-bold text-primary">
                              {isCur ? "⏸ Sedang Diputar" : "▶ Putar Ayat"}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-stone-700">
                            &ldquo;{transText}&rdquo;
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        ) : (
          /* =====================================================================
             MODE 2: TAMPILAN PER AYAT & ARTI PER KATA (ALA HI TIKRAR)
             ===================================================================== */
          <Card className="border-2 border-primary/15 bg-white shadow-sm rounded-2xl">
            <CardContent className="p-3.5 sm:p-5 space-y-3">
              {verses.map((v) => {
                const isCur = v.verse_key === playingKey;
                const isTarget = v.verse_key === highlightedVerseKey;
                const isLoadingCur = v.verse_key === loadingAudioKey;
                const ayahNo = v.verse_key.split(":")[1];
                const transText =
                  v.translations?.[0]?.text?.replace(/<[^>]*>?/gm, "") || "";
                return (
                  <div
                    key={v.verse_key}
                    data-verse-key={v.verse_key}
                    className={cn(
                      "rounded-2xl border p-3.5 sm:p-4 transition-colors space-y-2.5",
                      isCur || isTarget
                        ? "bg-amber-50/90 border-amber-400 shadow-sm"
                        : "bg-[#FAF7F5]/60 border-stone-200/80"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-primary bg-white px-2.5 py-0.5 rounded-full border border-primary/15">
                        QS {v.verse_key}
                      </span>
                      <button
                        type="button"
                        onClick={() => playVerseAudio(v.verse_key, true)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary/80 px-2 py-0.5 rounded-lg hover:bg-primary/10 transition-colors"
                      >
                        {isLoadingCur ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : isCur ? (
                          <Pause className="w-3 h-3" />
                        ) : (
                          <Play className="w-3 h-3" />
                        )}
                        <span>{isCur ? "Berhenti" : `Putar Ayat ${ayahNo}`}</span>
                      </button>
                    </div>

                    <div
                      className="flex flex-wrap justify-start items-start gap-x-1.5 gap-y-2"
                      dir="rtl"
                    >
                      {v.words.map((w, idx) => {
                        const wid = `tilawah-p${page}-${v.verse_key}-${idx}`;
                        const isActualWord = w?.char_type_name !== "end";
                        if (isActualWord && (showPerKata || isCur)) {
                          return (
                            <Tooltip
                              key={wid}
                              open={openWord === wid || pinnedWord === wid}
                              onOpenChange={() => {}}
                            >
                              <TooltipTrigger asChild>
                                <span
                                  tabIndex={0}
                                  onMouseEnter={() => showWord(wid)}
                                  onMouseLeave={() => hideWordLater(wid)}
                                  onFocus={() => showWord(wid)}
                                  onBlur={() => hideWordLater(wid)}
                                  onClick={() => {
                                    setPinnedWord((cur) =>
                                      cur === wid ? null : wid
                                    );
                                    showWord(wid);
                                  }}
                                  className={cn(
                                    "inline-flex flex-col items-center justify-start cursor-help rounded-lg px-1.5 py-1 outline-none transition-colors",
                                    isCur
                                      ? "bg-amber-200/75 ring-1 ring-amber-400/70"
                                      : "bg-white/80 hover:bg-[#D4AF37]/20",
                                    pinnedWord === wid && "ring-2 ring-primary/40"
                                  )}
                                >
                                  <span
                                    style={{
                                      fontSize: `${fontSize}px`,
                                      lineHeight: 1.55,
                                    }}
                                    className="font-arabic text-stone-950"
                                  >
                                    {renderTajwidWord(w, showTajwid)}
                                  </span>
                                  <span
                                    dir="ltr"
                                    className="text-[10px] font-sans font-semibold text-primary leading-tight text-center mt-0.5 max-w-[92px] break-words"
                                  >
                                    {w.translation?.text || "-"}
                                  </span>
                                </span>
                              </TooltipTrigger>
                              <TooltipPortal>
                                <TooltipContent className="bg-primary text-white border-none shadow-lg py-1.5 px-3 z-[100]">
                                  <p className="text-xs font-bold">
                                    {w.translation?.text || "..."}
                                  </p>
                                </TooltipContent>
                              </TooltipPortal>
                            </Tooltip>
                          );
                        }
                        if (!isActualWord) return null;
                        return (
                          <Tooltip
                            key={wid}
                            open={openWord === wid || pinnedWord === wid}
                            onOpenChange={() => {}}
                          >
                            <TooltipTrigger asChild>
                              <span
                                tabIndex={0}
                                onMouseEnter={() => showWord(wid)}
                                onMouseLeave={() => hideWordLater(wid)}
                                onFocus={() => showWord(wid)}
                                onBlur={() => hideWordLater(wid)}
                                onClick={() => {
                                  setPinnedWord((cur) =>
                                    cur === wid ? null : wid
                                  );
                                  showWord(wid);
                                }}
                                style={{
                                  fontSize: `${fontSize}px`,
                                  lineHeight: 1.8,
                                }}
                                className={cn(
                                  "font-arabic text-stone-950 cursor-help hover:bg-[#D4AF37]/20 rounded px-0.5 outline-none transition-colors",
                                  pinnedWord === wid && "bg-[#D4AF37]/30"
                                )}
                              >
                                {renderTajwidWord(w, showTajwid)}
                              </span>
                            </TooltipTrigger>
                            <TooltipPortal>
                              <TooltipContent className="bg-primary text-white border-none shadow-lg py-1.5 px-3 z-[100]">
                                <p className="text-xs font-bold">
                                  {w.translation?.text || "..."}
                                </p>
                              </TooltipContent>
                            </TooltipPortal>
                          </Tooltip>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => playVerseAudio(v.verse_key, true)}
                        className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full border border-primary/25 text-[11px] font-bold mx-1 bg-white text-primary hover:bg-primary hover:text-white transition-colors self-center"
                      >
                        ({ayahNo})
                      </button>
                    </div>

                    {showTranslation && transText && (
                      <p className="text-xs leading-relaxed text-stone-700 bg-white/80 rounded-xl px-3 py-2 border-l-4 border-primary/30">
                        &ldquo;{transText}&rdquo;
                      </p>
                    )}
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </TooltipProvider>

      {/* Navigasi Halaman Bawah */}
      <div className="flex items-center justify-between pt-1 px-1">
        <Button
          variant="outline"
          size="sm"
          disabled={loading || page <= 1}
          onClick={() => {
            setPage((p) => Math.max(1, p - 1));
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="rounded-xl text-xs font-bold border-primary/20 text-primary bg-white"
        >
          <ChevronLeft className="w-4 h-4 mr-1" /> Halaman {Math.max(1, page - 1)}
        </Button>
        <span className="text-xs font-bold text-muted-foreground">
          Hal. {page} / 604
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={loading || page >= 604}
          onClick={() => {
            setPage((p) => Math.min(604, page + 1));
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          className="rounded-xl text-xs font-bold border-primary/20 text-primary bg-white"
        >
          Halaman {Math.min(604, page + 1)} <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </div>
  );
}
