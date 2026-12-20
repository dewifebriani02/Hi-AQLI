'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { authFetch } from '@/db/client';
import { useUser } from '@/db';
import { useToast } from '@/hooks/use-toast';
import { getJuzForPage, getJuzPageRange, toDateKeyWIB } from '@/lib/tikrar-schedule-generator';
import { MEMORIZED_STEP_COUNT } from '@/lib/tikrar-steps';
import type { TikrarSummary } from '@/lib/tikrar-server';
import {
  playTikrarCount,
  playTikrarDone,
  playTikrarTap,
  playTikrarUndo,
} from '@/lib/tikrar-sound';
import type { BlockId } from '@/components/tikrar/tikrar-madinah-mushaf';

export interface MurajaahRecord {
  pageNumber: number;
  targetReps: number;
  currentCount: number;
  cycleCount: number;
  totalReps: number;
  blockCounts: Record<string, number>;
  lastCycleDate: string | null;
}

export interface MurajaahSettingsState {
  defaultTargetReps: number;
  dailyPageTarget: number;
  qaribahQuota: number;
  baidahQuota: number;
  activeDaysPerWeek: number;
  focusJuz: number | null;
  focusStartPage: number | null;
  focusEndPage: number | null;
}

export interface MurajaahDailyLogItem {
  date: string;
  repsCount: number;
  cyclesCompleted: number;
  pagesCompleted: number[];
}

export const MURAJAAH_TARGET_PRESETS = [3, 5, 10, 20] as const;
export const MURAJAAH_DAILY_PAGE_PRESETS = [1, 2, 3, 5, 7, 10] as const;
export const MURAJAAH_QARIBAH_PRESETS = [3, 5, 7, 10] as const;
export const MURAJAAH_BAIDAH_PRESETS = [0, 2, 3, 5, 7] as const;
export const MURAJAAH_ACTIVE_DAYS_PRESETS = [3, 5, 6, 7] as const;

const LOCAL_STORAGE_KEY = 'aqli_tikrar_murajaah_v1';
const LOCAL_SETTINGS_KEY = 'aqli_tikrar_murajaah_settings_v1';

export const DEFAULT_MURAJAAH_SETTINGS: MurajaahSettingsState = {
  defaultTargetReps: 5,
  dailyPageTarget: 3,
  qaribahQuota: 5,
  baidahQuota: 3,
  activeDaysPerWeek: 5,
  focusJuz: null,
  focusStartPage: null,
  focusEndPage: null,
};

