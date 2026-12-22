'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sprout,
  Trophy,
  Users,
} from 'lucide-react';
import { TikrarSystem } from '@/components/tikrar/tikrar-system';
import { TikrarDailyReport } from '@/components/tikrar/tikrar-daily-report';
import { TikrarGroupHeatmap } from '@/components/tikrar/tikrar-group-heatmap';
import { TikrarSchedule } from '@/components/tikrar/tikrar-schedule';
import {
  TikrarMurajaahInventoryCard,
  TikrarMurajaahRecapCard,
  TikrarWirdSettingsCard,
} from '@/components/tikrar/tikrar-murajaah-sections';
import { HifzProgressChart } from '@/components/progress/hifz-progress-chart';
import { useDoc, useUser } from '@/db';
import { useTikrarSummary } from '@/hooks/use-tikrar-summary';
import { useTikrarMurajaahStore } from '@/hooks/use-tikrar-murajaah-store';
import { getJuzForPage } from '@/lib/tikrar-schedule-generator';
import { cn } from '@/lib/utils';
import { WaReminderBar } from '@/components/common/wa-reminder-bar';

export type TikrarMainMode = 'ziyadah' | 'murajaah';

export default function TikrarPage() {
  const { user } = useUser();
  const { data: userData, refresh: refreshUser } = useDoc<any>(user?.id ? 'users' : null, user?.id);
  const fullSalutation = userData?.salutation || 'Ukhti';

  const [activeTab, setActiveTab] = useState<string>('mushaf');
  const [heatmapMode, setHeatmapMode] = useState<'ziyadah' | 'murajaah'>('ziyadah');
  const [mushafTarget, setMushafTarget] = useState<{
    page: number | null;
    juz: number | null;
    timestamp?: number;
  }>({
    page: null,
    juz: null,
  });
  const [refreshSignal, setRefreshSignal] = useState<number>(0);

  const triggerGlobalRefresh = () => setRefreshSignal((n) => n + 1);

  const {
    summary,
    isLoading: isSummaryLoading,
    refresh: refreshSummary,
  } = useTikrarSummary(refreshSignal);

  const murajaahStore = useTikrarMurajaahStore(summary, refreshSignal, triggerGlobalRefresh);

  const activeTarget = summary?.target || null;
  const hasExistingSchedule = Boolean(activeTarget);
  const isInitialSummaryLoading = isSummaryLoading && !summary;
  const isSchedulesLoading = isSummaryLoading;

  const userActiveJuz = activeTarget?.juz ?? null;
  const userActivePage = activeTarget?.unlockedPage ?? null;

  const openMushafPage = (page: number, juz?: number | null) => {
    const validJuz = juz && juz >= 1 && juz <= 30 ? juz : getJuzForPage(page);
    setMushafTarget({ page, juz: validJuz, timestamp: Date.now() });
    setActiveTab('mushaf');
  };

  useEffect(() => {
    if (refreshSignal > 0 && user?.id) refreshUser();
  }, [refreshSignal, user?.id, refreshUser]);

  // Dukung deep-link ?page=X, ?tab=schedule|daily-report|progress, atau ?mode=murajaah
  const [hasAppliedUrlParams, setHasAppliedUrlParams] = useState(false);
  const [wantsMurajaahJump, setWantsMurajaahJump] = useState(false);
  useEffect(() => {
    if (hasAppliedUrlParams || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const rawMode = params.get('mode');
    const rawTab = params.get('tab');
    const rawPage = Number(params.get('page'));
    const validPage =
      Number.isFinite(rawPage) && rawPage >= 1 && rawPage <= 604 ? Math.floor(rawPage) : null;

    if (rawTab && ['mushaf', 'daily-report', 'schedule', 'progress'].includes(rawTab)) {
      setActiveTab(rawTab);
    }
    if (validPage) {
      openMushafPage(validPage);
    } else if (rawMode === 'murajaah') {
      setWantsMurajaahJump(true);
    }
    setHasAppliedUrlParams(true);
  }, [hasAppliedUrlParams]);

  useEffect(() => {
    if (!wantsMurajaahJump) return;
    const firstMurajaah =
      murajaahStore.wirdCombined[0] ?? murajaahStore.memorizedPages[0] ?? null;
    if (firstMurajaah) {
      openMushafPage(firstMurajaah);
      setWantsMurajaahJump(false);
    }
  }, [wantsMurajaahJump, murajaahStore.wirdCombined, murajaahStore.memorizedPages]);

  return (
    <div className="flex flex-col gap-4 max-w-5xl mx-auto pb-32">
      {/* Header Ringkas Hi Tikrar */}
      <div className="flex flex-col gap-1.5 mt-3 px-1">
        <div className="flex items-center gap-2 text-primary">
          <RotateCcw className="w-4 h-4" />
          <span className="text-[11px] font-bold uppercase tracking-widest text-primary">
            Hi Tikrar • Mushaf 15 Baris &amp; Kartu Blok
          </span>
          {user && <WaReminderBar program="tikrar" iconOnly className="ml-auto" />}
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl sm:text-3xl font-bold font-headline tracking-tight">
            Metode Tikrar
          </h1>
          <p className="text-muted-foreground text-xs sm:text-sm">
            Pilih <strong className="text-stone-800">Mode Mushaf</strong> (15 baris Madinah) atau{' '}
            <strong className="text-stone-800">Mode Kartu Blok</strong> (tampilan lama TM 1–4) dengan
            progres <strong className="text-primary">Ziyadah 40x</strong> &amp;{' '}
            <strong className="text-emerald-800">Muraja&apos;ah</strong> yang tetap tersinkron.
          </p>
        </div>
      </div>

      {/* 4 Tab Tunggal Terpadu */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4 mb-4 h-10 sm:h-11 bg-muted/60 p-1 rounded-xl gap-1">
          <TabsTrigger
            value="mushaf"
            className="font-bold gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap truncate"
          >
            <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span>Mushaf</span>
          </TabsTrigger>
          <TabsTrigger
            value="daily-report"
            className="font-bold gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap truncate"
          >
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="sm:hidden">Rekap</span>
            <span className="hidden sm:inline">Rekap &amp; Grup</span>
          </TabsTrigger>
          <TabsTrigger
            value="schedule"
            className="font-bold gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-[11px] sm:text-xs transition-all relative whitespace-nowrap truncate"
          >
            <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="sm:hidden">Jadwal</span>
            <span className="hidden sm:inline">Target &amp; Jadwal</span>
            {user && !hasExistingSchedule && !isInitialSummaryLoading && (
              <span className="ml-0.5 px-1 sm:px-1.5 py-0.5 text-[8.5px] sm:text-[9px] font-black bg-amber-400 text-stone-950 rounded-full">
                !
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="progress"
            className="font-bold gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap truncate"
          >
            <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            <span className="sm:hidden">Itqan</span>
            <span className="hidden sm:inline">Itqan 30 Juz</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Mushaf Madinah 15 Baris & Kartu Blok (tetap mounted agar tidak reload) */}
        <TabsContent
          value="mushaf"
          forceMount
          className={cn('mt-0 outline-none space-y-4', activeTab !== 'mushaf' && 'hidden')}
        >
          {user && isInitialSummaryLoading ? (
            <div className="flex justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <TikrarSystem
              targetPage={mushafTarget.page}
              targetJuz={mushafTarget.juz}
              targetTimestamp={mushafTarget.timestamp}
              refreshSignal={refreshSignal}
              summary={summary}
              murajaahStore={murajaahStore}
              onDataChanged={triggerGlobalRefresh}
              onOpenScheduleTab={() => setActiveTab('schedule')}
              onOpenGroupRecapTab={() => setActiveTab('daily-report')}
            />
          )}
        </TabsContent>

        {/* Tab 2: Rekap Pribadi & Heatmap Grup (Ziyadah 40x & Muraja'ah Siklus) */}
        <TabsContent value="daily-report" className="mt-0 space-y-6 outline-none">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-stone-100/90 border border-stone-200 p-1.5 rounded-2xl">
            <span className="text-xs font-black text-stone-700 px-2">
              Mode Papan Keaktifan Grup:
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setHeatmapMode('ziyadah')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all',
                  heatmapMode === 'ziyadah'
                    ? 'bg-primary text-white shadow-xs'
                    : 'bg-white text-stone-700 hover:bg-stone-50'
                )}
              >
                <Sprout className="w-3.5 h-3.5" />
                Ziyadah 40x
              </button>
              <button
                type="button"
                onClick={() => setHeatmapMode('murajaah')}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-black transition-all',
                  heatmapMode === 'murajaah'
                    ? 'bg-emerald-800 text-white shadow-xs'
                    : 'bg-white text-stone-700 hover:bg-stone-50'
                )}
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Muraja&apos;ah Siklus
              </button>
            </div>
          </div>

          <TikrarGroupHeatmap refreshSignal={refreshSignal} mode={heatmapMode} />

          <TikrarMurajaahRecapCard
            store={murajaahStore}
            onOpenMushafPage={openMushafPage}
            onOpenScheduleTab={() => setActiveTab('schedule')}
          />

          <TikrarDailyReport
            refreshSignal={refreshSignal}
            summary={summary}
            onDataChanged={triggerGlobalRefresh}
            onOpenScheduleTab={() => setActiveTab('schedule')}
            onOpenMushafTab={(page, juz) => openMushafPage(page, juz)}
          />
        </TabsContent>

        {/* Tab 3: Target Ziyadah & Pengaturan Muraja'ah */}
        <TabsContent value="schedule" className="mt-0 space-y-8 outline-none">
          {user && !hasExistingSchedule && !isSchedulesLoading && (
            <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-stone-950 p-4 sm:p-5 rounded-2xl shadow-md flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-black/10 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-stone-950" />
              </div>
              <div className="space-y-0.5">
                <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider">
                  Atur Target Ziyadah &amp; Muraja&apos;ah {fullSalutation}
                </h4>
                <p className="text-xs font-semibold text-stone-900 leading-relaxed">
                  Tentukan Juz dan rentang halaman Ziyadah di bawah agar progres 40x tercatat ke kalender &amp; grup, serta sesuaikan kuota harian Muraja&apos;ah.
                </p>
              </div>
            </div>
          )}

          <TikrarSchedule
            refreshSignal={refreshSignal}
            summary={summary}
            onScheduleSaved={(target) => {
              triggerGlobalRefresh();
              refreshSummary();
              refreshUser();
              if (target?.page) {
                openMushafPage(target.page, target.juz || null);
              } else {
                setActiveTab('mushaf');
              }
            }}
            onOpenMushafTarget={(target) => {
              if (target?.page) {
                openMushafPage(target.page, target.juz || null);
              } else {
                setActiveTab('mushaf');
              }
            }}
            onJumpToDailyReport={() => {
              if (userActivePage && userActiveJuz) {
                openMushafPage(userActivePage, userActiveJuz);
              } else {
                setActiveTab('mushaf');
              }
            }}
          />

          <TikrarWirdSettingsCard store={murajaahStore} onOpenMushafPage={openMushafPage} />
        </TabsContent>

        {/* Tab 4: Itqan 30 Juz, Inventaris Hafalan Lama, Cakupan Muraja'ah & Kuis Teori Tajwid */}
        <TabsContent value="progress" className="mt-0 space-y-8 outline-none">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-8 space-y-8">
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
                  <HifzProgressChart
                    refreshSignal={refreshSignal}
                    onPriorSaved={() => {
                      triggerGlobalRefresh();
                      refreshSummary();
                    }}
                  />
                </CardContent>
              </Card>

              <TikrarMurajaahInventoryCard
                store={murajaahStore}
                onOpenMushafPage={openMushafPage}
              />
            </div>

            <div className="md:col-span-4">
              <Card className="border-primary/10 shadow-lg sticky top-24">
                <CardHeader className="bg-primary text-white">
                  <CardTitle className="text-lg font-headline">Uji Teori Tajwid</CardTitle>
                </CardHeader>
                <CardContent className="pt-6">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Periksa pemahaman teori {fullSalutation} sebelum praktek ujian lisan.
                  </p>
                </CardContent>
                <CardFooter>
                  <Button
                    asChild
                    className="w-full bg-[#D4AF37] text-black hover:bg-[#D4AF37]/90 font-bold h-12"
                  >
                    <Link href="/tikrar/quiz">Mulai Kuis Teori</Link>
                  </Button>
                </CardFooter>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
