'use client';

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Eye,
  EyeOff,
  Headphones,
  Languages,
  LayoutList,
  Loader2,
  Lock,
  Mic2,
  Minus,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Sprout,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { useUser, useDoc, useCollection } from '@/db';
import { authFetch } from '@/db/client';
import { useToast } from '@/hooks/use-toast';
import { Input } from '@/components/ui/input';
import { QURAN_CHAPTERS } from '@/lib/quran-data';
import { TajwidLegendBar } from '@/lib/tajwid-warna';
import {
  BLOCK_LETTERS,
  getJuzForPage,
  getJuzPageRange,
  isPageSubmissionCleared,
  toDateKeyWIB,
} from '@/lib/tikrar-schedule-generator';
import {
  canUndoStep,
  countCompletedSteps,
  createEmptyTikrarBlocks,
  createEmptyTikrarMetaCounts,
  getMetaThreshold,
  getStepMinCount,
  isBlockListenDone,
  MEMORIZED_STEP_COUNT,
  normalizeStepDoneDates,
  PASS_THRESHOLD,
  PREP_LISTEN_THRESHOLD,
  QUIZ_PASS_PERCENT,
  QUIZ_QUESTION_COUNT,
} from '@/lib/tikrar-steps';
import {
  BlockConfig,
  formatVerseRange,
  PageBlockConfig,
  splitBlockIntoSubBlocks,
  splitPageInto4Blocks,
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
  getStoredReciterId,
  matchesReciterSearch,
  playAyahAudio,
  prefetchMp3QuranSurahTimings,
  RECITERS,
  setStoredReciterId,
} from '@/lib/quran-reciters';
import { ReciterMetaBadges } from '@/components/common/reciter-meta-badges';
import {
  getSurahNameForPage,
  MUSHAF_BLOCK_COLOR_STYLE,
  TikrarMadinahMushaf,
  type BlockId,
  type MushafVerse,
} from '@/components/tikrar/tikrar-madinah-mushaf';
import {
  META_STEP_LABELS,
  TikrarBlockCounterDock,
  type ZiyadahDockSelection,
} from '@/components/tikrar/tikrar-block-counter-dock';
import { TikrarBlockCardsView } from '@/components/tikrar/tikrar-block-cards-view';

export type TikrarViewMode = 'mushaf' | 'cards';
const TIKRAR_VIEW_MODE_KEY = 'aqli_tikrar_view_mode';
import { useTikrarMurajaahStore } from '@/hooks/use-tikrar-murajaah-store';

export interface TikrarSystemProps {
  targetPage?: number | null;
  targetJuz?: number | null;
  targetTimestamp?: number;
  refreshSignal?: number;
  onDataChanged?: () => void;
  onOpenScheduleTab?: () => void;
  onOpenGroupRecapTab?: () => void;
  onOpenMurajaahMode?: (page: number) => void;
  summary?: TikrarSummary | null;
  murajaahStore?: ReturnType<typeof useTikrarMurajaahStore>;
}

function formatBlockRangeLabel(verses: MushafVerse[], blockCfg?: BlockConfig | null): string {
  if (!verses || verses.length === 0) return 'Memuat ayat...';
  const first = verses[0].verse_key;
  const last = verses[verses.length - 1].verse_key;
  const [s1, a1] = first.split(':');
  const [s2, a2] = last.split(':');
  const surah1 = QURAN_CHAPTERS.find((c) => c.id === Number(s1))?.name_simple || `QS. ${s1}`;
  if (blockCfg?.sub_1 && blockCfg?.sub_2 && s1 === s2 && a1 === a2) {
    return `QS. ${surah1}:${a1} (#${blockCfg.sub_1.start_word_index}–${blockCfg.sub_2.end_word_index})`;
  }
  if (s1 === s2) {
    return a1 === a2 ? `QS. ${surah1}: ${a1}` : `QS. ${surah1}: ${a1}–${a2}`;
  }
  const surah2 = QURAN_CHAPTERS.find((c) => c.id === Number(s2))?.name_simple || `QS. ${s2}`;
  return `QS. ${surah1}:${a1} – ${surah2}:${a2}`;
}

const madinahPageDataCache = new Map<
  number,
  { verses: MushafVerse[]; customPageConfig: PageBlockConfig | null }
>();

function createEmptyBlocks() {
  return {
    1: { a: { count: 0 }, b: { count: 0 }, combined: { count: 0 }, listen: { count: 0 } },
    2: { a: { count: 0 }, b: { count: 0 }, combined: { count: 0 }, listen: { count: 0 } },
    3: { a: { count: 0 }, b: { count: 0 }, combined: { count: 0 }, listen: { count: 0 } },
    4: { a: { count: 0 }, b: { count: 0 }, combined: { count: 0 }, listen: { count: 0 } },
  };
}

function createEmptyMetaCounts(): Record<string, number> {
  return {
    '1_2': 0,
    '2_3': 0,
    '1_2_3': 0,
    '3_4': 0,
    '2_3_4': 0,
    '1_2_3_4': 0,
  };
}

function readLocalPageProgress(p: number) {
  const blocks = createEmptyBlocks() as any;
  const metaCounts = createEmptyMetaCounts();
  let prepListenCount = 0;
  let prepTranslationDone = false;
  if (typeof window === 'undefined' || !p) {
    return { blocks, metaCounts, prepListenCount, prepTranslationDone };
  }
  try {
    const savedProgressStr = localStorage.getItem(`tikrar_progress_p${p}`);
    if (savedProgressStr) {
      const saved = JSON.parse(savedProgressStr);
      prepListenCount = Number(saved.prepListenCount) || 0;
      prepTranslationDone = Boolean(saved.prepTranslationDone);
      for (const b of [1, 2, 3, 4] as const) {
        if (saved.blocks?.[b]) {
          blocks[b] = {
            a: { count: Number(saved.blocks[b]?.a?.count) || 0 },
            b: { count: Number(saved.blocks[b]?.b?.count) || 0 },
            combined: { count: Number(saved.blocks[b]?.combined?.count) || 0 },
            listen: { count: Number(saved.blocks[b]?.listen?.count) || 0 },
            ...(typeof saved.blocks[b]?.understood === 'boolean'
              ? { understood: saved.blocks[b].understood }
              : {}),
          };
        }
      }
      if (saved.metaCounts) {
        Object.keys(metaCounts).forEach((k) => {
          metaCounts[k] = Number(saved.metaCounts[k]) || 0;
        });
      }
    }
  } catch {}
  return { blocks, metaCounts, prepListenCount, prepTranslationDone };
}

function resolveInitialPageAndJuz(
  targetPage: number | null | undefined,
  targetJuz: number | null | undefined,
  summary: TikrarSummary | null | undefined
): { page: number; juz: number; resolved: boolean } {
  if (targetPage && targetPage >= 1 && targetPage <= 604) {
    const derivedJuz =
      targetJuz && targetJuz >= 1 && targetJuz <= 30 ? targetJuz : getJuzForPage(targetPage);
    return { page: targetPage, juz: derivedJuz, resolved: true };
  }
  const activeTarget = summary?.target || null;
  if (activeTarget) {
    const cleared = new Set<number>([
      ...(summary?.quizPassedPages || []),
      ...(summary?.tasmiPassedPages || []),
    ]);
    if (typeof window !== 'undefined') {
      const savedPage = Number(localStorage.getItem('aqli_tikrar_last_page'));
      const savedJuz = Number(localStorage.getItem('aqli_tikrar_last_juz'));
      if (
        savedPage >= activeTarget.startPage &&
        savedPage <= activeTarget.endPage &&
        (!savedJuz || savedJuz === activeTarget.juz) &&
        (savedPage <= activeTarget.unlockedPage || cleared.has(savedPage))
      ) {
        return { page: savedPage, juz: activeTarget.juz, resolved: true };
      }
    }
    return { page: activeTarget.unlockedPage, juz: activeTarget.juz, resolved: true };
  }
  if (typeof window !== 'undefined') {
    const savedPage = Number(localStorage.getItem('aqli_tikrar_last_page'));
    const savedJuz = Number(localStorage.getItem('aqli_tikrar_last_juz'));
    if (savedPage >= 1 && savedPage <= 604) {
      return {
        page: savedPage,
        juz: savedJuz >= 1 && savedJuz <= 30 ? savedJuz : getJuzForPage(savedPage),
        resolved: false,
      };
    }
  }
  return { page: targetPage || 582, juz: targetJuz || 30, resolved: false };
}

function TikrarSystemWithInternalStore(props: Omit<TikrarSystemProps, 'murajaahStore'>) {
  const internalStore = useTikrarMurajaahStore(
    props.summary ?? null,
    props.refreshSignal ?? 0,
    props.onDataChanged
  );
  return <TikrarSystemCore {...props} murajaahStore={internalStore} />;
}

export function TikrarSystem(props: TikrarSystemProps = {}) {
  if (!props.murajaahStore) {
    return <TikrarSystemWithInternalStore {...props} />;
  }
  return <TikrarSystemCore {...props} murajaahStore={props.murajaahStore} />;
}

