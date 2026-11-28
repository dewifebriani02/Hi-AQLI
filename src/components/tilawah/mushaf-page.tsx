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
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  TooltipPortal,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useFontSize } from "@/contexts/font-size-context";
import { getAyahAudioUrl, RECITERS } from "@/lib/quran-reciters";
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

function toArabicIndicDigits(num: number | string): string {
  const digits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  return String(num).replace(/\d/g, (d) => digits[Number(d)] || d);
}

function getSurahNameForPage(page: number): string {
  let surahId = 1;
  Object.entries(SURAH_START_PAGES).forEach(([id, start]) => {
    if (start <= page) surahId = Number(id);
  });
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
    return a1 === a2 ? `${name1}: ${a1}` : `${name1}: ${a1} - ${a2}`;
  }
  const ch2 = QURAN_CHAPTERS.find((c) => c.id === Number(s2));
  const name2 = ch2 ? `${ch2.id}. ${ch2.name_simple}` : `QS. ${s2}`;
  return `${name1}: ${a1} – ${name2}: ${a2}`;
}

interface MadinahLineWord {
  word: Word;
  verse: Verse;
  wordIdx: number;
  ayahNo: string;
  surahId: number;
}

interface MadinahRenderItem {
  type: "surah_header" | "bismillah" | "line";
  key: string;
  surahId?: number;
  lineNumber?: number;
  words?: MadinahLineWord[];
}

