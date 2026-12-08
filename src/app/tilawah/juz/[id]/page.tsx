"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useRef, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  ChevronDown,
  Play,
  Pause,
  Loader2,
  BookOpen,
  Palette,
  Languages,
  Mic2,
  Check,
  Search,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { QURAN_CHAPTERS } from "@/lib/quran-data";
import { JUZ_PAGE_MAPPING } from "@/lib/quran-mapping";
import {
  DEFAULT_RECITER_ID,
  RECITERS,
  getStoredReciterId,
  matchesReciterSearch,
  playAyahAudio,
  prefetchMp3QuranSurahTimings,
  setStoredReciterId,
} from "@/lib/quran-reciters";
import { ReciterMetaBadges } from "@/components/common/reciter-meta-badges";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  TooltipPortal,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useFontSize } from "@/contexts/font-size-context";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { renderTajwidWord, TajwidLegendBar } from "@/lib/tajwid-warna";
import {
  MushafNavigation,
  type JuzSurahChip,
} from "@/components/tilawah/mushaf-navigation";

interface Word {
  id: number;
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  char_type_name?: string;
  translation?: {
    text: string;
  };
}

interface Verse {
  id: number;
  verse_number: number;
  verse_key: string;
  text_uthmani?: string;
  text_uthmani_tajweed?: string;
  words: Word[];
  translations: { text: string }[];
}