function TikrarSystemCore({
  targetPage,
  targetJuz,
  targetTimestamp,
  refreshSignal = 0,
  onDataChanged,
  onOpenScheduleTab,
  onOpenGroupRecapTab,
  summary = null,
  murajaahStore,
}: TikrarSystemProps & { murajaahStore: ReturnType<typeof useTikrarMurajaahStore> }) {
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();

  const {
    data: userData,
    isLoading: isUserDataLoading,
    refresh: refreshUser,
  } = useDoc<any>(user ? 'users' : null, user?.id);

  const paidJuz = useMemo(() => {
    const raw = Number(userData?.paid_juz ?? userData?.paidJuz);
    return raw >= 1 && raw <= 30 ? raw : 30;
  }, [userData]);

  const initialResolved = useMemo(
    () => resolveInitialPageAndJuz(targetPage, targetJuz, summary),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );
  const initialCachedPageData = madinahPageDataCache.get(initialResolved.page);
  const initialLocalProgress = useMemo(
    () => readLocalPageProgress(initialResolved.page),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [juz, setJuz] = useState<number>(initialResolved.juz);
  const [page, setPage] = useState<number>(initialResolved.page);
  const [customPageConfig, setCustomPageConfig] = useState<PageBlockConfig | null>(
    initialCachedPageData?.customPageConfig ?? null
  );
  const [verses, setVerses] = useState<MushafVerse[]>(initialCachedPageData?.verses || []);
  const [loading, setLoading] = useState(!initialCachedPageData);
  const [hasInitializedPage, setHasInitializedPage] = useState(initialResolved.resolved);

  // Tasmi' & Exam state
  const [isRequestingExam, setIsRequestingExam] = useState(false);
  const [tasmiQueue, setTasmiQueue] = useState<any[]>([]);
  const [serverMySubmissions, setServerMySubmissions] = useState<any[] | null>(null);
  const [loadingTasmiQueue, setLoadingTasmiQueue] = useState(false);

  // Ziyadah Progress state
  const [prepListenCount, setPrepListenCount] = useState(initialLocalProgress.prepListenCount);
  const [prepTranslationDone, setPrepTranslationDone] = useState(
    initialLocalProgress.prepTranslationDone
  );
  const [blocks, setBlocks] = useState<any>(() => initialLocalProgress.blocks);
  const [metaCounts, setMetaCounts] = useState<Record<string, number>>(
    () => initialLocalProgress.metaCounts
  );

  // View Mode (Default: 'mushaf', persisted in localStorage) & Mushaf Display Preferences
  const [viewMode, setViewMode] = useState<TikrarViewMode>('mushaf');
  const [showBlockBg, setShowBlockBg] = useState(true);
  const [showTajwid, setShowTajwid] = useState(true);
  const [showPerKata, setShowPerKata] = useState(false);
  const [showPageTranslation, setShowPageTranslation] = useState(false);
  const [bilGhaibAll, setBilGhaibAll] = useState(false);
  const [pageZoomFactor, setPageZoomFactor] = useState(1);
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    setSoundOn(isTikrarSoundEnabled());
    try {
      const savedViewMode = localStorage.getItem(TIKRAR_VIEW_MODE_KEY);
      if (savedViewMode === 'mushaf' || savedViewMode === 'cards') {
        setViewMode(savedViewMode);
      }
      const savedTajwid = localStorage.getItem('aqli_tikrar_tajwid');
      if (savedTajwid === '0' || savedTajwid === 'false') setShowTajwid(false);
      const savedBg = localStorage.getItem('aqli_tikrar_show_block_bg');
      if (savedBg === '0' || savedBg === 'false') setShowBlockBg(false);
      const savedZoom = Number(localStorage.getItem('aqli_tikrar_zoom'));
      if (Number.isFinite(savedZoom) && savedZoom >= 0.8 && savedZoom <= 1.35) {
        setPageZoomFactor(savedZoom);
      }
    } catch {}
  }, []);

  const toggleTajwid = useCallback(() => {
    setShowTajwid((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('aqli_tikrar_tajwid', next ? '1' : '0');
      } catch {}
      return next;
    });
  }, []);

  const toggleBlockBg = useCallback(() => {
    setShowBlockBg((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('aqli_tikrar_show_block_bg', next ? '1' : '0');
      } catch {}
      return next;
    });
  }, []);

  const adjustZoom = useCallback((delta: number) => {
    setPageZoomFactor((prev) => {
      const next = Math.round(Math.max(0.85, Math.min(1.3, prev + delta)) * 100) / 100;
      try {
        localStorage.setItem('aqli_tikrar_zoom', String(next));
      } catch {}
      return next;
    });
  }, []);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      setTikrarSoundEnabled(next);
      return next;
    });
  }, []);

  // Floating Counter Dock & Active Selection State
  const [dockOpen, setDockOpen] = useState(false);
  const [focusScrollTrigger, setFocusScrollTrigger] = useState(0);
  const [practice40xOverride, setPractice40xOverride] = useState(false);
  const [ziyadahSelection, setZiyadahSelection] = useState<ZiyadahDockSelection>({
    kind: 'block',
    blockId: 1,
    tab: 'listen',
  });
  const [murajaahBlockId, setMurajaahBlockId] = useState<BlockId>(1);
  const [murajaahGranularity, setMurajaahGranularity] = useState<'block' | 'page'>('block');
  // Overrides for hiding/peeking blocks & sub-parts: true = hidden, false = peeked/visible
  const [visibilityOverrides, setVisibilityOverrides] = useState<Record<string, boolean>>({});

  // Audio state
  const [selectedReciterId, setSelectedReciterId] = useState<number>(DEFAULT_RECITER_ID);
  const [playingVerseKey, setPlayingVerseKey] = useState<string | null>(null);
  const [loadingAudioKey, setLoadingAudioKey] = useState<string | null>(null);
  const [showReciterDialog, setShowReciterDialog] = useState(false);
  const [tikrarReciterSearch, setTikrarReciterSearch] = useState('');
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [blockPlayback, setBlockPlayback] = useState<{
    block: BlockId;
    verseIdx: number;
    loop: number;
  } | null>(null);
  const blockPlaybackRef = useRef<{ block: BlockId; played?: boolean; singlePass?: boolean } | null>(
    null
  );

  const currentReciter = useMemo(
    () => RECITERS.find((r) => r.id === selectedReciterId) || RECITERS[0],
    [selectedReciterId]
  );
  const blockReciterIdRef = useRef(currentReciter.id);
  blockReciterIdRef.current = currentReciter.id;

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        audioRef.current = null;
      }
    };
  }, []);

  // DB Collections
  const userLogsOptions = useMemo(
    () => ({
      filters: [{ column: 'user_id', operator: '==', value: user?.id }],
      orderBy: { column: 'log_date', ascending: false },
    }),
    [user?.id]
  );
  const { data: userLogs, refresh: refreshLogs } = useCollection<any>(
    user?.id ? 'tikrar_daily_logs' : null,
    userLogsOptions
  );

  const userSchedulesOptions = useMemo(
    () => ({
      filters: [{ column: 'user_id', operator: '==', value: user?.id }],
      orderBy: { column: 'scheduled_date', ascending: true },
    }),
    [user?.id]
  );
  const { data: userSchedules, refresh: refreshSchedules } = useCollection<any>(
    user?.id ? 'tikrar_user_schedules' : null,
    userSchedulesOptions
  );

  const submissionsOptions = useMemo(
    () => ({
      filters: [{ column: 'user_id', operator: '==', value: user?.id }],
      orderBy: { column: 'created_at', ascending: false },
    }),
    [user?.id]
  );
  const { data: userSubmissions, refresh: refreshSubmissions } = useCollection<any>(
    user?.id ? 'tikrar_submissions' : null,
    submissionsOptions
  );

  const pageExamsOptions = useMemo(
    () => ({
      filters: [{ column: 'user_id', operator: '==', value: user?.id }],
      orderBy: { column: 'created_at', ascending: false },
    }),
    [user?.id]
  );
  const { data: userPageExams, refresh: refreshPageExams } = useCollection<any>(
    user?.id ? 'page_exams' : null,
    pageExamsOptions
  );

  useEffect(() => {
    if (refreshSignal > 0 && user?.id) {
      refreshUser();
      refreshLogs();
      refreshSchedules();
      refreshSubmissions();
      refreshPageExams();
    }
  }, [
    refreshSignal,
    user?.id,
    refreshUser,
    refreshLogs,
    refreshSchedules,
    refreshSubmissions,
    refreshPageExams,
  ]);

  const todayKey = useMemo(() => toDateKeyWIB(), []);
  const activeTarget = summary?.target || null;
  const juzPageRange = useMemo(() => getJuzPageRange(juz), [juz]);

  const clearedPages = useMemo(
    () =>
      new Set<number>([
        ...(summary?.quizPassedPages || []),
        ...(summary?.tasmiPassedPages || []),
      ]),
    [summary?.quizPassedPages, summary?.tasmiPassedPages]
  );
  const quizPassedPages = useMemo(
    () => new Set<number>(summary?.quizPassedPages || []),
    [summary?.quizPassedPages]
  );
  const priorMemorizedSet = useMemo(
    () => new Set<number>(summary?.priorMemorizedPages || []),
    [summary?.priorMemorizedPages]
  );
  const isPriorMemorizedPage = priorMemorizedSet.has(page);

  const fetchTasmiQueue = useCallback(async () => {
    if (!user?.id) {
      setTasmiQueue([]);
      setServerMySubmissions(null);
      return;
    }
    setLoadingTasmiQueue(true);
    try {
      const res = await authFetch('/api/tikrar/submissions');
      const json = await res.json();
      if (res.ok && json?.data) {
        setTasmiQueue(Array.isArray(json.data.queue) ? json.data.queue : []);
        setServerMySubmissions(
          Array.isArray(json.data.mySubmissions) ? json.data.mySubmissions : []
        );
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingTasmiQueue(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchTasmiQueue();
  }, [fetchTasmiQueue, refreshSignal]);

  const isPageInActiveTarget = Boolean(
    activeTarget && page >= activeTarget.startPage && page <= activeTarget.endPage
  );

  const navigateToPage = useCallback(
    (targetP: number) => {
      const pNum = Math.max(1, Math.min(604, Math.floor(targetP)));
      const targetJuzForP =
        activeTarget && pNum >= activeTarget.startPage && pNum <= activeTarget.endPage
          ? activeTarget.juz
          : getJuzForPage(pNum);
      setJuz(targetJuzForP);
      setPage(pNum);
    },
    [activeTarget]
  );

  const passedExamPages = useMemo(() => {
    const set = new Set<number>();
    (userPageExams || []).forEach((e: any) => {
      if (e?.passed && e?.page_number) set.add(Number(e.page_number));
    });
    return set;
  }, [userPageExams]);

  const isSelectedPageCleared = useMemo(
    () =>
      clearedPages.has(page) ||
      isPageSubmissionCleared(page, userSubmissions || [], passedExamPages),
    [clearedPages, page, userSubmissions, passedExamPages]
  );

  const blockListenDone = useCallback(
    (b: BlockId) => isBlockListenDone({ prep_listen_count: prepListenCount, blocks }, b),
    [prepListenCount, blocks]
  );
  const isBlockSelfTuntas = useCallback(
    (mid: BlockId) =>
      blockListenDone(mid) &&
      (Number(blocks[mid]?.a?.count) || 0) >= PASS_THRESHOLD &&
      (Number(blocks[mid]?.b?.count) || 0) >= PASS_THRESHOLD &&
      (Number(blocks[mid]?.combined?.count) || 0) >= PASS_THRESHOLD,
    [blockListenDone, blocks]
  );

  const isTuntasTM = useCallback(
    (mid: BlockId): boolean => {
      if (mid === 1) return isBlockSelfTuntas(1);
      if (mid === 2) return isBlockSelfTuntas(1) && isBlockSelfTuntas(2);
      if (mid === 3) {
        return (
          isBlockSelfTuntas(1) &&
          isBlockSelfTuntas(2) &&
          (metaCounts['1_2'] || 0) >= getMetaThreshold('1_2') &&
          isBlockSelfTuntas(3)
        );
      }
      return (
        isBlockSelfTuntas(1) &&
        isBlockSelfTuntas(2) &&
        (metaCounts['1_2'] || 0) >= getMetaThreshold('1_2') &&
        isBlockSelfTuntas(3) &&
        (metaCounts['2_3'] || 0) >= getMetaThreshold('2_3') &&
        (metaCounts['1_2_3'] || 0) >= getMetaThreshold('1_2_3') &&
        isBlockSelfTuntas(4)
      );
    },
    [isBlockSelfTuntas, metaCounts]
  );

  const isMetaTuntas = useCallback(
    (key: string): boolean => {
      if ((metaCounts[key] || 0) < getMetaThreshold(key)) return false;
      if (key === '1_2') return isTuntasTM(2);
      if (key === '2_3') return isTuntasTM(3);
      if (key === '1_2_3') return isMetaTuntas('2_3');
      if (key === '3_4') return isTuntasTM(4);
      if (key === '2_3_4') return isMetaTuntas('3_4');
      if (key === '1_2_3_4') return isMetaTuntas('2_3_4');
      return true;
    },
    [metaCounts, isTuntasTM]
  );

  const isExamStageOpen = isMetaTuntas('1_2_3_4');

  const isPageMemorized = Boolean(
    murajaahStore.memorizedSet.has(page) ||
      isPriorMemorizedPage ||
      clearedPages.has(page) ||
      isSelectedPageCleared ||
      (summary?.stepsByPage?.[page] ?? 0) >= MEMORIZED_STEP_COUNT ||
      isExamStageOpen
  );

  const effectivePageMode: 'ziyadah' | 'murajaah' =
    isPageMemorized && !practice40xOverride ? 'murajaah' : 'ziyadah';

  // Hanya kunci urutan halaman di dalam rentang target aktif bila halaman sebelumnya belum lulus ujian 60 soal
  const pageLockReason = useMemo(() => {
    if (!user || !activeTarget) return null;
    if (!isPageInActiveTarget) return null;
    if (isPageMemorized || clearedPages.has(page)) return null;
    if (page > activeTarget.unlockedPage) {
      return `Halaman ${page} masih terkunci. Luluskan ujian ${QUIZ_QUESTION_COUNT} soal Halaman ${activeTarget.unlockedPage} terlebih dahulu.`;
    }
    return null;
  }, [user, activeTarget, isPageInActiveTarget, isPageMemorized, clearedPages, page]);

  const lastQuizOnPage = useMemo(
    () => (summary?.recentQuizzes || []).find((q) => q.page === page) || null,
    [summary?.recentQuizzes, page]
  );

  const effectiveSubmissions = serverMySubmissions ?? userSubmissions ?? [];
  const activeSubmissionForPage = useMemo(() => {
    const matching = effectiveSubmissions.filter((s: any) => Number(s?.page_number) === page);
    if (matching.length === 0) return null;
    return (
      matching.find((s: any) => s.status === 'passed') ||
      matching.find((s: any) => s.status === 'pending') ||
      matching[0]
    );
  }, [effectiveSubmissions, page]);

  const myPendingQueueEntry = useMemo(
    () => tasmiQueue.find((q) => q.isMe && Number(q.pageNumber) === page) || null,
    [tasmiQueue, page]
  );

  const todayScheduledItems = useMemo(() => {
    const inJuz = (userSchedules || []).filter((s: any) => Number(s.juz) === juz);
    const exactToday = inJuz.filter((s: any) => toDateKeyWIB(s.scheduled_date) === todayKey);
    if (exactToday.length > 0) return exactToday;
    const nextPending = inJuz.filter((s: any) => s.status !== 'completed');
    if (nextPending.length > 0) {
      const firstDate = toDateKeyWIB(nextPending[0].scheduled_date);
      return nextPending.filter((s: any) => toDateKeyWIB(s.scheduled_date) === firstDate);
    }
    return [];
  }, [userSchedules, juz, todayKey]);

  const { completedBlocksAllTime } = useMemo(() => {
    const allSet = new Set<number>();
    (userLogs || []).forEach((log: any) => {
      if (!log?.completed || Number(log.page_number) !== page) return;
      const arr = Array.isArray(log.blocks_completed) ? log.blocks_completed : [];
      arr.forEach((b: any) => {
        const bn = Number(b);
        if (bn >= 1 && bn <= 4) allSet.add(bn);
      });
    });
    return { completedBlocksAllTime: allSet };
  }, [userLogs, page]);

  // Listen for external targetPage & targetJuz jumps (from Schedule / Wird / Daily Report)
  useEffect(() => {
    if (targetPage && targetPage >= 1 && targetPage <= 604) {
      const derivedJuz =
        targetJuz && targetJuz >= 1 && targetJuz <= 30 ? targetJuz : getJuzForPage(targetPage);
      setJuz(derivedJuz);
      setPage(targetPage);
      setHasInitializedPage(true);
    }
  }, [targetPage, targetJuz, targetTimestamp]);

  // Initialize starting page once user/target data settles
  useEffect(() => {
    if (isUserLoading) return;
    if (user && (isUserDataLoading || !userData || !summary)) return;

    if (!hasInitializedPage && !targetPage) {
      const activeJuz = activeTarget?.juz ?? paidJuz;
      const range = activeTarget
        ? { startPage: activeTarget.startPage, endPage: activeTarget.endPage }
        : getJuzPageRange(activeJuz);

      let initialPage: number | null = null;

      if (typeof window !== 'undefined') {
        const savedPage = Number(localStorage.getItem('aqli_tikrar_last_page'));
        const savedJuz = Number(localStorage.getItem('aqli_tikrar_last_juz'));
        if (
          savedPage >= range.startPage &&
          savedPage <= range.endPage &&
          (!savedJuz || savedJuz === activeJuz) &&
          (!activeTarget || savedPage <= activeTarget.unlockedPage || clearedPages.has(savedPage))
        ) {
          initialPage = savedPage;
        }
      }

      if (!initialPage && activeTarget) {
        initialPage = activeTarget.unlockedPage;
      }

      if (!initialPage) {
        const dbCurrPage = Number(userData?.tikrar_current_page);
        if (dbCurrPage >= range.startPage && dbCurrPage <= range.endPage) {
          initialPage = dbCurrPage;
        }
      }

      if (!initialPage && todayScheduledItems.length > 0) {
        const schedPage = Number(todayScheduledItems[0].page_number);
        if (schedPage >= range.startPage && schedPage <= range.endPage) {
          initialPage = schedPage;
        }
      }

      if (!initialPage || initialPage < range.startPage || initialPage > range.endPage) {
        initialPage = range.startPage;
      }

      setJuz(activeJuz);
      setPage(initialPage);
      setHasInitializedPage(true);
    }

    if (typeof window !== 'undefined') {
      setSelectedReciterId(getStoredReciterId());
    }
  }, [
    userData,
    user,
    paidJuz,
    isUserLoading,
    isUserDataLoading,
    hasInitializedPage,
    targetPage,
    todayScheduledItems,
    activeTarget,
    summary,
    clearedPages,
  ]);

  // Persist last visited page & juz only after initial resolution
  useEffect(() => {
    if (!hasInitializedPage) return;
    if (typeof window !== 'undefined' && page >= 1 && page <= 604) {
      localStorage.setItem('aqli_tikrar_last_page', String(page));
      if (juz >= 1 && juz <= 30) {
        localStorage.setItem('aqli_tikrar_last_juz', String(juz));
      }
    }
  }, [page, juz, hasInitializedPage]);

  // Reset per-page transient UI states so user ALWAYS sees clean 15-line Mushaf first
  useEffect(() => {
    setDockOpen(false);
    setPractice40xOverride(false);
    setVisibilityOverrides({});
    setPlayingVerseKey(null);
    setLoadingAudioKey(null);
    setMurajaahBlockId(1);
    setZiyadahSelection({ kind: 'block', blockId: 1, tab: 'listen' });
  }, [page]);

  const cancelAudioListeners = useCallback((audio: HTMLAudioElement | null) => {
    if (!audio) return;
    const cancelFn = (audio as any).__aqliCancel as (() => void) | undefined;
    if (cancelFn) cancelFn();
    audio.pause();
    audio.onended = null;
    audio.ontimeupdate = null;
    audio.onerror = null;
    audio.onplay = null;
  }, []);

  const stopAllAudio = useCallback(() => {
    blockPlaybackRef.current = null;
    setBlockPlayback(null);
    cancelAudioListeners(audioRef.current);
    setPlayingVerseKey(null);
    setLoadingAudioKey(null);
  }, [cancelAudioListeners]);

  // Fetch Quran.com 15-line Madinah page words (with line_number & page_number) + custom block config
  useEffect(() => {
    if (!hasInitializedPage) return;
    let active = true;
    stopAllAudio();

    const cached = madinahPageDataCache.get(page);
    const hasLineNumbers =
      cached &&
      cached.verses.length > 0 &&
      cached.verses[0]?.words?.some((w) => typeof w.line_number === 'number');

    if (cached && hasLineNumbers) {
      setVerses(cached.verses);
      setCustomPageConfig(cached.customPageConfig);
      setLoading(false);
      return () => {
        active = false;
      };
    }

    async function fetchPageData() {
      setLoading(true);
      try {
        const [versesRes, blocksRes] = await Promise.all([
          fetch(
            `https://api.quran.com/api/v4/verses/by_page/${page}?language=id&fields=text_uthmani,text_uthmani_tajweed&words=true&word_fields=text_uthmani,text_uthmani_tajweed,line_number,page_number&word_translation_language=id&translations=33`
          ),
          fetch(`/api/tikrar/blocks?page=${page}`).catch(() => null),
        ]);

        if (!versesRes.ok) throw new Error('Gagal memuat ayat');
        const data = await versesRes.json();
        const blocksJson =
          blocksRes && blocksRes.ok ? await blocksRes.json().catch(() => null) : null;
        const nextConfig: PageBlockConfig | null =
          blocksJson?.success && blocksJson?.config ? blocksJson.config : null;

        if (active && data && Array.isArray(data.verses) && data.verses.length > 0) {
          madinahPageDataCache.set(page, {
            verses: data.verses,
            customPageConfig: nextConfig,
          });
          setCustomPageConfig(nextConfig);
          setVerses(data.verses);
          const surahsOnPage = Array.from(
            new Set<number>(
              data.verses.map((v: MushafVerse) => Number(v.verse_key.split(':')[0]) || 1)
            )
          );
          surahsOnPage.forEach((sId) => prefetchMp3QuranSurahTimings(selectedReciterId, sId));
        }
      } catch (error) {
        console.error('Tikrar Madinah Mushaf Fetch Error:', error);
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchPageData();
    return () => {
      active = false;
    };
  }, [page, hasInitializedPage, selectedReciterId, stopAllAudio]);

  useEffect(() => {
    if (!verses || verses.length === 0) return;
    const surahsOnPage = Array.from(
      new Set<number>(verses.map((v) => Number(v.verse_key.split(':')[0]) || 1))
    );
    surahsOnPage.forEach((sId) => prefetchMp3QuranSurahTimings(selectedReciterId, sId));
  }, [verses, selectedReciterId]);

  // Ziyadah Progress Hydration & Auto-Sync
  const isHydratedRef = useRef(false);
  const skipNextDbSyncRef = useRef(false);
  const [userSaveTick, setUserSaveTick] = useState(0);
  const lastSyncedTickRef = useRef(0);
  const dirtyPageRef = useRef<number | null>(null);
  const lockToastShownRef = useRef(false);
  const pendingUndoKeysRef = useRef<Set<string>>(new Set());
  const [, setStepDoneDates] = useState<Record<string, string>>({});
  const lastStepsTodayRef = useRef<number>(-1);

  const markUserProgressDirty = useCallback(() => {
    dirtyPageRef.current = page;
    setUserSaveTick((t) => t + 1);
  }, [page]);

  const updateBlocksByUser = useCallback(
    (updater: any) => {
      setBlocks(updater);
      markUserProgressDirty();
    },
    [markUserProgressDirty]
  );

  useEffect(() => {
    let isCancelled = false;

    async function loadProgress() {
      if (typeof window === 'undefined') return;
      isHydratedRef.current = false;

      let nextPrepListen = 0;
      let hasDbProgress = false;
      let nextPrepTrans = false;
      let hasExplicitMeta = false;
      const nextBlocks: any = createEmptyBlocks();
      const nextMeta: Record<string, number> = createEmptyMetaCounts();

      const savedProgressStr = localStorage.getItem(`tikrar_progress_p${page}`);
      if (savedProgressStr) {
        try {
          const saved = JSON.parse(savedProgressStr);
          nextPrepListen = Number(saved.prepListenCount) || 0;
          nextPrepTrans = Boolean(saved.prepTranslationDone);
          for (const b of [1, 2, 3, 4] as const) {
            if (saved.blocks?.[b]) {
              nextBlocks[b] = {
                a: { count: Number(saved.blocks[b]?.a?.count) || 0 },
                b: { count: Number(saved.blocks[b]?.b?.count) || 0 },
                combined: { count: Number(saved.blocks[b]?.combined?.count) || 0 },
                listen: { count: Number(saved.blocks[b]?.listen?.count) || 0 },
                ...(typeof saved.blocks[b]?.understood === 'boolean'
                  ? { understood: saved.blocks[b].understood }
                  : {}),
              };
            }
          }
          if (
            saved.metaCounts &&
            typeof saved.metaCounts === 'object' &&
            Object.keys(saved.metaCounts).length > 0
          ) {
            hasExplicitMeta = true;
            Object.keys(nextMeta).forEach((k) => {
              nextMeta[k] = Number(saved.metaCounts[k]) || 0;
            });
          }
        } catch {}
      }

      if (!isCancelled) {
        setPrepListenCount(nextPrepListen);
        setPrepTranslationDone(nextPrepTrans);
        setBlocks({ ...nextBlocks });
        setMetaCounts({ ...nextMeta });
      }

      if (user?.id) {
        try {
          const res = await authFetch(`/api/tikrar/progress?page=${page}`, { cache: 'no-store' });
          if (res.ok) {
            const json = await res.json();
            const dbProg = json.data;
            if (!isCancelled) setStepDoneDates(normalizeStepDoneDates(dbProg?.step_done_dates));
            if (dbProg) {
              hasDbProgress = true;
              nextPrepListen = Number(dbProg.prep_listen_count) || 0;
              nextPrepTrans = Boolean(dbProg.prep_translation_done);
              for (const b of [1, 2, 3, 4] as const) {
                const dbB = dbProg.blocks?.[b];
                const dbUnderstood = dbB?.understood;
                nextBlocks[b] = {
                  a: { count: Number(dbB?.a?.count) || 0 },
                  b: { count: Number(dbB?.b?.count) || 0 },
                  combined: { count: Number(dbB?.combined?.count) || 0 },
                  listen: { count: Number(dbB?.listen?.count) || 0 },
                  ...(typeof dbUnderstood === 'boolean' ? { understood: dbUnderstood } : {}),
                };
              }
              hasExplicitMeta = true;
              Object.keys(nextMeta).forEach((k) => {
                nextMeta[k] = Number(dbProg.meta_counts?.[k]) || 0;
              });
              try {
                localStorage.setItem(
                  `tikrar_progress_p${page}`,
                  JSON.stringify({
                    prepListenCount: nextPrepListen,
                    prepTranslationDone: nextPrepTrans,
                    blocks: nextBlocks,
                    metaCounts: nextMeta,
                  })
                );
              } catch {}
            } else if (activeTarget) {
              nextPrepListen = 0;
              nextPrepTrans = false;
              for (const b of [1, 2, 3, 4] as const) {
                nextBlocks[b] = {
                  a: { count: 0 },
                  b: { count: 0 },
                  combined: { count: 0 },
                  listen: { count: 0 },
                };
              }
              Object.keys(nextMeta).forEach((k) => {
                nextMeta[k] = 0;
              });
              try {
                localStorage.setItem(
                  `tikrar_progress_p${page}`,
                  JSON.stringify({
                    prepListenCount: nextPrepListen,
                    prepTranslationDone: nextPrepTrans,
                    blocks: nextBlocks,
                    metaCounts: nextMeta,
                  })
                );
              } catch {}
            }
          }
        } catch (e) {
          console.warn('Gagal memuat progres dari database:', e);
        }
      }

      if (!hasDbProgress && completedBlocksAllTime.size > 0) {
        for (const b of [1, 2, 3, 4] as const) {
          if (completedBlocksAllTime.has(b)) {
            nextBlocks[b] = {
              ...nextBlocks[b],
              a: { count: Math.max(nextBlocks[b].a.count, PASS_THRESHOLD) },
              b: { count: Math.max(nextBlocks[b].b.count, PASS_THRESHOLD) },
              combined: { count: Math.max(nextBlocks[b].combined.count, PASS_THRESHOLD) },
              listen: { count: Math.max(nextBlocks[b].listen.count, PREP_LISTEN_THRESHOLD) },
            };
          }
        }
      }

      const blockDone = (b: BlockId) =>
        nextBlocks[b].a.count >= PASS_THRESHOLD &&
        nextBlocks[b].b.count >= PASS_THRESHOLD &&
        nextBlocks[b].combined.count >= PASS_THRESHOLD;
      const blockStarted = (b: BlockId) =>
        nextBlocks[b].a.count > 0 || nextBlocks[b].b.count > 0 || nextBlocks[b].combined.count > 0;

      if (!hasExplicitMeta) {
        if (blockDone(1) && blockDone(2) && blockStarted(3)) {
          nextMeta['1_2'] = Math.max(nextMeta['1_2'], getMetaThreshold('1_2'));
        }
        if (blockDone(1) && blockDone(2) && blockDone(3) && blockStarted(4)) {
          nextMeta['1_2'] = Math.max(nextMeta['1_2'], getMetaThreshold('1_2'));
          nextMeta['2_3'] = Math.max(nextMeta['2_3'], getMetaThreshold('2_3'));
          nextMeta['1_2_3'] = Math.max(nextMeta['1_2_3'], getMetaThreshold('1_2_3'));
        }
      }
      if (
        isSelectedPageCleared &&
        !hasExplicitMeta &&
        blockDone(1) &&
        blockDone(2) &&
        blockDone(3) &&
        blockDone(4)
      ) {
        Object.keys(nextMeta).forEach((k) => {
          nextMeta[k] = Math.max(nextMeta[k], getMetaThreshold(k));
        });
      }

      if (!isCancelled) {
        setPrepListenCount(nextPrepListen);
        setPrepTranslationDone(nextPrepTrans);
        setBlocks(nextBlocks);
        setMetaCounts(nextMeta);
        setTimeout(() => {
          isHydratedRef.current = true;
        }, 150);
      }
    }

    dirtyPageRef.current = null;
    loadProgress();

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return;
      if (dirtyPageRef.current !== null) return;
      loadProgress();
      onDataChanged?.();
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      isCancelled = true;
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [
    page,
    isSelectedPageCleared,
    user?.id,
    refreshSignal,
    activeTarget,
    completedBlocksAllTime,
    onDataChanged,
  ]);

  const totalProgress = useMemo(() => {
    let totalDone = 0;
    ([1, 2, 3, 4] as const).forEach((id) => {
      totalDone +=
        (Math.min(blocks[id]?.listen?.count || 0, PREP_LISTEN_THRESHOLD) / PREP_LISTEN_THRESHOLD) *
        2.5;
      totalDone += (Math.min(blocks[id]?.a?.count || 0, PASS_THRESHOLD) / PASS_THRESHOLD) * 10;
      totalDone += (Math.min(blocks[id]?.b?.count || 0, PASS_THRESHOLD) / PASS_THRESHOLD) * 10;
      totalDone +=
        (Math.min(blocks[id]?.combined?.count || 0, PASS_THRESHOLD) / PASS_THRESHOLD) * 10;
    });
    const metaWeight = 5;
    Object.keys(metaCounts).forEach((k) => {
      const th = getMetaThreshold(k);
      totalDone += (Math.min(metaCounts[k] || 0, th) / th) * metaWeight;
    });
    const totalWeight = 10 + 4 * 30 + 6 * metaWeight;
    return Math.min(100, (totalDone / totalWeight) * 100);
  }, [blocks, metaCounts]);

  useEffect(() => {
    isHydratedRef.current = false;
    dirtyPageRef.current = null;
    lockToastShownRef.current = false;
    setStepDoneDates({});
  }, [page]);

  // Save Ziyadah clicks to localStorage immediately & sync to DB when activeTarget exists
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (userSaveTick <= lastSyncedTickRef.current || dirtyPageRef.current !== page) return;

    try {
      const existing = localStorage.getItem(`tikrar_progress_p${page}`);
      const parsed = existing ? JSON.parse(existing) : {};
      localStorage.setItem(
        `tikrar_progress_p${page}`,
        JSON.stringify({
          ...parsed,
          prepListenCount,
          prepTranslationDone,
          blocks,
          metaCounts,
        })
      );
    } catch {}

    let timerDb: ReturnType<typeof setTimeout> | null = null;
    if (user?.id && activeTarget && !pageLockReason) {
      if (skipNextDbSyncRef.current) {
        skipNextDbSyncRef.current = false;
        lastSyncedTickRef.current = userSaveTick;
        dirtyPageRef.current = null;
      } else {
        const tickToSync = userSaveTick;
        timerDb = setTimeout(async () => {
          lastSyncedTickRef.current = tickToSync;
          if (dirtyPageRef.current === page) dirtyPageRef.current = null;
          const undoKeys = Array.from(pendingUndoKeysRef.current);
          pendingUndoKeysRef.current.clear();
          try {
            const res = await authFetch('/api/tikrar/progress', {
              method: 'POST',
              body: JSON.stringify({
                page_number: page,
                juz,
                prep_listen_count: prepListenCount,
                prep_translation_done: prepTranslationDone,
                blocks,
                meta_counts: metaCounts,
                total_progress: Math.round(totalProgress),
                undo_keys: undoKeys,
              }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok) undoKeys.forEach((k) => pendingUndoKeysRef.current.add(k));
            if (res.status === 403) {
              if (!lockToastShownRef.current) {
                lockToastShownRef.current = true;
                toast({
                  variant: 'destructive',
                  title: 'Halaman Terkunci',
                  description:
                    json.error?.message ||
                    'Progres tidak tersimpan karena halaman masih terkunci.',
                });
              }
            } else if (res.ok) {
              const savedProg = json.data?.progress;
              if (savedProg && Number(savedProg.page_number) === page) {
                setStepDoneDates(normalizeStepDoneDates(savedProg.step_done_dates));
              }
              const awarded = Number(json.data?.pointsAwarded) || 0;
              const act = json.data?.activity;
              if (act?.justMetTarget) {
                toast({
                  title: 'Target Hari Ini Tercapai!',
                  description: `Masya Allah, ${act.stepsToday}/${act.dailyQuota} langkah tuntas hari ini.${awarded > 0 ? ` +${awarded} Poin.` : ''}`,
                });
              } else if (awarded > 0) {
                toast({
                  title: 'Aktif Hari Ini Tercatat',
                  description: `+${awarded} Poin keaktifan. Lanjutkan sampai ${act?.dailyQuota || 1} langkah untuk mencapai target hari ini.`,
                });
              }
              if (act) {
                const stepsToday = Number(act.stepsToday) || 0;
                if (awarded > 0 || stepsToday !== lastStepsTodayRef.current) {
                  lastStepsTodayRef.current = stepsToday;
                  await Promise.all([refreshLogs(), refreshSchedules(), refreshUser()]);
                  if (act.justMetTarget) {
                    onDataChanged?.();
                  }
                }
              }
            }
          } catch (e) {
            undoKeys.forEach((k) => pendingUndoKeysRef.current.add(k));
            console.error('Gagal sync progres ke database:', e);
          }
        }, 400);
      }
    }

    return () => {
      if (timerDb) clearTimeout(timerDb);
    };
  }, [
    userSaveTick,
    prepListenCount,
    prepTranslationDone,
    blocks,
    metaCounts,
    page,
    juz,
    user?.id,
    activeTarget,
    totalProgress,
    pageLockReason,
    toast,
    refreshLogs,
    refreshSchedules,
    refreshUser,
    onDataChanged,
  ]);

  // 4-Block & Sub-Block Ranges for Dock Labels
  const blockVerses = useMemo<Record<BlockId, MushafVerse[]>>(
    () => splitPageInto4Blocks(page, verses, customPageConfig),
    [page, verses, customPageConfig]
  );
  const blockVersesRef = useRef(blockVerses);
  blockVersesRef.current = blockVerses;

  const blockRanges = useMemo<Record<BlockId, { full: string; subA: string; subB: string }>>(() => {
    const out = {} as Record<BlockId, { full: string; subA: string; subB: string }>;
    ([1, 2, 3, 4] as const).forEach((bId) => {
      const bVerses = blockVerses[bId] || [];
      const bCfg = customPageConfig?.[bId] ?? null;
      const full = formatBlockRangeLabel(bVerses, bCfg);
      const split = splitBlockIntoSubBlocks(bId, page, bVerses, customPageConfig, verses);
      const subA = split.subALabel || formatVerseRange(split.subAVerses) || 'Bagian 1';
      const subB = split.subBLabel || formatVerseRange(split.subBVerses) || 'Bagian 2';
      out[bId] = { full, subA, subB };
    });
    return out;
  }, [blockVerses, customPageConfig, page, verses]);

  // Audio Playback: Single Verse (Ayah Ornament Tap) + Block Simak 5x + Murajaah 1x Block Audio
  const handlePlaySingleVerse = useCallback(
    (verseKey: string) => {
      if (playingVerseKey === verseKey && !blockPlaybackRef.current) {
        stopAllAudio();
        return;
      }
      stopAllAudio();
      setLoadingAudioKey(verseKey);
      setPlayingVerseKey(verseKey);
      if (!audioRef.current) audioRef.current = new Audio();
      playAyahAudio({
        reciterId: blockReciterIdRef.current,
        verseKey,
        audioElement: audioRef.current,
        onPlay: () => setLoadingAudioKey(null),
        onEnded: () => {
          setPlayingVerseKey(null);
          setLoadingAudioKey(null);
        },
        onError: () => {
          stopAllAudio();
          toast({
            variant: 'destructive',
            title: 'Audio gagal dimuat',
            description: 'Coba lagi atau pilih qari lain.',
          });
        },
      });
    },
    [playingVerseKey, stopAllAudio, toast]
  );

  const playBlockVerse = useCallback(
    (block: BlockId, vIdx: number, loop: number, singlePass = false) => {
      if (blockPlaybackRef.current?.block !== block) return;
      const list = blockVersesRef.current[block] || [];
      if (list.length === 0) {
        stopAllAudio();
        return;
      }
      if (vIdx >= list.length) {
        if (singlePass) {
          stopAllAudio();
          return;
        }
        setBlocks((p: any) => ({
          ...p,
          [block]: {
            ...p[block],
            listen: {
              count: Math.min(PREP_LISTEN_THRESHOLD, (p[block]?.listen?.count || 0) + 1),
            },
          },
        }));
        markUserProgressDirty();
        const next = loop + 1;
        if (next < PREP_LISTEN_THRESHOLD) {
          playBlockVerse(block, 0, next, false);
        } else {
          stopAllAudio();
          playTikrarDone();
          toast({
            title: `Simak TM${block} (Blok ${BLOCK_LETTERS[block]}) Tuntas 5x`,
            description:
              'Konfirmasi pemahaman makna blok ini terlebih dahulu sebelum mulai menghafal.',
          });
        }
        return;
      }
      setBlockPlayback({ block, verseIdx: vIdx, loop });
      setPlayingVerseKey(list[vIdx].verse_key);
      if (!audioRef.current) audioRef.current = new Audio();

      playAyahAudio({
        reciterId: blockReciterIdRef.current,
        verseKey: list[vIdx].verse_key,
        audioElement: audioRef.current,
        onEnded: () => {
          if (blockPlaybackRef.current?.block === block) {
            playBlockVerse(block, vIdx + 1, loop, singlePass);
          }
        },
        onError: () => {
          stopAllAudio();
          toast({
            variant: 'destructive',
            title: 'Audio gagal dimuat',
            description: 'Coba lagi atau pilih qari lain.',
          });
        },
      });
    },
    [markUserProgressDirty, stopAllAudio, toast]
  );

  const startBlockSimak5x = useCallback(
    (block: BlockId) => {
      stopAllAudio();
      const listened = Number(blocks[block]?.listen?.count) || 0;
      blockPlaybackRef.current = { block, played: true, singlePass: false };
      playBlockVerse(block, 0, listened >= PREP_LISTEN_THRESHOLD ? 0 : listened, false);
    },
    [blocks, playBlockVerse, stopAllAudio]
  );

  const startMurajaahBlockAudio = useCallback(
    (block: BlockId) => {
      stopAllAudio();
      blockPlaybackRef.current = { block, played: true, singlePass: true };
      playBlockVerse(block, 0, 0, true);
    },
    [playBlockVerse, stopAllAudio]
  );

  const handleBlockComprehension = useCallback(
    (block: BlockId, understood: boolean) => {
      setBlocks((prev: any) => ({
        ...prev,
        [block]: {
          ...prev[block],
          understood,
        },
      }));
      markUserProgressDirty();
      if (understood) {
        playTikrarTap();
        setZiyadahSelection({ kind: 'block', blockId: block, tab: 'a' });
      }
    },
    [markUserProgressDirty]
  );

  // Sequential Block & Meta Locking Rules
  const isBlockLocked = useCallback(
    (bId: BlockId): boolean => {
      if (bId === 1) return false;
      if (bId === 2) return !isBlockSelfTuntas(1);
      if (bId === 3) return !isMetaTuntas('1_2');
      return !isMetaTuntas('1_2_3');
    },
    [isBlockSelfTuntas, isMetaTuntas]
  );

  const blockLockHint = useCallback((bId: BlockId): string => {
    if (bId === 2) return 'Tuntaskan TM1 (Blok A: Simak 5x + TM1-1 + TM1-2 + Gabung 40x) terlebih dahulu.';
    if (bId === 3) return 'Tuntaskan TM2 (Blok B) dan Sambung TM1+2 (10x) terlebih dahulu.';
    if (bId === 4) return 'Tuntaskan TM3 (Blok C) serta Sambung TM2+3 & TM1–3 terlebih dahulu.';
    return '';
  }, []);

  const isMetaLocked = useCallback(
    (metaKey: string): boolean => {
      if (metaKey === '1_2') return !(isBlockSelfTuntas(1) && isBlockSelfTuntas(2));
      if (metaKey === '2_3') return !(isMetaTuntas('1_2') && isBlockSelfTuntas(3));
      if (metaKey === '1_2_3') return !isMetaTuntas('2_3');
      if (metaKey === '3_4') return !(isMetaTuntas('1_2_3') && isBlockSelfTuntas(4));
      if (metaKey === '2_3_4') return !isMetaTuntas('3_4');
      if (metaKey === '1_2_3_4') return !isMetaTuntas('2_3_4');
      return false;
    },
    [isBlockSelfTuntas, isMetaTuntas]
  );

  const localProgress = useMemo(
    () => ({
      prep_listen_count: prepListenCount,
      prep_translation_done: prepTranslationDone,
      blocks,
      meta_counts: metaCounts,
    }),
    [prepListenCount, prepTranslationDone, blocks, metaCounts]
  );

  const completedStepsOnPage = useMemo(
    () => countCompletedSteps(localProgress, clearedPages.has(page)),
    [localProgress, clearedPages, page]
  );

  const canUndoKey = useCallback(
    (key: string) => !pageLockReason && !clearedPages.has(page) && canUndoStep(key, localProgress),
    [pageLockReason, clearedPages, page, localProgress]
  );

  const markUndo = useCallback((key: string) => {
    pendingUndoKeysRef.current.add(key);
    playTikrarUndo();
  }, []);

  const recordLastStep = useCallback(
    (stepKey: string) => {
      if (typeof window !== 'undefined' && page >= 1 && page <= 604) {
        try {
          localStorage.setItem(`tikrar_last_step_p${page}`, stepKey);
          localStorage.setItem('aqli_tikrar_last_step', stepKey);
        } catch {}
      }
    },
    [page]
  );

  const adjustSubCount = useCallback(
    (bId: BlockId, part: 'a' | 'b' | 'combined', delta: number) => {
      const stepKey = `${bId}.${part}`;
      if (delta < 0) {
        if (!canUndoKey(stepKey)) return;
        markUndo(stepKey);
      }
      recordLastStep(stepKey);
      const cur = Number(blocks[bId]?.[part]?.count) || 0;
      const nextVal = cur + delta;
      if (delta > 0) {
        if (cur < PASS_THRESHOLD && nextVal >= PASS_THRESHOLD) playTikrarDone();
        else playTikrarCount(Math.min(PASS_THRESHOLD, nextVal), PASS_THRESHOLD);
      }
      const minFloor = delta < 0 ? getStepMinCount(stepKey, localProgress) : 0;
      updateBlocksByUser((prev: any) => ({
        ...prev,
        [bId]: {
          ...prev[bId],
          [part]: {
            count: Math.max(minFloor, (Number(prev[bId]?.[part]?.count) || 0) + delta),
          },
        },
      }));

      if (delta > 0 && cur < 21 && nextVal >= 21) {
        const hideKey = part === 'a' ? `${bId}.1` : part === 'b' ? `${bId}.2` : `block.${bId}`;
        setVisibilityOverrides((prev) => {
          const copy = { ...prev };
          delete copy[hideKey];
          return copy;
        });
      }

      if (delta > 0 && cur < PASS_THRESHOLD && nextVal >= PASS_THRESHOLD) {
        if (part === 'a') {
          setZiyadahSelection({ kind: 'block', blockId: bId, tab: 'b' });
        } else if (part === 'b') {
          setZiyadahSelection({ kind: 'block', blockId: bId, tab: 'combined' });
        }
      }
    },
    [blocks, canUndoKey, localProgress, markUndo, recordLastStep, updateBlocksByUser]
  );

  const adjustMeta = useCallback(
    (key: string, delta: number) => {
      if (delta < 0) {
        if (!canUndoKey(`meta.${key}`)) return;
        markUndo(`meta.${key}`);
      }
      recordLastStep(`meta.${key}`);
      const currentCount = metaCounts[key] || 0;
      const nextCount = currentCount + delta;
      const threshold = getMetaThreshold(key);

      if (delta > 0 && currentCount < 21 && nextCount >= 21) {
        const affectedBlocks = key
          .split('_')
          .map((n) => Number(n))
          .filter((n) => n >= 1 && n <= 4);
        setVisibilityOverrides((prev) => {
          const copy = { ...prev };
          affectedBlocks.forEach((b) => delete copy[`block.${b}`]);
          return copy;
        });
      }

      if (delta > 0) {
        if (currentCount < threshold && nextCount >= threshold) playTikrarDone();
        else playTikrarTap();
      }

      setMetaCounts((p) => {
        const minFloor =
          delta < 0
            ? getStepMinCount(`meta.${key}`, {
                prep_listen_count: prepListenCount,
                prep_translation_done: prepTranslationDone,
                blocks,
                meta_counts: p,
              })
            : 0;
        return {
          ...p,
          [key]: Math.max(minFloor, (p[key] || 0) + delta),
        };
      });
      markUserProgressDirty();
    },
    [
      blocks,
      canUndoKey,
      markUndo,
      markUserProgressDirty,
      metaCounts,
      prepListenCount,
      prepTranslationDone,
      recordLastStep,
    ]
  );

  // Compute Hidden / Blurred Blocks & Sub-Parts on the 15-Line Mushaf
  const { hiddenBlocks, hiddenSubParts } = useMemo(() => {
    const hBlocks: Partial<Record<BlockId, boolean>> = {};
    const hSubs: Record<string, boolean> = {};

    if (effectivePageMode === 'murajaah') {
      ([1, 2, 3, 4] as const).forEach((bId) => {
        const ov = visibilityOverrides[`murajaah.${bId}`];
        hBlocks[bId] = typeof ov === 'boolean' ? ov : bilGhaibAll;
      });
      return { hiddenBlocks: hBlocks, hiddenSubParts: hSubs };
    }

    const activeMetaBlocks =
      dockOpen && ziyadahSelection.kind === 'meta'
        ? META_STEP_LABELS[ziyadahSelection.metaKey].blocks
        : [];
    const activeMetaAutoBlur =
      dockOpen &&
      ziyadahSelection.kind === 'meta' &&
      (Number(metaCounts[ziyadahSelection.metaKey]) || 0) >= 21;

    ([1, 2, 3, 4] as const).forEach((bId) => {
      const combCount = Number(blocks[bId]?.combined?.count) || 0;
      const isFocusedCombined =
        dockOpen &&
        ziyadahSelection.kind === 'block' &&
        ziyadahSelection.blockId === bId &&
        ziyadahSelection.tab === 'combined';
      const autoBlockBlur =
        bilGhaibAll ||
        (isFocusedCombined && combCount >= 21) ||
        (activeMetaAutoBlur && activeMetaBlocks.includes(bId));

      const blockOv = visibilityOverrides[`block.${bId}`];
      hBlocks[bId] = typeof blockOv === 'boolean' ? blockOv : autoBlockBlur;

      if (!hBlocks[bId]) {
        const aCount = Number(blocks[bId]?.a?.count) || 0;
        const bCount = Number(blocks[bId]?.b?.count) || 0;
        const isFocusedA =
          dockOpen &&
          ziyadahSelection.kind === 'block' &&
          ziyadahSelection.blockId === bId &&
          ziyadahSelection.tab === 'a';
        const isFocusedB =
          dockOpen &&
          ziyadahSelection.kind === 'block' &&
          ziyadahSelection.blockId === bId &&
          ziyadahSelection.tab === 'b';

        const ov1 = visibilityOverrides[`${bId}.1`];
        const ov2 = visibilityOverrides[`${bId}.2`];
        if (typeof ov1 === 'boolean' ? ov1 : isFocusedA && aCount >= 21) {
          hSubs[`${bId}.1`] = true;
        }
        if (typeof ov2 === 'boolean' ? ov2 : isFocusedB && bCount >= 21) {
          hSubs[`${bId}.2`] = true;
        }
      }
    });

    return { hiddenBlocks: hBlocks, hiddenSubParts: hSubs };
  }, [
    effectivePageMode,
    visibilityOverrides,
    bilGhaibAll,
    dockOpen,
    ziyadahSelection,
    metaCounts,
    blocks,
  ]);

  const focusedBlocks = useMemo<BlockId[]>(() => {
    if (!dockOpen) return [];
    if (effectivePageMode === 'murajaah') {
      return murajaahGranularity === 'page' ? [1, 2, 3, 4] : [murajaahBlockId];
    }
    if (ziyadahSelection.kind === 'meta') {
      return META_STEP_LABELS[ziyadahSelection.metaKey].blocks;
    }
    return [ziyadahSelection.blockId];
  }, [dockOpen, effectivePageMode, murajaahGranularity, murajaahBlockId, ziyadahSelection]);

  const focusedSubPart = useMemo<'a' | 'b' | 'combined' | null>(() => {
    if (!dockOpen || effectivePageMode !== 'ziyadah') return null;
    if (ziyadahSelection.kind !== 'block') return null;
    if (ziyadahSelection.tab === 'listen') return null;
    return ziyadahSelection.tab;
  }, [dockOpen, effectivePageMode, ziyadahSelection]);

  const isCurrentZiyadahSubHidden = useMemo(() => {
    if (ziyadahSelection.kind === 'meta') {
      const mBlocks = META_STEP_LABELS[ziyadahSelection.metaKey].blocks;
      return mBlocks.every((b) => Boolean(hiddenBlocks[b]));
    }
    const bId = ziyadahSelection.blockId;
    if (hiddenBlocks[bId]) return true;
    if (ziyadahSelection.tab === 'a') return Boolean(hiddenSubParts[`${bId}.1`]);
    if (ziyadahSelection.tab === 'b') return Boolean(hiddenSubParts[`${bId}.2`]);
    return Boolean(hiddenBlocks[bId]);
  }, [ziyadahSelection, hiddenBlocks, hiddenSubParts]);

  const handleToggleZiyadahSubHidden = useCallback(() => {
    const nextHidden = !isCurrentZiyadahSubHidden;
    setVisibilityOverrides((prev) => {
      const next = { ...prev };
      if (ziyadahSelection.kind === 'meta') {
        META_STEP_LABELS[ziyadahSelection.metaKey].blocks.forEach((b) => {
          next[`block.${b}`] = nextHidden;
        });
        return next;
      }
      const bId = ziyadahSelection.blockId;
      if (ziyadahSelection.tab === 'a') {
        if (!nextHidden) next[`block.${bId}`] = false;
        next[`${bId}.1`] = nextHidden;
      } else if (ziyadahSelection.tab === 'b') {
        if (!nextHidden) next[`block.${bId}`] = false;
        next[`${bId}.2`] = nextHidden;
      } else {
        next[`block.${bId}`] = nextHidden;
      }
      return next;
    });
  }, [isCurrentZiyadahSubHidden, ziyadahSelection]);

  const handleToggleMurajaahBlockHidden = useCallback(() => {
    if (murajaahGranularity === 'page') {
      const allHidden = ([1, 2, 3, 4] as const).every((b) => Boolean(hiddenBlocks[b]));
      setVisibilityOverrides((prev) => {
        const next = { ...prev };
        ([1, 2, 3, 4] as const).forEach((b) => {
          next[`murajaah.${b}`] = !allHidden;
        });
        return next;
      });
      return;
    }
    const curr = Boolean(hiddenBlocks[murajaahBlockId]);
    setVisibilityOverrides((prev) => ({
      ...prev,
      [`murajaah.${murajaahBlockId}`]: !curr,
    }));
  }, [murajaahGranularity, murajaahBlockId, hiddenBlocks]);

  const handleTogglePeekBlockFromMushaf = useCallback(
    (bId: BlockId) => {
      const key = effectivePageMode === 'murajaah' ? `murajaah.${bId}` : `block.${bId}`;
      setVisibilityOverrides((prev) => ({
        ...prev,
        [key]: !Boolean(hiddenBlocks[bId]),
      }));
    },
    [effectivePageMode, hiddenBlocks]
  );

  const handleTogglePeekSubPartFromMushaf = useCallback(
    (bId: BlockId, subPart: 1 | 2) => {
      const key = `${bId}.${subPart}`;
      setVisibilityOverrides((prev) => ({
        ...prev,
        [key]: !Boolean(hiddenSubParts[key]),
      }));
    },
    [hiddenSubParts]
  );

  const pickSmartBlockTab = useCallback(
    (bId: BlockId): 'listen' | 'a' | 'b' | 'combined' => {
      const bState = blocks[bId] || {
        a: { count: 0 },
        b: { count: 0 },
        combined: { count: 0 },
        listen: { count: 0 },
      };
      const listenDone = blockListenDone(bId);
      if (!listenDone) return 'listen';
      if (
        bState.understood !== true &&
        (bState.understood === false || (Number(bState.a?.count) || 0) === 0)
      ) {
        return 'listen';
      }
      if ((Number(bState.a?.count) || 0) < PASS_THRESHOLD) return 'a';
      if ((Number(bState.b?.count) || 0) < PASS_THRESHOLD) return 'b';
      return 'combined';
    },
    [blocks, blockListenDone]
  );

  const scrollToCardElement = useCallback((elementId: string) => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById(elementId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleChangeViewMode = useCallback((nextMode: TikrarViewMode) => {
    playTikrarTap();
    setViewMode(nextMode);
    if (nextMode === 'cards') {
      setDockOpen(false);
    }
    try {
      localStorage.setItem(TIKRAR_VIEW_MODE_KEY, nextMode);
    } catch {}
  }, []);

  const handleSelectBlock = useCallback(
    (bId: BlockId) => {
      playTikrarTap();
      if (viewMode === 'cards') {
        scrollToCardElement(`maqta-card-${bId}`);
        return;
      }
      if (effectivePageMode === 'murajaah') {
        setMurajaahGranularity('block');
        setMurajaahBlockId(bId);
        setDockOpen(true);
      } else {
        setZiyadahSelection({
          kind: 'block',
          blockId: bId,
          tab: pickSmartBlockTab(bId),
        });
        setDockOpen(true);
      }
      setFocusScrollTrigger((n) => n + 1);
    },
    [viewMode, scrollToCardElement, effectivePageMode, pickSmartBlockTab]
  );

  // Tasmi' Request Handler
  const handleRequestExam = async () => {
    if (!user || isRequestingExam) return;
    setIsRequestingExam(true);
    try {
      const res = await authFetch('/api/tikrar/submissions', {
        method: 'POST',
        body: JSON.stringify({
          page_number: page,
          blocks_range: 'blok_1_4',
        }),
      });
      const json = await res.json();
      if (!res.ok || json.error) {
        throw new Error(json.error?.message || "Gagal mendaftarkan antrean tasmi'.");
      }

      const d = json.data || {};
      if (Array.isArray(d.queue)) {
        setTasmiQueue(d.queue);
      } else {
        fetchTasmiQueue();
      }
      if (d.submission) {
        setServerMySubmissions((prev) => {
          const base = prev ?? userSubmissions ?? [];
          const filtered = base.filter((s: any) => s.id !== d.submission.id);
          return [d.submission, ...filtered];
        });
      }
      await refreshSubmissions();
      onDataChanged?.();

      const posLabel = d.queuePosition ? `Antrean #${d.queuePosition}` : 'Antrean Tasmi';
      if (d.alreadyPassed) {
        toast({
          title: "Sudah Lulus Tasmi'",
          description: `Halaman ${page} sudah tercatat lulus tasmi' oleh muallimah.`,
        });
      } else if (d.alreadyQueued) {
        toast({
          title: `Sudah Terdaftar (${posLabel})`,
          description: `Halaman ${page} sudah berada di daftar antrean setoran tasmi'.`,
        });
      } else if (d.whatsappSent) {
        toast({
          title: `Masuk ${posLabel} & WA Admin Terkirim!`,
          description: `Permohonan setoran Hal. ${page} otomatis masuk ke WhatsApp Admin HI AQLI dan daftar antrean.`,
        });
      } else {
        toast({
          title: `Masuk ${posLabel}`,
          description: 'Membuka WhatsApp Admin HI AQLI sebagai konfirmasi cadangan...',
        });
        if (d.adminWaUrl) {
          window.open(d.adminWaUrl, '_blank');
        }
      }
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: "Gagal Mengajukan Tasmi'",
        description: err?.message || 'Silakan coba lagi.',
      });
    } finally {
      setIsRequestingExam(false);
    }
  };

  // Reset Counter Dialog & Execution
  const [resetConfirm, setResetConfirm] = useState<{
    scope: 'juz' | 'page' | 'block' | 'counter';
    block?: BlockId;
    key?: string;
    title: string;
    description: string;
  } | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const executeReset = async () => {
    if (!resetConfirm || isResetting) return;
    const targetReset = resetConfirm;
    setIsResetting(true);
    try {
      if (user?.id) {
        const res = await authFetch('/api/tikrar/progress/reset', {
          method: 'POST',
          body: JSON.stringify({
            scope: targetReset.scope,
            page_number: page,
            juz,
            block: targetReset.block,
            key: targetReset.key,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || json.error) {
          throw new Error(json.error?.message || 'Gagal mereset counter.');
        }
      }

      stopAllAudio();
      pendingUndoKeysRef.current.clear();
      skipNextDbSyncRef.current = true;
      dirtyPageRef.current = null;
      lastSyncedTickRef.current = userSaveTick;
      playTikrarUndo();

      if (targetReset.scope === 'juz') {
        const range = getJuzPageRange(juz);
        if (typeof window !== 'undefined') {
          for (let p = range.startPage; p <= range.endPage; p++) {
            localStorage.removeItem(`tikrar_progress_p${p}`);
          }
        }
        setPrepListenCount(0);
        setPrepTranslationDone(false);
        setBlocks(createEmptyTikrarBlocks());
        setMetaCounts(createEmptyTikrarMetaCounts());
      } else if (targetReset.scope === 'page') {
        if (typeof window !== 'undefined') {
          localStorage.removeItem(`tikrar_progress_p${page}`);
        }
        setPrepListenCount(0);
        setPrepTranslationDone(false);
        setBlocks(createEmptyTikrarBlocks());
        setMetaCounts(createEmptyTikrarMetaCounts());
      } else if (targetReset.scope === 'block' && targetReset.block) {
        const b = targetReset.block;
        if (b === 1) setPrepListenCount(0);
        setBlocks((prev: any) => ({
          ...prev,
          [b]: { a: { count: 0 }, b: { count: 0 }, combined: { count: 0 }, listen: { count: 0 } },
        }));
        if (typeof window !== 'undefined') {
          try {
            const raw = localStorage.getItem(`tikrar_progress_p${page}`);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (b === 1) parsed.prepListenCount = 0;
              if (!parsed.blocks) parsed.blocks = {};
              parsed.blocks[b] = {
                a: { count: 0 },
                b: { count: 0 },
                combined: { count: 0 },
                listen: { count: 0 },
              };
              localStorage.setItem(`tikrar_progress_p${page}`, JSON.stringify(parsed));
            }
          } catch {}
        }
      } else if (targetReset.scope === 'counter' && targetReset.key) {
        const k = targetReset.key === 'prep' ? '1.listen' : targetReset.key;
        if (k.startsWith('meta.')) {
          const mk = k.slice(5);
          setMetaCounts((prev) => ({ ...prev, [mk]: 0 }));
          if (typeof window !== 'undefined') {
            try {
              const raw = localStorage.getItem(`tikrar_progress_p${page}`);
              if (raw) {
                const parsed = JSON.parse(raw);
                if (!parsed.metaCounts) parsed.metaCounts = {};
                parsed.metaCounts[mk] = 0;
                localStorage.setItem(`tikrar_progress_p${page}`, JSON.stringify(parsed));
              }
            } catch {}
          }
        } else {
          const [bStr, part] = k.split('.');
          const b = Number(bStr) as BlockId;
          if (part === 'listen') {
            if (b === 1) setPrepListenCount(0);
            setBlocks((prev: any) => {
              const nextB = { ...prev[b], listen: { count: 0 } };
              delete nextB.understood;
              return { ...prev, [b]: nextB };
            });
            if (typeof window !== 'undefined') {
              try {
                const raw = localStorage.getItem(`tikrar_progress_p${page}`);
                if (raw) {
                  const parsed = JSON.parse(raw);
                  if (b === 1) parsed.prepListenCount = 0;
                  if (parsed.blocks?.[b]) {
                    parsed.blocks[b].listen = { count: 0 };
                    delete parsed.blocks[b].understood;
                  }
                  localStorage.setItem(`tikrar_progress_p${page}`, JSON.stringify(parsed));
                }
              } catch {}
            }
          } else if (part === 'a' || part === 'b' || part === 'combined') {
            setBlocks((prev: any) => ({
              ...prev,
              [b]: {
                ...prev[b],
                [part]: { count: 0 },
              },
            }));
            if (typeof window !== 'undefined') {
              try {
                const raw = localStorage.getItem(`tikrar_progress_p${page}`);
                if (raw) {
                  const parsed = JSON.parse(raw);
                  if (parsed.blocks?.[b]) {
                    parsed.blocks[b][part] = { count: 0 };
                  }
                  localStorage.setItem(`tikrar_progress_p${page}`, JSON.stringify(parsed));
                }
              } catch {}
            }
          }
        }
      }

      if (user?.id) {
        lastStepsTodayRef.current = -1;
        await Promise.all([refreshLogs(), refreshSchedules(), refreshUser()]);
        onDataChanged?.();
      }

      toast({
        title: 'Counter Berhasil Direset',
        description:
          targetReset.scope === 'juz'
            ? `Semua counter pada Juz ${juz} telah dikembalikan ke 0.`
            : targetReset.scope === 'page'
              ? `Semua counter pada Halaman ${page} telah dikembalikan ke 0.`
              : targetReset.scope === 'block' && targetReset.block
                ? `Semua counter TM${targetReset.block} (Blok ${BLOCK_LETTERS[targetReset.block]}) dikembalikan ke 0.`
                : 'Counter pilihan telah dikembalikan ke 0.',
      });
      setResetConfirm(null);
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Gagal Reset Counter',
        description: err?.message || 'Silakan coba lagi.',
      });
    } finally {
      setIsResetting(false);
    }
  };

  // Murajaah Record & Next Wird Page for Current Page
  const murajaahRecord = murajaahStore.getRecord(page);

  const { completedBlocksMap, completedSubPartsMap } = useMemo(() => {
    const cBlocks: Partial<Record<BlockId, boolean>> = {};
    const cSubs: Record<string, boolean> = {};

    if (effectivePageMode === 'murajaah') {
      const target = murajaahRecord.targetReps || 5;
      const allBlocksZero = ([1, 2, 3, 4] as const).every(
        (b) => (Number(murajaahRecord.blockCounts?.[String(b)]) || 0) === 0
      );
      const fullPageDone = (Number(murajaahRecord.currentCount) || 0) >= target && allBlocksZero;
      ([1, 2, 3, 4] as const).forEach((bId) => {
        const bCount = Number(murajaahRecord.blockCounts?.[String(bId)]) || 0;
        if (bCount >= target || fullPageDone) {
          cBlocks[bId] = true;
        }
      });
      return { completedBlocksMap: cBlocks, completedSubPartsMap: cSubs };
    }

    ([1, 2, 3, 4] as const).forEach((bId) => {
      const aDone = (Number(blocks[bId]?.a?.count) || 0) >= PASS_THRESHOLD;
      const bDone = (Number(blocks[bId]?.b?.count) || 0) >= PASS_THRESHOLD;
      if (aDone) cSubs[`${bId}.1`] = true;
      if (bDone) cSubs[`${bId}.2`] = true;
      if (isBlockSelfTuntas(bId)) {
        cBlocks[bId] = true;
      }
    });

    return { completedBlocksMap: cBlocks, completedSubPartsMap: cSubs };
  }, [effectivePageMode, murajaahRecord, blocks, isBlockSelfTuntas]);
  const nextWirdPage = useMemo(() => {
    const remaining = murajaahStore.wirdCombined.filter((p) => {
      if (p === page) return false;
      const r = murajaahStore.getRecord(p);
      return r.lastCycleDate !== todayKey;
    });
    return remaining[0] ?? null;
  }, [murajaahStore, page, todayKey]);

  const activeZiyadahQuickPage = activeTarget?.unlockedPage ?? null;
  const activeMurajaahQuickPage = useMemo(() => {
    const nextUnfinished = murajaahStore.wirdCombined.find(
      (p) => murajaahStore.getRecord(p).lastCycleDate !== todayKey
    );
    return (
      nextUnfinished ?? murajaahStore.wirdCombined[0] ?? murajaahStore.memorizedPages[0] ?? null
    );
  }, [murajaahStore, todayKey]);

  const filteredReciters = useMemo(
    () => RECITERS.filter((r) => matchesReciterSearch(r, tikrarReciterSearch)),
    [tikrarReciterSearch]
  );

  const pageOptionsInJuz = useMemo(() => {
    const arr: number[] = [];
    for (let p = juzPageRange.startPage; p <= juzPageRange.endPage; p++) {
      arr.push(p);
    }
    return arr;
  }, [juzPageRange]);

  const isQuizPassedOnPage = quizPassedPages.has(page);
  const isTasmiPassedOnPage =
    activeSubmissionForPage?.status === 'passed' ||
    (summary?.tasmiPassedPages || []).includes(page) ||
    passedExamPages.has(page);

  return (
    <div className={cn('space-y-2.5', viewMode === 'mushaf' && dockOpen && 'pb-[65vh]')}>
      {/* 1A. VIEW MODE TABS: Mode Mushaf <-> Mode Kartu Blok (Tersimpan di localStorage) */}
      <div role="tablist" aria-label="Pilih mode tampilan Hi Tikrar" className="grid grid-cols-2 gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'mushaf'}
          onClick={() => handleChangeViewMode('mushaf')}
          className={cn(
            'rounded-2xl border p-2.5 sm:p-3 flex items-center gap-2 sm:gap-2.5 text-left transition-all min-w-0 cursor-pointer',
            viewMode === 'mushaf'
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-white text-stone-800 border-stone-200/90 hover:border-primary/40'
          )}
        >
          <div
            className={cn(
              'w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0',
              viewMode === 'mushaf'
                ? 'bg-white/15 text-[#D4AF37]'
                : 'bg-primary/10 text-primary'
            )}
          >
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] sm:text-xs font-black tracking-tight truncate">
              Mode Mushaf
            </div>
            <div
              className={cn(
                'text-[9.5px] sm:text-[10.5px] font-semibold truncate',
                viewMode === 'mushaf' ? 'text-amber-200' : 'text-stone-500'
              )}
            >
              <span className="sm:hidden">Mushaf 15 baris + dock</span>
              <span className="hidden sm:inline">Mushaf Madinah 15 baris + dock counter</span>
            </div>
          </div>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={viewMode === 'cards'}
          onClick={() => handleChangeViewMode('cards')}
          className={cn(
            'rounded-2xl border p-2.5 sm:p-3 flex items-center gap-2 sm:gap-2.5 text-left transition-all min-w-0 cursor-pointer',
            viewMode === 'cards'
              ? 'bg-primary text-white border-primary shadow-sm'
              : 'bg-white text-stone-800 border-stone-200/90 hover:border-primary/40'
          )}
        >
          <div
            className={cn(
              'w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0',
              viewMode === 'cards'
                ? 'bg-white/15 text-[#D4AF37]'
                : 'bg-primary/10 text-primary'
            )}
          >
            <LayoutList className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] sm:text-xs font-black tracking-tight truncate">
              Mode Kartu Blok
            </div>
            <div
              className={cn(
                'text-[9.5px] sm:text-[10.5px] font-semibold truncate',
                viewMode === 'cards' ? 'text-amber-200' : 'text-stone-500'
              )}
            >
              <span className="sm:hidden">Tampilan lama • TM 1–4</span>
              <span className="hidden sm:inline">Tampilan lama • Kartu TM 1–4 &amp; counter</span>
            </div>
          </div>
        </button>
      </div>

      {/* 1B. BARIS CHIP HALAMAN AKTIF: Pintasan Cepat Ziyadah <-> Muraja'ah */}
      <div className="rounded-xl border border-stone-200/90 bg-white px-2.5 py-1.5 flex items-center justify-between gap-1.5 flex-wrap shadow-2xs">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">
          <span className="hidden sm:inline text-[10px] font-black uppercase tracking-wider text-stone-400 mr-0.5">
            Halaman Aktif:
          </span>

          {/* Chip Ziyadah */}
          <button
            type="button"
            onClick={() => {
              if (activeZiyadahQuickPage) {
                navigateToPage(activeZiyadahQuickPage);
              } else if (onOpenScheduleTab) {
                onOpenScheduleTab();
              }
            }}
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10.5px] sm:text-[11px] font-black transition-all min-w-0',
              effectivePageMode === 'ziyadah'
                ? 'bg-primary text-white border-primary shadow-2xs'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-primary/40'
            )}
          >
            <Sprout
              className={cn(
                'w-3 h-3 shrink-0',
                effectivePageMode === 'ziyadah' ? 'text-[#D4AF37]' : 'text-primary'
              )}
            />
            <span className="truncate">
              {activeZiyadahQuickPage ? `Ziyadah • Hal. ${activeZiyadahQuickPage}` : 'Ziyadah 40x'}
            </span>
            <span
              className={cn(
                'px-1.5 py-0.2 rounded-full text-[9.5px] font-extrabold tabular-nums shrink-0',
                effectivePageMode === 'ziyadah'
                  ? 'bg-white/20 text-amber-200'
                  : 'bg-stone-200/80 text-stone-600'
              )}
            >
              {completedStepsOnPage}/{MEMORIZED_STEP_COUNT}
            </span>
          </button>

          {onOpenScheduleTab && !activeTarget && (
            <button
              type="button"
              onClick={onOpenScheduleTab}
              className="px-2 py-0.5 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-950 text-[9.5px] font-black transition-colors shrink-0"
            >
              Atur Target
            </button>
          )}

          {/* Chip Muraja'ah */}
          <button
            type="button"
            onClick={() => {
              if (activeMurajaahQuickPage) {
                navigateToPage(activeMurajaahQuickPage);
              } else if (onOpenScheduleTab) {
                onOpenScheduleTab();
              }
            }}
            className={cn(
              'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10.5px] sm:text-[11px] font-black transition-all min-w-0',
              effectivePageMode === 'murajaah'
                ? 'bg-emerald-800 text-white border-emerald-800 shadow-2xs'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:border-emerald-400'
            )}
          >
            <RefreshCw
              className={cn(
                'w-3 h-3 shrink-0',
                effectivePageMode === 'murajaah' ? 'text-amber-200' : 'text-emerald-700'
              )}
            />
            <span className="truncate">
              {activeMurajaahQuickPage
                ? `Muraja'ah • Hal. ${activeMurajaahQuickPage}`
                : "Muraja'ah"}
            </span>
            {murajaahStore.memorizedPages.length > 0 && (
              <span
                className={cn(
                  'px-1.5 py-0.2 rounded-full text-[9.5px] font-extrabold tabular-nums shrink-0',
                  effectivePageMode === 'murajaah'
                    ? 'bg-white/20 text-emerald-100'
                    : 'bg-emerald-100/80 text-emerald-900'
                )}
              >
                {murajaahStore.wirdCompletedTodayCount}/
                {Math.max(
                  1,
                  murajaahStore.wirdCombined.length || murajaahStore.settings.dailyPageTarget
                )}
                <span className="hidden md:inline">
                  {' '}
                  • {murajaahStore.memorizedPages.length} Hafal
                </span>
              </span>
            )}
          </button>
        </div>

        {murajaahStore.wirdCombined.length > 0 && (
          <div className="hidden lg:flex items-center gap-1 shrink-0">
            {murajaahStore.wirdCombined.slice(0, 3).map((wp) => {
              const done = murajaahStore.getRecord(wp).lastCycleDate === todayKey;
              return (
                <button
                  key={`quick-wird-${wp}`}
                  type="button"
                  onClick={() => navigateToPage(wp)}
                  className={cn(
                    'px-2 py-0.5 rounded-md text-[10px] font-black border transition-colors',
                    wp === page
                      ? 'bg-[#D4AF37] text-stone-950 border-[#D4AF37]'
                      : done
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  )}
                >
                  {wp}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. COMPACT STICKY MUSHAF TOOLBAR (Tertata per Fungsi: [1] Halaman & Audio -> [2] Tampilan Baca -> [3] Blok & Sambungan) */}
      <div
        data-tikrar-sticky-toolbar="true"
        className="sticky top-16 sm:top-20 z-30 -mx-1 px-1 pt-1.5 pb-1 bg-background/95 backdrop-blur-md"
      >
        <div className="rounded-2xl bg-white border border-stone-200/90 shadow-sm px-2.5 sm:px-3.5 py-2 space-y-1.5">
          {/* BARIS 1: Navigasi Juz & Halaman (Kiri) + Audio Qari & Suara (Kanan) */}
          <div className="flex items-center justify-between gap-1.5">
            <div className="flex items-center gap-1 min-w-0 flex-1">
              <select
                aria-label="Pilih Juz"
                value={juz}
                onChange={(e) => {
                  const nextJuz = Number(e.target.value);
                  const r = getJuzPageRange(nextJuz);
                  setJuz(nextJuz);
                  setPage(r.startPage);
                }}
                className="h-7 sm:h-8 rounded-lg border border-stone-200 bg-stone-50 px-1.5 sm:px-2 text-[11px] sm:text-xs font-black text-stone-800 focus:outline-none focus:ring-1 focus:ring-primary shrink-0"
              >
                {Array.from({ length: 30 }, (_, i) => i + 1).map((jz) => (
                  <option key={jz} value={jz}>
                    Juz {jz}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={page <= 1}
                onClick={() => navigateToPage(page - 1)}
                aria-label="Halaman sebelumnya"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center disabled:opacity-35 shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <select
                aria-label="Pilih Halaman"
                value={page}
                onChange={(e) => navigateToPage(Number(e.target.value))}
                className="h-7 sm:h-8 flex-1 min-w-0 sm:max-w-[210px] rounded-lg border border-stone-200 bg-stone-50 px-2 text-[11px] sm:text-xs font-black text-stone-900 focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {!pageOptionsInJuz.includes(page) && (
                  <option value={page}>
                    Hal. {page} • {getSurahNameForPage(page)}
                  </option>
                )}
                {pageOptionsInJuz.map((pNum) => (
                  <option key={pNum} value={pNum}>
                    Hal. {pNum} • {getSurahNameForPage(pNum)}
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={page >= 604}
                onClick={() => navigateToPage(page + 1)}
                aria-label="Halaman berikutnya"
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700 flex items-center justify-center disabled:opacity-35 shrink-0"
              >
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>
            </div>

            {/* Grup Audio: Qari & Bunyi Ketuk */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setShowReciterDialog(true)}
                title={`Pilih Qari: ${currentReciter.name}`}
                className="h-7 sm:h-8 px-2 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-[10.5px] font-bold text-stone-700 inline-flex items-center gap-1 sm:max-w-[145px]"
              >
                <Headphones className="w-3 h-3 text-primary shrink-0" />
                <span className="sm:hidden">Qari</span>
                <span className="hidden sm:inline truncate">
                  {currentReciter.name.replace(/^Syaikh\s+/i, '')}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleSound}
                aria-label={soundOn ? 'Matikan bunyi ketuk' : 'Nyalakan bunyi ketuk'}
                title={soundOn ? 'Bunyi ketuk aktif' : 'Bunyi ketuk mati'}
                className={cn(
                  'w-7 h-7 sm:w-8 sm:h-8 rounded-lg border flex items-center justify-center transition-colors',
                  soundOn
                    ? 'border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-700'
                    : 'border-stone-200 bg-stone-100 text-stone-400'
                )}
              >
                {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* BARIS 2: Alat Bantu Baca & Uji Hafalan */}
          <div
            className={cn(
              'grid sm:flex sm:items-center gap-1',
              viewMode === 'mushaf' ? 'grid-cols-5' : 'grid-cols-4'
            )}
          >
            {viewMode === 'mushaf' && (
              <button
                type="button"
                onClick={toggleBlockBg}
                title="Tampilkan/Sembunyikan warna latar 4 TM (Blok A–D) pada Mushaf"
                className={cn(
                  'h-7 px-1.5 sm:px-2.5 rounded-lg border text-[10px] sm:text-[10.5px] font-bold inline-flex items-center justify-center transition-colors whitespace-nowrap',
                  showBlockBg
                    ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                    : 'bg-stone-50 text-stone-600 border-stone-200'
                )}
              >
                4 TM
              </button>
            )}

            <button
              type="button"
              onClick={toggleTajwid}
              title="Tajwid Warna"
              className={cn(
                'h-7 px-1.5 sm:px-2.5 rounded-lg border text-[10px] sm:text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap',
                showTajwid
                  ? 'bg-amber-50 text-amber-950 border-amber-300'
                  : 'bg-stone-50 text-stone-600 border-stone-200'
              )}
            >
              <Palette className="w-3 h-3 shrink-0" />
              <span>Tajwid</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setBilGhaibAll((prev) => !prev);
                setVisibilityOverrides({});
              }}
              title="Tutup/Tampilkan seluruh ayat halaman untuk uji Bil-Ghaib"
              className={cn(
                'h-7 px-1.5 sm:px-2.5 rounded-lg border text-[10px] sm:text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap',
                bilGhaibAll
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-stone-50 text-stone-700 border-stone-200'
              )}
            >
              {bilGhaibAll ? (
                <Eye className="w-3 h-3 shrink-0" />
              ) : (
                <EyeOff className="w-3 h-3 shrink-0" />
              )}
              <span className="sm:hidden">Ghaib</span>
              <span className="hidden sm:inline">Bil-Ghaib</span>
            </button>

            <button
              type="button"
              onClick={() => setShowPerKata((prev) => !prev)}
              title="Tampilkan arti per kata di bawah tiap kata"
              className={cn(
                'h-7 px-1.5 sm:px-2.5 rounded-lg border text-[10px] sm:text-[10.5px] font-bold inline-flex items-center justify-center transition-colors whitespace-nowrap',
                showPerKata
                  ? 'bg-primary text-white border-primary'
                  : 'bg-stone-50 text-stone-700 border-stone-200'
              )}
            >
              Per Kata
            </button>

            <button
              type="button"
              onClick={() => setShowPageTranslation((prev) => !prev)}
              title="Tampilkan terjemahan ayat lengkap di bawah Mushaf"
              className={cn(
                'h-7 px-1.5 sm:px-2.5 rounded-lg border text-[10px] sm:text-[10.5px] font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap',
                showPageTranslation
                  ? 'bg-primary text-white border-primary'
                  : 'bg-stone-50 text-stone-700 border-stone-200'
              )}
            >
              <Languages className="w-3 h-3 hidden sm:inline shrink-0" />
              <span>Terjemah</span>
            </button>

            {/* Zoom -/+ (Desktop/Tablet) */}
            <div className="hidden sm:inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 overflow-hidden h-7 ml-auto">
              <button
                type="button"
                onClick={() => adjustZoom(-0.08)}
                aria-label="Perkecil teks Mushaf"
                className="px-1.5 h-full hover:bg-stone-200/70 text-stone-700"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="px-1.5 text-[10px] font-black text-stone-700 tabular-nums">
                {Math.round(pageZoomFactor * 100)}%
              </span>
              <button
                type="button"
                onClick={() => adjustZoom(0.08)}
                aria-label="Perbesar teks Mushaf"
                className="px-1.5 h-full hover:bg-stone-200/70 text-stone-700"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* BARIS 3 & 4: Seksi Blok Tikrar (TM1–TM4) & Kotak Sambungan (2 Blok -> 3 Blok -> 1 Halaman) */}
          <div className="space-y-1 pt-1.5 border-t border-stone-100">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-[9.5px] font-black uppercase tracking-wider text-stone-400">
                  Blok Tikrar
                </span>
                <Badge
                  className={cn(
                    'text-[9.5px] font-black px-1.5 py-0 h-4 rounded-md border leading-none',
                    effectivePageMode === 'murajaah'
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-50'
                      : 'bg-primary/10 text-primary border-primary/25 hover:bg-primary/10'
                  )}
                >
                  {effectivePageMode === 'murajaah'
                    ? `Muraja'ah • Siklus #${murajaahRecord.cycleCount || 0}`
                    : `Ziyadah 40x • ${Math.round(totalProgress)}%`}
                </Badge>
              </div>

              {/* Menu Reset Counter Halaman/Blok (Diberi label jelas agar tidak tertukar dengan audio) */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    aria-label="Menu reset counter"
                    title="Reset counter halaman atau blok"
                    className="h-5 px-1.5 rounded-md border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 inline-flex items-center gap-1 text-[9.5px] font-bold transition-colors shrink-0"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>Reset</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel className="text-xs">
                    Reset Counter Halaman {page}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {([1, 2, 3, 4] as const).map((bId) => (
                    <DropdownMenuItem
                      key={`reset-b-${bId}`}
                      onClick={() =>
                        setResetConfirm({
                          scope: 'block',
                          block: bId,
                          title: `Reset TM${bId} (Blok ${BLOCK_LETTERS[bId]} • Hal. ${page})?`,
                          description: `Semua hitungan Simak, TM${bId}-1, TM${bId}-2, dan Gabung pada TM${bId} (Blok ${BLOCK_LETTERS[bId]}) akan dikembalikan ke 0.`,
                        })
                      }
                      className="text-xs font-semibold"
                    >
                      Reset TM{bId} (Blok {BLOCK_LETTERS[bId]}) saja
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() =>
                      setResetConfirm({
                        scope: 'page',
                        title: `Reset Seluruh Halaman ${page}?`,
                        description: `Semua hitungan 4 blok dan sambungan pada Halaman ${page} akan dikembalikan ke 0.`,
                      })
                    }
                    className="text-xs font-bold text-red-700 focus:text-red-700"
                  >
                    Reset Seluruh Halaman {page}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Kotak 4 Blok Utama: TM1 (A) .. TM4 (D) */}
            <div
              className={cn(
                'grid gap-1 sm:gap-1.5',
                effectivePageMode === 'murajaah' ? 'grid-cols-5' : 'grid-cols-4'
              )}
            >
              {([1, 2, 3, 4] as const).map((bId) => {
                const st = MUSHAF_BLOCK_COLOR_STYLE[bId];
                if (effectivePageMode === 'murajaah') {
                  const c = Number(murajaahRecord.blockCounts?.[String(bId)]) || 0;
                  const t = murajaahRecord.targetReps || 5;
                  const isSelected =
                    viewMode === 'mushaf' &&
                    dockOpen &&
                    murajaahGranularity === 'block' &&
                    murajaahBlockId === bId;
                  return (
                    <button
                      key={`strip-m-${bId}`}
                      type="button"
                      onClick={() => handleSelectBlock(bId)}
                      title={st.tmWithBlock}
                      className={cn(
                        'min-w-0 px-1.5 sm:px-2 py-1 rounded-lg border text-[10px] sm:text-[10.5px] font-black transition-all flex items-center justify-between gap-0.5 sm:gap-1',
                        isSelected ? st.chipActiveClass : st.chipClass
                      )}
                    >
                      <span className="truncate">
                        {st.tmLabel}{' '}
                        <span className="hidden sm:inline opacity-80 font-bold">({st.letter})</span>
                      </span>
                      <span className="tabular-nums shrink-0">{c >= t ? '✓' : `${c}/${t}`}</span>
                    </button>
                  );
                }

                const done = isBlockSelfTuntas(bId);
                const locked = Boolean(pageLockReason) || isBlockLocked(bId);
                const isSelected =
                  viewMode === 'mushaf' &&
                  dockOpen &&
                  ziyadahSelection.kind === 'block' &&
                  ziyadahSelection.blockId === bId;
                const subDoneCount =
                  (blockListenDone(bId) ? 1 : 0) +
                  ((Number(blocks[bId]?.a?.count) || 0) >= PASS_THRESHOLD ? 1 : 0) +
                  ((Number(blocks[bId]?.b?.count) || 0) >= PASS_THRESHOLD ? 1 : 0) +
                  ((Number(blocks[bId]?.combined?.count) || 0) >= PASS_THRESHOLD ? 1 : 0);

                return (
                  <button
                    key={`strip-z-${bId}`}
                    type="button"
                    onClick={() => handleSelectBlock(bId)}
                    title={st.tmWithBlock}
                    className={cn(
                      'min-w-0 px-1.5 sm:px-2.5 py-1.5 rounded-lg border text-[10px] sm:text-[10.5px] font-black transition-all flex items-center justify-between gap-0.5 sm:gap-1',
                      isSelected ? st.chipActiveClass : st.chipClass,
                      locked && !isSelected && 'opacity-75'
                    )}
                  >
                    <span className="inline-flex items-center gap-0.5 sm:gap-1 min-w-0">
                      {locked && <Lock className="w-2.5 h-2.5 opacity-70 shrink-0" />}
                      <span className="truncate">
                        {st.tmLabel}{' '}
                        <span className="opacity-80 font-bold">({st.letter})</span>
                      </span>
                    </span>
                    <span className="tabular-nums shrink-0">{done ? '✓' : `${subDoneCount}/4`}</span>
                  </button>
                );
              })}

              {effectivePageMode === 'murajaah' && (
                <button
                  type="button"
                  onClick={() => {
                    playTikrarTap();
                    if (viewMode === 'cards') {
                      scrollToCardElement('murajaah-full-page-card');
                      return;
                    }
                    setMurajaahGranularity('page');
                    setDockOpen(true);
                    setFocusScrollTrigger((n) => n + 1);
                  }}
                  className={cn(
                    'min-w-0 px-1.5 sm:px-2 py-1 rounded-lg border text-[10px] sm:text-[10.5px] font-black transition-all flex items-center justify-between gap-0.5',
                    viewMode === 'mushaf' && dockOpen && murajaahGranularity === 'page'
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                  )}
                >
                  <span>1 Hal</span>
                  <span className="tabular-nums">
                    {murajaahRecord.currentCount || 0}/{murajaahRecord.targetReps || 5}
                  </span>
                </button>
              )}
            </div>

            {/* 6 Kotak Kecil Sambungan Blok: Urut Rapi 2 Blok (1+2, 2+3, 3+4) -> 3 Blok (1-3, 2-4) -> 1 Halaman (1-4) */}
            {effectivePageMode !== 'murajaah' && (
              <div className="grid grid-cols-6 gap-1">
                {(['1_2', '2_3', '3_4', '1_2_3', '2_3_4', '1_2_3_4'] as const).map((mk) => {
                  const inf = META_STEP_LABELS[mk];
                  const c = Number(metaCounts[mk]) || 0;
                  const th = getMetaThreshold(mk);
                  const done = c >= th;
                  const locked = Boolean(pageLockReason) || isMetaLocked(mk);
                  const isSelected =
                    viewMode === 'mushaf' &&
                    dockOpen &&
                    ziyadahSelection.kind === 'meta' &&
                    ziyadahSelection.metaKey === mk;
                  return (
                    <button
                      key={`strip-meta-${mk}`}
                      type="button"
                      title={`${inf.full} (${c}/${th})`}
                      onClick={() => {
                        playTikrarTap();
                        if (viewMode === 'cards') {
                          scrollToCardElement(`step-meta-${mk}`);
                          return;
                        }
                        setZiyadahSelection({ kind: 'meta', metaKey: mk });
                        setDockOpen(true);
                        setFocusScrollTrigger((n) => n + 1);
                      }}
                      className={cn(
                        'min-w-0 py-1 px-1 sm:px-2 rounded-lg border transition-all flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-0 sm:gap-1 leading-tight',
                        isSelected
                          ? 'bg-primary text-white border-primary shadow-2xs'
                          : done
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : locked
                              ? 'bg-stone-50 text-stone-400 border-stone-200/90'
                              : 'bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100'
                      )}
                    >
                      <span className="text-[9.5px] sm:text-[10px] font-black tracking-tight whitespace-nowrap">
                        {inf.short}
                      </span>
                      <span
                        className={cn(
                          'text-[8.5px] sm:text-[9.5px] font-extrabold tabular-nums whitespace-nowrap',
                          !isSelected && !done && 'opacity-80'
                        )}
                      >
                        {done ? '✓' : `${c}/${th}`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Info halus bila halaman sedang dikunci urutan target aktif */}
      {pageLockReason && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
          <div className="flex items-center gap-2 font-semibold">
            <Lock className="w-4 h-4 text-amber-800 shrink-0" />
            <span>{pageLockReason}</span>
          </div>
          {activeTarget && (
            <Button
              type="button"
              size="sm"
              onClick={() => navigateToPage(activeTarget.unlockedPage)}
              className="h-7 px-3 rounded-lg bg-primary text-white text-[11px] font-black"
            >
              Ke Hal. {activeTarget.unlockedPage}
            </Button>
          )}
        </div>
      )}

      {/* 4. KONTEN UTAMA SESUAI MODE TAMPILAN: Mode Mushaf 15 Baris vs Mode Kartu Blok */}
      {viewMode === 'mushaf' ? (
        <>
          <TikrarMadinahMushaf
            page={page}
            verses={verses}
            customPageConfig={customPageConfig}
            loading={loading}
            pageZoomFactor={pageZoomFactor}
            showBlockBg={showBlockBg}
            showTajwid={showTajwid}
            showPerKata={showPerKata}
            focusedBlocks={focusedBlocks}
            focusedSubPart={focusedSubPart}
            focusScrollTrigger={focusScrollTrigger}
            hiddenBlocks={hiddenBlocks}
            hiddenSubParts={hiddenSubParts}
            completedBlocks={completedBlocksMap}
            completedSubParts={completedSubPartsMap}
            enableSubBlockBadges={true}
            playingVerseKey={playingVerseKey}
            loadingAudioKey={loadingAudioKey}
            onSelectBlock={handleSelectBlock}
            onTogglePeekBlock={handleTogglePeekBlockFromMushaf}
            onTogglePeekSubPart={handleTogglePeekSubPartFromMushaf}
            onPlayVerse={handlePlaySingleVerse}
            onNavigatePage={navigateToPage}
          />

          {showTajwid && (
            <div className="px-1">
              <TajwidLegendBar />
            </div>
          )}

          {/* Panel Terjemahan Ayat Halaman (Opsional ketika tombol Terjemah dinyalakan di Mode Mushaf) */}
          {showPageTranslation && verses.length > 0 && (
            <Card className="border-stone-200 bg-white shadow-xs">
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-black uppercase tracking-wider text-primary flex items-center gap-1.5">
                    <Languages className="w-3.5 h-3.5" />
                    Terjemahan Ayat Halaman {page}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowPageTranslation(false)}
                    className="text-[11px] font-bold text-stone-500 hover:text-stone-800"
                  >
                    Tutup
                  </button>
                </div>
                <div className="divide-y divide-stone-100 text-xs text-stone-700 leading-relaxed max-h-80 overflow-y-auto pr-1">
                  {verses.map((v) => {
                    const rawTrans = v.translations?.[0]?.text || '';
                    const cleanTrans = rawTrans.replace(/<[^>]+>/g, '');
                    return (
                      <div key={v.verse_key} className="py-2 flex gap-2">
                        <span className="font-black text-primary shrink-0">{v.verse_key}</span>
                        <span>{cleanTrans || '—'}</span>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      ) : (
        <TikrarBlockCardsView
          page={page}
          effectiveMode={effectivePageMode}
          isPageMemorized={isPageMemorized}
          practice40xOverride={practice40xOverride}
          onTogglePractice40x={(enable40x) => setPractice40xOverride(enable40x)}
          verses={verses}
          blockVerses={blockVerses}
          blockRanges={blockRanges}
          customPageConfig={customPageConfig}
          loading={loading}
          blocksState={blocks}
          metaCounts={metaCounts}
          completedBlocksAllTime={completedBlocksAllTime}
          pageLockReason={pageLockReason}
          isBlockLocked={isBlockLocked}
          blockLockHint={blockLockHint}
          isBlockListenDone={blockListenDone}
          isMetaLocked={isMetaLocked}
          blockPlayback={blockPlayback}
          playingVerseKey={playingVerseKey}
          loadingAudioKey={loadingAudioKey}
          onPlayBlockSimak={startBlockSimak5x}
          onPlayMurajaahBlockAudio={startMurajaahBlockAudio}
          onStopAudio={stopAllAudio}
          onPlaySingleVerse={handlePlaySingleVerse}
          onAnswerComprehension={handleBlockComprehension}
          salutation={userData?.salutation || 'Ukhti'}
          onAdjustSubCount={adjustSubCount}
          canUndoSub={(bId, part) => canUndoKey(`${bId}.${part}`)}
          onAdjustMetaCount={adjustMeta}
          canUndoMeta={(mk) => canUndoKey(`meta.${mk}`)}
          onRequestResetBlock={(bId) =>
            setResetConfirm({
              scope: 'block',
              block: bId,
              title: `Reset TM${bId} (Blok ${BLOCK_LETTERS[bId]} • Hal. ${page})?`,
              description: `Semua hitungan Simak, TM${bId}-1, TM${bId}-2, dan Gabung pada TM${bId} (Blok ${BLOCK_LETTERS[bId]}) akan dikembalikan ke 0.`,
            })
          }
          onRequestResetCounter={(key, label) =>
            setResetConfirm({
              scope: 'counter',
              key,
              title: `Reset Counter ${label}?`,
              description: `Hitungan pada langkah ${label} (Hal. ${page}) akan dikembalikan ke 0.`,
            })
          }
          pageZoomFactor={pageZoomFactor}
          showTajwid={showTajwid}
          onToggleTajwid={toggleTajwid}
          showPerKata={showPerKata}
          showTranslation={showPageTranslation}
          bilGhaibAll={bilGhaibAll}
          murajaahRecord={murajaahRecord}
          onSetMurajaahTarget={(reps) => murajaahStore.setPageTargetReps(page, reps)}
          onIncrementMurajaahBlock={(bId) => murajaahStore.incrementBlockCycle(page, bId)}
          onDecrementMurajaahBlock={(bId) => murajaahStore.decrementBlockCycle(page, bId)}
          onIncrementMurajaahPage={() => murajaahStore.incrementPageCycle(page)}
          onDecrementMurajaahPage={() => murajaahStore.decrementPageCycle(page)}
          onResetMurajaahCycle={() => murajaahStore.startNextPageCycle(page)}
          nextWirdPage={nextWirdPage}
          onJumpToPage={navigateToPage}
        />
      )}

      {/* 5. TAHAP UJIAN HALAMAN: Ujian 60 Soal & Setoran Tasmi' Muallimah */}
      {user && (
        <div id="step-quiz" className="pt-1">
          {!isExamStageOpen && !isPageMemorized ? (
            <div className="rounded-2xl border border-stone-200 bg-stone-50/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-stone-400 shrink-0" />
                <span>
                  <strong>
                    Ujian {QUIZ_QUESTION_COUNT} Soal &amp; Setoran Tasmi&apos;
                  </strong>{' '}
                  untuk Halaman {page} akan terbuka setelah Gabung TM1–4 (Blok A–D) tuntas ({completedStepsOnPage}/
                  {MEMORIZED_STEP_COUNT} langkah).
                </span>
              </div>
              {onOpenGroupRecapTab && (
                <button
                  type="button"
                  onClick={onOpenGroupRecapTab}
                  className="text-[11px] font-black text-primary hover:underline"
                >
                  Lihat Rekap &amp; Grup →
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {/* Kartu 1: Ujian 60 Soal */}
              <Card
                className={cn(
                  'border shadow-xs',
                  isQuizPassedOnPage
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-amber-300 bg-amber-50/50'
                )}
              >
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Trophy
                        className={cn(
                          'w-4 h-4 shrink-0',
                          isQuizPassedOnPage ? 'text-emerald-700' : 'text-[#996515]'
                        )}
                      />
                      <h4 className="text-xs font-black uppercase tracking-wider text-stone-900">
                        Ujian {QUIZ_QUESTION_COUNT} Soal Hal. {page}
                      </h4>
                      {isQuizPassedOnPage && (
                        <Badge className="bg-emerald-600 text-white text-[9.5px] font-black">
                          Lulus ✓
                        </Badge>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-600 leading-snug">
                      {lastQuizOnPage
                        ? `Nilai terakhir: ${lastQuizOnPage.score}% (min. lulus ${QUIZ_PASS_PERCENT}%).`
                        : `Uji sambung ayat & mufradat Halaman ${page} untuk membuka kunci halaman berikutnya.`}
                    </p>
                  </div>
                  <Button
                    asChild
                    size="sm"
                    className={cn(
                      'h-9 px-3.5 rounded-xl font-black text-xs shrink-0',
                      isQuizPassedOnPage
                        ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                        : 'bg-primary hover:bg-primary/90 text-white'
                    )}
                  >
                    <Link href={`/tikrar/ujian?page=${page}`}>
                      {isQuizPassedOnPage ? 'Ulangi Ujian' : 'Mulai Ujian'}
                      <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Kartu 2: Setoran Tasmi' Muallimah */}
              <Card
                className={cn(
                  'border shadow-xs',
                  isTasmiPassedOnPage
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-stone-200 bg-white'
                )}
              >
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Mic2
                        className={cn(
                          'w-4 h-4 shrink-0',
                          isTasmiPassedOnPage ? 'text-emerald-700' : 'text-primary'
                        )}
                      />
                      <h4 className="text-xs font-black uppercase tracking-wider text-stone-900">
                        Setoran Tasmi&apos; Hal. {page}
                      </h4>
                      {isTasmiPassedOnPage ? (
                        <Badge className="bg-emerald-600 text-white text-[9.5px] font-black">
                          Mutqin ✓
                        </Badge>
                      ) : myPendingQueueEntry ? (
                        <Badge className="bg-amber-100 text-amber-900 border border-amber-300 text-[9.5px] font-black">
                          <Clock className="w-2.5 h-2.5 mr-1" />
                          Antrean #{myPendingQueueEntry.position || 'Aktif'}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="text-[11px] text-stone-600 leading-snug">
                      {isTasmiPassedOnPage
                        ? "Alhamdulillah, halaman ini sudah lulus setoran Tasmi' bersama Muallimah."
                        : myPendingQueueEntry
                          ? "Permohonan Tasmi' sedang dalam antrean Muallimah HI AQLI."
                          : 'Ajukan antrean setoran lisan 1 halaman penuh kepada Muallimah.'}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isRequestingExam || loadingTasmiQueue || isTasmiPassedOnPage}
                    onClick={handleRequestExam}
                    variant={isTasmiPassedOnPage ? 'outline' : 'default'}
                    className={cn(
                      'h-9 px-3.5 rounded-xl font-black text-xs shrink-0',
                      !isTasmiPassedOnPage &&
                        'bg-[#D4AF37] hover:bg-[#D4AF37]/90 text-stone-950'
                    )}
                  >
                    {isRequestingExam ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isTasmiPassedOnPage ? (
                      <>
                        <Check className="w-3.5 h-3.5 mr-1" /> Lulus
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5 mr-1" />
                        {myPendingQueueEntry ? 'Kirim Ulang' : "Daftar Tasmi'"}
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      )}

      {/* 6. FLOATING COUNTER DOCK (Muncul HANYA di Mode Mushaf saat pengguna mengetuk Blok / Sambung) */}
      <TikrarBlockCounterDock
        open={viewMode === 'mushaf' && dockOpen}
        onClose={() => setDockOpen(false)}
        page={page}
        effectiveMode={effectivePageMode}
        isPageMemorized={isPageMemorized}
        onTogglePractice40x={(enable40x) => setPractice40xOverride(enable40x)}
        ziyadahSelection={ziyadahSelection}
        onChangeZiyadahSelection={(next) => {
          setZiyadahSelection(next);
          setFocusScrollTrigger((n) => n + 1);
        }}
        blocksState={blocks}
        metaCounts={metaCounts}
        blockRanges={blockRanges}
        isBlockLocked={isBlockLocked}
        blockLockHint={blockLockHint}
        isBlockListenDone={blockListenDone}
        blockPlayback={blockPlayback}
        onPlayBlockSimak={startBlockSimak5x}
        onStopBlockSimak={stopAllAudio}
        onAnswerComprehension={handleBlockComprehension}
        onAdjustSubCount={adjustSubCount}
        canUndoSub={(bId, part) => canUndoKey(`${bId}.${part}`)}
        isMetaLocked={isMetaLocked}
        onAdjustMetaCount={adjustMeta}
        canUndoMeta={(mk) => canUndoKey(`meta.${mk}`)}
        isSubHidden={isCurrentZiyadahSubHidden}
        onToggleSubHidden={handleToggleZiyadahSubHidden}
        showTranslation={showPageTranslation}
        onToggleTranslation={() => setShowPageTranslation((p) => !p)}
        showPerKata={showPerKata}
        onTogglePerKata={() => setShowPerKata((p) => !p)}
        isExamReady={isExamStageOpen}
        pageLockReason={pageLockReason}
        onRequestResetCounter={(key, label) =>
          setResetConfirm({
            scope: 'counter',
            key,
            title: `Reset Counter ${label}?`,
            description: `Hitungan pada langkah ${label} (Hal. ${page}) akan dikembalikan ke 0.`,
          })
        }
        murajaahBlockId={murajaahBlockId}
        onSelectMurajaahBlock={(bId) => {
          setMurajaahBlockId(bId);
          setFocusScrollTrigger((n) => n + 1);
        }}
        murajaahGranularity={murajaahGranularity}
        onChangeMurajaahGranularity={setMurajaahGranularity}
        murajaahRecord={murajaahRecord}
        onSetMurajaahTarget={(reps) => murajaahStore.setPageTargetReps(page, reps)}
        onIncrementMurajaahBlock={(bId) => murajaahStore.incrementBlockCycle(page, bId)}
        onDecrementMurajaahBlock={(bId) => murajaahStore.decrementBlockCycle(page, bId)}
        onIncrementMurajaahPage={() => murajaahStore.incrementPageCycle(page)}
        onDecrementMurajaahPage={() => murajaahStore.decrementPageCycle(page)}
        onResetMurajaahCycle={() => murajaahStore.startNextPageCycle(page)}
        isMurajaahBlockHidden={
          murajaahGranularity === 'page'
            ? ([1, 2, 3, 4] as const).every((b) => Boolean(hiddenBlocks[b]))
            : Boolean(hiddenBlocks[murajaahBlockId])
        }
        onToggleMurajaahBlockHidden={handleToggleMurajaahBlockHidden}
        onPlayMurajaahBlockAudio={startMurajaahBlockAudio}
        isAudioPlaying={Boolean(playingVerseKey)}
        onStopAudio={stopAllAudio}
        nextWirdPage={nextWirdPage}
        onJumpToPage={navigateToPage}
      />

      {/* Dialog Pilihan Qari */}
      <Dialog open={showReciterDialog} onOpenChange={setShowReciterDialog}>
        <DialogContent className="max-w-md max-h-[82vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-base font-headline">Pilih Qari Murottal</DialogTitle>
            <DialogDescription className="text-xs">
              Audio digunakan saat menyimak blok 5x maupun mengetuk nomor ayat pada Mushaf.
            </DialogDescription>
          </DialogHeader>
          <div className="relative">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={tikrarReciterSearch}
              onChange={(e) => setTikrarReciterSearch(e.target.value)}
              placeholder="Cari nama qari atau gaya bacaan..."
              className="pl-9 h-9 text-xs"
            />
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {filteredReciters.map((rec) => {
              const active = rec.id === currentReciter.id;
              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => {
                    stopAllAudio();
                    setSelectedReciterId(rec.id);
                    setStoredReciterId(rec.id);
                    setShowReciterDialog(false);
                  }}
                  className={cn(
                    'w-full text-left px-3 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2',
                    active
                      ? 'bg-primary/10 border-primary text-stone-900'
                      : 'bg-white border-stone-200 hover:bg-stone-50 text-stone-800'
                  )}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-black truncate">{rec.name}</div>
                    <ReciterMetaBadges reciter={rec} />
                  </div>
                  {active && <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />}
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Reset Counter */}
      <AlertDialog open={Boolean(resetConfirm)} onOpenChange={(o) => !o && setResetConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{resetConfirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{resetConfirm?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isResetting}>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={isResetting}
              onClick={(e) => {
                e.preventDefault();
                executeReset();
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {isResetting ? <Loader2 className="w-4 h-4 animate-spin mr-1.5" /> : null}
              Ya, Reset ke 0
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
