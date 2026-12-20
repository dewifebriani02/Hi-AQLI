'use client';

import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flame,
  History,
  Layers,
  Loader2,
  RefreshCw,
  Save,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDateID, getJuzForPage } from '@/lib/tikrar-schedule-generator';
import { getSurahNameForPage } from '@/components/tikrar/tikrar-madinah-mushaf';
import {
  MURAJAAH_ACTIVE_DAYS_PRESETS,
  MURAJAAH_BAIDAH_PRESETS,
  MURAJAAH_DAILY_PAGE_PRESETS,
  MURAJAAH_QARIBAH_PRESETS,
  MURAJAAH_TARGET_PRESETS,
  type useTikrarMurajaahStore,
} from '@/hooks/use-tikrar-murajaah-store';

export type TikrarMurajaahStoreInstance = ReturnType<typeof useTikrarMurajaahStore>;

export interface TikrarWirdSettingsCardProps {
  store: TikrarMurajaahStoreInstance;
  onOpenMushafPage: (page: number, juz: number) => void;
}

export function TikrarWirdSettingsCard({
  store,
  onOpenMushafPage,
}: TikrarWirdSettingsCardProps) {
  const {
    todayKey,
    memorizedPages,
    draftSettings,
    setDraftSettings,
    isSavingSettings,
    saveSettings,
    qaribahPages,
    baidahPages,
    wirdCombined,
    wirdCompletedTodayCount,
    getRecord,
    settings,
  } = store;

  return (
    <Card className="border-amber-200/80 shadow-md overflow-hidden bg-white">
      <CardHeader className="bg-gradient-to-r from-[#800000] to-[#5a0000] text-white py-4 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/15 text-[#D4AF37] flex items-center justify-center shrink-0">
              <RefreshCw className="w-4.5 h-4.5" />
            </div>
            <div>
              <CardTitle className="text-base sm:text-lg font-headline font-bold">
                Pengaturan Muraja&apos;ah (Qaribah &amp; Ba&apos;idah)
              </CardTitle>
              <p className="text-[11px] text-amber-200/90 font-medium">
                Atur porsi ulangan harian untuk menjaga {memorizedPages.length} halaman hafalan yang sudah dimiliki
              </p>
            </div>
          </div>
          <Badge className="bg-[#D4AF37] text-stone-950 font-black text-[10px]">
            Muraja&apos;ah Hari Ini: {wirdCompletedTodayCount}/
            {Math.max(1, wirdCombined.length || settings.dailyPageTarget)} Hal
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-6 space-y-5">
        {/* Daftar Muraja'ah Hari Ini (Qaribah & Ba'idah) */}
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/50 p-3.5 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-stone-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#996515]" />
                Antrean Muraja&apos;ah Hari Ini
              </h4>
              <p className="text-[11px] text-stone-600">
                Ketuk halaman untuk langsung membuka Mushaf Madinah 15 baris dengan Counter Siklus Muraja&apos;ah.
              </p>
            </div>
          </div>

          {memorizedPages.length === 0 ? (
            <div className="rounded-xl bg-white/80 border border-dashed border-amber-300 px-3.5 py-3 text-xs text-stone-600">
              Belum ada inventaris halaman hafalan tercatat. Tandai hafalan sebelumnya pada tab{' '}
              <strong className="text-primary">Itqan 30 Juz</strong> atau selesaikan halaman Ziyadah pertama untuk mengisi antrean Muraja&apos;ah otomatis.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Qaribah */}
              <div className="rounded-xl bg-white border border-amber-200/70 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-emerald-800">
                    Muraja&apos;ah Qaribah (Hafalan Terbaru)
                  </span>
                  <span className="text-[10px] font-bold text-stone-500">
                    {qaribahPages.length} Hal
                  </span>
                </div>
                {qaribahPages.length === 0 ? (
                  <p className="text-[11px] text-stone-400 italic">Tidak ada kuota Qaribah aktif.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {qaribahPages.map((p) => {
                      const rec = getRecord(p);
                      const doneToday = rec.lastCycleDate === todayKey;
                      return (
                        <button
                          key={`q-${p}`}
                          type="button"
                          onClick={() => onOpenMushafPage(p, getJuzForPage(p))}
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all',
                            doneToday
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-emerald-50/70 text-emerald-900 border-emerald-200 hover:bg-emerald-100'
                          )}
                        >
                          {doneToday && <Check className="w-3 h-3" />}
                          Hal. {p}
                          {rec.cycleCount > 0 && (
                            <span className="opacity-75 text-[9.5px]">#{rec.cycleCount}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Ba'idah */}
              <div className="rounded-xl bg-white border border-amber-200/70 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-black uppercase tracking-wider text-[#800000]">
                    Muraja&apos;ah Ba&apos;idah (Siklus Lama)
                  </span>
                  <span className="text-[10px] font-bold text-stone-500">
                    {baidahPages.length} Hal
                  </span>
                </div>
                {baidahPages.length === 0 ? (
                  <p className="text-[11px] text-stone-400 italic">
                    Semua halaman masuk Qaribah atau kuota 0.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {baidahPages.map((p) => {
                      const rec = getRecord(p);
                      const doneToday = rec.lastCycleDate === todayKey;
                      return (
                        <button
                          key={`b-${p}`}
                          type="button"
                          onClick={() => onOpenMushafPage(p, getJuzForPage(p))}
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all',
                            doneToday
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-amber-50/80 text-[#800000] border-amber-200 hover:bg-amber-100'
                          )}
                        >
                          {doneToday && <Check className="w-3 h-3" />}
                          Hal. {p}
                          {rec.cycleCount > 0 && (
                            <span className="opacity-75 text-[9.5px]">#{rec.cycleCount}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Form Pengaturan Muraja'ah */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-stone-700">
              Target Halaman Muraja&apos;ah / Hari
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MURAJAAH_DAILY_PAGE_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setDraftSettings((prev) => ({ ...prev, dailyPageTarget: n }))}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg text-xs font-black border transition-all',
                    draftSettings.dailyPageTarget === n
                      ? 'bg-primary text-white border-primary shadow-2xs'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  )}
                >
                  {n} Hal
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-stone-700">
              Target Ulangan Default / Siklus
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MURAJAAH_TARGET_PRESETS.map((reps) => (
                <button
                  key={reps}
                  type="button"
                  onClick={() => setDraftSettings((prev) => ({ ...prev, defaultTargetReps: reps }))}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-black border transition-all',
                    draftSettings.defaultTargetReps === reps
                      ? 'bg-[#996515] text-white border-[#996515] shadow-2xs'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  )}
                >
                  {reps}x
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-stone-700">
              Kuota Qaribah (Halaman Baru Lulus)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MURAJAAH_QARIBAH_PRESETS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setDraftSettings((prev) => ({ ...prev, qaribahQuota: q }))}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg text-xs font-black border transition-all',
                    draftSettings.qaribahQuota === q
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  )}
                >
                  {q} Hal
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-stone-700">
              Kuota Ba&apos;idah (Rotasi Hafalan Lama)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MURAJAAH_BAIDAH_PRESETS.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setDraftSettings((prev) => ({ ...prev, baidahQuota: b }))}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg text-xs font-black border transition-all',
                    draftSettings.baidahQuota === b
                      ? 'bg-primary text-white border-primary'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  )}
                >
                  {b} Hal
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-stone-700">
              Hari Aktif Muraja&apos;ah / Pekan
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MURAJAAH_ACTIVE_DAYS_PRESETS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDraftSettings((prev) => ({ ...prev, activeDaysPerWeek: d }))}
                  className={cn(
                    'px-2.5 py-1.5 rounded-lg text-xs font-black border transition-all',
                    draftSettings.activeDaysPerWeek === d
                      ? 'bg-stone-900 text-white border-stone-900'
                      : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                  )}
                >
                  {d} Hari
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-stone-700">
              Fokus Juz Ba&apos;idah (Opsional)
            </label>
            <select
              aria-label="Fokus Juz Ba'idah"
              value={draftSettings.focusJuz ?? ''}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : null;
                setDraftSettings((prev) => ({ ...prev, focusJuz: val }));
              }}
              className="h-9 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 text-xs font-bold text-stone-800 focus:outline-none focus:ring-1 focus:ring-primary"
            >
              <option value="">Semua Juz Hafalan (Otomatis Terlama)</option>
              {Array.from({ length: 30 }, (_, i) => i + 1).map((jz) => (
                <option key={jz} value={jz}>
                  Fokus Juz {jz}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end pt-2 border-t border-stone-100">
          <Button
            type="button"
            disabled={isSavingSettings}
            onClick={() =>
              saveSettings((focusFirst) => {
                if (focusFirst) onOpenMushafPage(focusFirst, getJuzForPage(focusFirst));
              })
            }
            className="bg-primary hover:bg-primary/90 text-white font-black text-xs h-10 px-5 rounded-xl"
          >
            {isSavingSettings ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-1.5" />
            )}
            Simpan Pengaturan Muraja&apos;ah
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export interface TikrarMurajaahRecapCardProps {
  store: TikrarMurajaahStoreInstance;
  onOpenMushafPage: (page: number, juz: number) => void;
  onOpenScheduleTab: () => void;
}

export function TikrarMurajaahRecapCard({
  store,
  onOpenMushafPage,
  onOpenScheduleTab,
}: TikrarMurajaahRecapCardProps) {
  const {
    todayKey,
    settings,
    statsSummary,
    serverStreak,
    dailyLogs,
    wirdCombined,
    wirdCompletedTodayCount,
    getRecord,
  } = store;

  return (
    <Card className="border-amber-200/80 shadow-md overflow-hidden bg-white">
      <CardHeader className="bg-amber-50/80 border-b border-amber-200/70 py-3.5 px-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-[#996515]" />
            <CardTitle className="text-sm sm:text-base font-headline font-bold text-stone-900">
              Rekap Harian Muraja&apos;ah Siklus
            </CardTitle>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenScheduleTab}
            className="h-7 px-2.5 text-[11px] font-bold border-amber-300 text-[#996515] hover:bg-amber-100/60"
          >
            <CalendarDays className="w-3 h-3 mr-1" />
            Atur Muraja&apos;ah ({settings.dailyPageTarget} Hal/Hari)
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3">
            <div className="text-[10px] font-black uppercase text-stone-500">Hari Ini</div>
            <div className="text-xl font-black text-[#800000] mt-0.5">
              {statsSummary.completedToday}
              <span className="text-xs font-bold text-stone-500">
                /{settings.dailyPageTarget} Hal
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-orange-50/70 border border-orange-200/80 p-3">
            <div className="text-[10px] font-black uppercase text-stone-500 flex items-center gap-1">
              <Flame className="w-3 h-3 text-orange-600" /> Streak
            </div>
            <div className="text-xl font-black text-orange-700 mt-0.5">
              {serverStreak} <span className="text-xs font-bold">Hari</span>
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3">
            <div className="text-[10px] font-black uppercase text-stone-500">Total Siklus</div>
            <div className="text-xl font-black text-emerald-800 mt-0.5">
              {statsSummary.totalCycles}
            </div>
          </div>
          <div className="rounded-xl bg-stone-50 border border-stone-200 p-3">
            <div className="text-[10px] font-black uppercase text-stone-500">Total Ulangan</div>
            <div className="text-xl font-black text-stone-800 mt-0.5">
              {statsSummary.totalReps}x
            </div>
          </div>
        </div>

        {wirdCombined.length > 0 && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-stone-600">
              <span>
                Muraja&apos;ah Hari Ini ({wirdCompletedTodayCount}/{wirdCombined.length} tuntas)
              </span>
              <span className="text-[10px] text-stone-500">Ketuk halaman untuk mulai ulang</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {wirdCombined.map((p) => {
                const rec = getRecord(p);
                const doneToday = rec.lastCycleDate === todayKey;
                return (
                  <button
                    key={`recap-wird-${p}`}
                    type="button"
                    onClick={() => onOpenMushafPage(p, getJuzForPage(p))}
                    className={cn(
                      'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all',
                      doneToday
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-white text-stone-800 border-stone-200 hover:border-amber-400 hover:bg-amber-50'
                    )}
                  >
                    {doneToday ? (
                      <CheckCircle2 className="w-3 h-3" />
                    ) : (
                      <BookOpen className="w-3 h-3 text-[#996515]" />
                    )}
                    Hal. {p}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {dailyLogs.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-stone-100">
            <div className="text-[11px] font-black uppercase tracking-wider text-stone-600 flex items-center gap-1.5">
              <History className="w-3.5 h-3.5 text-stone-500" />
              Riwayat Aktivitas Muraja&apos;ah Terakhir
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {dailyLogs.slice(0, 6).map((item) => {
                const pagesCount = Array.isArray(item.pagesCompleted)
                  ? item.pagesCompleted.length
                  : 0;
                const targetMet = pagesCount >= settings.dailyPageTarget;
                return (
                  <div
                    key={item.date}
                    className="flex items-center justify-between rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-stone-800">{formatDateID(item.date)}</div>
                      <div className="text-[10.5px] text-stone-500">
                        {item.cyclesCompleted} siklus • {item.repsCount}x ulangan
                      </div>
                    </div>
                    <Badge
                      className={cn(
                        'text-[10px] font-black',
                        targetMet
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-100 text-amber-900 border border-amber-300'
                      )}
                    >
                      {pagesCount} Hal
                    </Badge>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export interface TikrarMurajaahInventoryCardProps {
  store: TikrarMurajaahStoreInstance;
  onOpenMushafPage: (page: number, juz: number) => void;
}

export function TikrarMurajaahInventoryCard({
  store,
  onOpenMushafPage,
}: TikrarMurajaahInventoryCardProps) {
  const { memorizedPages, getRecord, todayKey } = store;
  const [expandedJuz, setExpandedJuz] = useState<number | null>(null);

  const groupedByJuz = useMemo(() => {
    const map = new Map<number, number[]>();
    memorizedPages.forEach((p) => {
      const j = getJuzForPage(p);
      const list = map.get(j) || [];
      list.push(p);
      map.set(j, list);
    });
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [memorizedPages]);

  const totalMemorized = memorizedPages.length;
  const coveredCount = useMemo(
    () => memorizedPages.filter((p) => getRecord(p).cycleCount > 0).length,
    [memorizedPages, getRecord]
  );

  const coveragePct = totalMemorized > 0 ? Math.round((coveredCount / totalMemorized) * 100) : 0;

  return (
    <Card className="border-stone-200/90 shadow-md overflow-hidden bg-white">
      <CardHeader className="bg-amber-50/70 border-b border-amber-200/70 py-4 px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#996515]" />
            <div>
              <CardTitle className="text-base font-headline font-bold text-stone-900">
                Inventaris &amp; Cakupan Siklus Muraja&apos;ah
              </CardTitle>
              <p className="text-xs text-stone-600">
                {coveredCount} dari {totalMemorized} halaman hafalan pernah diulang minimal 1 siklus penuh
              </p>
            </div>
          </div>
          <Badge className="bg-[#800000] text-white font-black text-xs">
            {coveragePct}% Terjaga
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="p-5 space-y-4">
        <Progress value={coveragePct} className="h-2.5 bg-stone-100" />

        {groupedByJuz.length === 0 ? (
          <p className="text-xs text-stone-500">
            Inventaris halaman hafalan akan muncul otomatis setelah menyelesaikan halaman Ziyadah atau mengisi form Hafalan Sebelum Bergabung di atas.
          </p>
        ) : (
          <div className="space-y-2">
            {groupedByJuz.map(([jz, pages]) => {
              const isOpen = expandedJuz === jz;
              const coveredInJuz = pages.filter((p) => getRecord(p).cycleCount > 0).length;
              return (
                <div key={jz} className="rounded-xl border border-stone-200 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpandedJuz(isOpen ? null : jz)}
                    className="w-full flex items-center justify-between px-3.5 py-2.5 bg-stone-50/80 hover:bg-stone-100/80 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      {isOpen ? (
                        <ChevronDown className="w-4 h-4 text-stone-500" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-stone-500" />
                      )}
                      <span className="text-xs font-black text-stone-900">Juz {jz}</span>
                      <span className="text-[11px] font-semibold text-stone-500">
                        ({pages.length} Hal Hafal • {coveredInJuz} pernah diulang)
                      </span>
                    </div>
                    <span className="text-[10.5px] font-bold text-[#996515]">Lihat Halaman</span>
                  </button>
                  {isOpen && (
                    <div className="p-3 bg-white flex flex-wrap gap-1.5 border-t border-stone-100">
                      {pages.map((p) => {
                        const rec = getRecord(p);
                        const doneToday = rec.lastCycleDate === todayKey;
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => onOpenMushafPage(p, jz)}
                            title={`Hal. ${p} (${getSurahNameForPage(p)}) • ${rec.cycleCount} siklus`}
                            className={cn(
                              'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-black border transition-all',
                              doneToday
                                ? 'bg-emerald-600 text-white border-emerald-700'
                                : rec.cycleCount > 0
                                  ? 'bg-amber-50 text-[#800000] border-amber-200 hover:bg-amber-100'
                                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                            )}
                          >
                            <span>Hal. {p}</span>
                            <span className="text-[9.5px] opacity-80">#{rec.cycleCount}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