export function createEmptyMurajaahRecord(page: number, defaultTarget = 5): MurajaahRecord {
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

export function buildMemorizedPagesList(summary: TikrarSummary | null | undefined): number[] {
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
}

export function useTikrarMurajaahStore(
  summary: TikrarSummary | null,
  refreshSignal = 0,
  onDataChanged?: () => void
) {
  const { user } = useUser();
  const { toast } = useToast();
  const todayKey = useMemo(() => summary?.todayKey || toDateKeyWIB(), [summary?.todayKey]);

  const memorizedPages = useMemo(() => buildMemorizedPagesList(summary), [summary]);
  const memorizedSet = useMemo(() => new Set<number>(memorizedPages), [memorizedPages]);

  const [settings, setSettings] = useState<MurajaahSettingsState>(DEFAULT_MURAJAAH_SETTINGS);
  const [draftSettings, setDraftSettings] = useState<MurajaahSettingsState>(
    DEFAULT_MURAJAAH_SETTINGS
  );
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [records, setRecords] = useState<Record<number, MurajaahRecord>>({});
  const [dailyLogs, setDailyLogs] = useState<MurajaahDailyLogItem[]>([]);
  const [serverStreak, setServerStreak] = useState<number>(0);
  const syncTimersRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  // Load localStorage immediately
  useEffect(() => {
    if (typeof window === 'undefined') return;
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
          const mergedS: MurajaahSettingsState = { ...DEFAULT_MURAJAAH_SETTINGS, ...parsedS };
          setSettings(mergedS);
          setDraftSettings(mergedS);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Sync from server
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
          const s: MurajaahSettingsState = {
            ...DEFAULT_MURAJAAH_SETTINGS,
            ...json.data.settings,
          };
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

  useEffect(() => {
    return () => {
      Object.values(syncTimersRef.current).forEach(clearTimeout);
    };
  }, []);

  const getRecord = useCallback(
    (page: number): MurajaahRecord =>
      records[page] || createEmptyMurajaahRecord(page, settings.defaultTargetReps || 5),
    [records, settings.defaultTargetReps]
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
          if (res.ok && markCycleToday) {
            onDataChanged?.();
          }
        } catch (e) {
          console.warn('Gagal menyimpan counter Murajaah ke server:', e);
        }
      }, 260);
    },
    [user?.id, onDataChanged]
  );

  const setPageTargetReps = useCallback(
    (page: number, newTarget: number) => {
      const cur = getRecord(page);
      const next: MurajaahRecord = {
        ...cur,
        targetReps: newTarget,
        currentCount: Math.min(cur.currentCount, newTarget),
      };
      persistRecord(next, false);
    },
    [getRecord, persistRecord]
  );

  const incrementPageCycle = useCallback(
    (page: number) => {
      const cur = getRecord(page);
      const target = cur.targetReps;
      if (cur.currentCount >= target) {
        playTikrarCount(1, target);
        const next: MurajaahRecord = {
          ...cur,
          currentCount: 1,
          totalReps: cur.totalReps + 1,
        };
        persistRecord(next, false);
        return;
      }

      const nextCount = cur.currentCount + 1;
      const justCompletedCycle = nextCount >= target;
      playTikrarCount(nextCount, target);

      const nextCycleCount = justCompletedCycle ? cur.cycleCount + 1 : cur.cycleCount;
      const next: MurajaahRecord = {
        ...cur,
        currentCount: nextCount,
        cycleCount: nextCycleCount,
        totalReps: cur.totalReps + 1,
        lastCycleDate: justCompletedCycle ? todayKey : cur.lastCycleDate,
      };
      persistRecord(next, justCompletedCycle);

      if (justCompletedCycle) {
        toast({
          title: `Alhamdulillah! Siklus Muraja'ah #${nextCycleCount} Tuntas`,
          description: `Halaman ${page} telah diulang ${target}x pada putaran ini.`,
        });
      }
    },
    [getRecord, persistRecord, todayKey, toast]
  );

  const decrementPageCycle = useCallback(
    (page: number) => {
      const cur = getRecord(page);
      if (cur.currentCount <= 0) return;
      playTikrarUndo();
      const next: MurajaahRecord = {
        ...cur,
        currentCount: Math.max(0, cur.currentCount - 1),
        totalReps: Math.max(0, cur.totalReps - 1),
      };
      persistRecord(next, false);
    },
    [getRecord, persistRecord]
  );

  const startNextPageCycle = useCallback(
    (page: number) => {
      const cur = getRecord(page);
      playTikrarTap();
      const next: MurajaahRecord = {
        ...cur,
        currentCount: 0,
        blockCounts: { '1': 0, '2': 0, '3': 0, '4': 0 },
      };
      persistRecord(next, false);
    },
    [getRecord, persistRecord]
  );

  const incrementBlockCycle = useCallback(
    (page: number, blockId: BlockId) => {
      const cur = getRecord(page);
      const key = String(blockId);
      const target = cur.targetReps;
      const curVal = Number(cur.blockCounts?.[key]) || 0;

      // Jika semua 4 blok sudah penuh di siklus ini dan diketuk lagi, mulai putaran siklus baru dari 1 untuk blok tersebut
      const alreadyAllDone = [1, 2, 3, 4].every(
        (b) => (Number(cur.blockCounts?.[String(b)]) || 0) >= target
      );
      if (alreadyAllDone) {
        playTikrarCount(1, target);
        const freshBlocks = { '1': 0, '2': 0, '3': 0, '4': 0, [key]: 1 };
        persistRecord(
          {
            ...cur,
            currentCount: 0,
            blockCounts: freshBlocks,
            totalReps: cur.totalReps + 1,
          },
          false
        );
        return;
      }

      if (curVal >= target) return;

      const nextVal = curVal + 1;
      const nextBlocks = {
        ...cur.blockCounts,
        [key]: nextVal,
      };

      const allBlocksDone = [1, 2, 3, 4].every(
        (b) => (Number(nextBlocks[String(b)]) || 0) >= target
      );
      if (allBlocksDone) {
        playTikrarDone();
      } else {
        playTikrarCount(nextVal, target);
      }

      const nextCycleCount = allBlocksDone ? cur.cycleCount + 1 : cur.cycleCount;
      const completedBlocksCount = [1, 2, 3, 4].filter(
        (b) => (Number(nextBlocks[String(b)]) || 0) >= target
      ).length;

      const next: MurajaahRecord = {
        ...cur,
        blockCounts: nextBlocks,
        currentCount: allBlocksDone ? target : Math.round((completedBlocksCount / 4) * target),
        cycleCount: nextCycleCount,
        totalReps: cur.totalReps + 1,
        lastCycleDate: allBlocksDone ? todayKey : cur.lastCycleDate,
      };
      persistRecord(next, allBlocksDone);

      if (allBlocksDone) {
        toast({
          title: `Masya Allah! 4 Blok Halaman ${page} Tuntas (Siklus #${nextCycleCount})`,
          description: `Seluruh 4 blok telah di-muraja'ah masing-masing ${target}x.`,
        });
      }
    },
    [getRecord, persistRecord, todayKey, toast]
  );

  const decrementBlockCycle = useCallback(
    (page: number, blockId: BlockId) => {
      const cur = getRecord(page);
      const key = String(blockId);
      const curVal = Number(cur.blockCounts?.[key]) || 0;
      if (curVal <= 0) return;
      playTikrarUndo();
      const nextBlocks = {
        ...cur.blockCounts,
        [key]: Math.max(0, curVal - 1),
      };
      const next: MurajaahRecord = {
        ...cur,
        blockCounts: nextBlocks,
        totalReps: Math.max(0, cur.totalReps - 1),
      };
      persistRecord(next, false);
    },
    [getRecord, persistRecord]
  );

  const saveSettings = useCallback(
    async (onSavedNavigate?: (firstFocusPage: number | null) => void) => {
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
          if (!res.ok) throw new Error('Gagal menyimpan pengaturan ke server');
        }

        toast({
          title: "Pengaturan Muraja'ah Disimpan",
          description: `Target ${cleaned.dailyPageTarget} hal/hari (${cleaned.defaultTargetReps}x putaran/hal) telah aktif.`,
        });

        let focusFirst: number | null = null;
        if (cleaned.focusJuz) {
          const r = getJuzPageRange(cleaned.focusJuz);
          focusFirst = cleaned.focusStartPage || r.startPage;
        }
        onDataChanged?.();
        onSavedNavigate?.(focusFirst);
      } catch (e: any) {
        toast({
          variant: 'destructive',
          title: "Gagal Menyimpan Muraja'ah",
          description: e?.message || 'Periksa koneksi internet lalu coba lagi.',
        });
      } finally {
        setIsSavingSettings(false);
      }
    },
    [draftSettings, user?.id, toast, onDataChanged]
  );

  // Muraja'ah Qaribah & Ba'idah
  const wirdPoolPages = useMemo(() => {
    if (settings.focusJuz) {
      const r = getJuzPageRange(settings.focusJuz);
      const lo = settings.focusStartPage
        ? Math.max(r.startPage, settings.focusStartPage)
        : r.startPage;
      const hi = settings.focusEndPage ? Math.min(r.endPage, settings.focusEndPage) : r.endPage;
      const inRange = memorizedPages.filter((p) => p >= lo && p <= hi);
      if (inRange.length > 0) return inRange;
      const arr: number[] = [];
      for (let p = lo; p <= hi; p++) arr.push(p);
      return arr;
    }
    return memorizedPages;
  }, [memorizedPages, settings.focusJuz, settings.focusStartPage, settings.focusEndPage]);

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
    const qaribah = sortedForQaribah
      .slice(0, Math.min(qQuota, sortedForQaribah.length))
      .sort((a, b) => a - b);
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
  }, [
    wirdPoolPages,
    settings.focusJuz,
    settings.qaribahQuota,
    settings.baidahQuota,
    summary?.target?.juz,
    todayKey,
  ]);

  const wirdCombined = useMemo(
    () => Array.from(new Set([...qaribahPages, ...baidahPages])),
    [qaribahPages, baidahPages]
  );

  const wirdCompletedTodayCount = useMemo(
    () => wirdCombined.filter((p) => records[p]?.lastCycleDate === todayKey).length,
    [wirdCombined, records, todayKey]
  );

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

  return {
    todayKey,
    memorizedPages,
    memorizedSet,
    settings,
    draftSettings,
    setDraftSettings,
    isSavingSettings,
    saveSettings,
    records,
    dailyLogs,
    serverStreak,
    getRecord,
    setPageTargetReps,
    incrementPageCycle,
    decrementPageCycle,
    startNextPageCycle,
    incrementBlockCycle,
    decrementBlockCycle,
    qaribahPages,
    baidahPages,
    wirdCombined,
    wirdCompletedTodayCount,
    statsSummary,
  };
}