export function MushafPage({
  isStudent = false,
  selectedReciterId: externalReciterId = null,
  onOpenReciterDialog,
}: {
  isStudent?: boolean;
  selectedReciterId?: number | null;
  onOpenReciterDialog?: () => void;
}) {
  void isStudent;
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

  const { toast } = useToast();
  const [localReciterId, setLocalReciterId] = useState<number | null>(null);
  const selectedReciterId = externalReciterId ?? localReciterId ?? 7;

  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);
  const isAutoplayEnabledRef = useRef(true);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Word tooltip state (matches Hi Tikrar)
  const [openWord, setOpenWord] = useState<string | null>(null);
  const [pinnedWord, setPinnedWord] = useState<string | null>(null);
  const hideWordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const savedPage = Number(localStorage.getItem("aqli_tilawah_last_page"));
    if (savedPage >= 1 && savedPage <= 604) {
      setPage(savedPage);
      setJuz(getJuzForPage(savedPage) || 1);
    }
    const savedTajwid = localStorage.getItem("aqli_tilawah_tajwid");
    if (savedTajwid !== null) {
      setShowTajwid(savedTajwid === "true");
    }
    const savedMode = localStorage.getItem("aqli_tilawah_view_mode");
    if (savedMode === "madinah" || savedMode === "per_ayat") {
      setViewMode(savedMode);
    }
    const savedReciter = localStorage.getItem("aqli_reciter_id");
    if (savedReciter) setLocalReciterId(parseInt(savedReciter));
  }, []);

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

  const playVerseAudio = async (verseKey: string, continueChain = true) => {
    if (playingKey === verseKey) {
      audioRef.current?.pause();
      setPlayingKey(null);
      return;
    }

    isAutoplayEnabledRef.current = continueChain;
    setLoadingAudioKey(verseKey);

    try {
      const fullUrl = await getAyahAudioUrl(selectedReciterId, verseKey);
      if (!fullUrl) throw new Error();

      if (audioRef.current) audioRef.current.pause();

      const audio = new Audio(fullUrl);
      audioRef.current = audio;

      audio.onplay = () => {
        setPlayingKey(verseKey);
        setLoadingAudioKey(null);
      };

      audio.onended = () => {
        setPlayingKey(null);
        if (isAutoplayEnabledRef.current) {
          const currentIndex = verses.findIndex((v) => v.verse_key === verseKey);
          if (currentIndex !== -1 && currentIndex < verses.length - 1) {
            setTimeout(() => playVerseAudio(verses[currentIndex + 1].verse_key, true), 250);
          }
        }
      };

      await audio.play();
    } catch {
      setLoadingAudioKey(null);
      toast({
        variant: "destructive",
        title: "Audio Error",
        description: "Gagal memutar audio qari.",
      });
    }
  };

  const handleTogglePlayAll = () => {
    if (playingKey) {
      audioRef.current?.pause();
      setPlayingKey(null);
      return;
    }
    if (verses.length > 0) {
      playVerseAudio(verses[0].verse_key, true);
    }
  };

  const juzPages = useMemo(() => getPagesForJuz(juz), [juz]);
  const startPage = juzPages[0] || 1;
  const endPage = juzPages[juzPages.length - 1] || 604;
  const surahName = useMemo(() => getSurahNameForPage(page), [page]);
  const pageSurahRangeLabel = useMemo(() => getPageSurahRangeLabel(verses), [verses]);
  const activeReciterName = useMemo(
    () => RECITERS.find((r) => r.id === selectedReciterId)?.name || "Pilih Qari",
    [selectedReciterId]
  );

  // Build 15-line Mushaf Madinah Rasm Uthmani items (lines + surah headers + bismillah)
  const madinahItems = useMemo<MadinahRenderItem[]>(() => {
    if (!verses || verses.length === 0) return [];
    const lineMap = new Map<number, MadinahLineWord[]>();
    const surahFirstLineMap = new Map<number, number>();

    verses.forEach((v) => {
      const [sStr, aStr] = v.verse_key.split(":");
      const surahId = Number(sStr);
      const ayahNum = Number(aStr);

      v.words.forEach((w, wordIdx) => {
        const ln = Number(w.line_number) || 1;
        if (!lineMap.has(ln)) lineMap.set(ln, []);
        lineMap.get(ln)!.push({
          word: w,
          verse: v,
          wordIdx,
          ayahNo: aStr,
          surahId,
        });
        if (ayahNum === 1 && !surahFirstLineMap.has(surahId)) {
          surahFirstLineMap.set(surahId, ln);
        }
      });
    });

    const sortedLines = Array.from(lineMap.keys()).sort((a, b) => a - b);
    const items: MadinahRenderItem[] = [];
    const emittedSurahs = new Set<number>();

    sortedLines.forEach((ln) => {
      // Check if any surah starts at this line with ayah 1
      surahFirstLineMap.forEach((firstLn, sId) => {
        if (firstLn === ln && !emittedSurahs.has(sId)) {
          emittedSurahs.add(sId);
          items.push({
            type: "surah_header",
            key: `surah-header-${sId}`,
            surahId: sId,
          });
          // Add Bismillah before ayah 1 for all surahs except Al-Fatihah (already verse 1:1) and At-Taubah (9)
          if (sId !== 1 && sId !== 9) {
            items.push({
              type: "bismillah",
              key: `bismillah-${sId}`,
              surahId: sId,
            });
          }
        }
      });

      items.push({
        type: "line",
        key: `line-${ln}`,
        lineNumber: ln,
        words: lineMap.get(ln) || [],
      });
    });

    return items;
  }, [verses]);

  const isCenteredSpecialPage = page === 1 || page === 2;

  return (
    <div className="flex flex-col gap-4">
      {/* Bar Navigasi Juz, Halaman & Mode Tampilan — Selaras dengan Hi Tikrar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2 sm:gap-3 bg-white p-2.5 sm:p-4 rounded-2xl border shadow-sm sm:sticky sm:top-20 z-20 backdrop-blur-md border-primary/10">
        <div className="flex items-center gap-1.5 sm:gap-2 w-full lg:w-auto flex-nowrap min-w-0">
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
            className="h-10 rounded-xl border-2 border-primary/20 bg-white px-2.5 text-xs sm:text-sm font-black text-primary shrink-0 w-[92px] sm:w-auto"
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
            className="rounded-xl h-10 w-9 sm:w-10 shrink-0 border-primary/20 hover:bg-primary/5"
          >
            <ChevronLeft className="h-5 w-5 text-primary" />
          </Button>

          <select
            aria-label="Pilih Halaman Mushaf"
            value={page}
            disabled={loading}
            onChange={(e) => setPage(Number(e.target.value))}
            className="h-10 rounded-xl border-2 border-primary/20 bg-stone-50 px-2.5 text-xs sm:text-sm font-black text-primary flex-1 min-w-0 truncate"
          >
            {Array.from({ length: endPage - startPage + 1 }, (_, idx) => {
              const pNum = startPage + idx;
              return (
                <option key={pNum} value={pNum}>
                  Hal. {pNum} ({getSurahNameForPage(pNum)})
                </option>
              );
            })}
          </select>

          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage((p) => Math.min(604, p + 1))}
            disabled={loading || page >= 604}
            className="rounded-xl h-10 w-9 sm:w-10 shrink-0 border-primary/20 hover:bg-primary/5"
          >
            <ChevronRight className="h-5 w-5 text-primary" />
          </Button>
        </div>

        {/* Mode Tampilan Mushaf: Mushaf Madinah (1 Halaman Utuh) vs Per Ayat */}
        <div className="flex flex-wrap items-center justify-between sm:justify-end gap-1.5 w-full lg:w-auto">
          <div className="inline-flex items-center bg-muted/60 p-1 rounded-xl border border-primary/15">
            <button
              type="button"
              onClick={() => handleViewModeChange("madinah")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap",
                viewMode === "madinah"
                  ? "bg-primary text-white shadow-sm"
                  : "text-stone-700 hover:text-primary"
              )}
            >
              <ScrollText className="w-3.5 h-3.5 shrink-0" />
              <span>Mushaf Madinah</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange("per_ayat")}
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-all whitespace-nowrap",
                viewMode === "per_ayat"
                  ? "bg-primary text-white shadow-sm"
                  : "text-stone-700 hover:text-primary"
              )}
            >
              <LayoutList className="w-3.5 h-3.5 shrink-0" />
              <span>Per Ayat</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleTajwid}
              className={cn(
                "h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold rounded-xl whitespace-nowrap",
                showTajwid
                  ? "bg-emerald-700 hover:bg-emerald-800 text-white hover:text-white border-emerald-700"
                  : "border-primary/20 text-primary"
              )}
              title={showTajwid ? "Nonaktifkan warna tajwid" : "Aktifkan warna tajwid"}
            >
              <Palette className="w-3.5 h-3.5 mr-1 shrink-0" />
              <span>Tajwid {showTajwid ? "On" : "Off"}</span>
            </Button>

            {onOpenReciterDialog && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onOpenReciterDialog}
                className="h-9 px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold border-primary/20 text-primary rounded-xl whitespace-nowrap shrink-0"
                title={`Pilih Qari (${activeReciterName})`}
              >
                <Mic2 className="w-3.5 h-3.5 mr-1 shrink-0 text-primary" />
                <span className="truncate max-w-[100px]">Pilih Qari</span>
                <ChevronDown className="w-3 h-3 ml-1 shrink-0 opacity-70" />
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Konten Mushaf */}
      <TooltipProvider delayDuration={0}>
        <Card className="border-2 border-primary/15 bg-white shadow-md overflow-hidden rounded-2xl">
          {/* Sub-Header Kontrol Audio & Terjemah */}
          <div className="py-2.5 px-3 sm:px-4 bg-primary/5 border-b border-primary/15 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <Badge className="bg-primary text-white hover:bg-primary text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border-none shrink-0">
                {viewMode === "madinah" ? "Mushaf Madinah 15 Baris" : "Mushaf Per Ayat"}
              </Badge>
              <span className="text-[11px] sm:text-xs font-black text-stone-900 truncate">
                Juz {juz} • Hal. {page} • {pageSurahRangeLabel || surahName}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <Button
                type="button"
                size="sm"
                disabled={loading || verses.length === 0}
                onClick={handleTogglePlayAll}
                className="h-8 px-2.5 sm:px-3.5 rounded-full font-black text-[11px] gap-1 shrink-0 whitespace-nowrap bg-primary hover:bg-primary/90 text-white"
              >
                {playingKey ? (
                  <Pause className="w-3 h-3 shrink-0" />
                ) : (
                  <Play className="w-3 h-3 shrink-0" />
                )}
                <span>{playingKey ? "Stop Audio" : "Putar Murottal"}</span>
              </Button>

              {viewMode === "per_ayat" && (
                <button
                  type="button"
                  onClick={() => setShowPerKata((v) => !v)}
                  className={cn(
                    "inline-flex items-center gap-1 px-2 sm:px-2.5 h-8 rounded-full text-[10px] sm:text-[11px] font-black border transition-colors touch-manipulation whitespace-nowrap shrink-0",
                    showPerKata
                      ? "bg-primary text-white border-primary"
                      : "bg-white text-primary border-primary/25 hover:bg-primary/5"
                  )}
                >
                  <Languages className="w-3 h-3 shrink-0" />
                  <span>Per Kata</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 px-2 sm:px-2.5 h-8 rounded-full text-[10px] sm:text-[11px] font-black border transition-colors touch-manipulation whitespace-nowrap shrink-0",
                  showTranslation
                    ? "bg-primary text-white border-primary"
                    : "bg-white text-primary border-primary/25 hover:bg-primary/5"
                )}
              >
                <BookOpen className="w-3 h-3 shrink-0" />
                <span>Terjemah</span>
              </button>
            </div>
          </div>

          <CardContent className="p-3.5 sm:p-5 space-y-4">
            {playingKey && (
              <div className="flex items-center justify-between bg-amber-50 border border-amber-300 rounded-xl px-3 py-1.5">
                <span className="text-[11px] font-black text-amber-900">
                  🔊 Sedang memutar murottal QS {playingKey}
                </span>
                <button
                  type="button"
                  onClick={handleTogglePlayAll}
                  className="text-[11px] font-black text-primary hover:underline"
                >
                  Hentikan
                </button>
              </div>
            )}

            {showTajwid && <TajwidLegendBar />}

            {loading || verses.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-xs font-bold">
                  Memuat ayat mushaf Halaman {page}...
                </span>
              </div>
            ) : viewMode === "madinah" ? (
              /* =====================================================================
                 MODE 1: MUSHAF MADINAH RASM UTSMANI (1 HALAMAN UTUH 15 BARIS)
                 ===================================================================== */
              <div className="space-y-5">
                <div className="relative mx-auto max-w-[740px] rounded-2xl bg-[#FFFDF7] border-[3px] border-[#C59B27]/70 shadow-lg p-2 sm:p-3.5">
                  {/* Bingkai Dalam Ornamen Mushaf Madinah */}
                  <div className="rounded-xl border border-[#800000]/25 bg-[#FFFDF7] px-3 py-3 sm:px-7 sm:py-5 space-y-3">
                    {/* Header Atas Mushaf: Nama Surat & Juz */}
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b-2 border-[#C59B27]/40 text-[11px] sm:text-xs font-black text-[#800000]">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#800000]/5 border border-[#800000]/20">
                        {pageSurahRangeLabel || surahName}
                      </span>
                      <span className="text-[10px] sm:text-[11px] font-bold text-stone-600">
                        Ketuk kata untuk arti • Ketuk nomor ayat untuk audio
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#800000]/5 border border-[#800000]/20 uppercase">
                        Juz {juz}
                      </span>
                    </div>

                    {/* 15 Baris Mushaf Madinah Rasm Uthmani */}
                    <div
                      className={cn(
                        "py-2 space-y-1.5 sm:space-y-2",
                        isCenteredSpecialPage && "py-6 space-y-3"
                      )}
                      dir="rtl"
                    >
                      {madinahItems.map((item) => {
                        if (item.type === "surah_header" && item.surahId) {
                          const ch = QURAN_CHAPTERS.find((c) => c.id === item.surahId);
                          return (
                            <div
                              key={item.key}
                              dir="ltr"
                              className="my-2.5 py-2 px-4 rounded-xl bg-gradient-to-r from-[#800000]/10 via-[#C59B27]/20 to-[#800000]/10 border-2 border-[#C59B27]/60 flex items-center justify-between"
                            >
                              <span className="text-[11px] font-black uppercase tracking-wider text-[#800000]">
                                {ch?.id}. {ch?.name_simple} ({ch?.verses_count} Ayat)
                              </span>
                              <span className="font-arabic text-xl sm:text-2xl font-bold text-[#800000]">
                                سُورَةُ {ch?.name_arabic}
                              </span>
                            </div>
                          );
                        }

                        if (item.type === "bismillah") {
                          return (
                            <div
                              key={item.key}
                              className="py-1.5 text-center font-arabic text-stone-900 select-none"
                              style={{ fontSize: `${Math.max(20, fontSize)}px`, lineHeight: 1.7 }}
                            >
                              بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                            </div>
                          );
                        }

                        const lineWords = item.words || [];
                        return (
                          <div
                            key={item.key}
                            className={cn(
                              "flex items-center w-full border-b border-[#C59B27]/15 pb-1 last:border-b-0",
                              isCenteredSpecialPage || lineWords.length <= 4
                                ? "justify-center gap-2 sm:gap-3"
                                : "justify-between gap-1 sm:gap-1.5"
                            )}
                          >
                            {lineWords.map((lw, idx) => {
                              const { word, verse, wordIdx, ayahNo } = lw;
                              const wid = `madinah-p${page}-${verse.verse_key}-${wordIdx}-${idx}`;
                              const isCurVerse = playingKey === verse.verse_key;
                              const isLoadingCurVerse = loadingAudioKey === verse.verse_key;
                              const isEndMarker = word.char_type_name === "end";

                              if (isEndMarker) {
                                return (
                                  <button
                                    key={wid}
                                    type="button"
                                    onClick={() => playVerseAudio(verse.verse_key, true)}
                                    title={`Putar murottal QS ${verse.verse_key}`}
                                    className={cn(
                                      "inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 text-xs sm:text-sm font-arabic font-bold shrink-0 mx-0.5 transition-all select-none",
                                      isCurVerse
                                        ? "bg-primary text-white border-primary shadow-sm scale-105"
                                        : "bg-[#FFF8E1] text-[#800000] border-[#C59B27]/80 hover:bg-[#800000] hover:text-white hover:border-[#800000]"
                                    )}
                                  >
                                    {isLoadingCurVerse ? (
                                      <Loader2 className="w-3 h-3 animate-spin" />
                                    ) : (
                                      <span>{toArabicIndicDigits(ayahNo)}</span>
                                    )}
                                  </button>
                                );
                              }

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
                                        setPinnedWord((cur) => (cur === wid ? null : wid));
                                        showWord(wid);
                                      }}
                                      style={{
                                        fontSize: `${fontSize}px`,
                                        lineHeight: 1.75,
                                      }}
                                      className={cn(
                                        "font-arabic text-stone-950 cursor-help rounded px-0.5 outline-none transition-colors select-none",
                                        isCurVerse
                                          ? "bg-amber-200/70 text-stone-950"
                                          : "hover:bg-[#D4AF37]/25",
                                        pinnedWord === wid && "bg-[#D4AF37]/35 ring-1 ring-primary/40"
                                      )}
                                    >
                                      {renderTajwidWord(word, showTajwid)}
                                    </span>
                                  </TooltipTrigger>
                                  <TooltipPortal>
                                    <TooltipContent className="bg-primary text-white border-none shadow-lg py-1.5 px-3 z-[100]">
                                      <p className="text-xs font-bold">
                                        {word.translation?.text || `QS ${verse.verse_key}`}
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
                    <div className="pt-2 border-t-2 border-[#C59B27]/40 flex items-center justify-center">
                      <span className="inline-flex items-center justify-center px-4 py-0.5 rounded-full bg-[#800000] text-white text-xs font-black tracking-widest shadow-sm">
                        {page}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Daftar Terjemahan Halaman di Bawah Mushaf Madinah */}
                {showTranslation && (
                  <div className="space-y-2.5 pt-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-black uppercase tracking-wider text-primary">
                        Terjemahan Halaman {page} ({verses.length} Ayat)
                      </span>
                    </div>
                    <div className="grid gap-2">
                      {verses.map((v) => {
                        const isCur = playingKey === v.verse_key;
                        const transText =
                          v.translations?.[0]?.text?.replace(/<[^>]*>?/gm, "") || "";
                        return (
                          <div
                            key={`trans-${v.verse_key}`}
                            onClick={() => playVerseAudio(v.verse_key, true)}
                            className={cn(
                              "rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer",
                              isCur
                                ? "bg-amber-50 border-amber-400"
                                : "bg-[#FAF7F5]/70 border-stone-200/80 hover:bg-stone-100/70"
                            )}
                          >
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <span className="text-[10px] font-black text-primary bg-white px-2 py-0.5 rounded-full border border-primary/15">
                                QS {v.verse_key}
                              </span>
                              <span className="text-[10px] font-bold text-muted-foreground">
                                {isCur ? "Sedang Diputar" : "Ketuk untuk putar ayat"}
                              </span>
                            </div>
                            <p className="text-xs leading-relaxed text-stone-700">
                              &ldquo;{transText}&rdquo;
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* =====================================================================
                 MODE 2: TAMPILAN PER AYAT & ARTI PER KATA (ALA HI TIKRAR)
                 ===================================================================== */
              <div className="space-y-3">
                {verses.map((v) => {
                  const isCur = v.verse_key === playingKey;
                  const isLoadingCur = v.verse_key === loadingAudioKey;
                  const ayahNo = v.verse_key.split(":")[1];
                  const transText =
                    v.translations?.[0]?.text?.replace(/<[^>]*>?/gm, "") || "";
                  return (
                    <div
                      key={v.verse_key}
                      className={cn(
                        "rounded-2xl border p-3.5 sm:p-4 transition-colors space-y-2.5",
                        isCur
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
                          title={
                            isCur
                              ? "Hentikan audio"
                              : `Putar murottal mulai ayat ${ayahNo}`
                          }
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
                        <span className="inline-flex items-center justify-center px-2 rounded-full border border-primary/20 text-[10px] font-bold mx-1 bg-white self-center">
                          ({ayahNo})
                        </span>
                      </div>

                      {showTranslation && transText && (
                        <p className="text-xs leading-relaxed text-stone-700 bg-white/80 rounded-xl px-3 py-2 border-l-4 border-primary/30">
                          &ldquo;{transText}&rdquo;
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Navigasi Halaman Bawah */}
            <div className="flex items-center justify-between pt-3 border-t border-stone-100">
              <Button
                variant="outline"
                size="sm"
                disabled={loading || page <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="rounded-xl text-xs font-bold border-primary/20 text-primary"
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
                  setPage((p) => Math.min(604, p + 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="rounded-xl text-xs font-bold border-primary/20 text-primary"
              >
                Halaman {Math.min(604, page + 1)} <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </TooltipProvider>
    </div>
  );
}