export default function TilawahJuzDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const juzId = Number(id) || 1;
  const juzStartPage = JUZ_PAGE_MAPPING[juzId]?.startPage || 1;
  const { toast } = useToast();

  const [verses, setVerses] = useState<Verse[]>([]);
  const [loading, setLoading] = useState(true);
  const [visibleLimit, setVisibleLimit] = useState(30);
  const { fontSize } = useFontSize();

  const [showTajwid, setShowTajwid] = useState(true);
  const [showPerKata, setShowPerKata] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);

  const [openWord, setOpenWord] = useState<string | null>(null);
  const [pinnedWord, setPinnedWord] = useState<string | null>(null);
  const hideWordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [highlightedVerseKey, setHighlightedVerseKey] = useState<string | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);
  const [selectedReciterId, setSelectedReciterId] = useState<number>(DEFAULT_RECITER_ID);
  const [showReciterDialog, setShowReciterDialog] = useState(false);
  const [searchReciter, setSearchReciter] = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const verseRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const triggerHighlight = (verseKey: string) => {
    setHighlightedVerseKey(verseKey);
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedVerseKey((cur) => (cur === verseKey ? null : cur));
    }, 5000);
  };

  useEffect(() => {
    setSelectedReciterId(getStoredReciterId());
    const savedTajwid = localStorage.getItem("aqli_tilawah_tajwid");
    if (savedTajwid !== null) setShowTajwid(savedTajwid === "true");
  }, []);

  const toggleTajwid = () => {
    setShowTajwid((prev) => {
      const next = !prev;
      localStorage.setItem("aqli_tilawah_tajwid", String(next));
      return next;
    });
  };

  useEffect(() => {
    async function fetchData() {
      if (!id) return;
      setVisibleLimit(30);
      try {
        setLoading(true);
        const res = await fetch(
          `https://api.quran.com/api/v4/verses/by_juz/${id}?language=id&words=true&word_fields=text_uthmani,text_uthmani_tajweed&word_translation_language=id&translations=33&fields=text_uthmani,text_uthmani_tajweed&per_page=1000`
        );
        const data = await res.json();
        if (data && data.verses) {
          setVerses(data.verses);

          const searchParams = new URLSearchParams(window.location.search);
          const verseToScroll = searchParams.get("verse");
          if (verseToScroll) {
            const vIndex = data.verses.findIndex((v: Verse) =>
              verseToScroll.includes(":")
                ? v.verse_key === verseToScroll
                : v.verse_number.toString() === verseToScroll
            );
            if (vIndex !== -1) {
              if (vIndex >= 30) {
                setVisibleLimit(vIndex + 15);
              }
              const matchedVerse = data.verses[vIndex];
              triggerHighlight(matchedVerse.verse_key);
              setTimeout(() => {
                const el = verseRefs.current[matchedVerse.verse_key];
                if (el) {
                  el.scrollIntoView({ behavior: "smooth", block: "center" });
                }
              }, 350);
            }
          }
        }
      } catch (err) {
        console.error("Quran API Fetch Error:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();

    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [id]);

  useEffect(() => {
    return () => {
      if (hideWordTimerRef.current) clearTimeout(hideWordTimerRef.current);
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const juzSurahChips = useMemo<JuzSurahChip[]>(() => {
    const map = new Map<number, JuzSurahChip>();
    for (const v of verses) {
      const [sStr] = v.verse_key.split(":");
      const sId = Number(sStr);
      if (!sId) continue;
      const existing = map.get(sId);
      if (!existing) {
        const ch = QURAN_CHAPTERS.find((c) => c.id === sId);
        map.set(sId, {
          surahId: sId,
          name: ch?.name_simple || `Surat ${sId}`,
          firstAyah: v.verse_number,
          lastAyah: v.verse_number,
        });
      } else {
        existing.lastAyah = v.verse_number;
      }
    }
    return Array.from(map.values());
  }, [verses]);

  const handleSelectSurahAyah = (targetSurahId: number, ayahNum: number) => {
    const verseKey = `${targetSurahId}:${ayahNum}`;
    const vIndex = verses.findIndex((v) => v.verse_key === verseKey);
    if (vIndex !== -1) {
      if (vIndex >= visibleLimit) {
        setVisibleLimit(vIndex + 15);
      }
      triggerHighlight(verseKey);
      setTimeout(() => {
        const el = verseRefs.current[verseKey];
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }, 120);
      return;
    }
    router.push(`/tilawah/${targetSurahId}?verse=${ayahNum}`);
  };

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

  const selectReciter = (reciterId: number) => {
    setSelectedReciterId(reciterId);
    setStoredReciterId(reciterId);
    setShowReciterDialog(false);
  };

  useEffect(() => {
    if (!verses || verses.length === 0) return;
    const surahs = Array.from(new Set(verses.map((v) => Number(v.verse_key.split(":")[0]) || 1)));
    surahs.slice(0, 4).forEach((sId) => prefetchMp3QuranSurahTimings(selectedReciterId, sId));
  }, [verses, selectedReciterId]);

  const toggleAudio = (verseKey: string) => {
    if (playingKey === verseKey) {
      if (audioRef.current) {
        const cancelFn = (audioRef.current as any).__aqliCancel as (() => void) | undefined;
        if (cancelFn) cancelFn();
        audioRef.current.pause();
      }
      setPlayingKey(null);
      setLoadingAudioKey(null);
      return;
    }

    if (!audioRef.current) {
      audioRef.current = new Audio();
    }

    setLoadingAudioKey(verseKey);

    playAyahAudio({
      reciterId: selectedReciterId,
      verseKey,
      audioElement: audioRef.current,
      onPlay: () => {
        setPlayingKey(verseKey);
        setLoadingAudioKey(null);
      },
      onEnded: () => {
        setPlayingKey(null);
        setLoadingAudioKey(null);
        const currentIndex = verses.findIndex((v) => v.verse_key === verseKey);
        if (currentIndex !== -1 && currentIndex < verses.length - 1) {
          setTimeout(() => toggleAudio(verses[currentIndex + 1].verse_key), 200);
        }
      },
      onError: () => {
        setLoadingAudioKey(null);
        setPlayingKey(null);
        toast({
          variant: "destructive",
          title: "Gagal Memutar Audio",
          description: "Periksa koneksi internet atau pilih Qari lain.",
        });
      },
    });
  };

  const filteredReciters = useMemo(
    () => RECITERS.filter((r) => matchesReciterSearch(r, searchReciter)),
    [searchReciter]
  );

  const activeReciter = useMemo(
    () => RECITERS.find((r) => r.id === selectedReciterId) || RECITERS[0],
    [selectedReciterId]
  );

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto pb-32">
      {/* Header — Selaras dengan Halaman Hi Tikrar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mt-4 px-1">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-primary">
            <Button
              asChild
              variant="ghost"
              size="icon"
              className="h-7 w-7 -ml-1.5 rounded-full text-primary"
            >
              <Link href="/tilawah?tab=juz">
                <ChevronLeft className="w-5 h-5" />
              </Link>
            </Button>
            <BookOpen className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Hi Tilawah • Tadabbur Juz
            </span>
          </div>
          <h1 className="text-3xl font-bold font-headline tracking-tight">
            Juz {id}
          </h1>
          <p className="text-muted-foreground text-sm">
            Baca, simak murottal qari, dan tadabburi ayat-ayat suci Al-Qur&apos;an pada Juz {id}.
          </p>
        </div>

        <Dialog open={showReciterDialog} onOpenChange={setShowReciterDialog}>
          <DialogTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3 text-xs font-bold border-primary/20 text-primary rounded-xl whitespace-nowrap shrink-0 self-start sm:self-end"
            >
              <Mic2 className="w-3.5 h-3.5 mr-1.5 shrink-0 text-primary" />
              <span className="truncate max-w-[165px] sm:max-w-[270px]">
                {activeReciter ? `${activeReciter.name} • [${activeReciter.shortTag}]` : "Pilih Qari"}
              </span>
              <ChevronDown className="w-3.5 h-3.5 ml-1.5 shrink-0 opacity-70" />
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[80vh] overflow-hidden flex flex-col rounded-2xl border shadow-xl">
            <DialogHeader>
              <DialogTitle className="font-bold text-lg text-primary">
                Pilih Qari Murottal
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground space-y-1">
                <span className="block">Pilih Qari tilawah Juz {id}. Semua Qari dilengkapi tanda kedudukan/asal Imam, jalur qira&apos;ah, dan keterangan Adā&apos;*.</span>
                <span className="block text-[11px] italic text-stone-500">*Adā&apos;: cara, gaya, &amp; tempo pembawaan bacaan Al-Qur&apos;an (Tahqiq, Tadwir, Hadr, Muallim, Mujawwad).</span>
              </DialogDescription>
            </DialogHeader>
            <div className="py-2 flex flex-col gap-3 overflow-hidden">
              <div className="relative group">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Cari Syaikh, Nabawi, Haram, Saudi, Syathibiyyah, Mesir..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-muted/50 border border-border/60 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
                  value={searchReciter}
                  onChange={(e) => setSearchReciter(e.target.value)}
                />
              </div>
              <div className="flex-1 overflow-y-auto pr-1 space-y-1.5 max-h-[50vh]">
                {filteredReciters.map((r) => {
                  const isSelected = selectedReciterId === r.id;
                  return (
                    <Button
                      key={r.id}
                      variant={isSelected ? "default" : "outline"}
                      onClick={() => selectReciter(r.id)}
                      className={cn(
                        "w-full justify-between font-bold h-auto py-3 px-3.5 rounded-xl transition-all text-left whitespace-normal",
                        isSelected
                          ? "bg-primary hover:bg-primary/90 text-white"
                          : "border-primary/15 hover:bg-primary/5 text-stone-800"
                      )}
                    >
                      <div className="flex flex-col items-start leading-tight min-w-0">
                        <span className="text-sm font-bold break-words">{r.name}</span>
                        <ReciterMetaBadges reciter={r} isSelected={isSelected} />
                      </div>
                      {isSelected && <Check className="h-4 w-4 shrink-0 ml-2" />}
                    </Button>
                  );
                })}
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Navigasi Cepat: Juz, Halaman (1-604), Surat & Ayat */}
      <div className="bg-white p-2.5 sm:p-3 rounded-2xl border shadow-sm sm:sticky sm:top-20 z-20 backdrop-blur-md border-primary/10">
        <MushafNavigation
          contextMode="juz"
          juz={juzId}
          page={juzStartPage}
          juzSurahChips={juzSurahChips}
          loading={loading}
          verses={verses}
          highlightedVerseKey={highlightedVerseKey}
          onSelectJuz={(j) => {
            if (j === juzId) {
              window.scrollTo({ top: 0, behavior: "smooth" });
            } else {
              router.push(`/tilawah/juz/${j}`);
            }
          }}
          onSelectPage={(p) => router.push(`/tilawah?tab=mushaf&page=${p}`)}
          onSelectSurahAyah={handleSelectSurahAyah}
        />
      </div>

      {/* Mushaf Card — Selaras dengan TilawahMushafCard di Hi Tikrar */}
      <TooltipProvider delayDuration={0}>
        <Card className="border-2 border-primary/15 bg-white shadow-md overflow-hidden rounded-2xl">
          <div className="py-2.5 px-3 sm:px-4 bg-primary/5 border-b border-primary/15 flex items-center justify-between gap-2 flex-nowrap">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              <Badge className="bg-primary text-white hover:bg-primary text-[10px] font-black uppercase tracking-wider px-2 py-0.5 border-none shrink-0">
                Juz {id}
              </Badge>
              <span className="text-[11px] sm:text-xs font-black text-stone-900 truncate">
                {verses.length} Ayat dalam Juz {id}
              </span>
            </div>
          </div>

          <CardContent className="p-3.5 sm:p-5 space-y-4">
            <div className="flex flex-col gap-2 pb-3 border-b border-stone-100">
              <div className="flex items-center justify-between gap-1.5 flex-nowrap">
                <Button
                  type="button"
                  size="sm"
                  disabled={loading || verses.length === 0}
                  onClick={() => {
                    if (playingKey) {
                      audioRef.current?.pause();
                      setPlayingKey(null);
                    } else if (verses.length > 0) {
                      toggleAudio(verses[0].verse_key);
                    }
                  }}
                  className="h-8 px-2.5 sm:px-3.5 rounded-full font-black text-[11px] gap-1 shrink-0 whitespace-nowrap bg-primary hover:bg-primary/90 text-white"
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
            </div>

            {showTajwid && <TajwidLegendBar />}

            {loading ? (
              <div className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-xs font-bold">
                  Memuat ayat Juz {id}...
                </span>
              </div>
            ) : (
              <div className="space-y-3">
                {verses.slice(0, visibleLimit).map((v, index) => {
                  const prevVerse = index > 0 ? verses[index - 1] : null;
                  const surahId = parseInt(v.verse_key.split(":")[0]);
                  const prevSurahId = prevVerse
                    ? parseInt(prevVerse.verse_key.split(":")[0])
                    : null;
                  const isNewSurah = surahId !== prevSurahId;
                  const surahInfo = isNewSurah
                    ? QURAN_CHAPTERS.find((c) => c.id === surahId)
                    : null;

                  const isCur = v.verse_key === playingKey;
                  const isHighlighted = v.verse_key === highlightedVerseKey;
                  const isLoadingCur = v.verse_key === loadingAudioKey;
                  const ayahNo = v.verse_number;
                  const transText =
                    v.translations?.[0]?.text?.replace(/<[^>]*>?/gm, "") || "";

                  return (
                    <div
                      key={v.id}
                      ref={(el) => {
                        verseRefs.current[v.verse_key] = el;
                      }}
                      className="space-y-3"
                    >
                      {isNewSurah && surahInfo && (
                        <div className="bg-primary/5 py-3.5 px-4 rounded-xl border border-primary/15 flex items-center justify-between">
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                              Surat
                            </p>
                            <h2 className="text-base font-bold font-headline text-stone-900">
                              {surahInfo.id}. {surahInfo.name_simple}
                            </h2>
                            <p className="text-[11px] text-muted-foreground">
                              {surahInfo.translated_name} •{" "}
                              {surahInfo.verses_count} Ayat
                            </p>
                          </div>
                          <p className="text-2xl font-arabic text-primary">
                            {surahInfo.name_arabic}
                          </p>
                        </div>
                      )}

                      <div
                        className={cn(
                          "rounded-2xl border p-3.5 sm:p-4 transition-colors space-y-2.5",
                          isCur || isHighlighted
                            ? "bg-amber-50/90 border-amber-400 ring-2 ring-amber-300/70 shadow-sm"
                            : "bg-[#FAF7F5]/60 border-stone-200/80"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            href={`/tilawah/${surahId}/${v.verse_number}`}
                            className="text-[11px] font-black text-primary bg-white px-2.5 py-0.5 rounded-full border border-primary/15 hover:bg-primary hover:text-white transition-colors"
                          >
                            QS {v.verse_key}
                          </Link>
                          <button
                            type="button"
                            onClick={() => toggleAudio(v.verse_key)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-primary hover:text-primary/80 px-2 py-0.5 rounded-lg hover:bg-primary/10 transition-colors"
                          >
                            {isLoadingCur ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : isCur ? (
                              <Pause className="w-3 h-3" />
                            ) : (
                              <Play className="w-3 h-3" />
                            )}
                            <span>
                              {isCur ? "Berhenti" : `Putar Ayat ${ayahNo}`}
                            </span>
                          </button>
                        </div>

                        <div
                          className="flex flex-wrap justify-start items-start gap-x-1.5 gap-y-2"
                          dir="rtl"
                        >
                          {v.words?.map((w, idx) => {
                            const wid = `juz-${v.verse_key}-${idx}`;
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
                                        pinnedWord === wid &&
                                          "ring-2 ring-primary/40"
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
                          <button
                            type="button"
                            onClick={() => toggleAudio(v.verse_key)}
                            title={`Putar Ayat ${ayahNo}`}
                            className={cn(
                              "inline-flex items-center justify-center px-2 rounded-full border text-[10px] font-bold mx-1 self-center transition-colors",
                              isCur
                                ? "bg-primary text-white border-primary"
                                : "bg-white border-primary/20 hover:bg-primary/10"
                            )}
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
                    </div>
                  );
                })}
              </div>
            )}

            {verses.length > visibleLimit && (
              <div className="pt-4 flex justify-center">
                <Button
                  variant="outline"
                  className="rounded-xl px-6 border-primary/20 text-primary font-bold text-xs"
                  onClick={() => setVisibleLimit((prev) => prev + 30)}
                >
                  Tampilkan 30 Ayat Berikutnya
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </TooltipProvider>

      {parseInt(id) < 30 && (
        <Link href={`/tilawah/juz/${parseInt(id) + 1}`}>
          <Card className="bg-white border-2 border-dashed border-primary/20 hover:border-primary/40 hover:bg-primary/5 transition-all cursor-pointer group rounded-2xl overflow-hidden shadow-sm">
            <CardContent className="p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Lanjutkan Bacaan
                </p>
                <h3 className="text-xl font-bold font-headline text-primary">
                  Juz {parseInt(id) + 1}
                </h3>
              </div>
              <Button className="bg-primary hover:bg-primary/90 text-white font-bold rounded-xl px-5 h-10 text-xs">
                Baca Juz {parseInt(id) + 1} <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
            </CardContent>
          </Card>
        </Link>
      )}
    </div>
  );
}
