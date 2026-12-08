'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  Layers,
  Loader2,
  Mic2,
  Minus,
  Palette,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUser } from '@/db';
import { authFetch } from '@/db/client';
import { useToast } from '@/hooks/use-toast';
import { useFontSize } from '@/contexts/font-size-context';
import { QURAN_CHAPTERS } from '@/lib/quran-data';
import { SURAH_START_PAGES } from '@/lib/quran-mapping';
import { renderTajwidWord, TajwidLegendBar } from '@/lib/tajwid-warna';
import {
  BLOCK_LETTERS,
  getJuzForPage,
  getJuzPageRange,
  toDateKeyWIB,
} from '@/lib/tikrar-schedule-generator';
import { MEMORIZED_STEP_COUNT } from '@/lib/tikrar-steps';
import {
  formatVerseRange,
  splitPageInto4Blocks,
  SYAAMIL_BLOCK_THEME,
} from '@/lib/tikrar-blocks';
import type { TikrarSummary } from '@/lib/tikrar-server';
import {
  isTikrarSoundEnabled,
  playTikrarCount,
  playTikrarDone,
  playTikrarTap,
  playTikrarUndo,
  setTikrarSoundEnabled,
} from '@/lib/tikrar-sound';
import {
  DEFAULT_RECITER_ID,
  RECITERS,
  getStoredReciterId,
  matchesReciterSearch,
  playAyahAudio,
  prefetchMp3QuranSurahTimings,
  setStoredReciterId,
} from '@/lib/quran-reciters';
import { ReciterMetaBadges } from '@/components/common/reciter-meta-badges';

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
  words: Word[];
  translations?: { text: string }[];
}

interface MurajaahRecord {
  pageNumber: number;
  targetReps: number;
  currentCount: number;
  cycleCount: number;
  totalReps: number;
  blockCounts: Record<string, number>;
  lastCycleDate: string | null;
}

export interface TikrarMurajaahProps {
  summary: TikrarSummary | null;
  initialPage?: number | null;
  salutation?: string;
  onSwitchToZiyadah?: (page: number, juz: number) => void;
  onOpenScheduleTab?: () => void;
}

const TARGET_PRESETS = [3, 5, 10, 20] as const;
const LOCAL_STORAGE_KEY = 'aqli_tikrar_murajaah_v1';
const murajaahVerseCache = new Map<number, Verse[]>();

function getSurahNameForPage(page: number): string {
  let surahId = 1;
  Object.entries(SURAH_START_PAGES).forEach(([id, start]) => {
    if (start <= page) surahId = Number(id);
  });
  return QURAN_CHAPTERS.find((c) => c.id === surahId)?.name_simple || "Al-Qur'an";
}

function createEmptyRecord(page: number, defaultTarget = 5): MurajaahRecord {
  return {
    pageNumber: page,
    targetReps: defaultTarget,
    currentCount: 0,
    cycleCount: 0,
    totalReps: 0,
    blockCounts: { '1': 0, '2': 0, '3': 0, '4': 0 },
    lastCycleDate: null,
  };
}

function computeDaySeed(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3) return 1;
  return parts[0] * 372 + parts[1] * 31 + parts[2];
}

