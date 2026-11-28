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
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  char_type_name?: string;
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

function getSurahNameForPage(page: number): string {
  let surahId = 1;
  Object.entries(SURAH_START_PAGES).forEach(([id, start]) => {
    if (start <= page) surahId = Number(id);
  });
  return QURAN_CHAPTERS.find((c) => c.id === surahId)?.name_simple || "Al-Qur'an";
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
  const [showTajwid, setShowTajwid] = useState(true);
  const [showPerKata, setShowPerKata] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const { fontSize } = useFontSize();

  const { toast } = useToast();
  const [localReciterId, setLocalReciterId] = useState<number | null>(null);
  const selectedReciterId = externalReciterId ?? localReciterId ?? 7;

  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);
  const [isAutoplayEnabled, setIsAutoplayEnabled] = useState(true);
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
    const savedReciter = localStorage.getItem("aqli_reciter_id");
    if (savedReciter) setLocalReciterId(parseInt(savedReciter));
  }, []);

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
          `https://api.quran.com/api/v4/verses/by_page/${p}?language=id&words=true&word_fields=text_uthmani,text_uthmani_tajweed&word_translation_language=id&translations=33&fields=text_uthmani,text_uthmani_tajweed`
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
    setIsAutoplayEnabled(continueChain);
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
  const activeReciterName = useMemo(
    () => RECITERS.find((r) => r.id === selectedReciterId)?.name || "Pilih Qari",
    [selectedReciterId]
  );

  return (
    <div className="flex flex-col gap-4">
      {/* Bar Navigasi Juz, Halaman & Aksi Cepat — Selaras dengan Hi Tikrar */}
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

        <div className="flex items-center justify-between sm:justify-end gap-1 sm:gap-1.5 w-full lg:w-auto flex-nowrap">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleTajwid}
            className={cn(
              "h-9 flex-1 sm:flex-initial px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold rounded-xl whitespace-nowrap",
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
              className="h-9 flex-1 sm:flex-initial px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold border-primary/20 text-primary rounded-xl whitespace-nowrap shrink-0"
              title={`Pilih Qari (${activeReciterName})`}
            >
              <Mic2 className="w-3.5 h-3.5 mr-1 shrink-0 text-primary" />
              <span className="truncate max-w-[110px]">Pilih Qari</span>
              <ChevronDown className="w-3 h-3 ml-1 shrink-0 opacity-70" />
            </Button>
          )}
        </div>
      </div>

      {/* Kartu Mushaf Tilawah — Identik dengan TilawahMushafCard di Hi Tikrar */}
      <TooltipProvider delayDuration={0}>
        <Card className="border-2 border-primary/15 bg-white shadow-md overflow-hidden rounded-2xl">
          <div className="py-2.5 px-3 sm:px-4 bg-primary/5 border-b border-primary/15 flex items-center justify-between gap-2 flex-nowrap">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              <Badge className="bg-primary text-white hover:bg-primary text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border-none shrink-0">
                Mushaf Tilawah
              </Badge>
              <span className="text-[11px] sm:text-xs font-black text-stone-900 truncate">
                Juz {juz} • Hal. {page} • {surahName}
              </span>
            </div>
            <span className="text-[10px] font-bold text-muted-foreground hidden sm:inline shrink-0">
              {verses.length} Ayat
            </span>
          </div>

          <CardContent className="p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-col gap-2 pb-3 border-b border-stone-100">
              <div className="flex items-center justify-between gap-1.5 flex-nowrap">
                <Button
                  type="button"
                  size="sm"
                  disabled={loading || verses.length === 0}
                  onClick={handleTogglePlayAll}
                  className={cn(
                    "h-8 px-2.5 sm:px-3.5 rounded-full font-black text-[11px] gap-1 shrink-0 whitespace-nowrap",
                    playingKey
                      ? "bg-primary hover:bg-primary/90 text-white"
                      : "bg-primary/90 hover:bg-primary text-white"
                  )}
                >
                  {playingKey ? (
                    <Pause className="w-3 h-3 shrink-0" />
                  ) : (
                    <Play className="w-3 h-3 shrink-0" />
                  )}
                  <span>{playingKey ? "Stop Audio" : "Putar Murottal"}</span>
                </Button>

                <div className="flex items-center gap-1 flex-nowrap shrink-0">
                  <button
                    type="button"
                    onClick={toggleTajwid}
                    className={cn(
                      "inline-flex items-center gap-1 px-2 sm:px-2.5 h-8 rounded-full text-[10px] sm:text-[11px] font-black border transition-colors touch-manipulation whitespace-nowrap shrink-0",
                      showTajwid
                        ? "bg-emerald-700 text-white border-emerald-700"
                        : "bg-white text-primary border-primary/25 hover:bg-primary/5"
                    )}
                  >
                    <Palette className="w-3 h-3 shrink-0" />
                    <span>Tajwid</span>
                  </button>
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

              {playingKey && (
                <div className="flex items-center">
                  <Badge
                    variant="outline"
                    className="border-amber-300 bg-amber-50 text-amber-900 text-[10px] font-black"
                  >
                    Memutar QS {playingKey}
                  </Badge>
                </div>
              )}
            </div>

            {showTajwid && <TajwidLegendBar />}

            {loading || verses.length === 0 ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-xs font-bold">
                  Memuat ayat mushaf Halaman {page}...
                </span>
              </div>
            ) : (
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
