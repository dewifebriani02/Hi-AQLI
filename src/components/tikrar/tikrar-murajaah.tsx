'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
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
  Tooltip,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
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
  Save,
  Sparkles,
  Sprout,
  Target,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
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
  formatDateID,
  getJuzForPage,
  getJuzPageRange,
  toDateKeyWIB,
} from '@/lib/tikrar-schedule-generator';
import { MEMORIZED_STEP_COUNT } from '@/lib/tikrar-steps';
import {
  formatVerseRange,
  generateDefaultPageBlockConfig,
  PageBlockConfig,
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
import { TikrarGroupHeatmap } from '@/components/tikrar/tikrar-group-heatmap';
import { TikrarPriorHafalanForm } from '@/components/tikrar/tikrar-prior-hafalan-form';
import { HifzProgressChart } from '@/components/progress/hifz-progress-chart';

type BlockId = 1 | 2 | 3 | 4;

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
  words: Word[];
  translations?: { text: string }[];
}

type MushafLineItem =
  | {
      type: 'surah_header';
      surahId: number;
    }
  | {
      type: 'bismillah';
      surahId: number;
    }
  | {
      type: 'words';
      tokens: Array<
        | {
            kind: 'word';
            word: Word;
            verseKey: string;
            wordIndex: number;
            wordPosition: number;
          }
        | {
            kind: 'end';
            verseKey: string;
            ayahNumber: string;
          }
      >;
    };

interface MurajaahRecord {
  pageNumber: number;
  targetReps: number;
  currentCount: number;
  cycleCount: number;
  totalReps: number;
  blockCounts: Record<string, number>;
  lastCycleDate: string | null;
}

interface MurajaahSettingsState {
  defaultTargetReps: number;
  dailyPageTarget: number;
  qaribahQuota: number;
  baidahQuota: number;
  activeDaysPerWeek: number;
  focusJuz: number | null;
  focusStartPage: number | null;
  focusEndPage: number | null;
}

interface MurajaahDailyLogItem {
  date: string;
  repsCount: number;
  cyclesCompleted: number;
  pagesCompleted: number[];
}

export interface TikrarMurajaahProps {
  summary: TikrarSummary | null;
  initialPage?: number | null;
  salutation?: string;
  refreshSignal?: number;
  onDataChanged?: () => void;
  onSwitchToZiyadah?: (page: number, juz: number) => void;
  onOpenScheduleTab?: () => void;
}

const TARGET_PRESETS = [3, 5, 10, 20] as const;
const DAILY_PAGE_TARGET_PRESETS = [1, 2, 3, 5, 7, 10] as const;
const QARIBAH_QUOTA_PRESETS = [3, 5, 7, 10] as const;
const BAIDAH_QUOTA_PRESETS = [0, 2, 3, 5, 7] as const;
const ACTIVE_DAYS_PRESETS = [3, 5, 6, 7] as const;
const LOCAL_STORAGE_KEY = 'aqli_tikrar_murajaah_v1';
const LOCAL_SETTINGS_KEY = 'aqli_tikrar_murajaah_settings_v1';
const DEFAULT_SETTINGS: MurajaahSettingsState = {
  defaultTargetReps: 5,
  dailyPageTarget: 3,
  qaribahQuota: 5,
  baidahQuota: 3,
  activeDaysPerWeek: 5,
  focusJuz: null,
  focusStartPage: null,
  focusEndPage: null,
};
const MUSHAF_CANVAS_WIDTH = 560;

const murajaahPageCache = new Map<
  number,
  { verses: Verse[]; customPageConfig: PageBlockConfig | null }
>();

/**
 * Palet warna BACKGROUND 4 Blok Syaamil pada Mushaf Madinah 15 Baris.
 * Tulisan ayat tetap hitam pekat (#09090b) agar tajam dibaca (bukan tulisannya yang distabilo),
 * sedangkan latar belakang blok menyatu utuh per blok (Hijau, Kuning, Biru, Merah).
 */
const MUSHAF_BLOCK_COLOR_STYLE: Record<
  BlockId,
  {
    letter: 'A' | 'B' | 'C' | 'D';
    name: string;
    blockBgClass: string;
    ayahBadgeClass: string;
    startTagClass: string;
    chipClass: string;
    chipActiveClass: string;
  }
> = {
  1: {
    letter: 'A',
    name: 'Hijau',
    blockBgClass: 'bg-[#dcfce7]/80',
    ayahBadgeClass:
      'bg-white/90 text-[#047857] border-emerald-500/80 hover:bg-[#047857] hover:text-white',
    startTagClass: 'bg-emerald-700 text-white',
    chipClass: 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100',
    chipActiveClass: 'bg-emerald-700 text-white border-emerald-700',
  },
  2: {
    letter: 'B',
    name: 'Kuning',
    blockBgClass: 'bg-[#fef3c7]/85',
    ayahBadgeClass:
      'bg-white/90 text-[#b45309] border-amber-500/80 hover:bg-amber-600 hover:text-white',
    startTagClass: 'bg-amber-500 text-stone-950',
    chipClass: 'bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100',
    chipActiveClass: 'bg-amber-500 text-stone-950 border-amber-600',
  },
  3: {
    letter: 'C',
    name: 'Biru',
    blockBgClass: 'bg-[#dbeafe]/80',
    ayahBadgeClass:
      'bg-white/90 text-[#1d4ed8] border-sky-500/80 hover:bg-[#1d4ed8] hover:text-white',
    startTagClass: 'bg-blue-700 text-white',
    chipClass: 'bg-sky-50 text-sky-950 border-sky-300 hover:bg-sky-100',
    chipActiveClass: 'bg-blue-700 text-white border-blue-700',
  },
  4: {
    letter: 'D',
    name: 'Merah',
    blockBgClass: 'bg-[#ffe4e6]/80',
    ayahBadgeClass:
      'bg-white/90 text-[#be123c] border-rose-500/80 hover:bg-[#be123c] hover:text-white',
    startTagClass: 'bg-rose-700 text-white',
    chipClass: 'bg-rose-50 text-rose-950 border-rose-300 hover:bg-rose-100',
    chipActiveClass: 'bg-rose-700 text-white border-rose-700',
  },
};