export function TikrarMurajaah({
  summary,
  initialPage = null,
  salutation = 'Ukhti',
  onSwitchToZiyadah,
  onOpenScheduleTab,
}: TikrarMurajaahProps) {
  const { user } = useUser();
  const { toast } = useToast();
  const { fontSize } = useFontSize();
  const todayKey = useMemo(() => summary?.todayKey || toDateKeyWIB(), [summary?.todayKey]);

  // Inventaris seluruh halaman yang sudah dihafal (Lulus Ujian 60 Soal, Lulus Tasmi', Hafalan Lama, atau Ziyadah 40x Tuntas)
  const memorizedPages = useMemo(() => {
    const set = new Set<number>();
    (summary?.quizPassedPages || []).forEach((p) => set.add(Number(p)));
    (summary?.tasmiPassedPages || []).forEach((p) => set.add(Number(p)));
    (summary?.priorMemorizedPages || []).forEach((p) => set.add(Number(p)));
    if (summary?.stepsByPage) {
      Object.entries(summary.stepsByPage).forEach(([pStr, steps]) => {
        if (Number(steps) >= MEMORIZED_STEP_COUNT) {
          set.add(Number(pStr));
        }
      });
    }
    return Array.from(set)
      .filter((p) => p >= 1 && p <= 604)
      .sort((a, b) => a - b);
  }, [summary]);

  const memorizedSet = useMemo(() => new Set<number>(memorizedPages), [memorizedPages]);

  // Pembagian Wird Murajaah:
  // 1. Qaribah (Hafalan Baru): maksimal 5 halaman terakhir di inventaris (atau sekitar halaman target aktif)
  // 2. Ba'idah (Rotasi Lama): 3 halaman/hari berputar otomatis berdasarkan tanggal hari ini
  const { qaribahPages, baidahPages } = useMemo(() => {
    if (memorizedPages.length === 0) {
      return { qaribahPages: [] as number[], baidahPages: [] as number[] };
    }
    const targetJuz = summary?.target?.juz;
    const sortedForQaribah = [...memorizedPages].sort((a, b) => {
      const aInTarget = targetJuz && getJuzForPage(a) === targetJuz ? 1 : 0;
      const bInTarget = targetJuz && getJuzForPage(b) === targetJuz ? 1 : 0;
      if (aInTarget !== bInTarget) return bInTarget - aInTarget;
      return b - a;
    });
    const qaribah = sortedForQaribah.slice(0, Math.min(5, sortedForQaribah.length)).sort((a, b) => a - b);
    const qaribahSet = new Set(qaribah);
    const older = memorizedPages.filter((p) => !qaribahSet.has(p));

    if (older.length === 0) {
      return { qaribahPages: qaribah, baidahPages: [] as number[] };
    }
    const quota = Math.min(3, older.length);
    const seed = computeDaySeed(todayKey);
    const startIdx = (seed * quota) % older.length;
    const baidah: number[] = [];
    for (let i = 0; i < quota; i++) {
      baidah.push(older[(startIdx + i) % older.length]);
    }
    return { qaribahPages: qaribah, baidahPages: baidah.sort((a, b) => a - b) };
  }, [memorizedPages, summary?.target?.juz, todayKey]);

  const defaultStartPage = useMemo(() => {
    if (initialPage && initialPage >= 1 && initialPage <= 604) return initialPage;
    if (qaribahPages.length > 0) return qaribahPages[0];
    if (memorizedPages.length > 0) return memorizedPages[0];
    if (summary?.target?.unlockedPage) return summary.target.unlockedPage;
    return 582;
  }, [initialPage, qaribahPages, memorizedPages, summary?.target?.unlockedPage]);

  const [page, setPage] = useState<number>(defaultStartPage);
  const [juz, setJuz] = useState<number>(() => getJuzForPage(defaultStartPage));
  const [filterMode, setFilterMode] = useState<'wird' | 'all_hafalan' | 'free'>(() =>
    memorizedPages.length > 0 ? 'wird' : 'free'
  );
  const [counterGranularity, setCounterGranularity] = useState<'page' | 'blocks'>('page');

  // Mushaf & Audio states
  const [verses, setVerses] = useState<Verse[]>(() => murajaahVerseCache.get(defaultStartPage) || []);
  const [loadingVerses, setLoadingVerses] = useState<boolean>(() => !murajaahVerseCache.has(defaultStartPage));
  const [showTajwid, setShowTajwid] = useState<boolean>(true);
  const [showTranslation, setShowTranslation] = useState<boolean>(false);
  const [bilGhaibMode, setBilGhaibMode] = useState<boolean>(false);
  const [peekedVerses, setPeekedVerses] = useState<Record<string, boolean>>({});
  const [soundOn, setSoundOn] = useState<boolean>(true);

  const [selectedReciterId, setSelectedReciterId] = useState<number>(DEFAULT_RECITER_ID);
  const [showReciterDialog, setShowReciterDialog] = useState<boolean>(false);
  const [reciterSearch, setReciterSearch] = useState<string>('');
  const [playingVerseKey, setPlayingVerseKey] = useState<string | null>(null);
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoChainRef = useRef<boolean>(true);
  const versesRef = useRef<Verse[]>([]);
  versesRef.current = verses;

  // Records map per page
  const [records, setRecords] = useState<Record<number, MurajaahRecord>>({});
  const syncTimersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  // Sync initialPage when jumped from Ziyadah
  useEffect(() => {
    if (initialPage && initialPage >= 1 && initialPage <= 604) {
      setPage(initialPage);
      setJuz(getJuzForPage(initialPage));
    }
  }, [initialPage]);

  // Switch filterMode automatically once summary finishes loading memorized pages
  const hasAutoSwitchedFilterRef = useRef(false);
  useEffect(() => {
    if (!hasAutoSwitchedFilterRef.current && memorizedPages.length > 0) {
      hasAutoSwitchedFilterRef.current = true;
      setFilterMode('wird');
      if (!initialPage && !memorizedSet.has(page)) {
        const nextP = qaribahPages[0] || memorizedPages[0];
        setPage(nextP);
        setJuz(getJuzForPage(nextP));
      }
    }
  }, [memorizedPages, memorizedSet, initialPage, page, qaribahPages]);

  // Load preferences & localStorage records
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setSoundOn(isTikrarSoundEnabled());
    setSelectedReciterId(getStoredReciterId());
    try {
      const savedTajwid = localStorage.getItem('aqli_tikrar_tajwid');
      if (savedTajwid === '0' || savedTajwid === 'false') setShowTajwid(false);
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setRecords(parsed);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Load from DB if logged in
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await authFetch('/api/tikrar/murajaah', { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        if (!cancelled && json?.data?.items) {
          setRecords((prev) => {
            const merged = { ...prev, ...json.data.items };
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
            } catch {}
            return merged;
          });
        }
      } catch (e) {
        console.warn('Gagal memuat progres Murajaah:', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Cleanup audio & timers
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      Object.values(syncTimersRef.current).forEach(clearTimeout);
    };
  }, []);

  // Fetch verses for active page
  useEffect(() => {
    setPeekedVerses({});
    if (audioRef.current) {
      const cancelFn = (audioRef.current as any).__aqliCancel as (() => void) | undefined;
      if (cancelFn) cancelFn();
      audioRef.current.pause();
    }
    setPlayingVerseKey(null);
    setLoadingAudioKey(null);

    const cached = murajaahVerseCache.get(page);
    if (cached) {
      setVerses(cached);
      setLoadingVerses(false);
      return;
    }

    let active = true;
    setLoadingVerses(true);
    (async () => {
      try {
        const res = await fetch(
          `https://api.quran.com/api/v4/verses/by_page/${page}?language=id&fields=text_uthmani,text_uthmani_tajweed&words=true&word_fields=text_uthmani,text_uthmani_tajweed&word_translation_language=id&translations=33`
        );
        if (!res.ok) throw new Error('Gagal memuat ayat');
        const data = await res.json();
        if (active && Array.isArray(data?.verses)) {
          murajaahVerseCache.set(page, data.verses);
          setVerses(data.verses);
          const surahs = Array.from(
            new Set<number>(data.verses.map((v: Verse) => Number(v.verse_key.split(':')[0]) || 1))
          );
          surahs.forEach((sId) => prefetchMp3QuranSurahTimings(selectedReciterId, sId));
        }
      } catch (err) {
        console.error('Gagal memuat ayat Murajaah:', err);
      } finally {
        if (active) setLoadingVerses(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [page, selectedReciterId]);

  const navigateToPage = useCallback((nextP: number) => {
    const clamped = Math.max(1, Math.min(604, Math.floor(nextP)));
    setPage(clamped);
    setJuz(getJuzForPage(clamped));
  }, []);

  const currentRecord: MurajaahRecord = useMemo(
    () => records[page] || createEmptyRecord(page, 5),
    [records, page]
  );

  const persistRecord = useCallback(
    (nextRec: MurajaahRecord, markCycleToday = false) => {
      setRecords((prev) => {
        const updated = { ...prev, [nextRec.pageNumber]: nextRec };
        try {
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
        } catch {}
        return updated;
      });

      if (!user?.id) return;
      const pNum = nextRec.pageNumber;
      if (syncTimersRef.current[pNum]) clearTimeout(syncTimersRef.current[pNum]);
      syncTimersRef.current[pNum] = setTimeout(async () => {
        try {
          await authFetch('/api/tikrar/murajaah', {
            method: 'POST',
            body: JSON.stringify({
              page_number: nextRec.pageNumber,
              target_reps: nextRec.targetReps,
              current_count: nextRec.currentCount,
              cycle_count: nextRec.cycleCount,
              total_reps: nextRec.totalReps,
              block_counts: nextRec.blockCounts,
              mark_cycle_today: markCycleToday,
            }),
          });
        } catch (e) {
          console.warn('Gagal menyimpan counter Murajaah ke server:', e);
        }
      }, 280);
    },
    [user?.id]
  );

  const handleTargetChange = (newTarget: number) => {
    const next: MurajaahRecord = {
      ...currentRecord,
      targetReps: newTarget,
      currentCount: Math.min(currentRecord.currentCount, newTarget),
    };
    persistRecord(next, false);
  };

  const handleIncrementPage = () => {
    const target = currentRecord.targetReps;
    if (currentRecord.currentCount >= target) {
      // Sudah mencapai target putaran ini -> mulai putaran baru dengan hitungan 1
      playTikrarCount(1, target);
      const next: MurajaahRecord = {
        ...currentRecord,
        currentCount: 1,
        totalReps: currentRecord.totalReps + 1,
      };
      persistRecord(next, false);
      return;
    }

    const nextCount = currentRecord.currentCount + 1;
    const justCompletedCycle = nextCount >= target;
    playTikrarCount(nextCount, target);

    const nextCycleCount = justCompletedCycle
      ? currentRecord.cycleCount + 1
      : currentRecord.cycleCount;

    const next: MurajaahRecord = {
      ...currentRecord,
      currentCount: nextCount,
      cycleCount: nextCycleCount,
      totalReps: currentRecord.totalReps + 1,
      lastCycleDate: justCompletedCycle ? todayKey : currentRecord.lastCycleDate,
    };
    persistRecord(next, justCompletedCycle);

    if (justCompletedCycle) {
      toast({
        title: `Alhamdulillah! Siklus Murajaah #${nextCycleCount} Tuntas`,
        description: `Halaman ${page} telah diulang ${target}x pada putaran ini.`,
      });
    }
  };

  const handleDecrementPage = () => {
    if (currentRecord.currentCount <= 0) return;
    playTikrarUndo();
    const next: MurajaahRecord = {
      ...currentRecord,
      currentCount: Math.max(0, currentRecord.currentCount - 1),
      totalReps: Math.max(0, currentRecord.totalReps - 1),
    };
    persistRecord(next, false);
  };

  const handleStartNextCycle = () => {
    playTikrarTap();
    const next: MurajaahRecord = {
      ...currentRecord,
      currentCount: 0,
      blockCounts: { '1': 0, '2': 0, '3': 0, '4': 0 },
    };
    persistRecord(next, false);
  };

  const handleIncrementBlock = (blockId: 1 | 2 | 3 | 4) => {
    const key = String(blockId);
    const target = currentRecord.targetReps;
    const curVal = Number(currentRecord.blockCounts?.[key]) || 0;
    if (curVal >= target) return;

    const nextVal = curVal + 1;
    const nextBlocks = {
      ...currentRecord.blockCounts,
      [key]: nextVal,
    };

    const allBlocksDone = [1, 2, 3, 4].every((b) => (Number(nextBlocks[String(b)]) || 0) >= target);
    if (allBlocksDone) {
      playTikrarDone();
    } else {
      playTikrarCount(nextVal, target);
    }

    const nextCycleCount = allBlocksDone ? currentRecord.cycleCount + 1 : currentRecord.cycleCount;
    const completedBlocksCount = [1, 2, 3, 4].filter(
      (b) => (Number(nextBlocks[String(b)]) || 0) >= target
    ).length;

    const next: MurajaahRecord = {
      ...currentRecord,
      blockCounts: nextBlocks,
      currentCount: allBlocksDone ? target : Math.round((completedBlocksCount / 4) * target),
      cycleCount: nextCycleCount,
      totalReps: currentRecord.totalReps + 1,
      lastCycleDate: allBlocksDone ? todayKey : currentRecord.lastCycleDate,
    };
    persistRecord(next, allBlocksDone);

    if (allBlocksDone) {
      toast({
        title: `Masya Allah! 4 Blok Halaman ${page} Tuntas (Siklus #${nextCycleCount})`,
        description: `Seluruh 4 blok telah di-murajaah masing-masing ${target}x.`,
      });
    }
  };

  const handleDecrementBlock = (blockId: 1 | 2 | 3 | 4) => {
    const key = String(blockId);
    const curVal = Number(currentRecord.blockCounts?.[key]) || 0;
    if (curVal <= 0) return;
    playTikrarUndo();
    const nextBlocks = {
      ...currentRecord.blockCounts,
      [key]: Math.max(0, curVal - 1),
    };
    const next: MurajaahRecord = {
      ...currentRecord,
      blockCounts: nextBlocks,
      totalReps: Math.max(0, currentRecord.totalReps - 1),
    };
    persistRecord(next, false);
  };

  // Audio playback helpers
  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      const cancelFn = (audioRef.current as any).__aqliCancel as (() => void) | undefined;
      if (cancelFn) cancelFn();
      audioRef.current.pause();
    }
    setPlayingVerseKey(null);
    setLoadingAudioKey(null);
  }, []);

  const playFromVerseKey = useCallback(
    (verseKey: string, chain = true, overrideReciterId?: number) => {
      const reciterIdToUse = overrideReciterId ?? selectedReciterId;
      if (playingVerseKey === verseKey && overrideReciterId === undefined) {
        stopAudio();
        return;
      }

      autoChainRef.current = chain;
      setLoadingAudioKey(verseKey);
      if (!audioRef.current) {
        audioRef.current = new Audio();
      }

      playAyahAudio({
        reciterId: reciterIdToUse,
        verseKey,
        audioElement: audioRef.current,
        onPlay: () => {
          setPlayingVerseKey(verseKey);
          setLoadingAudioKey(null);
        },
        onEnded: () => {
          setPlayingVerseKey(null);
          setLoadingAudioKey(null);
          if (autoChainRef.current) {
            const list = versesRef.current;
            const idx = list.findIndex((v) => v.verse_key === verseKey);
            if (idx !== -1 && idx < list.length - 1) {
              playFromVerseKey(list[idx + 1].verse_key, true, reciterIdToUse);
            }
          }
        },
        onError: () => {
          setPlayingVerseKey(null);
          setLoadingAudioKey(null);
          toast({
            variant: 'destructive',
            title: 'Audio Gagal Diputar',
            description: 'Periksa koneksi internet Anda lalu coba kembali.',
          });
        },
      });
    },
    [playingVerseKey, selectedReciterId, stopAudio, toast]
  );

  const activeReciter = useMemo(
    () => RECITERS.find((r) => r.id === selectedReciterId) || RECITERS[0],
    [selectedReciterId]
  );

  const filteredReciters = useMemo(
    () => RECITERS.filter((r) => matchesReciterSearch(r, reciterSearch)),
    [reciterSearch]
  );

  const blockVerses = useMemo(() => splitPageInto4Blocks(page, verses, null), [page, verses]);
  const juzRange = useMemo(() => getJuzPageRange(juz), [juz]);
  const juzPagesList = useMemo(() => {
    const arr: number[] = [];
    for (let p = juzRange.startPage; p <= juzRange.endPage; p++) arr.push(p);
    return arr;
  }, [juzRange]);

  const statsSummary = useMemo(() => {
    let completedToday = 0;
    let totalCycles = 0;
    let totalReps = 0;
    Object.values(records).forEach((r) => {
      totalCycles += Number(r.cycleCount) || 0;
      totalReps += Number(r.totalReps) || 0;
      if (r.lastCycleDate === todayKey) completedToday += 1;
    });
    return { completedToday, totalCycles, totalReps };
  }, [records, todayKey]);

  const wirdCombined = useMemo(() => {
    const all = [...qaribahPages, ...baidahPages];
    return Array.from(new Set(all));
  }, [qaribahPages, baidahPages]);

  const nextWirdPage = useMemo(() => {
    if (wirdCombined.length === 0) return null;
    const unfinished = wirdCombined.find(
      (p) => p !== page && records[p]?.lastCycleDate !== todayKey
    );
    if (unfinished) return unfinished;
    const idx = wirdCombined.indexOf(page);
    if (idx !== -1 && idx < wirdCombined.length - 1) return wirdCombined[idx + 1];
    return null;
  }, [wirdCombined, page, records]);

  const isCycleDoneNow =
    counterGranularity === 'page'
      ? currentRecord.currentCount >= currentRecord.targetReps
      : [1, 2, 3, 4].every(
          (b) => (Number(currentRecord.blockCounts?.[String(b)]) || 0) >= currentRecord.targetReps
        );

  const isCompletedToday = currentRecord.lastCycleDate === todayKey;
  const progressPercent =
    counterGranularity === 'page'
      ? Math.min(100, Math.round((currentRecord.currentCount / currentRecord.targetReps) * 100))
      : Math.min(
          100,
          Math.round(
            (([1, 2, 3, 4].reduce(
              (acc, b) =>
                acc + Math.min(currentRecord.targetReps, Number(currentRecord.blockCounts?.[String(b)]) || 0),
              0
            ) /
              (4 * currentRecord.targetReps)) *
              100)
          )
        );

  return (
    <div className="space-y-5 pb-24">
      {/* Header Ringkasan Murajaah */}
      <Card className="border-none bg-gradient-to-br from-[#0f766e] via-[#115e59] to-[#134e4a] text-white shadow-xl overflow-hidden relative border-b-4 border-[#D4AF37]">
        <div className="absolute right-[-16px] top-[-16px] opacity-10 pointer-events-none">
          <RefreshCw className="w-36 h-36 text-[#D4AF37]" />
        </div>
        <CardContent className="p-5 sm:p-6 relative z-10 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-[#D4AF37] text-stone-950 border-none text-[10px] font-black uppercase tracking-widest">
                  Mode Murajaah • Counter Siklus
                </Badge>
                <Badge
                  variant="outline"
                  className="border-white/30 text-white bg-white/10 text-[10px] font-bold"
                >
                  Juz {juz} • Hal. {page}
                </Badge>
                {memorizedSet.has(page) && (
                  <Badge className="bg-emerald-300 text-emerald-950 border-none text-[10px] font-black">
                    ★ Sudah Hafal
                  </Badge>
                )}
                {isCompletedToday && (
                  <Badge className="bg-amber-300 text-stone-950 border-none text-[10px] font-black">
                    ✓ Tuntas Hari Ini
                  </Badge>
                )}
              </div>

              <h3 className="text-2xl sm:text-3xl font-black font-headline">
                Halaman {page} • QS. {getSurahNameForPage(page)}
              </h3>
              <p className="text-xs text-teal-100/90 max-w-xl leading-relaxed">
                Ulangi halaman yang sudah {salutation} hafal dengan counter siklus fleksibel (3x / 5x / 10x / 20x).
                Progres Ziyadah 40x tetap aman dan tidak akan ter-reset.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 w-full md:w-auto shrink-0">
              <div className="bg-white/10 backdrop-blur-sm px-3 py-2.5 rounded-2xl border border-white/15">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-teal-100/80 block">
                  Inventaris
                </span>
                <span className="text-sm sm:text-base font-black text-white">
                  {memorizedPages.length} <small className="text-[10px] font-bold opacity-80">Hal</small>
                </span>
              </div>
              <div className="bg-white/10 backdrop-blur-sm px-3 py-2.5 rounded-2xl border border-white/15">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-teal-100/80 block">
                  Hari Ini
                </span>
                <span className="text-sm sm:text-base font-black text-[#D4AF37]">
                  {statsSummary.completedToday} <small className="text-[10px] font-bold text-white/80">Hal</small>
                </span>
              </div>
              <div className="bg-white/10 backdrop-blur-sm px-3 py-2.5 rounded-2xl border border-white/15">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-teal-100/80 block">
                  Total Siklus
                </span>
                <span className="text-sm sm:text-base font-black text-emerald-300">
                  #{statsSummary.totalCycles}
                </span>
              </div>
            </div>
          </div>

          <Progress value={progressPercent} className="h-1.5 bg-white/15 [&>div]:bg-[#D4AF37]" />
        </CardContent>
      </Card>

      {/* Pemilih Halaman Murajaah: Wird Harian (Qaribah & Ba'idah) / Semua Hafalan / Pilih Bebas */}
      <Card className="border border-stone-200 bg-white shadow-sm rounded-2xl">
        <CardContent className="p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex flex-wrap items-center bg-stone-100 p-1 rounded-xl gap-1">
              <button
                type="button"
                onClick={() => setFilterMode('wird')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-black transition-all',
                  filterMode === 'wird'
                    ? 'bg-[#0f766e] text-white shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                )}
              >
                🔥 Wird Hari Ini ({wirdCombined.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('all_hafalan')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-black transition-all',
                  filterMode === 'all_hafalan'
                    ? 'bg-[#0f766e] text-white shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                )}
              >
                📚 Semua Hafalan ({memorizedPages.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('free')}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-black transition-all',
                  filterMode === 'free'
                    ? 'bg-[#0f766e] text-white shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                )}
              >
                📖 Pilih Juz &amp; Halaman (1–604)
              </button>
            </div>

            {onSwitchToZiyadah && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onSwitchToZiyadah(page, juz)}
                className="h-8 rounded-xl text-[11px] font-bold border-primary/25 text-primary hover:bg-primary/5"
              >
                🌱 Buka Hal. {page} di Ziyadah 40x
              </Button>
            )}
          </div>

          {filterMode === 'wird' && (
            <div className="space-y-3">
              {memorizedPages.length === 0 ? (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-black text-amber-950">
                      Belum Ada Halaman di Inventaris Hafalan Otomatis
                    </p>
                    <p className="text-[11px] text-amber-900 leading-relaxed">
                      Halaman yang lulus ujian Ziyadah otomatis masuk ke sini. Jika {salutation} sudah punya hafalan sebelumnya,
                      catat di menu Target &amp; Jadwal atau gunakan tab <strong>Pilih Juz &amp; Halaman (1–604)</strong>.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setFilterMode('free')}
                      className="h-8 text-[11px] font-black rounded-xl border-amber-400 bg-white text-amber-950"
                    >
                      Pilih Halaman Bebas
                    </Button>
                    {onOpenScheduleTab && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={onOpenScheduleTab}
                        className="h-8 text-[11px] font-black rounded-xl bg-primary text-white"
                      >
                        + Catat Hafalan Lama
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Qaribah */}
                  <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-rose-900 flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-rose-600" /> Murajaah Qaribah (Hafalan Baru)
                      </span>
                      <span className="text-[10px] font-bold text-rose-700">Saran: 5x/hari</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {qaribahPages.map((p) => {
                        const rec = records[p];
                        const doneToday = rec?.lastCycleDate === todayKey;
                        const active = p === page;
                        return (
                          <button
                            key={`qaribah-${p}`}
                            type="button"
                            onClick={() => navigateToPage(p)}
                            className={cn(
                              'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black border transition-all',
                              active
                                ? 'bg-primary text-white border-primary shadow-xs'
                                : doneToday
                                ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                : 'bg-white text-stone-800 border-stone-200 hover:border-primary/40'
                            )}
                          >
                            <span>Hal. {p}</span>
                            {rec?.cycleCount ? (
                              <span className="text-[9.5px] opacity-80">#{rec.cycleCount}</span>
                            ) : null}
                            {doneToday && <Check className="w-3 h-3" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Ba'idah */}
                  <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-teal-900 flex items-center gap-1">
                        <RefreshCw className="w-3.5 h-3.5 text-teal-700" /> Murajaah Ba&apos;idah (Rotasi Harian)
                      </span>
                      <span className="text-[10px] font-bold text-teal-700">Saran: 3x/putaran</span>
                    </div>
                    {baidahPages.length === 0 ? (
                      <p className="text-[11px] text-stone-500">
                        Seluruh halaman hafalan saat ini sudah tercakup di Murajaah Qaribah.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {baidahPages.map((p) => {
                          const rec = records[p];
                          const doneToday = rec?.lastCycleDate === todayKey;
                          const active = p === page;
                          return (
                            <button
                              key={`baidah-${p}`}
                              type="button"
                              onClick={() => navigateToPage(p)}
                              className={cn(
                                'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black border transition-all',
                                active
                                  ? 'bg-[#0f766e] text-white border-[#0f766e] shadow-xs'
                                  : doneToday
                                  ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                                  : 'bg-white text-stone-800 border-stone-200 hover:border-teal-500'
                              )}
                            >
                              <span>Hal. {p}</span>
                              {rec?.cycleCount ? (
                                <span className="text-[9.5px] opacity-80">#{rec.cycleCount}</span>
                              ) : null}
                              {doneToday && <Check className="w-3 h-3" />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {filterMode === 'all_hafalan' && (
            <div className="space-y-2">
              {memorizedPages.length === 0 ? (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600 bg-stone-50 rounded-xl p-3 border border-stone-200">
                  <span>Belum ada halaman yang tercatat lulus atau didaftarkan di Hafalan Lama.</span>
                  {onOpenScheduleTab && (
                    <Button
                      type="button"
                      size="sm"
                      onClick={onOpenScheduleTab}
                      className="h-8 text-[11px] font-black rounded-xl bg-primary text-white"
                    >
                      + Catat Hafalan Lama
                    </Button>
                  )}
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
                  {memorizedPages.map((p) => {
                    const rec = records[p];
                    const doneToday = rec?.lastCycleDate === todayKey;
                    const active = p === page;
                    return (
                      <button
                        key={`all-${p}`}
                        type="button"
                        onClick={() => navigateToPage(p)}
                        className={cn(
                          'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black border transition-all',
                          active
                            ? 'bg-[#0f766e] text-white border-[#0f766e]'
                            : doneToday
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                            : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-white hover:border-teal-500'
                        )}
                      >
                        <span>Hal. {p}</span>
                        <span className="text-[9.5px] opacity-75">(Juz {getJuzForPage(p)})</span>
                        {rec?.cycleCount ? (
                          <span className="text-[9.5px] px-1 rounded bg-black/10">#{rec.cycleCount}</span>
                        ) : null}
                        {doneToday && <Check className="w-3 h-3" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {filterMode === 'free' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-black text-stone-700">Pilih Juz:</label>
                <select
                  value={juz}
                  onChange={(e) => {
                    const nextJuz = Number(e.target.value);
                    setJuz(nextJuz);
                    const r = getJuzPageRange(nextJuz);
                    setPage(r.startPage);
                  }}
                  className="h-8 px-2.5 rounded-xl border border-stone-200 bg-stone-50 text-xs font-bold text-stone-800 focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                >
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
                    <option key={j} value={j}>
                      Juz {j} (Hal. {getJuzPageRange(j).startPage}–{getJuzPageRange(j).endPage})
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1 ml-auto">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    onClick={() => navigateToPage(page - 1)}
                    className="h-8 px-2.5 rounded-xl text-xs font-bold"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </Button>
                  <span className="text-xs font-black px-2 text-stone-800">Hal. {page} / 604</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={page >= 604}
                    onClick={() => navigateToPage(page + 1)}
                    className="h-8 px-2.5 rounded-xl text-xs font-bold"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {juzPagesList.map((p) => {
                  const rec = records[p];
                  const doneToday = rec?.lastCycleDate === todayKey;
                  const isMem = memorizedSet.has(p);
                  const active = p === page;
                  return (
                    <button
                      key={`juzp-${p}`}
                      type="button"
                      onClick={() => navigateToPage(p)}
                      className={cn(
                        'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold border transition-all',
                        active
                          ? 'bg-[#0f766e] text-white border-[#0f766e] font-black'
                          : doneToday
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-300 font-black'
                          : isMem
                          ? 'bg-amber-50 text-amber-950 border-amber-300'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-white'
                      )}
                    >
                      <span>{p}</span>
                      {isMem && <span className="text-[9px] text-amber-600">★</span>}
                      {rec?.cycleCount ? (
                        <span className="text-[9px] opacity-75">#{rec.cycleCount}</span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Panel Counter Siklus Murajaah */}
      <Card className="border-2 border-[#0f766e]/25 bg-white shadow-md rounded-2xl">
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-black text-stone-700 mr-1">Target Putaran:</span>
              {TARGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleTargetChange(preset)}
                  className={cn(
                    'px-2.5 py-1 rounded-lg text-xs font-black border transition-all',
                    currentRecord.targetReps === preset
                      ? 'bg-[#0f766e] text-white border-[#0f766e] shadow-2xs'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-teal-500'
                  )}
                >
                  {preset}x
                </button>
              ))}
            </div>

            <div className="inline-flex items-center bg-stone-100 p-0.5 rounded-xl border border-stone-200">
              <button
                type="button"
                onClick={() => setCounterGranularity('page')}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all',
                  counterGranularity === 'page'
                    ? 'bg-white text-[#0f766e] shadow-2xs'
                    : 'text-stone-600'
                )}
              >
                1 Halaman Utuh
              </button>
              <button
                type="button"
                onClick={() => setCounterGranularity('blocks')}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-black transition-all inline-flex items-center gap-1',
                  counterGranularity === 'blocks'
                    ? 'bg-white text-[#0f766e] shadow-2xs'
                    : 'text-stone-600'
                )}
              >
                <Layers className="w-3 h-3" /> Per 4 Blok
              </button>
            </div>
          </div>

          {counterGranularity === 'page' ? (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-black text-stone-900">
                    Counter Murajaah Halaman {page}
                  </span>
                  <Badge className="bg-teal-100 text-teal-900 border-none text-[10px] font-black">
                    Siklus Selesai: #{currentRecord.cycleCount}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-bold border-stone-200 text-stone-600">
                    Total Ulangan: {currentRecord.totalReps}x
                  </Badge>
                </div>
                <p className="text-xs text-stone-500">
                  Ketuk tombol counter setiap selesai membaca 1 putaran halaman secara lancar.
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleDecrementPage}
                  disabled={currentRecord.currentCount <= 0}
                  title="Kurangi 1 hitungan"
                  className="h-14 w-12 rounded-2xl border-stone-200 text-stone-700"
                >
                  <Minus className="w-4 h-4" />
                </Button>

                <button
                  type="button"
                  onClick={handleIncrementPage}
                  className={cn(
                    'flex-1 sm:flex-initial min-w-[200px] h-14 px-5 rounded-2xl font-black text-white shadow-md transition-all active:scale-[0.98] flex items-center justify-between gap-3 touch-manipulation select-none',
                    isCycleDoneNow
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-[#0f766e] hover:bg-[#115e59]'
                  )}
                >
                  <span className="flex items-center gap-2 text-xs uppercase tracking-wider">
                    <Plus className="w-4 h-4" />
                    {isCycleDoneNow ? 'Ulang Putaran Baru' : 'Tambah Murajaah'}
                  </span>
                  <span className="text-xl font-black bg-black/15 px-3 py-1 rounded-xl">
                    {currentRecord.currentCount}/{currentRecord.targetReps}x
                  </span>
                </button>

                {currentRecord.currentCount > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleStartNextCycle}
                    title="Reset putaran aktif ke 0 (Siklus selesai tetap tersimpan)"
                    className="h-14 px-3 rounded-2xl text-xs font-bold text-stone-500 hover:text-stone-900"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-black text-stone-800">
                  Counter Murajaah 4 Blok • Halaman {page} (Masing-masing {currentRecord.targetReps}x)
                </span>
                <div className="flex items-center gap-2">
                  <Badge className="bg-teal-100 text-teal-900 border-none text-[10px] font-black">
                    Siklus Selesai: #{currentRecord.cycleCount}
                  </Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleStartNextCycle}
                    className="h-7 px-2 text-[11px] font-bold text-stone-600"
                  >
                    <RotateCcw className="w-3 h-3 mr-1" /> Reset Putaran Blok
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {([1, 2, 3, 4] as const).map((bId) => {
                  const theme = SYAAMIL_BLOCK_THEME[bId];
                  const val = Number(currentRecord.blockCounts?.[String(bId)]) || 0;
                  const done = val >= currentRecord.targetReps;
                  const rangeTxt = formatVerseRange(blockVerses[bId] || []);
                  return (
                    <div
                      key={`m-blk-${bId}`}
                      className={cn(
                        'rounded-2xl border-2 p-3 flex flex-col justify-between gap-2 transition-all bg-white',
                        done ? 'border-emerald-500 bg-emerald-50/40' : theme.border
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={cn(
                            'text-[10.5px] font-black px-2 py-0.5 rounded-full text-white',
                            done ? 'bg-emerald-600' : theme.badge
                          )}
                        >
                          Blok {page}-{BLOCK_LETTERS[bId]}
                        </span>
                        <span className="text-[10px] font-bold text-stone-500 truncate">
                          {rangeTxt}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDecrementBlock(bId)}
                          disabled={val <= 0}
                          className="h-10 w-8 rounded-xl border border-stone-200 flex items-center justify-center text-stone-600 disabled:opacity-40"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleIncrementBlock(bId)}
                          className={cn(
                            'flex-1 h-10 rounded-xl font-black text-xs text-white flex items-center justify-center gap-1.5 transition-all active:scale-95',
                            done ? 'bg-emerald-600' : 'bg-[#0f766e] hover:bg-[#115e59]'
                          )}
                        >
                          <span>
                            {val}/{currentRecord.targetReps}x
                          </span>
                          {done ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {isCycleDoneNow && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-emerald-950">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-bold">
                  Putaran Murajaah Halaman {page} selesai! Siap lanjut siklus berikutnya atau pindah halaman wird.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleStartNextCycle}
                  className="h-8 rounded-xl text-[11px] font-black border-emerald-400 bg-white text-emerald-900"
                >
                  <RotateCcw className="w-3 h-3 mr-1" /> Siklus #{currentRecord.cycleCount + 1}
                </Button>
                {nextWirdPage && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => navigateToPage(nextWirdPage)}
                    className="h-8 rounded-xl text-[11px] font-black bg-emerald-700 hover:bg-emerald-800 text-white"
                  >
                    Lanjut Hal. {nextWirdPage} <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mushaf Putih Bersih + Mode Bil-Ghaib (Tutup Ayat / Intip) + Tajwid Warna + Audio Qari */}
      <Card className="border border-stone-200 bg-white shadow-sm rounded-2xl">
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setBilGhaibMode((v) => !v);
                  setPeekedVerses({});
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 h-8 rounded-full text-[11px] font-black border transition-colors',
                  bilGhaibMode
                    ? 'bg-stone-900 text-white border-stone-900'
                    : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
                )}
              >
                {bilGhaibMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>{bilGhaibMode ? 'Tampilkan Semua Ayat' : 'Tutup Ayat (Uji Bil-Ghaib)'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !showTajwid;
                  setShowTajwid(next);
                  try {
                    localStorage.setItem('aqli_tikrar_tajwid', next ? '1' : '0');
                  } catch {}
                }}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-[11px] font-black border transition-colors',
                  showTajwid
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-white text-stone-700 border-stone-200'
                )}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Tajwid</span>
              </button>

              <button
                type="button"
                onClick={() => setShowTranslation((v) => !v)}
                className={cn(
                  'inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-[11px] font-black border transition-colors',
                  showTranslation
                    ? 'bg-primary text-white border-primary'
                    : 'bg-white text-stone-700 border-stone-200'
                )}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Terjemah</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 ml-auto">
              {playingVerseKey ? (
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={stopAudio}
                  className="h-8 px-3 rounded-full text-[11px] font-black"
                >
                  <Pause className="w-3 h-3 mr-1" /> Berhenti ({playingVerseKey})
                </Button>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={loadingVerses || verses.length === 0}
                  onClick={() => verses[0] && playFromVerseKey(verses[0].verse_key, true)}
                  className="h-8 px-3 rounded-full text-[11px] font-black bg-primary text-white"
                >
                  <Play className="w-3 h-3 mr-1" /> Putar Hal. {page}
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setShowReciterDialog(true)}
                className="h-8 px-2.5 rounded-full text-[11px] font-bold border-stone-200 max-w-[170px]"
                title={activeReciter.name}
              >
                <Mic2 className="w-3 h-3 mr-1 text-primary shrink-0" />
                <span className="truncate">{activeReciter.name}</span>
              </Button>
            </div>
          </div>

          {showTajwid && <TajwidLegendBar />}

          {bilGhaibMode && (
            <div className="rounded-xl bg-stone-900 text-white px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-bold">
                Mode Uji Bil-Ghaib Aktif: Lafalkan dari hafalan, ketuk tombol &ldquo;Intip Ayat&rdquo; bila lupa.
              </span>
              <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
            </div>
          )}

          {loadingVerses ? (
            <div className="py-16 flex flex-col items-center justify-center gap-2 text-muted-foreground">
              <Loader2 className="w-6 h-6 animate-spin text-[#0f766e]" />
              <span className="text-xs font-bold">Memuat Mushaf Halaman {page}...</span>
            </div>
          ) : (
            <div className="space-y-3">
              {verses.map((v) => {
                const isPlayingCur = playingVerseKey === v.verse_key;
                const isLoadingCur = loadingAudioKey === v.verse_key;
                const ayahNo = v.verse_key.split(':')[1];
                const isHidden = bilGhaibMode && !peekedVerses[v.verse_key];
                const transText = v.translations?.[0]?.text?.replace(/<[^>]*>?/gm, '') || '';

                return (
                  <div
                    key={v.verse_key}
                    className={cn(
                      'rounded-2xl border p-3.5 sm:p-4 transition-colors space-y-2.5',
                      isPlayingCur
                        ? 'bg-amber-50/90 border-amber-400 shadow-sm'
                        : 'bg-white border-stone-200 shadow-2xs'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-black text-primary bg-stone-50 px-2.5 py-0.5 rounded-full border border-stone-200">
                        QS {v.verse_key}
                      </span>

                      <div className="flex items-center gap-1.5">
                        {bilGhaibMode && (
                          <button
                            type="button"
                            onClick={() =>
                              setPeekedVerses((prev) => ({
                                ...prev,
                                [v.verse_key]: !prev[v.verse_key],
                              }))
                            }
                            className={cn(
                              'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-black border transition-colors',
                              peekedVerses[v.verse_key]
                                ? 'bg-amber-100 text-amber-900 border-amber-300'
                                : 'bg-stone-900 text-white border-stone-900'
                            )}
                          >
                            {peekedVerses[v.verse_key] ? (
                              <>
                                <EyeOff className="w-3 h-3" /> Tutup Kembali
                              </>
                            ) : (
                              <>
                                <Eye className="w-3 h-3" /> Intip Ayat
                              </>
                            )}
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => playFromVerseKey(v.verse_key, true)}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0f766e] hover:text-teal-950 px-2 py-0.5 rounded-lg hover:bg-teal-50 transition-colors"
                        >
                          {isLoadingCur ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : isPlayingCur ? (
                            <Pause className="w-3 h-3" />
                          ) : (
                            <Play className="w-3 h-3" />
                          )}
                          <span>{isPlayingCur ? 'Berhenti' : `Putar Ayat ${ayahNo}`}</span>
                        </button>
                      </div>
                    </div>

                    {isHidden ? (
                      <button
                        type="button"
                        onClick={() =>
                          setPeekedVerses((prev) => ({ ...prev, [v.verse_key]: true }))
                        }
                        className="w-full py-5 rounded-xl border border-dashed border-stone-300 bg-stone-50/80 hover:bg-stone-100/80 flex items-center justify-center gap-2 text-xs font-bold text-stone-600 transition-colors"
                      >
                        <Eye className="w-4 h-4 text-stone-500" />
                        <span>Ayat {ayahNo} Disembunyikan • Ketuk untuk Mengintip</span>
                      </button>
                    ) : (
                      <div
                        className="flex flex-wrap justify-start items-start gap-x-1.5 gap-y-2"
                        dir="rtl"
                      >
                        {v.words
                          .filter((w) => w?.char_type_name !== 'end')
                          .map((w, idx) => (
                            <span
                              key={`${v.verse_key}-${idx}`}
                              style={{ fontSize: `${fontSize}px`, lineHeight: 1.85 }}
                              className="font-arabic text-[#09090b] px-0.5"
                            >
                              {renderTajwidWord(w, showTajwid)}
                            </span>
                          ))}
                        <span className="inline-flex items-center justify-center px-2 rounded-full border border-stone-300 text-[10px] font-bold mx-1 bg-stone-50 text-primary self-center">
                          ({ayahNo})
                        </span>
                      </div>
                    )}

                    {showTranslation && transText && !isHidden && (
                      <p className="text-xs leading-relaxed text-stone-700 bg-stone-50/90 rounded-xl px-3 py-2 border-l-4 border-[#0f766e]/40">
                        &ldquo;{transText}&rdquo;
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog Pilih Qari */}
      <Dialog open={showReciterDialog} onOpenChange={setShowReciterDialog}>
        <DialogContent className="max-w-md w-[calc(100%-2rem)] max-h-[85dvh] flex flex-col p-0 overflow-hidden rounded-2xl">
          <DialogHeader className="p-5 pb-3 shrink-0 border-b border-stone-100 space-y-2">
            <div>
              <DialogTitle className="text-primary font-black">Pilih Qari Murajaah</DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5 space-y-1">
                <span className="block">
                  Semua Qari dilengkapi tanda kedudukan/asal Imam, jalur qira&apos;ah, detail masjid/kota, serta gaya &amp; tempo bacaan.
                </span>
                <span className="block text-[11px] font-semibold text-amber-800">
                  ★ = Rekomendasi jalur sanad Masjid Nabawi (Syaikh Ibrahim Al-Akhdar &amp; murid-murid beliau).
                </span>
              </DialogDescription>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={reciterSearch}
                onChange={(e) => setReciterSearch(e.target.value)}
                placeholder="Cari Syaikh, ★ murid Ibrahim, Nabawi, Hadr, Tadwir..."
                className="w-full h-9 pl-8 pr-3 rounded-xl bg-stone-50 border border-stone-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-stone-100">
              <span className="text-xs font-bold text-stone-700">Efek Bunyi Klik Counter</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const next = !soundOn;
                  setTikrarSoundEnabled(next);
                  setSoundOn(next);
                  if (next) playTikrarTap();
                }}
                className="h-7 px-2.5 text-[11px] font-bold rounded-lg"
              >
                {soundOn ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 mr-1 text-emerald-700" /> Aktif
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5 mr-1 text-stone-400" /> Senyap
                  </>
                )}
              </Button>
            </div>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {filteredReciters.map((r) => {
              const isSelected = r.id === selectedReciterId;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setSelectedReciterId(r.id);
                    setStoredReciterId(r.id);
                    setShowReciterDialog(false);
                  }}
                  className={cn(
                    'w-full flex items-start justify-between gap-2 px-3 py-2.5 rounded-xl text-left transition-colors border',
                    isSelected
                      ? 'bg-primary text-white border-primary'
                      : 'bg-stone-50/70 hover:bg-primary/5 text-stone-800 border-stone-200/70'
                  )}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={cn(
                        'w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5',
                        isSelected ? 'bg-white text-primary' : 'bg-primary/10 text-primary'
                      )}
                    >
                      {isSelected ? <Check className="w-3.5 h-3.5" /> : <Mic2 className="w-3.5 h-3.5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold break-words">{r.name}</p>
                      <ReciterMetaBadges reciter={r} isSelected={isSelected} compact />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
