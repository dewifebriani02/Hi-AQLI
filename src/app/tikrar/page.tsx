'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Loader2,
  Lock,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sprout,
  Trophy,
  Users,
} from 'lucide-react';
import { TikrarSystem } from '@/components/tikrar/tikrar-system';
import { TikrarMurajaah } from '@/components/tikrar/tikrar-murajaah';
import { TikrarDailyReport } from '@/components/tikrar/tikrar-daily-report';
import { TikrarGroupHeatmap } from '@/components/tikrar/tikrar-group-heatmap';
import { TikrarSchedule } from '@/components/tikrar/tikrar-schedule';
import { HifzProgressChart } from '@/components/progress/hifz-progress-chart';
import { useDoc, useUser } from '@/db';
import { useTikrarSummary } from '@/hooks/use-tikrar-summary';
import { getJuzForPage } from '@/lib/tikrar-schedule-generator';
import { MEMORIZED_STEP_COUNT } from '@/lib/tikrar-steps';
import { cn } from '@/lib/utils';
import { WaReminderBar } from '@/components/common/wa-reminder-bar';

export type TikrarMainMode = 'ziyadah' | 'murajaah';

export default function TikrarPage() {
  const { user } = useUser();
  const { data: userData, refresh: refreshUser } = useDoc<any>(user?.id ? 'users' : null, user?.id);
  const fullSalutation = userData?.salutation || 'Ukhti';

  const [tikrarMode, setTikrarMode] = useState<TikrarMainMode>('ziyadah');
  const [murajaahTargetPage, setMurajaahTargetPage] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<string>('mushaf');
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

  const { summary, isLoading: isSummaryLoading, refresh: refreshSummary } = useTikrarSummary(refreshSignal);
  const activeTarget = summary?.target || null;
  const hasExistingSchedule = Boolean(activeTarget);
  // Jangan unmount tab jika data sudah pernah dimuat (mencegah reset posisi halaman / reload saat refresh background)
  const isInitialSummaryLoading = isSummaryLoading && !summary;
  const isSchedulesLoading = isSummaryLoading;

  // Halaman aktif = halaman target yang sedang terbuka (belum lulus ujian 60 soal)
  const userActiveJuz = activeTarget?.juz ?? null;
  const userActivePage = activeTarget?.unlockedPage ?? null;

  // Hitung total inventaris halaman hafalan untuk badge Mode Murajaah
  const memorizedPagesCount = useMemo(() => {
    const set = new Set<number>();
    (summary?.quizPassedPages || []).forEach((p) => set.add(Number(p)));
    (summary?.tasmiPassedPages || []).forEach((p) => set.add(Number(p)));
    (summary?.priorMemorizedPages || []).forEach((p) => set.add(Number(p)));
    if (summary?.stepsByPage) {
      Object.entries(summary.stepsByPage).forEach(([pStr, steps]) => {
        if (Number(steps) >= MEMORIZED_STEP_COUNT) set.add(Number(pStr));
      });
    }
    return set.size;
  }, [summary]);

  useEffect(() => {
    if (refreshSignal > 0 && user?.id) refreshUser();
  }, [refreshSignal, user?.id, refreshUser]);

  // Baca query ?mode=murajaah|ziyadah & ?page=X bila datang dari link cepat
  const [hasAppliedUrlPage, setHasAppliedUrlPage] = useState(false);
  useEffect(() => {
    if (hasAppliedUrlPage || typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const rawMode = params.get('mode');
    const rawPage = Number(params.get('page'));
    const validPage = Number.isFinite(rawPage) && rawPage >= 1 && rawPage <= 604 ? Math.floor(rawPage) : null;

    if (rawMode === 'murajaah') {
      setTikrarMode('murajaah');
      if (validPage) setMurajaahTargetPage(validPage);
    } else if (validPage) {
      setMushafTarget({ page: validPage, juz: getJuzForPage(validPage), timestamp: Date.now() });
      setActiveTab('mushaf');
    }
    setHasAppliedUrlPage(true);
  }, [hasAppliedUrlPage]);

  // Thalibah baru wajib mengisi Target & Jadwal terlebih dahulu saat di Mode Ziyadah
  const [hasRoutedInitialTab, setHasRoutedInitialTab] = useState(false);
  useEffect(() => {
    if (hasRoutedInitialTab || isSummaryLoading || !user) return;
    const hasUrlPage =
      typeof window !== 'undefined' &&
      Number(new URLSearchParams(window.location.search).get('page')) >= 1;
    if (!activeTarget && !hasUrlPage) setActiveTab('schedule');
    setHasRoutedInitialTab(true);
  }, [hasRoutedInitialTab, isSummaryLoading, user, activeTarget]);

  const waitingInitialRoute = Boolean(user && !hasRoutedInitialTab && !activeTarget);

  const handleModeChange = (mode: TikrarMainMode) => {
    setTikrarMode(mode);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('mode', mode);
      window.history.replaceState({}, '', url.toString());
    }
  };

  return (
    <div className="flex flex-col gap-5 max-w-5xl mx-auto pb-32">
      <div className="flex flex-col gap-2 mt-4 px-1">
        <div className="flex items-center gap-2 text-primary mb-1">
          <RotateCcw className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-widest text-primary">
            Hi Tikrar • Pusat Itqan HI AQLI
          </span>
          {user && <WaReminderBar program="tikrar" iconOnly className="ml-auto" />}
        </div>
        <h1 className="text-3xl font-bold font-headline tracking-tight">Metode Tikrar</h1>
        <p className="text-muted-foreground text-sm">
          Satu rumah hafalan {fullSalutation}: tambah hafalan baru hingga mutqin di{' '}
          <strong className="text-primary">Mode Ziyadah (40x)</strong>, lalu jaga &amp; ulangi hafalan yang sudah lulus dengan{' '}
          <strong className="text-[#996515]">Mode Murajaah (Counter Siklus)</strong>.
        </p>
      </div>

      {/* Switcher 2 Mode Utama Berdampingan (Side-by-Side di Semua Layar): Ziyadah <-> Murajaah */}
      <div
        role="tablist"
        aria-label="Pilih Mode Hi Tikrar"
        className="grid grid-cols-2 gap-1.5 sm:gap-2 bg-stone-200/80 p-1 sm:p-1.5 rounded-2xl border border-stone-200/90 shadow-2xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tikrarMode === 'ziyadah'}
          onClick={() => handleModeChange('ziyadah')}
          className={cn(
            'flex items-center justify-between gap-1.5 sm:gap-2.5 px-2.5 sm:px-4 py-2.5 sm:py-3 rounded-xl text-left transition-all touch-manipulation min-w-0',
            tikrarMode === 'ziyadah'
              ? 'bg-primary text-white shadow-md'
              : 'bg-white/80 hover:bg-white text-stone-700'
          )}
        >
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div
              className={cn(
                'w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0',
                tikrarMode === 'ziyadah' ? 'bg-white/15 text-[#D4AF37]' : 'bg-primary/10 text-primary'
              )}
            >
              <Sprout className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11.5px] sm:text-sm font-black tracking-tight truncate">
                <span className="sm:hidden">Ziyadah</span>
                <span className="hidden sm:inline">Mode Ziyadah • 40x</span>
              </div>
              <div
                className={cn(
                  'text-[9.5px] sm:text-[10.5px] font-semibold truncate',
                  tikrarMode === 'ziyadah' ? 'text-amber-200' : 'text-stone-500'
                )}
              >
                <span className="sm:hidden">Hafalan Baru</span>
                <span className="hidden sm:inline">Hafalan Baru 4 Blok, Gabungan &amp; Ujian</span>
              </div>
            </div>
          </div>
          <span
            className={cn(
              'text-[9.5px] sm:text-[10px] font-black uppercase px-1.5 sm:px-2.5 py-0.5 rounded-full shrink-0',
              tikrarMode === 'ziyadah'
                ? 'bg-[#D4AF37] text-stone-950'
                : 'bg-stone-100 text-stone-600'
            )}
          >
            40x
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tikrarMode === 'murajaah'}
          onClick={() => handleModeChange('murajaah')}
          className={cn(
            'flex items-center justify-between gap-1.5 sm:gap-2.5 px-2.5 sm:px-4 py-2.5 sm:py-3 rounded-xl text-left transition-all touch-manipulation min-w-0',
            tikrarMode === 'murajaah'
              ? 'bg-primary text-white shadow-md'
              : 'bg-white/80 hover:bg-white text-stone-700'
          )}
        >
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div
              className={cn(
                'w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl flex items-center justify-center shrink-0',
                tikrarMode === 'murajaah'
                  ? 'bg-white/15 text-[#D4AF37]'
                  : 'bg-amber-50 text-[#996515] border border-amber-200/70'
              )}
            >
              <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11.5px] sm:text-sm font-black tracking-tight truncate">
                <span className="sm:hidden">Murajaah</span>
                <span className="hidden sm:inline">Mode Murajaah • Counter Siklus</span>
              </div>
              <div
                className={cn(
                  'text-[9.5px] sm:text-[10.5px] font-semibold truncate',
                  tikrarMode === 'murajaah' ? 'text-amber-200' : 'text-stone-500'
                )}
              >
                <span className="sm:hidden">Counter Siklus</span>
                <span className="hidden sm:inline">Ulang Hafalan Lulus (3x / 5x / 10x / Bil-Ghaib)</span>
              </div>
            </div>
          </div>
          <span
            className={cn(
              'text-[9.5px] sm:text-[10px] font-black px-1.5 sm:px-2.5 py-0.5 rounded-full shrink-0',
              tikrarMode === 'murajaah'
                ? 'bg-[#D4AF37] text-stone-950'
                : 'bg-amber-50 text-[#996515] border border-amber-200'
            )}
          >
            {memorizedPagesCount > 0 ? `${memorizedPagesCount} Hal` : 'Siklus'}
          </span>
        </button>
      </div>

      {/* PANEL MODE 2: MURAJAAH (COUNTER SIKLUS) */}
      <div className={cn(tikrarMode !== 'murajaah' && 'hidden')}>
        <TikrarMurajaah
          summary={summary}
          initialPage={murajaahTargetPage}
          salutation={fullSalutation}
          refreshSignal={refreshSignal}
          onDataChanged={triggerGlobalRefresh}
          onSwitchToZiyadah={(p, j) => {
            setMushafTarget({ page: p, juz: j, timestamp: Date.now() });
            setActiveTab('mushaf');
            handleModeChange('ziyadah');
          }}
          onOpenScheduleTab={() => {
            setActiveTab('schedule');
            handleModeChange('ziyadah');
          }}
        />
      </div>

      {/* PANEL MODE 1: ZIYADAH (40X) */}
      <div className={cn(tikrarMode !== 'ziyadah' && 'hidden')}>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-5 h-10 sm:h-11 bg-muted/50 p-1 rounded-xl gap-1">
            <TabsTrigger
              value="mushaf"
              className="font-bold gap-1 sm:gap-1.5 px-1.5 sm:px-3 py-1.5 data-[state=active]:bg-primary data-[state=active]:text-white rounded-lg text-[11px] sm:text-xs transition-all whitespace-nowrap truncate"
            >
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="sm:hidden">Mushaf</span>
              <span className="hidden sm:inline">Mushaf &amp; Audio</span>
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
                <span className="ml-0.5 px-1 sm:px-1.5 py-0.5 text-[8.5px] sm:text-[9px] font-black bg-amber-400 text-stone-950 rounded-full animate-pulse">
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

          {/* Tab 1: Mushaf Per Kata, Audio 5x Simak, Gabungan Sub-Repetisi & Auto-Sync Laporan
              Tetap mounted (forceMount) agar berpindah tab tidak memuat ulang & berkedip */}
          <TabsContent
            value="mushaf"
            forceMount
            className={cn('mt-0 outline-none space-y-4', activeTab !== 'mushaf' && 'hidden')}
          >
            {user && (isInitialSummaryLoading || waitingInitialRoute) ? (
              <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
              </div>
            ) : user && !hasExistingSchedule && !isInitialSummaryLoading ? (
              <Card className="border-2 border-dashed border-amber-300 bg-amber-50">
                <CardContent className="py-12 flex flex-col items-center text-center gap-4">
                  <div className="w-14 h-14 rounded-2xl bg-amber-200 text-amber-900 flex items-center justify-center">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div className="space-y-1 max-w-md">
                    <h4 className="text-sm font-black uppercase tracking-wider text-amber-950">
                      Mushaf Ziyadah Terkunci: Isi Target &amp; Jadwal Dulu
                    </h4>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      Afwan {fullSalutation}, tentukan Juz, halaman mulai sampai halaman akhir, dan durasi
                      periode di tab <strong>Target &amp; Jadwal</strong> untuk mulai Ziyadah 40x, atau buka{' '}
                      <strong>Mode Murajaah</strong> di atas untuk mengulang hafalan yang sudah dimiliki.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => setActiveTab('schedule')}
                      className="bg-primary hover:bg-primary/90 text-white font-black text-xs h-10 px-5 rounded-xl"
                    >
                      <CalendarDays className="w-4 h-4 mr-1.5" /> Isi Target &amp; Jadwal
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleModeChange('murajaah')}
                      className="border-primary/30 text-primary bg-white hover:bg-primary/5 font-black text-xs h-10 px-5 rounded-xl"
                    >
                      <RefreshCw className="w-4 h-4 mr-1.5" /> Buka Mode Murajaah
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <TikrarSystem
                targetPage={mushafTarget.page}
                targetJuz={mushafTarget.juz}
                targetTimestamp={mushafTarget.timestamp}
                refreshSignal={refreshSignal}
                summary={summary}
                onDataChanged={triggerGlobalRefresh}
                onOpenScheduleTab={() => setActiveTab('schedule')}
                onOpenGroupRecapTab={() => setActiveTab('daily-report')}
                onOpenMurajaahMode={(p) => {
                  setMurajaahTargetPage(p);
                  handleModeChange('murajaah');
                }}
              />
            )}
          </TabsContent>

          {/* Tab 2: Rekap Pribadi Ringkas & Leaderboard/Heatmap Grup 30 Hari */}
          <TabsContent value="daily-report" className="mt-0 space-y-6 outline-none">
            {user && !hasExistingSchedule && !isSchedulesLoading && (
              <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-200/80 text-amber-900 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5 text-amber-900" />
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="text-xs font-black uppercase text-amber-950 tracking-wider">
                      Target Jadwal Belum Ditetapkan
                    </h4>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      Simpan jadwal harian di tab Target &amp; Jadwal untuk menghubungkan target pekanan dengan kalender.
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => setActiveTab('schedule')}
                  className="bg-primary hover:bg-primary/90 text-white font-black text-xs h-9 px-4 rounded-xl shrink-0"
                >
                  <CalendarDays className="w-3.5 h-3.5 mr-1.5" /> Atur Jadwal Sekarang
                </Button>
              </div>
            )}
            <TikrarDailyReport
              refreshSignal={refreshSignal}
              summary={summary}
              onDataChanged={triggerGlobalRefresh}
              onOpenScheduleTab={() => setActiveTab('schedule')}
              onOpenMushafTab={(page, juz) => {
                setMushafTarget({ page, juz, timestamp: Date.now() });
                setActiveTab('mushaf');
              }}
            />
            <TikrarGroupHeatmap refreshSignal={refreshSignal} />
          </TabsContent>

          {/* Tab 3: Pemilihan Target Mandiri & Generator Jadwal (Fase 2) */}
          <TabsContent value="schedule" className="mt-0 outline-none">
            {user && !hasExistingSchedule && !isSchedulesLoading && (
              <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-stone-950 p-4 sm:p-5 rounded-2xl shadow-md flex items-center gap-3.5 mb-6">
                <div className="w-10 h-10 rounded-xl bg-black/10 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-stone-950" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-xs sm:text-sm font-black uppercase tracking-wider">
                    Langkah Awal: Buat Jadwal Belajar {fullSalutation}
                  </h4>
                  <p className="text-xs font-semibold text-stone-900 leading-relaxed">
                    Tentukan Juz, halaman mulai sampai halaman akhir, dan durasi periode di bawah, lalu klik{' '}
                    <strong>&quot;Simpan &amp; Buka Mushaf&quot;</strong>. Mushaf Ziyadah terkunci sampai target disimpan.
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
                  setMushafTarget({ page: target.page, juz: target.juz || null, timestamp: Date.now() });
                }
                setActiveTab('mushaf');
              }}
              onOpenMushafTarget={(target) => {
                if (target?.page) {
                  setMushafTarget({ page: target.page, juz: target.juz || null, timestamp: Date.now() });
                }
                setActiveTab('mushaf');
              }}
              onJumpToDailyReport={() => {
                if (userActivePage && userActiveJuz) {
                  setMushafTarget({ page: userActivePage, juz: userActiveJuz, timestamp: Date.now() });
                }
                setActiveTab('mushaf');
              }}
            />
          </TabsContent>

          {/* Tab 4: Progres 30 Juz & Kuis Teori Tajwid */}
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
                    <HifzProgressChart refreshSignal={refreshSignal} />
                  </CardContent>
                </Card>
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
    </div>
  );
}