function toArabicIndicDigits(num: number | string): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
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
  if (!verses || verses.length === 0) return '';
  const first = verses[0].verse_key;
  const last = verses[verses.length - 1].verse_key;
  const [s1, a1] = first.split(':');
  const [s2, a2] = last.split(':');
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
function buildMushafLines(verses: Verse[]): Map<number, MushafLineItem> {
  const wordsByLine = new Map<
    number,
    Array<
      | {
          kind: 'word';
          word: Word;
          verseKey: string;
          wordIndex: number;
          wordPosition: number;
        }
      | { kind: 'end'; verseKey: string; ayahNumber: string }
    >
  >();

  const surahStartLine = new Map<number, number>();

  verses.forEach((v) => {
    const [surahStr, ayahStr] = v.verse_key.split(':');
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

      if (w.char_type_name === 'end') {
        wordsByLine.get(ln)!.push({
          kind: 'end',
          verseKey: v.verse_key,
          ayahNumber: ayahStr,
        });
      } else {
        wordsByLine.get(ln)!.push({
          kind: 'word',
          word: w,
          verseKey: v.verse_key,
          wordIndex: idx,
          wordPosition: w.position ?? idx + 1,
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
        lineItems.set(headerLine, { type: 'surah_header', surahId });
      }
      if (bismillahLine >= 1 && !wordsByLine.has(bismillahLine)) {
        lineItems.set(bismillahLine, { type: 'bismillah', surahId });
      }
    } else {
      const headerLine = firstWordLine - 1;
      if (headerLine >= 1 && !wordsByLine.has(headerLine)) {
        lineItems.set(headerLine, { type: 'surah_header', surahId });
      }
    }
  });

  wordsByLine.forEach((tokens, ln) => {
    lineItems.set(ln, { type: 'words', tokens });
  });

  return lineItems;
}

/**
 * Memetakan setiap kata (verseKey:wordPosition) dan tanda akhir ayat ke Blok 1..4 (A/B/C/D)
 * agar selaras 100% dengan pembagian 4 Blok Syaamil di Mode Ziyadah (termasuk pemotongan tengah ayat).
 */
function buildWordBlockAssignment(
  pageNumber: number,
  verses: Verse[],
  customConfig: PageBlockConfig | null
): {
  wordBlockMap: Map<string, BlockId>;
  verseEndBlockMap: Map<string, BlockId>;
  firstWordKeyByBlock: Record<BlockId, string | null>;
} {
  const wordBlockMap = new Map<string, BlockId>();
  const verseEndBlockMap = new Map<string, BlockId>();
  const firstWordKeyByBlock: Record<BlockId, string | null> = {
    1: null,
    2: null,
    3: null,
    4: null,
  };

  if (!verses || verses.length === 0) {
    return { wordBlockMap, verseEndBlockMap, firstWordKeyByBlock };
  }

  // Kumpulkan seluruh kata aktual berurutan di halaman ini
  const orderedTokens: Array<{ key: string; verseKey: string; wordPos: number }> = [];
  const tokenIdxByKey = new Map<string, number>();

  verses.forEach((v) => {
    (v.words || []).forEach((w, idx) => {
      if (w.char_type_name === 'end') return;
      const wordPos = w.position ?? idx + 1;
      const key = `${v.verse_key}:${wordPos}`;
      tokenIdxByKey.set(key, orderedTokens.length);
      orderedTokens.push({ key, verseKey: v.verse_key, wordPos });
    });
  });

  // Gunakan customConfig bila ada, atau generateDefaultPageBlockConfig bila jumlah ayat < 4 (mis. ayat panjang 1 halaman)
  const effectiveConfig: PageBlockConfig | null =
    customConfig && customConfig[1] && customConfig[2] && customConfig[3] && customConfig[4]
      ? customConfig
      : verses.length < 4
      ? generateDefaultPageBlockConfig(pageNumber, verses)
      : null;

  if (effectiveConfig) {
    const findTokenIndex = (verseKey: string, wordIdx: number, isEnd: boolean): number => {
      const exact = tokenIdxByKey.get(`${verseKey}:${wordIdx}`);
      if (exact !== undefined) return exact;
      const matching = orderedTokens
        .map((t, i) => ({ t, i }))
        .filter(({ t }) => t.verseKey === verseKey);
      if (matching.length === 0) return isEnd ? orderedTokens.length - 1 : 0;
      return isEnd ? matching[matching.length - 1].i : matching[0].i;
    };

    ([1, 2, 3, 4] as const).forEach((bId) => {
      const cfg = effectiveConfig[bId];
      if (!cfg?.sub_1 || !cfg?.sub_2) return;
      const sIdx = findTokenIndex(cfg.sub_1.start_verse_key, cfg.sub_1.start_word_index || 1, false);
      const eIdx = findTokenIndex(cfg.sub_2.end_verse_key, cfg.sub_2.end_word_index || 999, true);
      const lo = Math.max(0, Math.min(sIdx, eIdx));
      const hi = Math.min(orderedTokens.length - 1, Math.max(sIdx, eIdx));
      for (let i = lo; i <= hi; i++) {
        const tok = orderedTokens[i];
        if (tok) {
          wordBlockMap.set(tok.key, bId);
          if (!firstWordKeyByBlock[bId]) {
            firstWordKeyByBlock[bId] = tok.key;
          }
        }
      }
    });
  } else {
    const split = splitPageInto4Blocks(pageNumber, verses, null);
    const verseToBlock = new Map<string, BlockId>();
    ([1, 2, 3, 4] as const).forEach((bId) => {
      (split[bId] || []).forEach((v) => {
        if (!verseToBlock.has(v.verse_key)) {
          verseToBlock.set(v.verse_key, bId);
        }
      });
    });

    orderedTokens.forEach((tok) => {
      const bId = verseToBlock.get(tok.verseKey) || 1;
      wordBlockMap.set(tok.key, bId);
      if (!firstWordKeyByBlock[bId]) {
        firstWordKeyByBlock[bId] = tok.key;
      }
    });
  }

  // Isi fallback kata yang belum terpetakan & tentukan warna blok untuk lingkaran nomor akhir ayat
  let runningBlock: BlockId = 1;
  verses.forEach((v) => {
    (v.words || []).forEach((w, idx) => {
      if (w.char_type_name === 'end') return;
      const wordPos = w.position ?? idx + 1;
      const key = `${v.verse_key}:${wordPos}`;
      const assigned = wordBlockMap.get(key);
      if (assigned) {
        runningBlock = assigned;
      } else {
        wordBlockMap.set(key, runningBlock);
        if (!firstWordKeyByBlock[runningBlock]) {
          firstWordKeyByBlock[runningBlock] = key;
        }
      }
    });
    verseEndBlockMap.set(v.verse_key, runningBlock);
  });

  return { wordBlockMap, verseEndBlockMap, firstWordKeyByBlock };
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
  refreshSignal = 0,
  onDataChanged,
  onSwitchToZiyadah,
  onOpenScheduleTab,
}: TikrarMurajaahProps) {
  const { user } = useUser();
  const { toast } = useToast();
  const { fontSize } = useFontSize();
  const todayKey = useMemo(() => summary?.todayKey || toDateKeyWIB(), [summary?.todayKey]);

  // Inventaris seluruh halaman yang sudah dihafal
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

  // Pengaturan Target & Jadwal Murajaah + Log Harian (tersimpan di DB & localStorage)
  const [settings, setSettings] = useState<MurajaahSettingsState>(DEFAULT_SETTINGS);
  const [draftSettings, setDraftSettings] = useState<MurajaahSettingsState>(DEFAULT_SETTINGS);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [dailyLogs, setDailyLogs] = useState<MurajaahDailyLogItem[]>([]);
  const [serverStreak, setServerStreak] = useState<number>(0);
  const [murajaahRefreshKey, setMurajaahRefreshKey] = useState<number>(0);

  // Daftar halaman yang menjadi kolam Wird Murajaah (mengikuti Fokus Juz/Rentang bila dipilih)
  const wirdPoolPages = useMemo(() => {
    if (settings.focusJuz) {
      const r = getJuzPageRange(settings.focusJuz);
      const lo = settings.focusStartPage ? Math.max(r.startPage, settings.focusStartPage) : r.startPage;
      const hi = settings.focusEndPage ? Math.min(r.endPage, settings.focusEndPage) : r.endPage;
      const inRange = memorizedPages.filter((p) => p >= lo && p <= hi);
      if (inRange.length > 0) return inRange;
      // Jika fokus juz belum tercatat di inventaris hafalan, tetap izinkan menjadi kolam fokus murajaah
      const arr: number[] = [];
      for (let p = lo; p <= hi; p++) arr.push(p);
      return arr;
    }
    return memorizedPages;
  }, [memorizedPages, settings.focusJuz, settings.focusStartPage, settings.focusEndPage]);

  // Pembagian Wird Murajaah sesuai pengaturan Qaribah & Ba'idah
  const { qaribahPages, baidahPages } = useMemo(() => {
    if (wirdPoolPages.length === 0) {
      return { qaribahPages: [] as number[], baidahPages: [] as number[] };
    }
    const targetJuz = settings.focusJuz || summary?.target?.juz;
    const sortedForQaribah = [...wirdPoolPages].sort((a, b) => {
      const aInTarget = targetJuz && getJuzForPage(a) === targetJuz ? 1 : 0;
      const bInTarget = targetJuz && getJuzForPage(b) === targetJuz ? 1 : 0;
      if (aInTarget !== bInTarget) return bInTarget - aInTarget;
      return b - a;
    });
    const qQuota = Math.max(1, settings.qaribahQuota || 5);
    const qaribah = sortedForQaribah.slice(0, Math.min(qQuota, sortedForQaribah.length)).sort((a, b) => a - b);
    const qaribahSet = new Set(qaribah);
    const older = wirdPoolPages.filter((p) => !qaribahSet.has(p));

    const bQuota = Math.max(0, settings.baidahQuota ?? 3);
    if (older.length === 0 || bQuota === 0) {
      return { qaribahPages: qaribah, baidahPages: [] as number[] };
    }
    const quota = Math.min(bQuota, older.length);
    const seed = computeDaySeed(todayKey);
    const startIdx = (seed * quota) % older.length;
    const baidah: number[] = [];
    for (let i = 0; i < quota; i++) {
      baidah.push(older[(startIdx + i) % older.length]);
    }
    return { qaribahPages: qaribah, baidahPages: baidah.sort((a, b) => a - b) };
  }, [wirdPoolPages, settings.focusJuz, settings.qaribahQuota, settings.baidahQuota, summary?.target?.juz, todayKey]);

  const defaultStartPage = useMemo(() => {
    if (initialPage && initialPage >= 1 && initialPage <= 604) return initialPage;
    if (qaribahPages.length > 0) return qaribahPages[0];
    if (memorizedPages.length > 0) return memorizedPages[0];
    if (summary?.target?.unlockedPage) return summary.target.unlockedPage;
    return 582;
  }, [initialPage, qaribahPages, memorizedPages, summary?.target?.unlockedPage]);

  const [page, setPage] = useState<number>(defaultStartPage);
  const [juz, setJuz] = useState<number>(() => getJuzForPage(defaultStartPage));
  const [activeSubTab, setActiveSubTab] = useState<'mushaf' | 'daily-report' | 'schedule' | 'progress'>('mushaf');
  const [counterGranularity, setCounterGranularity] = useState<'page' | 'blocks'>('page');

  // Mushaf Madinah 15 Baris & Pewarnaan 4 Blok states
  const initialCached = murajaahPageCache.get(defaultStartPage);
  const [verses, setVerses] = useState<Verse[]>(() => initialCached?.verses || []);
  const [customPageConfig, setCustomPageConfig] = useState<PageBlockConfig | null>(
    () => initialCached?.customPageConfig ?? null
  );
  const [loadingVerses, setLoadingVerses] = useState<boolean>(() => !initialCached);

  // Default: Latar 4 Blok menyala (background blok berwarna lembut, tulisan tetap hitam pekat), Tajwid opsional
  const [showBlockBg, setShowBlockBg] = useState<boolean>(true);
  const [showTajwid, setShowTajwid] = useState<boolean>(false);
  const [showTranslation, setShowTranslation] = useState<boolean>(false);
  const [bilGhaibMode, setBilGhaibMode] = useState<boolean>(false);
  const [peekedBlocks, setPeekedBlocks] = useState<Record<number, boolean>>({});
  const [soundOn, setSoundOn] = useState<boolean>(true);

  // Skala & viewport Mushaf Madinah 15 baris
  const mushafViewportRef = useRef<HTMLDivElement | null>(null);
  const mushafCanvasRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(360);
  const [canvasBaseHeight, setCanvasBaseHeight] = useState<number>(912);
  const [pageZoomFactor, setPageZoomFactor] = useState<number>(1);
  const prevFontSizeRef = useRef<number | null>(null);

  // Tooltip arti kata
  const [openWord, setOpenWord] = useState<string | null>(null);
  const [pinnedWord, setPinnedWord] = useState<string | null>(null);
  const hideWordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Audio Qari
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
      setActiveSubTab('mushaf');
    }
  }, [initialPage]);

  // Pilih otomatis halaman wird/hafalan pertama saat summary selesai dimuat
  const hasAutoSwitchedFilterRef = useRef(false);
  useEffect(() => {
    if (!hasAutoSwitchedFilterRef.current && memorizedPages.length > 0) {
      hasAutoSwitchedFilterRef.current = true;
      if (!initialPage && !memorizedSet.has(page)) {
        const nextP = qaribahPages[0] || memorizedPages[0];
        setPage(nextP);
        setJuz(getJuzForPage(nextP));
      }
    }
  }, [memorizedPages, memorizedSet, initialPage, page, qaribahPages]);

  // Hubungkan tombol - / + fontSize global di header ke zoom halaman Mushaf Madinah
  useEffect(() => {
    if (prevFontSizeRef.current === null) {
      prevFontSizeRef.current = fontSize;
      return;
    }
    const delta = fontSize - prevFontSizeRef.current;
    prevFontSizeRef.current = fontSize;
    if (delta !== 0) {
      setPageZoomFactor((prev) => {
        const next = prev + (delta / 2) * 0.12;
        return Math.max(0.85, Math.min(2.2, Number(next.toFixed(2))));
      });
    }
  }, [fontSize]);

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
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateMeasurements) : null;
    if (ro && mushafViewportRef.current) ro.observe(mushafViewportRef.current);
    if (ro && mushafCanvasRef.current) ro.observe(mushafCanvasRef.current);
    window.addEventListener('resize', updateMeasurements);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateMeasurements);
    };
  }, [verses, loadingVerses, activeSubTab]);

  // Load preferences & localStorage records
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setSoundOn(isTikrarSoundEnabled());
    setSelectedReciterId(getStoredReciterId());
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          setRecords(parsed);
        }
      }
      const rawSettings = localStorage.getItem(LOCAL_SETTINGS_KEY);
      if (rawSettings) {
        const parsedS = JSON.parse(rawSettings);
        if (parsedS && typeof parsedS === 'object') {
          const mergedS: MurajaahSettingsState = { ...DEFAULT_SETTINGS, ...parsedS };
          setSettings(mergedS);
          setDraftSettings(mergedS);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Load records, settings & dailyLogs from DB if logged in
  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await authFetch('/api/tikrar/murajaah', { cache: 'no-store' });
        if (!res.ok) return;
        const json = await res.json();
        if (cancelled || !json?.data) return;
        if (json.data.items) {
          setRecords((prev) => {
            const merged = { ...prev, ...json.data.items };
            try {
              localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(merged));
            } catch {}
            return merged;
          });
        }
        if (json.data.settings) {
          const s: MurajaahSettingsState = { ...DEFAULT_SETTINGS, ...json.data.settings };
          setSettings(s);
          setDraftSettings(s);
          try {
            localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(s));
          } catch {}
        }
        if (Array.isArray(json.data.dailyLogs)) {
          setDailyLogs(json.data.dailyLogs);
        }
        if (typeof json.data.stats?.streak === 'number') {
          setServerStreak(json.data.stats.streak);
        }
      } catch (e) {
        console.warn('Gagal memuat progres Murajaah:', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id, refreshSignal]);

  // Cleanup audio & timers
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (hideWordTimerRef.current) clearTimeout(hideWordTimerRef.current);
      Object.values(syncTimersRef.current).forEach(clearTimeout);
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

  // Fetch verses (termasuk line_number Mushaf Madinah 15 baris) + custom 4-block config halaman
  useEffect(() => {
    setPeekedBlocks({});
    setOpenWord(null);
    setPinnedWord(null);
    if (audioRef.current) {
      const cancelFn = (audioRef.current as any).__aqliCancel as (() => void) | undefined;
      if (cancelFn) cancelFn();
      audioRef.current.pause();
    }
    setPlayingVerseKey(null);
    setLoadingAudioKey(null);

    const cached = murajaahPageCache.get(page);
    if (cached) {
      setVerses(cached.verses);
      setCustomPageConfig(cached.customPageConfig);
      setLoadingVerses(false);
      return;
    }

    let active = true;
    setLoadingVerses(true);
    (async () => {
      try {
        const [versesRes, blocksRes] = await Promise.all([
          fetch(
            `https://api.quran.com/api/v4/verses/by_page/${page}?language=id&words=true&word_fields=text_uthmani,text_uthmani_tajweed,line_number,page_number&word_translation_language=id&translations=33&fields=text_uthmani,text_uthmani_tajweed`
          ),
          fetch(`/api/tikrar/blocks?page=${page}`).catch(() => null),
        ]);

        if (!versesRes.ok) throw new Error('Gagal memuat ayat');
        const data = await versesRes.json();
        const blocksJson =
          blocksRes && blocksRes.ok ? await blocksRes.json().catch(() => null) : null;
        const nextConfig: PageBlockConfig | null =
          blocksJson?.success && blocksJson?.config ? blocksJson.config : null;

        if (active && Array.isArray(data?.verses)) {
          murajaahPageCache.set(page, {
            verses: data.verses,
            customPageConfig: nextConfig,
          });
          setVerses(data.verses);
          setCustomPageConfig(nextConfig);
          const surahs = Array.from(
            new Set<number>(data.verses.map((v: Verse) => Number(v.verse_key.split(':')[0]) || 1))
          );
          surahs.forEach((sId) => prefetchMp3QuranSurahTimings(selectedReciterId, sId));
        }
      } catch (err) {
        console.error('Gagal memuat ayat Mushaf Madinah Murajaah:', err);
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
    () => records[page] || createEmptyRecord(page, settings.defaultTargetReps || 5),
    [records, page, settings.defaultTargetReps]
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
          const res = await authFetch('/api/tikrar/murajaah', {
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
          if (res.ok) {
            setMurajaahRefreshKey((k) => k + 1);
          }
        } catch (e) {
          console.warn('Gagal menyimpan counter Murajaah ke server:', e);
        }
      }, 280);
    },
    [user?.id]
  );

  const handleSaveSettings = async (openMushafAfter = false) => {
    setIsSavingSettings(true);
    const cleaned: MurajaahSettingsState = {
      defaultTargetReps: Math.max(1, Math.min(100, Number(draftSettings.defaultTargetReps) || 5)),
      dailyPageTarget: Math.max(1, Math.min(30, Number(draftSettings.dailyPageTarget) || 3)),
      qaribahQuota: Math.max(1, Math.min(20, Number(draftSettings.qaribahQuota) || 5)),
      baidahQuota: Math.max(0, Math.min(20, Number(draftSettings.baidahQuota ?? 3))),
      activeDaysPerWeek: Math.max(1, Math.min(7, Number(draftSettings.activeDaysPerWeek) || 5)),
      focusJuz: draftSettings.focusJuz || null,
      focusStartPage: draftSettings.focusJuz ? draftSettings.focusStartPage : null,
      focusEndPage: draftSettings.focusJuz ? draftSettings.focusEndPage : null,
    };

    try {
      setSettings(cleaned);
      setDraftSettings(cleaned);
      try {
        localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(cleaned));
      } catch {}

      if (user?.id) {
        const res = await authFetch('/api/tikrar/murajaah', {
          method: 'POST',
          body: JSON.stringify({
            action: 'save_settings',
            default_target_reps: cleaned.defaultTargetReps,
            daily_page_target: cleaned.dailyPageTarget,
            qaribah_quota: cleaned.qaribahQuota,
            baidah_quota: cleaned.baidahQuota,
            active_days_per_week: cleaned.activeDaysPerWeek,
            focus_juz: cleaned.focusJuz,
            focus_start_page: cleaned.focusStartPage,
            focus_end_page: cleaned.focusEndPage,
          }),
        });
        if (!res.ok) {
          throw new Error('Gagal menyimpan ke server');
        }
        setMurajaahRefreshKey((k) => k + 1);
      }

      if (cleaned.focusJuz) {
        const range = getJuzPageRange(cleaned.focusJuz);
        const startP = cleaned.focusStartPage || range.startPage;
        if (openMushafAfter) {
          navigateToPage(startP);
        }
      }

      toast({
        title: 'Target & Jadwal Murajaah Disimpan',
        description: `Target harian ${cleaned.dailyPageTarget} hal/hari (${cleaned.defaultTargetReps}x putaran/hal) telah aktif.`,
      });

      if (openMushafAfter) {
        setActiveSubTab('mushaf');
      }
    } catch (e: any) {
      toast({
        variant: 'destructive',
        title: 'Gagal Menyimpan Target Murajaah',
        description: e?.message || 'Periksa koneksi internet lalu coba lagi.',
      });
    } finally {
      setIsSavingSettings(false);
    }
  };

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

  const handleIncrementBlock = (blockId: BlockId) => {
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

  const handleDecrementBlock = (blockId: BlockId) => {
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

  const blockVerses = useMemo(
    () => splitPageInto4Blocks(page, verses, customPageConfig),
    [page, verses, customPageConfig]
  );

  // Pemetaan warna blok per kata & akhir ayat di atas 15 baris Mushaf Madinah
  const { wordBlockMap, verseEndBlockMap, firstWordKeyByBlock } = useMemo(
    () => buildWordBlockAssignment(page, verses, customPageConfig),
    [page, verses, customPageConfig]
  );

  // Susunan 15 baris standar Mushaf Madinah
  const mushafLines = useMemo(() => buildMushafLines(verses), [verses]);
  const lineNumbers = useMemo(() => {
    const maxLine = Math.max(15, ...Array.from(mushafLines.keys()));
    if (page === 1 || page === 2) {
      return Array.from(mushafLines.keys()).sort((a, b) => a - b);
    }
    return Array.from({ length: maxLine }, (_, i) => i + 1);
  }, [mushafLines, page]);

  const isCenteredSpecialPage = page === 1 || page === 2;
  const surahName = useMemo(() => getSurahNameForPage(page), [page]);
  const pageSurahRangeLabel = useMemo(() => getPageSurahRangeLabel(verses), [verses]);

  const fitScale = useMemo(() => {
    const usableWidth = Math.max(280, Math.min(viewportWidth, 600));
    return usableWidth / MUSHAF_CANVAS_WIDTH;
  }, [viewportWidth]);

  const effectivePageScale = fitScale * pageZoomFactor;
  const scaledWidth = Math.round(MUSHAF_CANVAS_WIDTH * effectivePageScale);
  const scaledHeight = Math.round(canvasBaseHeight * effectivePageScale);
  const zoomPercentage = Math.round(pageZoomFactor * 100);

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
  }, [wirdCombined, page, records, todayKey]);

  const openPageInMushaf = useCallback(
    (nextP: number) => {
      navigateToPage(nextP);
      setActiveSubTab('mushaf');
    },
    [navigateToPage]
  );

  const wirdCompletedTodayCount = useMemo(
    () => wirdCombined.filter((p) => records[p]?.lastCycleDate === todayKey).length,
    [wirdCombined, records, todayKey]
  );

  const groupedMemorizedByJuz = useMemo(() => {
    const map = new Map<number, number[]>();
    memorizedPages.forEach((p) => {
      const j = getJuzForPage(p);
      if (!map.has(j)) map.set(j, []);
      map.get(j)!.push(p);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [memorizedPages]);

  const memorizedJuzSet = useMemo(
    () => new Set<number>(groupedMemorizedByJuz.map(([j]) => j)),
    [groupedMemorizedByJuz]
  );

  const completedTodayPages = useMemo(
    () =>
      Object.values(records)
        .filter((r) => r.lastCycleDate === todayKey)
        .map((r) => r.pageNumber)
        .sort((a, b) => a - b),
    [records, todayKey]
  );

  const recentMurajaahRecords = useMemo(
    () =>
      Object.values(records)
        .filter((r) => r.totalReps > 0 || r.cycleCount > 0)
        .sort((a, b) => {
          const da = a.lastCycleDate || '';
          const db = b.lastCycleDate || '';
          if (da !== db) return db.localeCompare(da);
          return b.totalReps - a.totalReps;
        })
        .slice(0, 12),
    [records]
  );

  const reviewedMemorizedCount = useMemo(
    () => memorizedPages.filter((p) => (records[p]?.cycleCount || 0) > 0).length,
    [memorizedPages, records]
  );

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

  const togglePeekBlock = (bId: BlockId) => {
    setPeekedBlocks((prev) => ({ ...prev, [bId]: !prev[bId] }));
  };

  return (
    <div className="space-y-5 pb-24">
      {/* 4 Sub-tab Mode Murajaah — Posisi, urutan, ikon & tinggi sejajar 1:1 dengan Mode Ziyadah */}
      <div
        role="tablist"
        aria-label="Sub-tab Mode Murajaah"
        className="grid w-full grid-cols-4 h-10 sm:h-11 bg-muted/50 p-1 rounded-xl gap-1 text-muted-foreground"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'mushaf'}
          onClick={() => setActiveSubTab('mushaf')}
          className={cn(
            'inline-flex items-center justify-center font-bold gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap truncate',
            activeSubTab === 'mushaf'
              ? 'bg-primary text-white shadow-sm'
              : 'hover:text-foreground'
          )}
        >
          <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="sm:hidden">Mushaf</span>
          <span className="hidden sm:inline">Mushaf &amp; Counter</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'daily-report'}
          onClick={() => setActiveSubTab('daily-report')}
          className={cn(
            'inline-flex items-center justify-center font-bold gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap truncate',
            activeSubTab === 'daily-report'
              ? 'bg-primary text-white shadow-sm'
              : 'hover:text-foreground'
          )}
        >
          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="sm:hidden">Rekap</span>
          <span className="hidden sm:inline">Rekap &amp; Grup</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'schedule'}
          onClick={() => setActiveSubTab('schedule')}
          className={cn(
            'inline-flex items-center justify-center font-bold gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap truncate',
            activeSubTab === 'schedule'
              ? 'bg-primary text-white shadow-sm'
              : 'hover:text-foreground'
          )}
        >
          <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="sm:hidden">Jadwal</span>
          <span className="hidden sm:inline">Target &amp; Jadwal</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeSubTab === 'progress'}
          onClick={() => setActiveSubTab('progress')}
          className={cn(
            'inline-flex items-center justify-center font-bold gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap truncate',
            activeSubTab === 'progress'
              ? 'bg-primary text-white shadow-sm'
              : 'hover:text-foreground'
          )}
        >
          <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="sm:hidden">Itqan</span>
          <span className="hidden sm:inline">Itqan 30 Juz</span>
        </button>
      </div>

      {/* =====================================================================
          SUB-TAB 2: REKAP & GRUP (Rekap Pribadi Murajaah + Heatmap Grup Bulanan)
          ===================================================================== */}
      {activeSubTab === 'daily-report' && (
        <div className="space-y-6">
          {/* Rekap Pribadi Murajaah */}
          <Card className="border-2 border-primary/15 bg-white shadow-sm rounded-2xl overflow-hidden">
            <CardContent className="p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className="bg-primary text-white border-none text-[10px] font-black uppercase tracking-wider">
                      Rekap Murajaah Pribadi
                    </Badge>
                    {statsSummary.completedToday >= settings.dailyPageTarget ? (
                      <Badge className="bg-[#D4AF37] text-stone-950 border-none text-[10px] font-black">
                        ✓ Target Harian Tercapai
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="border-primary/30 text-primary text-[10px] font-bold">
                        Sisa {Math.max(0, settings.dailyPageTarget - statsSummary.completedToday)} Hal lagi hari ini
                      </Badge>
                    )}
                  </div>
                  <h3 className="text-lg sm:text-xl font-black text-stone-900 font-headline">
                    Capaian Murajaah {salutation}
                  </h3>
                  <p className="text-xs text-stone-600 leading-relaxed">
                    Target harian aktif: <strong>{settings.dailyPageTarget} halaman/hari</strong> • Default{' '}
                    <strong>{settings.defaultTargetReps}x putaran</strong> •{' '}
                    <strong>{settings.activeDaysPerWeek} hari/pekan</strong>.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setActiveSubTab('schedule')}
                    className="h-9 px-3.5 rounded-xl text-xs font-black border-primary/25 text-primary hover:bg-primary/5"
                  >
                    <CalendarDays className="w-3.5 h-3.5 mr-1.5" /> Atur Target
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => openPageInMushaf(nextWirdPage || page)}
                    className="h-9 px-4 rounded-xl text-xs font-black bg-primary hover:bg-primary/90 text-white"
                  >
                    Lanjut Hal. {nextWirdPage || page} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-stone-600">Progres Target Halaman Hari Ini</span>
                  <span className="text-primary font-black">
                    {statsSummary.completedToday}/{settings.dailyPageTarget} Halaman (
                    {Math.min(100, Math.round((statsSummary.completedToday / Math.max(1, settings.dailyPageTarget)) * 100))}%)
                  </span>
                </div>
                <Progress
                  value={Math.min(
                    100,
                    Math.round((statsSummary.completedToday / Math.max(1, settings.dailyPageTarget)) * 100)
                  )}
                  className="h-2.5 bg-stone-100 [&>div]:bg-primary"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-primary/[0.04] border border-primary/15 p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary/80 block">
                    Tuntas Hari Ini
                  </span>
                  <span className="text-lg font-black text-primary">
                    {statsSummary.completedToday}{' '}
                    <small className="text-xs font-bold text-stone-500">/ {settings.dailyPageTarget} Hal</small>
                  </span>
                </div>
                <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900/75 block">
                    Streak Murajaah
                  </span>
                  <span className="text-lg font-black text-[#996515] inline-flex items-center gap-1">
                    <Flame className="w-4 h-4 text-orange-600 fill-orange-500" /> {serverStreak}h
                  </span>
                </div>
                <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                    Total Siklus
                  </span>
                  <span className="text-lg font-black text-stone-900">#{statsSummary.totalCycles}</span>
                </div>
                <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                    Total Putaran
                  </span>
                  <span className="text-lg font-black text-stone-900">{statsSummary.totalReps}x</span>
                </div>
              </div>

              {/* Halaman tuntas hari ini + Riwayat terakhir */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                <div className="rounded-xl border border-stone-200/90 bg-stone-50/50 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-stone-900">
                      Halaman Tuntas Hari Ini ({completedTodayPages.length})
                    </span>
                    <span className="text-[10.5px] font-semibold text-stone-500">{formatDateID(todayKey)}</span>
                  </div>
                  {completedTodayPages.length === 0 ? (
                    <p className="text-xs text-stone-500 leading-relaxed">
                      Belum ada halaman yang selesai 1 siklus penuh hari ini. Mulai murajaah dari tab{' '}
                      <strong>Mushaf &amp; Counter</strong>.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {completedTodayPages.map((p) => (
                        <button
                          key={`done-today-${p}`}
                          type="button"
                          onClick={() => openPageInMushaf(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-black bg-amber-100 text-amber-950 border border-[#D4AF37] hover:bg-amber-200/70 transition-colors"
                        >
                          <Check className="w-3 h-3 text-primary" />
                          <span>Hal. {p}</span>
                          <span className="text-[10px] opacity-75">#{records[p]?.cycleCount || 1}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-stone-200/90 bg-stone-50/50 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-stone-900">
                      Riwayat Murajaah Terakhir
                    </span>
                    <span className="text-[10.5px] font-semibold text-stone-500">
                      {dailyLogs.length > 0 ? `${dailyLogs.length} hari tercatat` : `${recentMurajaahRecords.length} hal`}
                    </span>
                  </div>
                  {dailyLogs.length > 0 ? (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                      {dailyLogs.slice(0, 7).map((dl) => {
                        const met =
                          dl.pagesCompleted.length >= settings.dailyPageTarget ||
                          dl.cyclesCompleted >= settings.dailyPageTarget;
                        return (
                          <div
                            key={`dlog-${dl.date}`}
                            className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs bg-white px-2.5 py-2 rounded-lg border border-stone-200/80"
                          >
                            <span className="font-bold text-stone-700">{formatDateID(dl.date)}</span>
                            <div className="flex items-center gap-2 ml-auto shrink-0">
                              <span className="text-[11px] font-semibold text-stone-500">
                                {dl.pagesCompleted.length} hal • {dl.repsCount}x
                              </span>
                              <span
                                className={cn(
                                  'text-[10px] font-black px-1.5 py-0.5 rounded-full',
                                  met
                                    ? 'bg-[#D4AF37] text-stone-950'
                                    : 'bg-stone-100 text-stone-600'
                                )}
                              >
                                {met ? '✓ Target' : 'Aktif'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : recentMurajaahRecords.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {recentMurajaahRecords.slice(0, 8).map((r) => (
                        <button
                          key={`rec-${r.pageNumber}`}
                          type="button"
                          onClick={() => openPageInMushaf(r.pageNumber)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-white text-stone-800 border border-stone-200 hover:border-primary/40"
                        >
                          <span>Hal. {r.pageNumber}</span>
                          <span className="text-[10px] text-primary font-black">#{r.cycleCount}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-stone-500">
                      Riwayat harian akan otomatis muncul setelah mulai menekan counter Murajaah.
                    </p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Heatmap & Peringkat Keaktifan Grup Murajaah */}
          <TikrarGroupHeatmap
            mode="murajaah"
            refreshSignal={refreshSignal + murajaahRefreshKey}
          />
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 3: TARGET & JADWAL MURAJAAH (Pengaturan Target + Wird Harian + Hafalan Lama)
          ===================================================================== */}
      {activeSubTab === 'schedule' && (
        <div className="space-y-5">
          {/* 1. Pengaturan Target Murajaah Harian */}
          <Card className="border-2 border-primary/15 bg-white shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="bg-primary/5 border-b border-primary/10 pb-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Target className="w-5 h-5 text-primary" />
                    <CardTitle className="text-base sm:text-lg font-black font-headline text-stone-900">
                      Target &amp; Jadwal Murajaah Harian
                    </CardTitle>
                  </div>
                  <p className="text-xs text-stone-600">
                    Tentukan target halaman per hari, jumlah putaran default, porsi Qaribah &amp; Ba&apos;idah, serta fokus Juz. Target ini digunakan untuk jadwal Wird dan rekap grup Murajaah.
                  </p>
                </div>
                <Badge className="bg-[#D4AF37] text-stone-950 border-none text-[10px] font-black self-start sm:self-center shrink-0">
                  {draftSettings.dailyPageTarget} Hal/Hari • {draftSettings.defaultTargetReps}x/Hal
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Target Halaman per Hari */}
                <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 space-y-2">
                  <label className="text-xs font-black text-stone-800 block">
                    1. Target Halaman Tuntas per Hari
                  </label>
                  <p className="text-[11px] text-stone-500">
                    Batas harian agar status hari ini di Rekap &amp; Heatmap Grup menjadi target tercapai.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {DAILY_PAGE_TARGET_PRESETS.map((n) => (
                      <button
                        key={`dpt-${n}`}
                        type="button"
                        onClick={() => setDraftSettings((s) => ({ ...s, dailyPageTarget: n }))}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-xs font-black border transition-all',
                          draftSettings.dailyPageTarget === n
                            ? 'bg-primary text-white border-primary shadow-xs'
                            : 'bg-white text-stone-700 border-stone-200 hover:border-primary/40'
                        )}
                      >
                        {n} Hal
                      </button>
                    ))}
                  </div>
                </div>

                {/* Default Putaran per Halaman */}
                <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 space-y-2">
                  <label className="text-xs font-black text-stone-800 block">
                    2. Default Putaran per Halaman (1 Siklus)
                  </label>
                  <p className="text-[11px] text-stone-500">
                    Berapa kali pengulangan sebelum 1 halaman dinyatakan tuntas 1 siklus murajaah.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {TARGET_PRESETS.map((n) => (
                      <button
                        key={`dtr-${n}`}
                        type="button"
                        onClick={() => setDraftSettings((s) => ({ ...s, defaultTargetReps: n }))}
                        className={cn(
                          'px-3 py-1.5 rounded-lg text-xs font-black border transition-all',
                          draftSettings.defaultTargetReps === n
                            ? 'bg-primary text-white border-primary shadow-xs'
                            : 'bg-white text-stone-700 border-stone-200 hover:border-primary/40'
                        )}
                      >
                        {n}x / siklus
                      </button>
                    ))}
                  </div>
                </div>

                {/* Porsi Wird Qaribah & Ba'idah */}
                <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 space-y-3">
                  <label className="text-xs font-black text-stone-800 block">
                    3. Komposisi Jadwal Wird Harian
                  </label>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-primary">
                        Qaribah (Hafalan Terbaru):
                      </span>
                      <div className="flex items-center gap-1">
                        {QARIBAH_QUOTA_PRESETS.map((n) => (
                          <button
                            key={`qq-${n}`}
                            type="button"
                            onClick={() => setDraftSettings((s) => ({ ...s, qaribahQuota: n }))}
                            className={cn(
                              'px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all',
                              draftSettings.qaribahQuota === n
                                ? 'bg-primary text-white border-primary'
                                : 'bg-white text-stone-700 border-stone-200'
                            )}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-[#996515]">
                        Ba&apos;idah (Rotasi Harian Lama):
                      </span>
                      <div className="flex items-center gap-1">
                        {BAIDAH_QUOTA_PRESETS.map((n) => (
                          <button
                            key={`bq-${n}`}
                            type="button"
                            onClick={() => setDraftSettings((s) => ({ ...s, baidahQuota: n }))}
                            className={cn(
                              'px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all',
                              draftSettings.baidahQuota === n
                                ? 'bg-primary text-white border-primary'
                                : 'bg-white text-stone-700 border-stone-200'
                            )}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Hari Aktif & Fokus Juz */}
                <div className="rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-black text-stone-800 block">
                      4. Hari Aktif / Pekan &amp; Fokus Cakupan Juz
                    </label>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="text-[11px] font-bold text-stone-600">Target hari aktif/pekan:</span>
                      <div className="flex items-center gap-1">
                        {ACTIVE_DAYS_PRESETS.map((d) => (
                          <button
                            key={`adp-${d}`}
                            type="button"
                            onClick={() => setDraftSettings((s) => ({ ...s, activeDaysPerWeek: d }))}
                            className={cn(
                              'px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all',
                              draftSettings.activeDaysPerWeek === d
                                ? 'bg-primary text-white border-primary'
                                : 'bg-white text-stone-700 border-stone-200'
                            )}
                          >
                            {d}h
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <select
                      aria-label="Fokus Juz Murajaah"
                      value={draftSettings.focusJuz ?? ''}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : null;
                        if (!val) {
                          setDraftSettings((s) => ({
                            ...s,
                            focusJuz: null,
                            focusStartPage: null,
                            focusEndPage: null,
                          }));
                        } else {
                          const r = getJuzPageRange(val);
                          setDraftSettings((s) => ({
                            ...s,
                            focusJuz: val,
                            focusStartPage: r.startPage,
                            focusEndPage: r.endPage,
                          }));
                        }
                      }}
                      className="h-9 rounded-xl border border-stone-300 bg-white px-2.5 text-xs font-bold text-stone-800 sm:col-span-3"
                    >
                      <option value="">Semua Halaman Hafalan (Otomatis)</option>
                      {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
                        const r = getJuzPageRange(j);
                        return (
                          <option key={`fj-${j}`} value={j}>
                            Fokus Juz {j} (Hal. {r.startPage}–{r.endPage}){memorizedJuzSet.has(j) ? ' ★' : ''}
                          </option>
                        );
                      })}
                    </select>
                    {draftSettings.focusJuz && (
                      <>
                        <div className="flex items-center gap-1.5 sm:col-span-3">
                          <span className="text-[11px] font-bold text-stone-600 whitespace-nowrap">Rentang Hal.:</span>
                          <input
                            type="number"
                            min={getJuzPageRange(draftSettings.focusJuz).startPage}
                            max={getJuzPageRange(draftSettings.focusJuz).endPage}
                            value={draftSettings.focusStartPage ?? getJuzPageRange(draftSettings.focusJuz).startPage}
                            onChange={(e) =>
                              setDraftSettings((s) => ({
                                ...s,
                                focusStartPage: Number(e.target.value) || null,
                              }))
                            }
                            className="h-8 w-20 rounded-lg border border-stone-300 bg-white px-2 text-xs font-black text-center text-primary"
                          />
                          <span className="text-xs font-bold text-stone-400">s/d</span>
                          <input
                            type="number"
                            min={getJuzPageRange(draftSettings.focusJuz).startPage}
                            max={getJuzPageRange(draftSettings.focusJuz).endPage}
                            value={draftSettings.focusEndPage ?? getJuzPageRange(draftSettings.focusJuz).endPage}
                            onChange={(e) =>
                              setDraftSettings((s) => ({
                                ...s,
                                focusEndPage: Number(e.target.value) || null,
                              }))
                            }
                            className="h-8 w-20 rounded-lg border border-stone-300 bg-white px-2 text-xs font-black text-center text-primary"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-stone-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSavingSettings}
                  onClick={() => handleSaveSettings(false)}
                  className="h-10 px-4 rounded-xl text-xs font-black border-primary/25 text-primary hover:bg-primary/5"
                >
                  {isSavingSettings ? (
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  Simpan Target
                </Button>
                <Button
                  type="button"
                  size="sm"
                  disabled={isSavingSettings}
                  onClick={() => handleSaveSettings(true)}
                  className="h-10 px-5 rounded-xl text-xs font-black bg-primary hover:bg-primary/90 text-white"
                >
                  {isSavingSettings ? (
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  ) : (
                    <BookOpen className="w-3.5 h-3.5 mr-1.5" />
                  )}
                  Simpan &amp; Buka Mushaf
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* 2. Jadwal Wird Murajaah Hari Ini (Qaribah & Ba'idah) */}
          <Card className="border border-stone-200 bg-white shadow-sm rounded-2xl overflow-hidden">
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm sm:text-base font-black text-stone-900">
                      Jadwal Wird Hari Ini ({wirdCompletedTodayCount}/{wirdCombined.length} Tuntas)
                    </h4>
                    {settings.focusJuz && (
                      <Badge className="bg-amber-100 text-amber-950 border border-amber-300 text-[10px] font-black">
                        Fokus Juz {settings.focusJuz}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-stone-500">
                    Ketuk halaman mana saja untuk langsung membukanya di tab <strong>Mushaf &amp; Counter</strong>.
                  </p>
                </div>
                {wirdCombined.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => openPageInMushaf(nextWirdPage || wirdCombined[0])}
                    className="bg-primary hover:bg-primary/90 text-white font-black text-xs h-9 px-4 rounded-xl shrink-0"
                  >
                    Mulai Hal. {nextWirdPage || wirdCombined[0]} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                  </Button>
                )}
              </div>

              {wirdCombined.length === 0 ? (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950 leading-relaxed">
                  Belum ada halaman di inventaris hafalan otomatis. Daftarkan hafalan lama {salutation} pada formulir di bawah, atau pilih{' '}
                  <strong>Fokus Juz</strong> di atas untuk langsung menyusun jadwal Wird harian.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* Qaribah */}
                  <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-primary flex items-center gap-1.5">
                        <Flame className="w-3.5 h-3.5 text-primary" /> Qaribah ({qaribahPages.length} Hal Terbaru)
                      </span>
                      <span className="text-[10px] font-bold text-primary/80">
                        Target {settings.defaultTargetReps}x/hal
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {qaribahPages.map((p) => {
                        const rec = records[p];
                        const doneToday = rec?.lastCycleDate === todayKey;
                        const active = p === page;
                        const countNow = rec?.currentCount || 0;
                        const targetNow = rec?.targetReps || settings.defaultTargetReps;
                        return (
                          <button
                            key={`sched-q-${p}`}
                            type="button"
                            onClick={() => openPageInMushaf(p)}
                            className={cn(
                              'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all',
                              doneToday
                                ? 'bg-amber-50 border-[#D4AF37]'
                                : active
                                ? 'bg-white border-primary/40 shadow-2xs'
                                : 'bg-white border-stone-200 hover:border-primary/35'
                            )}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-black text-stone-900 truncate">
                                Hal. {p} • QS. {getSurahNameForPage(p)}
                              </div>
                              <div className="text-[10px] font-semibold text-stone-500">
                                Juz {getJuzForPage(p)} •{' '}
                                {doneToday
                                  ? `Tuntas hari ini (#${rec?.cycleCount || 1})`
                                  : `${countNow}/${targetNow}x${rec?.cycleCount ? ` • Siklus #${rec.cycleCount}` : ''}`}
                              </div>
                            </div>
                            {doneToday ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4AF37] text-stone-950 text-[10px] font-black shrink-0">
                                <Check className="w-3 h-3" /> Tuntas
                              </span>
                            ) : (
                              <span className="text-[10.5px] font-black text-primary shrink-0">
                                Buka →
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Ba'idah */}
                  <div className="rounded-xl border border-amber-300/80 bg-amber-50/40 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-amber-950 flex items-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5 text-[#996515]" /> Ba&apos;idah ({baidahPages.length} Rotasi Lama)
                      </span>
                      <span className="text-[10px] font-bold text-[#996515]">Rotasi otomatis harian</span>
                    </div>
                    {baidahPages.length === 0 ? (
                      <p className="text-xs text-stone-500 py-2">
                        Semua halaman pada cakupan saat ini sudah masuk di kolom Qaribah.
                      </p>
                    ) : (
                      <div className="space-y-1.5">
                        {baidahPages.map((p) => {
                          const rec = records[p];
                          const doneToday = rec?.lastCycleDate === todayKey;
                          const active = p === page;
                          const countNow = rec?.currentCount || 0;
                          const targetNow = rec?.targetReps || settings.defaultTargetReps;
                          return (
                            <button
                              key={`sched-b-${p}`}
                              type="button"
                              onClick={() => openPageInMushaf(p)}
                              className={cn(
                                'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all',
                                doneToday
                                  ? 'bg-amber-100/70 border-[#D4AF37]'
                                  : active
                                  ? 'bg-white border-primary/40 shadow-2xs'
                                  : 'bg-white border-stone-200 hover:border-amber-400/70'
                              )}
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-black text-stone-900 truncate">
                                  Hal. {p} • QS. {getSurahNameForPage(p)}
                                </div>
                                <div className="text-[10px] font-semibold text-stone-500">
                                  Juz {getJuzForPage(p)} •{' '}
                                  {doneToday
                                    ? `Tuntas hari ini (#${rec?.cycleCount || 1})`
                                    : `${countNow}/${targetNow}x${rec?.cycleCount ? ` • Siklus #${rec.cycleCount}` : ''}`}
                                </div>
                              </div>
                              {doneToday ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#D4AF37] text-stone-950 text-[10px] font-black shrink-0">
                                  <Check className="w-3 h-3" /> Tuntas
                                </span>
                              ) : (
                                <span className="text-[10.5px] font-black text-[#996515] shrink-0">
                                  Buka →
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. Catat Hafalan Lama langsung dari Tab Target & Jadwal Murajaah */}
          <Card className="border border-stone-200 bg-white shadow-sm rounded-2xl overflow-hidden">
            <CardContent className="p-4 sm:p-5">
              <TikrarPriorHafalanForm
                onSaved={() => {
                  onDataChanged?.();
                }}
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 4: ITQAN 30 JUZ (Peta 30 Juz + Inventaris Siklus + Jelajah Bebas)
          ===================================================================== */}
      {activeSubTab === 'progress' && (
        <div className="space-y-6">
          {/* Baris 1: Peta Itqan 30 Juz & Panel Ringkas (Sejajar dengan Mode Ziyadah) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-8">
              <Card className="border-none shadow-xl bg-card overflow-hidden">
                <CardHeader className="bg-primary/5 border-b border-primary/10">
                  <div className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-[#D4AF37]" />
                    <CardTitle className="text-lg font-headline">
                      Itqan 30 Juz: Dihafal, Diuji &amp; Mutqin
                    </CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="pt-8">
                  <HifzProgressChart refreshSignal={refreshSignal} />
                </CardContent>
              </Card>
            </div>

            <div className="md:col-span-4 space-y-4">
              <Card className="border-primary/15 shadow-md overflow-hidden">
                <CardHeader className="bg-primary text-white py-4">
                  <CardTitle className="text-base font-headline flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-[#D4AF37]" /> Cakupan Murajaah
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-bold text-stone-600">Sudah Di-murajaah</span>
                    <span className="text-lg font-black text-primary">
                      {reviewedMemorizedCount}/{memorizedPages.length} <small className="text-xs font-bold text-stone-500">Hal</small>
                    </span>
                  </div>
                  <Progress
                    value={
                      memorizedPages.length > 0
                        ? Math.round((reviewedMemorizedCount / memorizedPages.length) * 100)
                        : 0
                    }
                    className="h-2 bg-stone-100 [&>div]:bg-[#D4AF37]"
                  />
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div className="rounded-xl bg-stone-50 border border-stone-200/80 p-2.5">
                      <span className="text-[10px] font-bold uppercase text-stone-500 block">Total Siklus</span>
                      <span className="text-sm font-black text-primary">#{statsSummary.totalCycles}</span>
                    </div>
                    <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-2.5">
                      <span className="text-[10px] font-bold uppercase text-amber-900/70 block">Total Putaran</span>
                      <span className="text-sm font-black text-[#996515]">{statsSummary.totalReps}x</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-primary/10 shadow-md">
                <CardHeader className="bg-primary/5 border-b border-primary/10 py-3.5">
                  <CardTitle className="text-base font-headline text-primary">Uji Teori Tajwid</CardTitle>
                </CardHeader>
                <CardContent className="pt-4">
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Periksa pemahaman teori tajwid {salutation} untuk memperkuat ketepatan bacaan saat Murajaah.
                  </p>
                </CardContent>
                <CardFooter>
                  <Button
                    asChild
                    className="w-full bg-[#D4AF37] text-black hover:bg-[#D4AF37]/90 font-bold h-11"
                  >
                    <Link href="/tikrar/quiz">Mulai Kuis Teori</Link>
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>

          {/* Baris 2: Inventaris Halaman Hafalan & Siklus per Juz */}
          {groupedMemorizedByJuz.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h4 className="text-sm font-black text-stone-900">
                  Inventaris Halaman Hafalan &amp; Siklus Murajaah ({memorizedPages.length} Hal)
                </h4>
                <span className="text-[11px] font-semibold text-stone-500">
                  Ketuk halaman untuk langsung Murajaah
                </span>
              </div>
              {groupedMemorizedByJuz.map(([juzNum, pagesInJuz]) => {
                const doneInJuz = pagesInJuz.filter((p) => records[p]?.lastCycleDate === todayKey).length;
                return (
                  <Card
                    key={`mem-juz-${juzNum}`}
                    className="border border-stone-200 bg-white shadow-sm rounded-2xl overflow-hidden"
                  >
                    <div className="px-4 py-2.5 bg-stone-50 border-b border-stone-200/80 flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-primary">
                        Juz {juzNum} • {pagesInJuz.length} Halaman Hafal
                      </span>
                      {doneInJuz > 0 && (
                        <Badge className="bg-amber-100 text-amber-950 border border-[#D4AF37]/60 text-[10px] font-black">
                          ✓ {doneInJuz} Tuntas Hari Ini
                        </Badge>
                      )}
                    </div>
                    <CardContent className="p-3">
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
                        {pagesInJuz.map((p) => {
                          const rec = records[p];
                          const doneToday = rec?.lastCycleDate === todayKey;
                          const active = p === page;
                          return (
                            <button
                              key={`all-${p}`}
                              type="button"
                              onClick={() => openPageInMushaf(p)}
                              className={cn(
                                'flex flex-col items-start gap-0.5 p-2.5 rounded-xl border text-left transition-all',
                                active
                                  ? 'bg-primary text-white border-primary shadow-sm'
                                  : doneToday
                                  ? 'bg-amber-50 text-amber-950 border-[#D4AF37] hover:bg-amber-100/70'
                                  : 'bg-stone-50/80 text-stone-800 border-stone-200 hover:bg-white hover:border-primary/40'
                              )}
                            >
                              <div className="flex items-center justify-between w-full gap-1">
                                <span className="text-xs font-black">Hal. {p}</span>
                                <span className="flex items-center gap-0.5 text-[10px] font-black">
                                  {rec?.cycleCount ? `#${rec.cycleCount}` : ''}
                                  {doneToday && <Check className="w-3 h-3" />}
                                </span>
                              </div>
                              <span
                                className={cn(
                                  'text-[10px] font-semibold truncate w-full',
                                  active ? 'text-amber-200' : 'text-stone-500'
                                )}
                              >
                                {getSurahNameForPage(p)}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Baris 3: Jelajah Bebas 30 Juz & 604 Halaman */}
          <Card className="border border-stone-200 bg-white shadow-sm rounded-2xl">
            <CardContent className="p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm sm:text-base font-black text-stone-900">
                    Jelajah Cepat 30 Juz (Hal. 1–604)
                  </h4>
                  <p className="text-xs text-stone-500">
                    Pilih Juz lalu ketuk halaman mana saja untuk langsung membuka Mushaf Madinah di tab Mushaf &amp; Counter.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-[10.5px] font-bold text-stone-500 shrink-0">
                  <span className="inline-flex items-center gap-1">
                    <span className="text-amber-600">★</span> Hafal
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-amber-100 border border-[#D4AF37] inline-block" /> Tuntas Hari Ini
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
                  const isSel = j === juz;
                  const hasMem = memorizedJuzSet.has(j);
                  return (
                    <button
                      key={`pick-juz-${j}`}
                      type="button"
                      onClick={() => {
                        setJuz(j);
                        const r = getJuzPageRange(j);
                        setPage(r.startPage);
                      }}
                      className={cn(
                        'h-9 rounded-xl text-xs font-black border transition-all flex items-center justify-center gap-0.5',
                        isSel
                          ? 'bg-primary text-white border-primary shadow-sm'
                          : hasMem
                          ? 'bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-white hover:border-primary/40'
                      )}
                    >
                      <span>{j}</span>
                      {hasMem && (
                        <span className={cn('text-[9px]', isSel ? 'text-[#D4AF37]' : 'text-amber-600')}>★</span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-stone-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-primary">
                    Juz {juz} • Halaman {juzRange.startPage}–{juzRange.endPage}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={juz <= 1}
                      onClick={() => {
                        const prevJ = Math.max(1, juz - 1);
                        setJuz(prevJ);
                        setPage(getJuzPageRange(prevJ).startPage);
                      }}
                      className="h-8 px-2.5 rounded-xl text-xs font-bold"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={juz >= 30}
                      onClick={() => {
                        const nextJ = Math.min(30, juz + 1);
                        setJuz(nextJ);
                        setPage(getJuzPageRange(nextJ).startPage);
                      }}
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
                        onClick={() => openPageInMushaf(p)}
                        className={cn(
                          'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all',
                          active
                            ? 'bg-primary text-white border-primary font-black'
                            : doneToday
                            ? 'bg-amber-100 text-amber-950 border-[#D4AF37] font-black'
                            : isMem
                            ? 'bg-amber-50 text-amber-950 border-amber-300'
                            : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-white hover:border-primary/40'
                        )}
                      >
                        <span>{p}</span>
                        {isMem && (
                          <span className={cn('text-[9px]', active ? 'text-[#D4AF37]' : 'text-amber-600')}>★</span>
                        )}
                        {rec?.cycleCount ? (
                          <span className="text-[9px] opacity-75">#{rec.cycleCount}</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* =====================================================================
          SUB-TAB 1: MUSHAF & COUNTER (Tetap mounted agar tidak reload saat pindah sub-tab)
          ===================================================================== */}
      <div className={cn('space-y-5', activeSubTab !== 'mushaf' && 'hidden')}>
      {/* Header Ringkasan Murajaah */}
      <Card className="border-none bg-gradient-to-br from-[#800000] via-[#600000] to-[#3b0000] text-white shadow-xl overflow-hidden relative border-b-4 border-[#D4AF37]">
        <div className="absolute right-[-16px] top-[-16px] opacity-10 pointer-events-none">
          <RefreshCw className="w-36 h-36 text-[#D4AF37]" />
        </div>
        <CardContent className="p-5 sm:p-6 relative z-10 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <Badge className="bg-[#D4AF37] text-stone-950 border-none text-[10px] font-black uppercase tracking-widest">
                  Mode Murajaah • Mushaf Madinah 4 Blok
                </Badge>
                <Badge
                  variant="outline"
                  className="border-white/30 text-white bg-white/10 text-[10px] font-bold"
                >
                  Juz {juz} • Hal. {page}
                </Badge>
                {memorizedSet.has(page) && (
                  <Badge className="bg-amber-300 text-stone-950 border-none text-[10px] font-black">
                    ★ Sudah Hafal
                  </Badge>
                )}
                {isCompletedToday && (
                  <Badge className="bg-white text-[#800000] border-none text-[10px] font-black">
                    ✓ Tuntas Hari Ini
                  </Badge>
                )}
                {onSwitchToZiyadah && (
                  <button
                    type="button"
                    onClick={() => onSwitchToZiyadah(page, juz)}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black transition-all touch-manipulation cursor-pointer bg-white/15 text-white border border-white/25 hover:bg-white/25"
                    title="Buka halaman ini di Mode Ziyadah (40x)"
                  >
                    <Sprout className="w-3 h-3 text-[#D4AF37]" />
                    Buka Hal. {page} di Ziyadah
                  </button>
                )}
              </div>

              <h3 className="text-2xl sm:text-3xl font-black font-headline">
                Halaman {page} • QS. {surahName}
              </h3>
              <p className="text-xs text-white/85 max-w-xl leading-relaxed">
                Ulangi hafalan {salutation} pada Mushaf Madinah 15 baris dengan latar warna 4 Blok Syaamil
                (Hijau, Kuning, Biru, Merah) dan tulisan ayat hitam tajam. Progres Ziyadah 40x tetap aman.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 w-full md:w-auto shrink-0">
              <div className="bg-white/10 backdrop-blur-sm px-3 py-2.5 rounded-2xl border border-white/15">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-amber-200/85 block">
                  Target Hari Ini
                </span>
                <span className="text-sm sm:text-base font-black text-[#D4AF37]">
                  {statsSummary.completedToday}/{settings.dailyPageTarget}{' '}
                  <small className="text-[10px] font-bold text-white/80">Hal</small>
                </span>
              </div>
              <div className="bg-white/10 backdrop-blur-sm px-3 py-2.5 rounded-2xl border border-white/15">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-amber-200/85 block">
                  Inventaris
                </span>
                <span className="text-sm sm:text-base font-black text-white">
                  {memorizedPages.length} <small className="text-[10px] font-bold opacity-80">Hal</small>
                </span>
              </div>
              <div className="bg-white/10 backdrop-blur-sm px-3 py-2.5 rounded-2xl border border-white/15">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-amber-200/85 block">
                  Total Siklus
                </span>
                <span className="text-sm sm:text-base font-black text-amber-300">
                  #{statsSummary.totalCycles}
                </span>
              </div>
            </div>
          </div>

          <Progress value={progressPercent} className="h-1.5 bg-white/15 [&>div]:bg-[#D4AF37]" />
        </CardContent>
      </Card>

      {/* Bar Navigasi Cepat Juz & Halaman (Sejajar 1 Baris seperti Mode Ziyadah) */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-white p-2.5 sm:p-3.5 rounded-2xl border border-primary/10 shadow-sm">
        <div className="flex items-center gap-1.5 flex-nowrap min-w-0">
          <select
            aria-label="Pilih Juz Murajaah"
            value={juz}
            onChange={(e) => {
              const nextJuz = Number(e.target.value);
              setJuz(nextJuz);
              setPage(getJuzPageRange(nextJuz).startPage);
            }}
            className="h-9 rounded-xl border-2 border-primary/20 bg-white px-2.5 text-xs sm:text-sm font-black text-primary shrink-0 w-[90px] sm:w-auto"
          >
            {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => (
              <option key={j} value={j}>
                Juz {j}{memorizedJuzSet.has(j) ? ' ★' : ''}
              </option>
            ))}
          </select>

          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={page <= 1}
            onClick={() => navigateToPage(page - 1)}
            className="rounded-xl h-9 w-9 shrink-0 border-primary/20 hover:bg-primary/5"
            aria-label="Halaman Sebelumnya"
          >
            <ChevronLeft className="h-4 w-4 text-primary" />
          </Button>

          <select
            aria-label="Pilih Halaman Murajaah"
            value={page}
            onChange={(e) => navigateToPage(Number(e.target.value))}
            className="h-9 rounded-xl border-2 border-primary/20 bg-stone-50 px-2.5 text-xs sm:text-sm font-black text-primary flex-1 sm:w-[175px] min-w-0 truncate"
          >
            {juzPagesList.map((pNum) => {
              const rec = records[pNum];
              const doneToday = rec?.lastCycleDate === todayKey;
              const isMem = memorizedSet.has(pNum);
              const suffix = doneToday
                ? ' • ✓'
                : isMem
                ? ' • ★'
                : '';
              return (
                <option key={pNum} value={pNum}>
                  Hal. {pNum} ({getSurahNameForPage(pNum)}){suffix}
                </option>
              );
            })}
          </select>

          <Button
            type="button"
            variant="outline"
            size="icon"
            disabled={page >= 604}
            onClick={() => navigateToPage(page + 1)}
            className="rounded-xl h-9 w-9 shrink-0 border-primary/20 hover:bg-primary/5"
            aria-label="Halaman Berikutnya"
          >
            <ChevronRight className="h-4 w-4 text-primary" />
          </Button>
        </div>

        <div className="flex items-center gap-1.5 justify-end flex-nowrap overflow-x-auto no-scrollbar shrink-0">
          {nextWirdPage ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => navigateToPage(nextWirdPage)}
              className="h-9 px-3 rounded-xl text-[11px] font-black border-primary/25 text-primary hover:bg-primary/5 whitespace-nowrap shrink-0"
            >
              <Flame className="w-3.5 h-3.5 mr-1 text-primary" />
              Lanjut Wird Hal. {nextWirdPage}
              <ArrowRight className="w-3 h-3 ml-1" />
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setActiveSubTab('schedule')}
              className="h-9 px-3 rounded-xl text-[11px] font-black border-primary/25 text-primary hover:bg-primary/5 whitespace-nowrap shrink-0"
            >
              <CalendarDays className="w-3.5 h-3.5 mr-1 text-primary" />
              Target &amp; Jadwal ({wirdCombined.length})
            </Button>
          )}
        </div>
      </div>
      {/* Panel Counter Siklus Murajaah */}
      <Card className="border-2 border-primary/20 bg-white shadow-md rounded-2xl">
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-1.5 pb-3 border-b border-stone-100 flex-nowrap overflow-x-auto no-scrollbar">
            <div className="flex items-center gap-1 flex-nowrap shrink-0">
              <span className="text-xs font-black text-stone-700 mr-0.5 whitespace-nowrap hidden sm:inline">Target Putaran:</span>
              {TARGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleTargetChange(preset)}
                  className={cn(
                    'px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-black border transition-all whitespace-nowrap shrink-0',
                    currentRecord.targetReps === preset
                      ? 'bg-primary text-white border-primary shadow-2xs'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-primary/40'
                  )}
                >
                  {preset}x
                </button>
              ))}
            </div>

            <div className="inline-flex items-center flex-nowrap shrink-0 bg-stone-100 p-0.5 rounded-xl border border-stone-200">
              <button
                type="button"
                onClick={() => setCounterGranularity('page')}
                className={cn(
                  'px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-black transition-all whitespace-nowrap shrink-0',
                  counterGranularity === 'page'
                    ? 'bg-white text-primary shadow-2xs'
                    : 'text-stone-600'
                )}
              >
                <span className="hidden sm:inline">1 Halaman Utuh</span>
                <span className="sm:hidden">1 Hal.</span>
              </button>
              <button
                type="button"
                onClick={() => setCounterGranularity('blocks')}
                className={cn(
                  'px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-black transition-all inline-flex items-center gap-1 whitespace-nowrap shrink-0',
                  counterGranularity === 'blocks'
                    ? 'bg-white text-primary shadow-2xs'
                    : 'text-stone-600'
                )}
              >
                <Layers className="w-3 h-3 shrink-0" />
                <span className="hidden sm:inline">Per 4 Blok</span>
                <span className="sm:hidden">4 Blok</span>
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
                  <Badge className="bg-amber-100 text-amber-950 border border-amber-300/70 text-[10px] font-black">
                    Siklus Selesai: #{currentRecord.cycleCount}
                  </Badge>
                  <Badge variant="outline" className="text-[10px] font-bold border-stone-200 text-stone-600">
                    Total Ulangan: {currentRecord.totalReps}x
                  </Badge>
                </div>
                <p className="text-xs text-stone-500">
                  Ketuk tombol counter setiap selesai membaca 1 putaran halaman Mushaf Madinah secara lancar.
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
                      ? 'bg-gradient-to-r from-[#800000] to-[#5a0000] ring-2 ring-[#D4AF37] hover:opacity-95'
                      : 'bg-primary hover:bg-primary/90'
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
                  <Badge className="bg-amber-100 text-amber-950 border border-amber-300/70 text-[10px] font-black">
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
                        done ? 'border-[#D4AF37] bg-amber-50/50' : theme.cardBorder
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={cn(
                            'text-[10.5px] font-black px-2 py-0.5 rounded-full',
                            done ? 'bg-[#D4AF37] text-stone-950' : theme.badgeClass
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
                            done ? 'bg-[#996515] hover:bg-[#805310]' : 'bg-primary hover:bg-primary/90'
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
            <div className="rounded-xl bg-amber-50 border border-[#D4AF37] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-amber-950">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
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
                  className="h-8 rounded-xl text-[11px] font-black border-[#D4AF37] bg-white text-amber-950 hover:bg-amber-100/60"
                >
                  <RotateCcw className="w-3 h-3 mr-1" /> Siklus #{currentRecord.cycleCount + 1}
                </Button>
                {nextWirdPage && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => navigateToPage(nextWirdPage)}
                    className="h-8 rounded-xl text-[11px] font-black bg-primary hover:bg-primary/90 text-white"
                  >
                    Lanjut Hal. {nextWirdPage} <ArrowRight className="w-3 h-3 ml-1" />
                  </Button>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* =====================================================================
          MUSHAF MADINAH 15 BARIS + WARNA AYAT SESUAI 4 BLOK SYAAMIL
          (Blok A Hijau • Blok B Kuning • Blok C Biru • Blok D Merah)
          ===================================================================== */}
      <div className="space-y-3.5">
        {/* Toolbar Kontrol Mushaf Madinah Murajaah (1 Baris Sejajar Tanpa Overflow ke Bawah) */}
        <Card className="border border-stone-200 bg-white shadow-sm rounded-2xl">
          <CardContent className="p-2.5 sm:p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-1 sm:gap-1.5 flex-nowrap overflow-x-auto no-scrollbar">
              {/* Kiri: Latar 4 Blok, Tajwid, Bil-Ghaib, Terjemah */}
              <div className="flex items-center gap-1 sm:gap-1.5 flex-nowrap shrink-0">
                <button
                  type="button"
                  onClick={() => setShowBlockBg((v) => !v)}
                  title="Tampilkan / Sembunyikan Latar Warna 4 Blok"
                  className={cn(
                    'inline-flex items-center gap-1 px-2 sm:px-2.5 h-8 rounded-full text-[10.5px] sm:text-[11px] font-black border transition-colors whitespace-nowrap shrink-0',
                    showBlockBg
                      ? 'bg-primary text-white border-primary shadow-2xs'
                      : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                  )}
                >
                  <Layers className="w-3 h-3 shrink-0" />
                  <span>4 Blok</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowTajwid((v) => !v)}
                  title="Tampilkan / Sembunyikan Warna Tajwid"
                  className={cn(
                    'inline-flex items-center gap-1 px-2 sm:px-2.5 h-8 rounded-full text-[10.5px] sm:text-[11px] font-black border transition-colors whitespace-nowrap shrink-0',
                    showTajwid
                      ? 'bg-primary text-white border-primary shadow-2xs'
                      : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                  )}
                >
                  <Palette className="w-3 h-3 shrink-0" />
                  <span>Tajwid</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setBilGhaibMode((v) => !v);
                    setPeekedBlocks({});
                  }}
                  title={bilGhaibMode ? 'Buka Semua Blok Ayat' : 'Tutup Ayat untuk Uji Bil-Ghaib'}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 sm:px-2.5 h-8 rounded-full text-[10.5px] sm:text-[11px] font-black border transition-colors whitespace-nowrap shrink-0',
                    bilGhaibMode
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-stone-50 text-stone-800 border-stone-200 hover:bg-stone-100'
                  )}
                >
                  {bilGhaibMode ? <Eye className="w-3 h-3 shrink-0" /> : <EyeOff className="w-3 h-3 shrink-0" />}
                  <span className="hidden md:inline">{bilGhaibMode ? 'Buka Blok' : 'Tutup Ayat'}</span>
                  <span className="md:hidden">{bilGhaibMode ? 'Buka' : 'Ghaib'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowTranslation((v) => !v)}
                  title="Tampilkan / Sembunyikan Terjemahan"
                  className={cn(
                    'inline-flex items-center justify-center gap-1 px-2 sm:px-2.5 h-8 rounded-full text-[10.5px] sm:text-[11px] font-black border transition-colors whitespace-nowrap shrink-0',
                    showTranslation
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white text-stone-700 border-stone-200 hover:bg-stone-50'
                  )}
                >
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden md:inline">Terjemah</span>
                </button>
              </div>

              {/* Kanan: Zoom Halaman + Pill Gabungan [Putar | Pilih Qari] */}
              <div className="flex items-center gap-1 sm:gap-1.5 flex-nowrap shrink-0 ml-auto">
                <div
                  className="inline-flex items-center bg-stone-50 border border-stone-200 rounded-full h-8 px-0.5 shrink-0"
                  title="Zoom Halaman Mushaf Madinah (Tanpa Mengubah Susunan 15 Baris)"
                >
                  <button
                    type="button"
                    onClick={() => adjustPageZoom(-0.12)}
                    aria-label="Perkecil Halaman Mushaf"
                    className="w-5 h-6 inline-flex items-center justify-center rounded-full text-stone-700 hover:bg-stone-200/70 transition-colors"
                  >
                    <ZoomOut className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPageZoomFactor(1)}
                    title="Reset ukuran halaman ke 100%"
                    className="px-0.5 text-[10px] sm:text-[11px] font-black text-stone-800 hover:underline whitespace-nowrap"
                  >
                    {zoomPercentage}%
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustPageZoom(0.12)}
                    aria-label="Perbesar Halaman Mushaf"
                    className="w-5 h-6 inline-flex items-center justify-center rounded-full text-stone-700 hover:bg-stone-200/70 transition-colors"
                  >
                    <ZoomIn className="w-3 h-3" />
                  </button>
                </div>

                {/* Split Pill: Kiri Putar/Stop Audio • Kanan Pilih Qari */}
                <div className="inline-flex items-center h-8 rounded-full border border-primary/25 overflow-hidden shrink-0 shadow-2xs bg-white">
                  {playingVerseKey ? (
                    <button
                      type="button"
                      onClick={stopAudio}
                      title={`Hentikan audio (${playingVerseKey})`}
                      className="inline-flex items-center gap-1 h-full px-2.5 bg-rose-700 hover:bg-rose-800 text-white text-[10.5px] sm:text-[11px] font-black whitespace-nowrap transition-colors"
                    >
                      <Pause className="w-3 h-3 shrink-0" />
                      <span className="hidden sm:inline">Stop ({playingVerseKey})</span>
                      <span className="sm:hidden">Stop</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={loadingVerses || verses.length === 0}
                      onClick={() => verses[0] && playFromVerseKey(verses[0].verse_key, true)}
                      title={`Putar murottal Halaman ${page}`}
                      className="inline-flex items-center gap-1 h-full px-2.5 bg-primary hover:bg-primary/90 text-white text-[10.5px] sm:text-[11px] font-black whitespace-nowrap transition-colors disabled:opacity-50"
                    >
                      <Play className="w-3 h-3 shrink-0" />
                      <span className="hidden sm:inline">Putar Hal. {page}</span>
                      <span className="sm:hidden">Putar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowReciterDialog(true)}
                    title={`Pilih Qari (Aktif: ${activeReciter.name})`}
                    className="inline-flex items-center gap-1 h-full px-2 sm:px-2.5 bg-stone-50 hover:bg-stone-100 text-stone-800 border-l border-stone-200 text-[10.5px] sm:text-[11px] font-bold whitespace-nowrap transition-colors"
                  >
                    <Mic2 className="w-3 h-3 text-primary shrink-0" />
                    <span className="hidden lg:inline max-w-[115px] truncate">{activeReciter.name}</span>
                    <ChevronDown className="w-3 h-3 text-stone-500 shrink-0" />
                  </button>
                </div>
              </div>
            </div>

            {/* Legenda 4 Blok Warna Syaamil (1 Baris Sejajar 4 Kolom) */}
            <div className="grid grid-cols-4 gap-1 sm:gap-1.5 pt-2 border-t border-stone-100">
              {([1, 2, 3, 4] as const).map((bId) => {
                const bStyle = MUSHAF_BLOCK_COLOR_STYLE[bId];
                const rangeTxt = formatVerseRange(blockVerses[bId] || []);
                const isPeeked = Boolean(peekedBlocks[bId]);
                return (
                  <button
                    key={`legend-blk-${bId}`}
                    type="button"
                    onClick={() => {
                      if (bilGhaibMode) {
                        togglePeekBlock(bId);
                      } else if (blockVerses[bId]?.[0]) {
                        playFromVerseKey(blockVerses[bId][0].verse_key, true);
                      }
                    }}
                    title={
                      bilGhaibMode
                        ? isPeeked
                          ? `Tutup kembali Blok ${bStyle.letter}`
                          : `Intip Blok ${bStyle.letter} (${bStyle.name})`
                        : `Putar audio mulai Blok ${bStyle.letter} (${rangeTxt})`
                    }
                    className={cn(
                      'flex items-center justify-between gap-1 px-1.5 sm:px-2.5 py-1.5 rounded-xl border text-left transition-all min-w-0',
                      bilGhaibMode && isPeeked ? bStyle.chipActiveClass : bStyle.chipClass
                    )}
                  >
                    <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
                      <span
                        className={cn(
                          'inline-flex items-center justify-center w-4 h-4 sm:w-5 sm:h-5 rounded-md text-[9.5px] sm:text-[10px] font-black shrink-0',
                          bStyle.startTagClass
                        )}
                      >
                        {bStyle.letter}
                      </span>
                      <div className="min-w-0">
                        <div className="text-[10px] sm:text-[10.5px] font-black leading-tight truncate">
                          <span className="hidden sm:inline">Blok {bStyle.letter} • </span>{bStyle.name}
                        </div>
                        <div className="text-[9px] sm:text-[9.5px] font-bold opacity-80 truncate">
                          {rangeTxt || `TM ${bId}`}
                        </div>
                      </div>
                    </div>
                    {bilGhaibMode ? (
                      isPeeked ? (
                        <EyeOff className="w-3 h-3 shrink-0 hidden sm:block" />
                      ) : (
                        <Eye className="w-3 h-3 shrink-0 opacity-75 hidden sm:block" />
                      )
                    ) : (
                      <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0 opacity-65 hidden sm:block" />
                    )}
                  </button>
                );
              })}
            </div>

            {bilGhaibMode && (
              <div className="rounded-xl bg-stone-900 text-white px-3.5 py-2 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-bold">
                  Mode Bil-Ghaib Aktif di Mushaf Madinah: Posisi 15 baris &amp; zona warna 4 blok tetap terjaga.
                  Ketuk chip Blok A/B/C/D di atas atau ketuk ayat yang buram untuk mengintip.
                </span>
                <Sparkles className="w-4 h-4 text-[#D4AF37] shrink-0" />
              </div>
            )}
          </CardContent>
        </Card>

        {showTajwid && <TajwidLegendBar />}

        {/* Kanvas Mushaf Madinah Rasm Utsmani 15 Baris */}
        <TooltipProvider delayDuration={0}>
          {loadingVerses || verses.length === 0 ? (
            <Card className="border-2 border-stone-200 bg-white shadow-sm rounded-2xl">
              <CardContent className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="text-xs font-bold">
                  Memuat Mushaf Madinah Halaman {page}...
                </span>
              </CardContent>
            </Card>
          ) : (
            <div ref={mushafViewportRef} className="w-full overflow-x-auto pb-2">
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
                    transformOrigin: 'top left',
                  }}
                  className="rounded-2xl bg-white border-2 border-stone-200 shadow-md p-2.5 select-none"
                >
                  <div className="rounded-xl border border-stone-200/90 bg-white px-4 py-4 space-y-3">
                    {/* Header Atas Mushaf */}
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-200 text-xs font-black text-[#800000] whitespace-nowrap">
                      <span className="truncate">{pageSurahRangeLabel || surahName}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full bg-stone-100 text-stone-700">
                          <span className="w-2 h-2 rounded-full bg-[#047857]" />
                          <span className="w-2 h-2 rounded-full bg-amber-500" />
                          <span className="w-2 h-2 rounded-full bg-[#1d4ed8]" />
                          <span className="w-2 h-2 rounded-full bg-[#be123c]" />
                          <span>4 Blok</span>
                        </span>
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

                    {/* 15 Baris Standar Mushaf Madinah Rasm Utsmani dengan Latar Blok Menyatu */}
                    <div
                      className={cn(
                        '-mx-1.5 flex flex-col rounded-lg overflow-hidden',
                        isCenteredSpecialPage
                          ? 'min-h-[760px] justify-center gap-4 py-6 px-2'
                          : 'justify-between gap-0'
                      )}
                      dir="rtl"
                    >
                      {lineNumbers.map((ln) => {
                        const item = mushafLines.get(ln);

                        if (!item) {
                          return <div key={`line-${ln}`} className="h-[52px] bg-white" />;
                        }

                        if (item.type === 'surah_header') {
                          const ch = QURAN_CHAPTERS.find((c) => c.id === item.surahId);
                          return (
                            <div
                              key={`line-${ln}`}
                              dir="ltr"
                              className="mx-1.5 my-0.5 min-h-[48px] py-1.5 px-4 rounded-xl bg-stone-50 border border-stone-200 flex items-center justify-between gap-2"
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

                        if (item.type === 'bismillah') {
                          return (
                            <div
                              key={`line-${ln}`}
                              className="mx-1.5 min-h-[52px] flex items-center justify-center bg-white text-center font-arabic text-[22px] text-[#09090b] leading-relaxed select-none"
                            >
                              بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                            </div>
                          );
                        }

                        const totalTokens = item.tokens.length;
                        type LineEntry = {
                          tok: (typeof item.tokens)[number];
                          idx: number;
                          blockId: BlockId;
                          weight: number;
                          alignClass: string;
                        };
                        const entries: LineEntry[] = item.tokens.map((tok, idx) => {
                          const blockId: BlockId =
                            tok.kind === 'end'
                              ? verseEndBlockMap.get(tok.verseKey) || 1
                              : wordBlockMap.get(`${tok.verseKey}:${tok.wordPosition}`) || 1;
                          const weight =
                            totalTokens <= 1
                              ? 1
                              : idx === 0 || idx === totalTokens - 1
                              ? 1
                              : 2;
                          const alignClass =
                            totalTokens <= 1
                              ? 'justify-center'
                              : idx === 0
                              ? 'justify-start'
                              : idx === totalTokens - 1
                              ? 'justify-end'
                              : 'justify-center';
                          return { tok, idx, blockId, weight, alignClass };
                        });

                        const runs: Array<{
                          blockId: BlockId;
                          totalWeight: number;
                          items: LineEntry[];
                        }> = [];
                        entries.forEach((entry) => {
                          const lastRun = runs[runs.length - 1];
                          if (lastRun && lastRun.blockId === entry.blockId) {
                            lastRun.items.push(entry);
                            lastRun.totalWeight += entry.weight;
                          } else {
                            runs.push({
                              blockId: entry.blockId,
                              totalWeight: entry.weight,
                              items: [entry],
                            });
                          }
                        });

                        const renderToken = (entry: LineEntry) => {
                          const { tok, idx, blockId } = entry;
                          const bStyle = MUSHAF_BLOCK_COLOR_STYLE[blockId];

                          if (tok.kind === 'end') {
                            const isCurVerse = playingVerseKey === tok.verseKey;
                            const isLoadingCurVerse = loadingAudioKey === tok.verseKey;
                            return (
                              <button
                                key={`end-${ln}-${idx}`}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  playFromVerseKey(tok.verseKey, true);
                                }}
                                title={
                                  isCurVerse
                                    ? `Hentikan audio QS ${tok.verseKey}`
                                    : `Putar murottal QS ${tok.verseKey} (Blok ${bStyle.letter})`
                                }
                                className={cn(
                                  'inline-flex items-center justify-center w-[23px] h-[23px] rounded-full border-2 text-[10.5px] font-arabic font-bold shrink-0 transition-all select-none cursor-pointer relative z-10',
                                  isCurVerse
                                    ? 'bg-primary text-white border-primary shadow-sm scale-110'
                                    : showBlockBg
                                    ? bStyle.ayahBadgeClass
                                    : 'bg-stone-50 text-stone-800 border-stone-300 hover:bg-primary hover:text-white hover:border-primary'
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

                          const wordKey = `${tok.verseKey}:${tok.wordPosition}`;
                          const isFirstWordOfBlock = firstWordKeyByBlock[blockId] === wordKey;
                          const isBlockHidden = bilGhaibMode && !peekedBlocks[blockId];
                          const wid = `murajaah-p${page}-l${ln}-${tok.verseKey}-${tok.wordIndex}`;
                          const isCurVerse = playingVerseKey === tok.verseKey;

                          if (isBlockHidden) {
                            return (
                              <span
                                key={wid}
                                onClick={() => togglePeekBlock(blockId)}
                                title={`Blok ${bStyle.letter} (${bStyle.name}) disembunyikan • Ketuk untuk mengintip Blok ${bStyle.letter}`}
                                className="relative inline-flex items-center cursor-pointer transition-all"
                              >
                                {isFirstWordOfBlock && (
                                  <span
                                    dir="ltr"
                                    className={cn(
                                      'inline-flex items-center justify-center text-[8.5px] font-sans font-black w-3.5 h-3.5 rounded-full ml-0.5 shrink-0',
                                      bStyle.startTagClass
                                    )}
                                  >
                                    {bStyle.letter}
                                  </span>
                                )}
                                <span
                                  style={{ fontSize: '19.5px', lineHeight: 2.25 }}
                                  className="font-arabic whitespace-nowrap text-[#09090b] blur-[7px] opacity-25 select-none"
                                >
                                  {tok.word.text_uthmani}
                                </span>
                              </span>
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
                                    if (bilGhaibMode) {
                                      togglePeekBlock(blockId);
                                      return;
                                    }
                                    setPinnedWord((cur) => (cur === wid ? null : wid));
                                    showWord(wid);
                                  }}
                                  style={{
                                    fontSize: '19.5px',
                                    lineHeight: 2.25,
                                  }}
                                  className={cn(
                                    'relative inline-flex items-center font-arabic text-[#09090b] cursor-help rounded px-0.5 hover:bg-black/[0.06] outline-none transition-colors select-none whitespace-nowrap',
                                    isCurVerse && 'bg-white/90 ring-1 ring-primary/40 shadow-2xs',
                                    pinnedWord === wid && 'ring-2 ring-primary/40 bg-white/80'
                                  )}
                                >
                                  {isFirstWordOfBlock && (
                                    <span
                                      dir="ltr"
                                      title={`Awal Blok ${bStyle.letter} (${bStyle.name})`}
                                      className={cn(
                                        'inline-flex items-center justify-center text-[8px] font-sans font-black w-3.5 h-3.5 rounded-full ml-0.5 shrink-0 shadow-2xs',
                                        bStyle.startTagClass
                                      )}
                                    >
                                      {bStyle.letter}
                                    </span>
                                  )}
                                  <span>
                                    {showTajwid
                                      ? renderTajwidWord(tok.word, true)
                                      : tok.word.text_uthmani}
                                  </span>
                                </span>
                              </TooltipTrigger>
                              <TooltipPortal>
                                <TooltipContent className="bg-primary text-white border-none shadow-lg py-1.5 px-3 z-[100]">
                                  <p className="text-xs font-bold font-sans">
                                    <span className="opacity-80 mr-1">
                                      [Blok {bStyle.letter}]
                                    </span>
                                    {tok.word.translation?.text || `QS ${tok.verseKey}`}
                                  </p>
                                </TooltipContent>
                              </TooltipPortal>
                            </Tooltip>
                          );
                        };

                        if (isCenteredSpecialPage) {
                          const singleStyle = MUSHAF_BLOCK_COLOR_STYLE[runs[0]?.blockId || 1];
                          return (
                            <div
                              key={`line-${ln}`}
                              className={cn(
                                'w-full flex items-center justify-center rounded-lg',
                                runs.length === 1 && (showBlockBg || bilGhaibMode)
                                  ? cn(singleStyle.blockBgClass, 'py-1 px-3 gap-2.5')
                                  : 'gap-0'
                              )}
                            >
                              {runs.length === 1
                                ? runs[0].items.map((entry) => renderToken(entry))
                                : runs.map((run, rIdx) => {
                                    const rStyle = MUSHAF_BLOCK_COLOR_STYLE[run.blockId];
                                    return (
                                      <div
                                        key={`run-${ln}-${rIdx}`}
                                        className={cn(
                                          'flex items-center gap-2.5 py-1 px-2.5',
                                          (showBlockBg || bilGhaibMode) && rStyle.blockBgClass,
                                          rIdx === 0 && 'rounded-r-lg',
                                          rIdx === runs.length - 1 && 'rounded-l-lg'
                                        )}
                                      >
                                        {run.items.map((entry) => renderToken(entry))}
                                      </div>
                                    );
                                  })}
                            </div>
                          );
                        }

                        // Baris tunggal 1 blok penuh: satu strip latar blok mulus dari tepi kanan ke kiri
                        if (runs.length === 1) {
                          const rStyle = MUSHAF_BLOCK_COLOR_STYLE[runs[0].blockId];
                          return (
                            <div
                              key={`line-${ln}`}
                              className={cn(
                                'w-full min-h-[52px] flex items-center px-2.5 py-1 border-b border-stone-900/[0.06] last:border-b-0',
                                totalTokens <= 1 ? 'justify-center' : 'justify-between',
                                showBlockBg || bilGhaibMode ? rStyle.blockBgClass : 'bg-white'
                              )}
                            >
                              {runs[0].items.map((entry) => renderToken(entry))}
                            </div>
                          );
                        }

                        // Baris pergantian blok di tengah baris: latar terbagi mulus tepat di batas blok dengan posisi kata tetap rata kanan-kiri Mushaf Madinah
                        return (
                          <div
                            key={`line-${ln}`}
                            className="w-full min-h-[52px] flex items-stretch border-b border-stone-900/[0.06] last:border-b-0"
                          >
                            {runs.map((run, rIdx) => {
                              const rStyle = MUSHAF_BLOCK_COLOR_STYLE[run.blockId];
                              const isFirstRun = rIdx === 0;
                              const isLastRun = rIdx === runs.length - 1;
                              return (
                                <div
                                  key={`run-${ln}-${rIdx}`}
                                  style={{
                                    flexGrow: run.totalWeight,
                                    flexShrink: 0,
                                    flexBasis: 'auto',
                                  }}
                                  className={cn(
                                    'flex items-center py-1',
                                    showBlockBg || bilGhaibMode ? rStyle.blockBgClass : 'bg-white',
                                    isFirstRun && 'pr-2.5',
                                    isLastRun && 'pl-2.5',
                                    !isFirstRun &&
                                      (showBlockBg || bilGhaibMode) &&
                                      'border-r border-stone-900/10'
                                  )}
                                >
                                  {run.items.map((entry) => (
                                    <div
                                      key={`cell-${ln}-${entry.idx}`}
                                      style={{
                                        flexGrow: entry.weight,
                                        flexShrink: 0,
                                        flexBasis: 'auto',
                                      }}
                                      className={cn('flex items-center', entry.alignClass)}
                                    >
                                      {renderToken(entry)}
                                    </div>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>

                    {/* Footer Bawah Nomor Halaman Mushaf */}
                    <div className="pt-2 border-t border-stone-200 flex items-center justify-between text-[11px] text-stone-500 font-bold">
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={page >= 604}
                          onClick={() => navigateToPage(page + 1)}
                          className="h-6 px-2 text-[10.5px] font-bold text-stone-600"
                        >
                          <ChevronLeft className="w-3 h-3 mr-0.5" /> Hal. {Math.min(604, page + 1)}
                        </Button>
                      </div>
                      <span className="inline-flex items-center justify-center px-4 py-0.5 rounded-full bg-[#800000] text-white text-xs font-black tracking-wider shadow-sm">
                        {page}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={page <= 1}
                          onClick={() => navigateToPage(page - 1)}
                          className="h-6 px-2 text-[10.5px] font-bold text-stone-600"
                        >
                          Hal. {Math.max(1, page - 1)} <ChevronRight className="w-3 h-3 ml-0.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </TooltipProvider>

        {/* Daftar Terjemahan Halaman di Bawah Mushaf Madinah (Saat Terjemah Diaktifkan) */}
        {showTranslation && verses.length > 0 && (
          <Card className="border border-stone-200 bg-white shadow-sm rounded-2xl">
            <CardContent className="p-3.5 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-black uppercase tracking-wider text-primary">
                  Terjemahan Halaman {page} ({verses.length} Ayat)
                </span>
              </div>
              <div className="grid gap-2">
                {verses.map((v) => {
                  const isCur = playingVerseKey === v.verse_key;
                  const bId = verseEndBlockMap.get(v.verse_key) || 1;
                  const bStyle = MUSHAF_BLOCK_COLOR_STYLE[bId];
                  const transText = v.translations?.[0]?.text?.replace(/<[^>]*>?/gm, '') || '';
                  return (
                    <div
                      key={`trans-${v.verse_key}`}
                      onClick={() => playFromVerseKey(v.verse_key, true)}
                      className={cn(
                        'rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer space-y-1',
                        isCur
                          ? 'bg-amber-50 border-amber-400'
                          : 'bg-stone-50/70 border-stone-200/80 hover:bg-stone-100/80'
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            'text-[10px] font-black px-2 py-0.5 rounded-full',
                            bStyle.startTagClass
                          )}
                        >
                          Blok {bStyle.letter} • QS {v.verse_key}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-stone-700">{transText}</p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      </div>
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
                    <Volume2 className="w-3.5 h-3.5 mr-1 text-primary" /> Aktif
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
