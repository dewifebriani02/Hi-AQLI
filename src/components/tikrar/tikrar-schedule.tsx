'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useCollection, useUser } from '@/db';
import { authFetch } from '@/db/client';
import { cn } from '@/lib/utils';
import {
  DAY_NAMES_ID,
  DEFAULT_TIKRAR_PACE_CODE,
  estimatePaceDuration,
  formatDateID,
  formatMonthsID,
  formatPacePerPage,
  getDayOfWeekFromKey,
  getJuzPageRange,
  getTikrarPaceOption,
  resolveTikrarPaceCode,
  TIKRAR_PACE_OPTIONS,
  toDateKeyWIB,
  type TikrarPaceCode,
  type TikrarPaceMode,
} from '@/lib/tikrar-schedule-generator';
import { formatQuotaRange, generateTikrarStepSchedule, STEPS_PER_PAGE, TIKRAR_STEPS } from '@/lib/tikrar-steps';
import type { TikrarSummary } from '@/lib/tikrar-server';
import { Switch } from '@/components/ui/switch';
import { SaveAdminWaCard } from '@/components/common/save-admin-wa-card';
import { ADMIN_WHATSAPP_LOCAL, ADMIN_WHATSAPP_NAME } from '@/lib/whatsapp';
import {
  ArrowRight,
  Bell,
  BellOff,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  History,
  Layers,
  Loader2,
  Pencil,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';

export interface TikrarScheduleProps {
  onScheduleSaved?: (target?: { page: number; juz: number }) => void;
  onOpenMushafTarget?: (target: { page: number; juz: number }) => void;
  onJumpToDailyReport?: () => void;
  refreshSignal?: number;
  summary?: TikrarSummary | null;
}

function formatDate(dateKey: string, withYear = false, withDay = false) {
  return formatDateID(dateKey, { withDay, withYear, shortYear: !withYear });
}

function formatCoef(steps: number, total = STEPS_PER_PAGE): string {
  return (steps / total).toFixed(2).replace('.', ',');
}

function formatPct(steps: number, total = STEPS_PER_PAGE): string {
  return `${Math.round((steps / total) * 100)}%`;
}

/** 5 Tahapan Baku dalam 1 Halaman Mushaf (Total 23 Langkah = Koefisien 1,00 Halaman) */
const PAGE_STAGE_BREAKDOWN = [
  {
    id: 'stage-a',
    title: 'Tahap 1 • TM1 (Blok A)',
    stepsCount: 4,
    cumSteps: 4,
    minClicks: 125,
    idealClicks: 125,
    stepRangeLabel: 'Langkah 1–4',
    stepsDetail: 'Simak TM1 (5x) → TM1-1 (40x) → TM1-2 (40x) → Gabung TM1 (40x)',
  },
  {
    id: 'stage-b',
    title: 'Tahap 2 • TM2 (Blok B) + Gabung TM1+2',
    stepsCount: 5,
    cumSteps: 9,
    minClicks: 135,
    idealClicks: 165,
    stepRangeLabel: 'Langkah 5–9',
    stepsDetail: 'Simak TM2 (5x) → TM2-1 (40x) → TM2-2 (40x) → Gabung TM2 (40x) → Gabung TM1+2 (min. 10x / ideal 40x)',
  },
  {
    id: 'stage-c',
    title: 'Tahap 3 • TM3 (Blok C) + Gabung TM2+3 & TM1–3',
    stepsCount: 6,
    cumSteps: 15,
    minClicks: 140,
    idealClicks: 205,
    stepRangeLabel: 'Langkah 10–15',
    stepsDetail: 'Simak TM3 (5x) → TM3-1 (40x) → TM3-2 (40x) → Gabung TM3 (40x) → Gabung TM2+3 (min. 10x) → Gabung TM1–3 (min. 5x)',
  },
  {
    id: 'stage-d',
    title: 'Tahap 4 • TM4 (Blok D) + Gabung TM3+4, TM2–4 & 1 Halaman Utuh',
    stepsCount: 7,
    cumSteps: 22,
    minClicks: 145,
    idealClicks: 245,
    stepRangeLabel: 'Langkah 16–22',
    stepsDetail: 'Simak TM4 (5x) → TM4-1 (40x) → TM4-2 (40x) → Gabung TM4 (40x) → Gabung TM3+4 (min. 10x) → Gabung TM2–4 (min. 5x) → Gabung 1 Hal TM1–4 (min. 5x)',
  },
  {
    id: 'stage-quiz',
    title: 'Tahap 5 • Ujian Halaman 60 Soal (Gerbang Buka Halaman Berikutnya)',
    stepsCount: 1,
    cumSteps: 23,
    minClicks: 0,
    idealClicks: 0,
    stepRangeLabel: 'Langkah 23',
    stepsDetail: '30 Soal Sambung & Urutan Ayat + 30 Soal Terjemah Per Kata (Minimal Lulus Skor 80%)',
  },
] as const;

const WEEKDAY_NAMES_FROM_MONDAY = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad'] as const;

/** Simulasi pembagian 23 langkah satu halaman ke hari-hari aktifnya sesuai pola akad (mis. 5,5,5,4,4) */
function buildSinglePageDaySimulation(pattern: number[], mode: TikrarPaceMode, activeDaysPerWeek: number) {
  const adw = Math.max(1, Math.min(7, activeDaysPerWeek || 5));
  let cursor = 0;
  return pattern.map((count, i) => {
    const fromIdx = cursor;
    const toIdx = Math.min(STEPS_PER_PAGE, cursor + count);
    const slice = TIKRAR_STEPS.slice(fromIdx, toIdx);
    cursor = toIdx;
    return {
      dayNo: i + 1,
      dayLabel:
        mode === 'week'
          ? `Pekan ${Math.floor(i / adw) + 1} • ${WEEKDAY_NAMES_FROM_MONDAY[i % adw]}`
          : `Hari Aktif Ke-${i + 1}`,
      fromStepNo: fromIdx + 1,
      toStepNo: toIdx,
      stepsCount: slice.length,
      cumSteps: toIdx,
      minClicks: slice.reduce((acc, st) => acc + (st.kind === 'quiz' ? 0 : st.target), 0),
      steps: slice,
    };
  });
}

export function TikrarSchedule({ onScheduleSaved, onOpenMushafTarget, summary }: TikrarScheduleProps) {
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();

  const halaqahOptions = useMemo(
    () => ({ filters: [{ column: 'program_type', operator: '==', value: 'tikrar_daily' }] }),
    []
  );
  const { data: tikrarHalaqahs } = useCollection<any>('halaqahs', halaqahOptions);

  const target = summary?.target || null;
  const previousTargets = summary?.previousTargets || [];
  const savedBlockScheduleGroups = summary?.savedBlockScheduleGroups || [];
  const todayKey = useMemo(() => toDateKeyWIB(), []);

  const [selectedJuz, setSelectedJuz] = useState<number>(30);
  const juzRange = useMemo(() => getJuzPageRange(selectedJuz), [selectedJuz]);
  const [startPage, setStartPage] = useState<number>(juzRange.startPage);
  const [endPage, setEndPage] = useState<number>(juzRange.endPage);
  const [paceCode, setPaceCode] = useState<TikrarPaceCode>(DEFAULT_TIKRAR_PACE_CODE);
  const [activeDaysPerWeek, setActiveDaysPerWeek] = useState<number>(5);
  const [startDateKey, setStartDateKey] = useState<string>(todayKey);
  const [selectedHalaqahId, setSelectedHalaqahId] = useState<string>('');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [reactivatingId, setReactivatingId] = useState<string | null>(null);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [expandedSavedJuzMap, setExpandedSavedJuzMap] = useState<Record<number, boolean>>({});
  const [expandedWeek, setExpandedWeek] = useState<number | null>(null);
  const [hasInitializedForm, setHasInitializedForm] = useState(false);
  const [showIstiqomah, setShowIstiqomah] = useState(false);
  const recentChanges = summary?.targetChangesLast30Days || 0;
  const [markPriorPagesDone, setMarkPriorPagesDone] = useState(true);
  const [expandedPaceMap, setExpandedPaceMap] = useState<Record<string, boolean>>({});
  const [showFull23StepsReference, setShowFull23StepsReference] = useState(false);
  const [waReminderEnabled, setWaReminderEnabled] = useState(true);
  const [alreadySavedAdminWa, setAlreadySavedAdminWa] = useState(false);
  const [savedAdminWa, setSavedAdminWa] = useState(false);

  useEffect(() => {
    if (!user) return;
    authFetch('/api/reminders')
      .then((r) => r.json())
      .then((res) => {
        const reminders = res?.wa_reminders || res?.data?.wa_reminders;
        if (reminders) {
          setWaReminderEnabled(reminders.tikrar !== false && reminders.global !== false);
        }
        const savedFlag = Boolean(res?.has_saved_admin_wa || res?.data?.has_saved_admin_wa);
        setAlreadySavedAdminWa(savedFlag);
        if (savedFlag) setSavedAdminWa(true);
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    setMarkPriorPagesDone(true);
  }, [selectedJuz, startPage]);

  // Isi form dari target aktif (sekali)
  useEffect(() => {
    if (hasInitializedForm || !summary) return;
    if (target) {
      setSelectedJuz(target.juz);
      setStartPage(target.startPage);
      setEndPage(target.endPage);
      setPaceCode(resolveTikrarPaceCode(target.paceCode, target.durationMonths));
      setActiveDaysPerWeek(target.activeDaysPerWeek);
      setStartDateKey(target.startDate);
      if (target.halaqahId) setSelectedHalaqahId(target.halaqahId);
    }
    setHasInitializedForm(true);
  }, [summary, target, hasInitializedForm]);

  useEffect(() => {
    if (!selectedHalaqahId && tikrarHalaqahs && tikrarHalaqahs.length > 0) {
      setSelectedHalaqahId(tikrarHalaqahs[0].id);
    }
  }, [tikrarHalaqahs, selectedHalaqahId]);

  const showForm = !target || isEditing;

  const preview = useMemo(
    () =>
      generateTikrarStepSchedule({
        juz: selectedJuz,
        startPage,
        endPage,
        startDate: startDateKey,
        paceCode,
        activeDaysPerWeek,
      }),
    [selectedJuz, startPage, endPage, startDateKey, paceCode, activeDaysPerWeek]
  );

  const activeSchedule = useMemo(() => {
    if (showForm || !target) return preview;
    return generateTikrarStepSchedule({
      juz: target.juz,
      startPage: target.startPage,
      endPage: target.endPage,
      startDate: target.startDate,
      paceCode: target.paceCode,
      durationMonths: target.durationMonths,
      activeDaysPerWeek: target.activeDaysPerWeek,
    });
  }, [showForm, target, preview]);

  // Posisi langkah tuntas di dalam target (berurutan per halaman)
  const completedGlobal = useMemo(() => {
    if (!target || showForm) return 0;
    let done = 0;
    for (let p = target.startPage; p <= target.endPage; p++) {
      const s = summary?.stepsByPage?.[p] || 0;
      done += s;
      if (s < STEPS_PER_PAGE) break;
    }
    return done;
  }, [target, showForm, summary?.stepsByPage]);

  const weeks = useMemo(() => {
    const map = new Map<number, typeof activeSchedule.days>();
    activeSchedule.days.forEach((d) => {
      if (!map.has(d.weekNumber)) map.set(d.weekNumber, []);
      map.get(d.weekNumber)!.push(d);
    });
    return Array.from(map.entries()).map(([week, days]) => ({ week, days }));
  }, [activeSchedule]);

  const currentWeek = useMemo(() => {
    const d = activeSchedule.days.find((x) => x.date >= todayKey) || activeSchedule.days[0];
    return d?.weekNumber || 1;
  }, [activeSchedule, todayKey]);
  const openWeek = expandedWeek ?? currentWeek;

  // Deduplikasi tampilan riwayat target yang identik berurutan (tetap menjaga semua data di DB)
  const distinctPreviousTargets = useMemo(() => {
    const seen = new Set<string>();
    return previousTargets.filter((pt) => {
      const sig = `${pt.juz}:${pt.startPage}-${pt.endPage}:${pt.startDate}:${pt.paceCode}:${pt.activeDaysPerWeek}`;
      if (
        target &&
        sig === `${target.juz}:${target.startPage}-${target.endPage}:${target.startDate}:${target.paceCode}:${target.activeDaysPerWeek}`
      ) {
        return false;
      }
      if (seen.has(sig)) return false;
      seen.add(sig);
      return true;
    });
  }, [previousTargets, target]);

  const handleReactivateTarget = async (pastId: string, pastJuz: number, pastStartPage: number) => {
    if (!user || reactivatingId) return;
    setReactivatingId(pastId);
    try {
      const res = await authFetch('/api/tikrar/schedule', {
        method: 'POST',
        body: JSON.stringify({ reactivate_target_id: pastId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Gagal mengaktifkan jadwal.');
      toast({
        title: 'Jadwal Sebelumnya Diaktifkan Kembali',
        description: `Juz ${pastJuz} • Hal. ${pastStartPage} berhasil diaktifkan kembali tanpa menghapus riwayat.`,
      });
      setIsEditing(false);
      onScheduleSaved?.({
        page: json.data?.summary?.target?.unlockedPage || pastStartPage,
        juz: pastJuz,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Gagal Mengaktifkan Jadwal',
        description: err?.message,
      });
    } finally {
      setReactivatingId(null);
    }
  };

  const handleSave = async () => {
    if (!user || isSaving) return;
    if (waReminderEnabled && !alreadySavedAdminWa && !savedAdminWa) {
      toast({
        variant: 'destructive',
        title: 'Wajib Simpan Nomor Admin',
        description: `Silakan simpan nomor ${ADMIN_WHATSAPP_NAME} (${ADMIN_WHATSAPP_LOCAL}) di kontak HP dan centang konfirmasi terlebih dahulu.`,
      });
      return;
    }
    setIsSaving(true);
    try {
      const res = await authFetch('/api/tikrar/schedule', {
        method: 'POST',
        body: JSON.stringify({
          juz: selectedJuz,
          start_page: startPage,
          end_page: endPage,
          pace_code: paceCode,
          duration_months: getTikrarPaceOption(paceCode).durationMonths,
          active_days_per_week: activeDaysPerWeek,
          start_date: startDateKey,
          halaqah_id: selectedHalaqahId || null,
          mark_prior_pages_done: startPage > juzRange.startPage ? markPriorPagesDone : false,
          wa_reminder_enabled: waReminderEnabled,
          saved_admin_wa: savedAdminWa || alreadySavedAdminWa,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Gagal menyimpan target.');
      setAlreadySavedAdminWa((prev) => prev || savedAdminWa);
      const waNote = json.data?.whatsappSent ? ' Notifikasi jadwal telah dikirim ke WhatsApp Ukhti.' : '';
      toast({
        title: 'Target & Jadwal Tersimpan',
        description: `Juz ${selectedJuz} • Hal. ${startPage}–${endPage} • ${paceMeta.label} (${paceMeta.portionLabel}).${waNote} Membuka Mushaf Hal. ${startPage}...`,
      });
      setIsEditing(false);
      onScheduleSaved?.({ page: json.data?.summary?.target?.unlockedPage || startPage, juz: selectedJuz });
    } catch (err: any) {
      toast({ variant: 'destructive', title: 'Gagal Menyimpan', description: err?.message });
    } finally {
      setIsSaving(false);
    }
  };

  const paceMeta = getTikrarPaceOption(paceCode);
  const paceMode: TikrarPaceMode = paceMeta.mode;
  const targetPace = useMemo(
    () => (target ? getTikrarPaceOption(resolveTikrarPaceCode(target.paceCode, target.durationMonths)) : null),
    [target]
  );
  const totalPagesSelected = endPage - startPage + 1;
  const previewPerPageLabel = formatPacePerPage(paceCode, activeDaysPerWeek);
  const previewEstimate = estimatePaceDuration(paceCode, totalPagesSelected, activeDaysPerWeek);
  const targetPerPageLabel = target && targetPace
    ? formatPacePerPage(targetPace.code, target.activeDaysPerWeek)
    : previewPerPageLabel;
  const targetEstimate = target && targetPace
    ? estimatePaceDuration(targetPace.code, target.endPage - target.startPage + 1, target.activeDaysPerWeek)
    : null;
  const togglePaceDetail = (code: string) => {
    setExpandedPaceMap((prev) => ({
      ...prev,
      [code]: !prev[code],
    }));
  };
  const switchPaceMode = (mode: TikrarPaceMode) => {
    if (mode === paceMode) return;
    setPaceCode(mode === 'week' ? 'w1' : DEFAULT_TIKRAR_PACE_CODE);
  };

  return (
    <div className="space-y-8 pb-20">
      <Dialog open={showIstiqomah} onOpenChange={setShowIstiqomah}>
        <DialogContent className="max-w-md w-[calc(100%-2rem)] max-h-[88dvh] flex flex-col p-0 overflow-hidden rounded-2xl">
          <DialogHeader className="p-5 pb-3 shrink-0 border-b border-stone-100">
            <DialogTitle className="text-primary font-black">Istiqomah Lebih Utama</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {recentChanges >= 2
                ? `Ukhti sudah mengubah target ${recentChanges} kali dalam 30 hari terakhir. Sering berganti target bisa membuat hafalan tidak kokoh.`
                : 'Sebelum mengubah target, renungkan sejenak pesan berikut.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3.5 p-5 overflow-y-auto flex-1">
            <div className="rounded-2xl bg-primary/5 border border-primary/10 p-3.5 space-y-1.5">
              <p dir="rtl" className="font-arabic text-xl sm:text-2xl leading-relaxed text-right text-stone-900">
                أَحَبُّ الْأَعْمَالِ إِلَى اللَّهِ أَدْوَمُهَا وَإِنْ قَلَّ
              </p>
              <p className="text-xs sm:text-sm font-semibold text-stone-800">
                &ldquo;Amalan yang paling dicintai Allah adalah yang paling rutin dikerjakan, meskipun sedikit.&rdquo;
              </p>
              <p className="text-[10px] font-bold text-stone-500">HR. Al-Bukhari dan Muslim</p>
            </div>
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 space-y-1.5">
              <p dir="rtl" className="font-arabic text-xl sm:text-2xl leading-relaxed text-right text-stone-900">
                فَاسْتَقِمْ كَمَا أُمِرْتَ
              </p>
              <p className="text-xs sm:text-sm font-semibold text-stone-800">
                &ldquo;Maka tetaplah (istiqomahlah) engkau sebagaimana telah diperintahkan kepadamu.&rdquo;
              </p>
              <p className="text-[10px] font-bold text-stone-500">QS. Hud: 112</p>
            </div>
            <p className="text-xs text-stone-600 leading-relaxed">
              Lebih baik sedikit tapi terus-menerus daripada banyak lalu berhenti. Ubah target bila memang perlu,
              misalnya jadwal tidak sesuai kondisi Ukhti, bukan karena ingin berpindah-pindah.
            </p>
          </div>
          <DialogFooter className="p-4 bg-stone-50 border-t border-stone-200/60 shrink-0 flex-col sm:flex-row gap-2">
            <Button
              type="button"
              onClick={() => setShowIstiqomah(false)}
              className="bg-primary hover:bg-primary/90 text-white font-black rounded-xl h-10 sm:h-11 text-xs sm:text-sm"
            >
              Tetap dengan Target Sekarang
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowIstiqomah(false);
                setIsEditing(true);
              }}
              className="font-bold rounded-xl h-10 sm:h-11 text-xs sm:text-sm border-stone-300"
            >
              Saya Tetap Ingin Mengubah
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {!showForm && target ? (
        <Card className="border border-stone-200 shadow-md rounded-2xl overflow-hidden bg-white">
          <CardHeader className="bg-primary text-white border-b-4 border-[#D4AF37] p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-[#D4AF37] text-[10px] font-black uppercase tracking-widest mb-1">
                  <Target className="w-3.5 h-3.5" /> Target &amp; Jadwal Berjalan
                </div>
                <CardTitle className="text-xl font-headline font-black">
                  Juz {target.juz} • Hal. {target.startPage}–{target.endPage}
                </CardTitle>
                <CardDescription className="text-white/80 text-xs mt-0.5">
                  Akad: {targetPace?.label} • {targetPerPageLabel}
                  {targetEstimate ? ` • ${target.endPage - target.startPage + 1} hal ≈ ${formatMonthsID(targetEstimate.months)} bulan` : ''} • {target.activeDaysPerWeek} hari aktif/pekan • Periode {formatDate(activeSchedule.days[0]?.date || target.startDate, false, true)} – {formatDate(target.endDate, true, true)}
                </CardDescription>
              </div>
              <div className="flex flex-col items-start sm:items-end gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowIstiqomah(true)}
                  className="bg-white/10 hover:bg-white/20 text-white border-white/30 font-black text-xs h-9 px-3.5 rounded-xl"
                >
                  <Pencil className="w-3.5 h-3.5 mr-1.5 text-[#D4AF37]" />
                  Ubah Target
                </Button>
                {recentChanges >= 2 && (
                  <span className="text-[10px] text-white/75 max-w-[220px] sm:text-right">
                    Target sudah diubah {recentChanges}x dalam 30 hari terakhir.
                  </span>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 sm:p-5 space-y-3.5">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-black text-primary">
                  Progres Target: {target.completedSteps}/{target.totalSteps} Langkah ({formatCoef(target.completedSteps)}/{formatCoef(target.totalSteps)} Hal.)
                </span>
                <span
                  className={cn(
                    'font-black',
                    target.completedSteps >= target.expectedStepsToday ? 'text-emerald-700' : 'text-amber-700'
                  )}
                >
                  {target.completedSteps >= target.expectedStepsToday
                    ? '✓ Sesuai jadwal'
                    : `Tertinggal ${target.expectedStepsToday - target.completedSteps} langkah`}
                  {' • '}
                  Lulus {target.clearedPagesInTarget.length}/{target.endPage - target.startPage + 1} hal.
                </span>
              </div>
              <Progress value={(target.completedSteps / Math.max(1, target.totalSteps)) * 100} className="h-2" />
            </div>

            <div className="bg-amber-50/70 border border-amber-200/90 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-xs font-black text-stone-900">
                  Jadwal Hari Ini • Halaman Aktif: Hal. {target.unlockedPage}
                </p>
                <p className="text-[11px] text-stone-600 leading-relaxed">
                  {target.todaySchedule
                    ? target.todaySchedule.isMurajaah
                      ? `Hari ini murajaah Hal. ${target.todaySchedule.page} — porsi langkah halaman ini sudah habis.`
                      : target.todaySchedule.items.map((i) => `Hal. ${i.page} ${i.shortLabel}`).join(', ')
                    : target.nextSchedule && target.completedSteps === 0 && target.nextSchedule.date > todayKey
                    ? `Hal. ${target.nextSchedule.page} mulai ${formatDate(target.nextSchedule.date, false, true)} (boleh mencicil lebih awal).`
                    : 'Hari ini tidak terjadwal — boleh murajaah atau mencicil langkah berikutnya.'}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => onOpenMushafTarget?.({ page: target.unlockedPage, juz: target.juz })}
                className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white font-black text-xs h-9 px-4 rounded-xl gap-1.5 shrink-0 whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#D4AF37]" /> Buka Hal. {target.unlockedPage} <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="border border-stone-200 shadow-md rounded-2xl overflow-hidden bg-white">
          <CardHeader className="bg-primary text-white border-b-4 border-[#D4AF37]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-[#D4AF37] text-[10px] font-black uppercase tracking-widest mb-1">
                  <Target className="w-3.5 h-3.5" /> {target ? 'Ubah Target' : 'Langkah Awal Wajib'}
                </div>
                <CardTitle className="text-xl font-headline font-black">Target Hafalan &amp; Jadwal Per Langkah</CardTitle>
                <CardDescription className="text-white/80 text-xs mt-1">
                  Pilih Juz, halaman mulai sampai halaman akhir, dan durasi periode. Jadwal disusun mengikuti urutan
                  mushaf: Simak TM1 → TM1-1 → TM1-2 → Gabung TM1 → … → Gabung TM1–4 → Ujian. Jadwal &amp; progres sebelumnya tetap tersimpan di database.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-center">
                {target && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setIsEditing(false)}
                    className="bg-white/10 hover:bg-white/20 text-white border-white/30 font-bold text-xs h-9 px-3 rounded-xl"
                  >
                    Batal
                  </Button>
                )}
                {isUserLoading ? (
                  <Button type="button" size="sm" disabled className="font-bold text-xs h-9 px-4 rounded-xl">
                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Memeriksa...
                  </Button>
                ) : user ? (
                  <Button
                    type="button"
                    size="sm"
                    disabled={isSaving}
                    onClick={handleSave}
                    className="bg-[#D4AF37] hover:bg-[#D4AF37]/90 text-stone-950 font-black text-xs h-9 px-4 rounded-xl border border-amber-300"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Menyimpan...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Simpan &amp; Buka Mushaf
                      </>
                    )}
                  </Button>
                ) : null}
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-5 sm:p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">1. Juz</label>
                <select
                  aria-label="Pilih Juz"
                  value={selectedJuz}
                  onChange={(e) => {
                    const j = Number(e.target.value);
                    const r = getJuzPageRange(j);
                    setSelectedJuz(j);
                    setStartPage(r.startPage);
                    setEndPage(r.endPage);
                  }}
                  className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-black text-primary"
                >
                  {Array.from({ length: 30 }, (_, idx) => {
                    const r = getJuzPageRange(idx + 1);
                    return (
                      <option key={idx + 1} value={idx + 1}>
                        Juz {idx + 1} (Hal. {r.startPage}–{r.endPage})
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">2. Mulai Halaman</label>
                <select
                  aria-label="Halaman mulai"
                  value={startPage}
                  onChange={(e) => {
                    const p = Number(e.target.value);
                    setStartPage(p);
                    if (endPage < p) setEndPage(p);
                  }}
                  className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-stone-800"
                >
                  {Array.from({ length: juzRange.totalPages }, (_, i) => juzRange.startPage + i).map((p) => (
                    <option key={p} value={p}>
                      Hal. {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">3. Sampai Halaman</label>
                <select
                  aria-label="Halaman akhir"
                  value={endPage}
                  onChange={(e) => setEndPage(Number(e.target.value))}
                  className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-stone-800"
                >
                  {Array.from({ length: juzRange.endPage - startPage + 1 }, (_, i) => startPage + i).map((p) => (
                    <option key={p} value={p}>
                      Hal. {p} {p === juzRange.endPage ? '(Akhir Juz)' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">4. Tanggal Mulai</label>
                <Input
                  type="date"
                  value={startDateKey}
                  min={target ? undefined : todayKey}
                  onChange={(e) => e.target.value && setStartDateKey(e.target.value)}
                  className="h-10 rounded-xl border-stone-300 text-sm font-bold"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">5. Hari Aktif / Pekan</label>
                <select
                  aria-label="Hari aktif per pekan"
                  value={activeDaysPerWeek}
                  onChange={(e) => setActiveDaysPerWeek(Number(e.target.value))}
                  className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-stone-800"
                >
                  <option value={5}>5 Hari (Senin – Jumat)</option>
                  <option value={4}>4 Hari (Senin – Kamis)</option>
                  <option value={6}>6 Hari (Senin – Sabtu)</option>
                  <option value={7}>7 Hari (Setiap Hari)</option>
                  <option value={3}>3 Hari (Senin – Rabu)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">6. Sesi Halaqah</label>
                <select
                  aria-label="Sesi halaqah"
                  value={selectedHalaqahId}
                  onChange={(e) => setSelectedHalaqahId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-stone-800"
                >
                  {(tikrarHalaqahs || []).map((h: any) => (
                    <option key={h.id} value={h.id}>
                      {h.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">
                  7. Pilihan Akad (Patokan per Halaman)
                </label>
                <span className="text-[11px] text-stone-500 font-medium">
                  Satu halaman tidak pernah dicampur dengan halaman lain dalam satu hari. Klik &ldquo;Lihat Rincian&rdquo; bila ingin melihat pembagian langkahnya.
                </span>
              </div>

              <div role="radiogroup" aria-label="Cara menentukan target" className="grid grid-cols-2 gap-2">
                {([
                  { mode: 'week' as const, title: 'Per Pekan', sub: '1 halaman dalam 1–4 pekan' },
                  { mode: 'day' as const, title: 'Per Hari', sub: '1, 1/2, 1/4, 1/8 halaman / hari' },
                ]).map((m) => {
                  const active = paceMode === m.mode;
                  return (
                    <button
                      key={m.mode}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => switchPaceMode(m.mode)}
                      className={cn(
                        'rounded-xl border-2 px-3 py-2 text-left transition-colors',
                        active
                          ? 'border-primary bg-primary text-white'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-primary/40'
                      )}
                    >
                      <span className="block text-sm font-black">{m.title}</span>
                      <span className={cn('block text-[11px] font-semibold', active ? 'text-white/80' : 'text-stone-500')}>
                        {m.sub}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {TIKRAR_PACE_OPTIONS.filter((opt) => opt.mode === paceMode).map((opt) => {
                  const sched = generateTikrarStepSchedule({
                    juz: selectedJuz,
                    startPage,
                    endPage,
                    startDate: startDateKey,
                    paceCode: opt.code,
                    activeDaysPerWeek,
                  });
                  const est = estimatePaceDuration(opt.code, totalPagesSelected, activeDaysPerWeek);
                  const juzEst = estimatePaceDuration(opt.code, juzRange.totalPages, activeDaysPerWeek);
                  const isSel = paceCode === opt.code;
                  const isExpanded = Boolean(expandedPaceMap[opt.code]);
                  const perPageEst = formatPacePerPage(opt.code, activeDaysPerWeek);
                  const murajaahDays = sched.stepsPerDayPattern.filter((n) => n === 0).length;
                  const cardSimDays = isExpanded
                    ? buildSinglePageDaySimulation(sched.stepsPerDayPattern, opt.mode, activeDaysPerWeek)
                    : [];
                  return (
                    <div
                      key={opt.code}
                      onClick={() => setPaceCode(opt.code)}
                      role="button"
                      tabIndex={0}
                      aria-pressed={isSel}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setPaceCode(opt.code);
                        }
                      }}
                      className={cn(
                        'relative text-left rounded-2xl border-2 p-3.5 transition-all flex flex-col justify-between gap-2.5 cursor-pointer select-none',
                        isSel
                          ? 'border-primary bg-primary/5 shadow-md ring-2 ring-primary/25'
                          : 'border-stone-200 hover:border-stone-300 bg-white',
                        isExpanded && 'sm:col-span-2'
                      )}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            className={cn(
                              'text-[10px] font-black border-none px-2 py-0.5',
                              opt.isRecommended
                                ? 'bg-primary text-[#D4AF37]'
                                : isSel
                                ? 'bg-primary text-white'
                                : 'bg-stone-100 text-stone-600'
                            )}
                          >
                            {opt.badge}
                          </Badge>
                          {isSel && (
                            <Badge className="bg-emerald-600 text-white border-none text-[10px] font-black px-2 py-0.5">
                              ✓ Akad Dipilih
                            </Badge>
                          )}
                        </div>
                        <p className="text-base font-black text-stone-900 pt-0.5">{opt.label}</p>
                        <p className="text-xs font-bold text-primary">
                          {formatQuotaRange(sched)} langkah / hari aktif • {perPageEst}
                        </p>
                      </div>

                      <div className="rounded-xl bg-primary/10 border border-primary/20 px-3 py-2 space-y-0.5">
                        <p className="text-[11px] font-bold text-stone-600">Estimasi selesai</p>
                        <p className="text-sm font-black text-primary">
                          1 Juz ({juzRange.totalPages} hal) ≈ {formatMonthsID(juzEst.months)} bulan
                        </p>
                        {totalPagesSelected !== juzRange.totalPages && (
                          <p className="text-[11px] font-bold text-stone-700">
                            Target Ukhti ({totalPagesSelected} hal) ≈ {formatMonthsID(est.months)} bulan
                          </p>
                        )}
                      </div>

                      <div className="pt-2 border-t border-stone-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-600">
                        <p className="font-semibold text-stone-700">⏱️ {opt.estimatedTimePerDay}</p>
                        <p className="font-bold text-stone-700">
                          {sched.activeDays} hari aktif • s.d. {formatDate(sched.endDate, true)}
                        </p>
                      </div>
                      {murajaahDays > 0 && (
                        <p className="text-[11px] font-semibold text-amber-800">
                          {murajaahDays} hari aktif terakhir tiap halaman tanpa langkah baru: dipakai murajaah.
                        </p>
                      )}

                      {/* Tombol Expand / Sembunyikan Rincian Detail per Pilihan */}
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePaceDetail(opt.code);
                        }}
                        className={cn(
                          'w-full py-1.5 px-2.5 rounded-xl border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors',
                          isExpanded
                            ? 'bg-primary/10 border-primary/30 text-primary hover:bg-primary/15'
                            : 'bg-stone-50/90 border-stone-200 text-stone-600 hover:bg-stone-100 hover:text-primary hover:border-primary/25'
                        )}
                      >
                        {isExpanded ? (
                          <>
                            Sembunyikan Rincian
                            <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                          </>
                        ) : (
                          <>
                            Lihat Rincian
                            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                          </>
                        )}
                      </button>

                      {/* PENJABARAN DETAIL AKAD HANYA TAMPIL SAAT TOMBOL EXPAND DIKLIK */}
                      {isExpanded && (
                        <div
                          className="mt-2 pt-3 border-t-2 border-primary/20 space-y-3.5 text-xs"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {/* Bagian A: Pembagian 23 langkah satu halaman ke hari-hari aktifnya */}
                          <div className="rounded-xl bg-white border border-stone-200 p-3 sm:p-3.5 space-y-2.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5">
                                <Layers className="w-4 h-4 text-primary shrink-0" />
                                <h5 className="font-black text-xs text-stone-900 uppercase tracking-wide">
                                  A. Pembagian 1 Halaman ({STEPS_PER_PAGE} Langkah) per Hari
                                </h5>
                              </div>
                              <span className="text-[10px] font-bold text-stone-500">
                                Contoh Hal. {startPage} • {cardSimDays.length} hari aktif per halaman
                                {opt.mode === 'week' ? ' • halaman berikutnya mulai Senin' : ''}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {cardSimDays.map((d) => (
                                <div
                                  key={d.dayNo}
                                  className={cn(
                                    'rounded-xl border p-2.5 space-y-1.5 flex flex-col justify-between',
                                    d.stepsCount === 0 ? 'border-amber-200 bg-amber-50/60' : 'border-stone-200 bg-[#fdfbf7]'
                                  )}
                                >
                                  <div className="flex items-center justify-between gap-1.5 border-b border-stone-200/70 pb-1.5">
                                    <span className="px-2 py-0.5 rounded-md bg-primary text-white font-black text-[10px]">
                                      {d.dayLabel}
                                    </span>
                                    <span className="text-[10px] font-extrabold text-stone-700">
                                      {d.stepsCount === 0
                                        ? 'Murajaah'
                                        : `Langkah ${d.fromStepNo === d.toStepNo ? d.fromStepNo : `${d.fromStepNo}–${d.toStepNo}`} (${d.stepsCount})`}
                                    </span>
                                  </div>

                                  {d.stepsCount === 0 ? (
                                    <p className="text-[11px] text-amber-900 font-semibold">
                                      Tidak ada langkah baru. Ulangi hafalan Hal. {startPage}.
                                    </p>
                                  ) : (
                                    <div className="flex flex-wrap gap-1 py-0.5">
                                      {d.steps.map((st) => (
                                        <span
                                          key={st.key}
                                          className={cn(
                                            'px-2 py-0.5 rounded-md text-[10px] font-bold border',
                                            st.kind === 'quiz'
                                              ? 'bg-amber-50 border-amber-300 text-amber-950'
                                              : st.kind === 'meta'
                                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                                              : st.kind === 'prep' || st.kind === 'listen'
                                              ? 'bg-sky-50 border-sky-200 text-sky-900'
                                              : 'bg-white border-stone-200 text-stone-800'
                                          )}
                                        >
                                          {st.index + 1}. {st.shortLabel}{' '}
                                          {st.kind === 'quiz' ? '(60 soal)' : `(${st.target}x)`}
                                        </span>
                                      ))}
                                    </div>
                                  )}

                                  {d.stepsCount > 0 && (
                                    <div className="flex items-center justify-between text-[10px] text-stone-500 pt-1 border-t border-stone-100">
                                      <span>
                                        Min. klik: <strong className="text-stone-800">{d.minClicks}</strong>
                                      </span>
                                      <span>
                                        Kumulatif:{' '}
                                        <strong className="text-primary">
                                          {d.cumSteps}/{STEPS_PER_PAGE} ({formatPct(d.cumSteps)})
                                        </strong>
                                      </span>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Bagian B: Penjabaran 5 Tahapan Baku & Bobot Koefisien dalam 1 Halaman */}
                          <div className="rounded-xl bg-white border border-stone-200 p-3 sm:p-3.5 space-y-2.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                              <div className="flex items-center gap-1.5">
                                <FileCheck2 className="w-4 h-4 text-primary shrink-0" />
                                <h5 className="font-black text-xs text-stone-900 uppercase tracking-wide">
                                  B. Penjabaran 5 Tahapan Baku dalam 1 Halaman &amp; Koefisiennya
                                </h5>
                              </div>
                              <button
                                type="button"
                                onClick={() => setShowFull23StepsReference((v) => !v)}
                                className="text-[11px] font-black text-primary hover:underline inline-flex items-center gap-1 self-start sm:self-auto"
                              >
                                {showFull23StepsReference ? (
                                  <>
                                    Sembunyikan Daftar 23 Langkah <ChevronUp className="w-3.5 h-3.5" />
                                  </>
                                ) : (
                                  <>
                                    Lihat Tabel Lengkap 23 Langkah <ChevronDown className="w-3.5 h-3.5" />
                                  </>
                                )}
                              </button>
                            </div>

                            <div className="space-y-1.5">
                              {PAGE_STAGE_BREAKDOWN.map((stg) => (
                                <div
                                  key={stg.id}
                                  className="rounded-xl border border-stone-200 bg-[#fdfbf7] px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                                >
                                  <div className="space-y-0.5">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="font-black text-xs text-stone-900">{stg.title}</span>
                                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-stone-200/80 text-stone-700">
                                        {stg.stepRangeLabel}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-stone-600 leading-snug">{stg.stepsDetail}</p>
                                  </div>
                                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 shrink-0 pt-1 sm:pt-0 border-t sm:border-t-0 border-stone-200/60">
                                    <span className="text-[11px] font-black text-primary">
                                      {stg.stepsCount} Langkah = {formatCoef(stg.stepsCount)} Hal ({formatPct(stg.stepsCount)})
                                    </span>
                                    <span className="text-[10px] font-bold text-stone-500">
                                      Kumulatif: {stg.cumSteps}/{STEPS_PER_PAGE} ({formatCoef(stg.cumSteps)} Hal)
                                      {stg.minClicks > 0 ? ` • Min. ${stg.minClicks} klik` : ' • Lulus ≥80%'}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>

                            {/* Tabel Lengkap 23 Langkah (Opsional bila diklik) */}
                            {showFull23StepsReference && (
                              <div className="mt-2 pt-2.5 border-t border-stone-200 space-y-1.5">
                                <p className="text-[11px] font-black text-stone-700">
                                  Daftar Urutan 23 Langkah Baku per Halaman (Masing-Masing Langkah = 1/{STEPS_PER_PAGE} ≈ {formatCoef(1)} Halaman):
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                                  {TIKRAR_STEPS.map((st) => (
                                    <div
                                      key={st.key}
                                      className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                                    >
                                      <div className="truncate">
                                        <span className="font-black text-primary mr-1">{st.index + 1}.</span>
                                        <span className="font-bold text-stone-800">{st.label}</span>
                                      </div>
                                      <span className="text-[10px] font-extrabold text-stone-500 shrink-0">
                                        {st.kind === 'quiz'
                                          ? '60 soal'
                                          : st.kind === 'meta'
                                          ? `min. ${st.target}x / 40x`
                                          : `${st.target}x`}{' '}
                                        • {formatCoef(st.index + 1)} hal
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {startPage > juzRange.startPage && (
              <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-4 sm:p-5 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-black text-amber-950">
                      Mulai dari Pertengahan Juz {selectedJuz} (Hal. {startPage})
                    </h4>
                    <p className="text-xs text-amber-900 leading-relaxed">
                      Ukhti memulai hafalan dari Hal. {startPage}, melewati {startPage - juzRange.startPage} halaman awal Juz {selectedJuz} (Hal. {juzRange.startPage}–{startPage - 1}).
                      Centang ini <strong>hanya mencatat bahwa halaman tersebut sudah pernah dihafal sebelumnya</strong> (belum dianggap lulus ujian halaman 60 soal maupun setoran tasmi&apos; di aplikasi).
                    </p>
                  </div>
                </div>
                <label className="flex items-center gap-3 p-3 bg-white rounded-xl border border-amber-200 cursor-pointer hover:bg-amber-100/50 transition-colors">
                  <input
                    type="checkbox"
                    checked={markPriorPagesDone}
                    onChange={(e) => setMarkPriorPagesDone(e.target.checked)}
                    className="w-4 h-4 rounded text-primary accent-primary focus:ring-primary"
                  />
                  <span className="text-xs font-black text-stone-800">
                    Catat Hal. {juzRange.startPage} s.d. Hal. {startPage - 1} sebagai sudah dihafal sebelumnya (belum ujian tulisan/pilihan ganda di aplikasi)
                  </span>
                </label>
              </div>
            )}

            <div className={cn(
              "rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors",
              waReminderEnabled ? "bg-emerald-50/70 border-emerald-200" : "bg-stone-50 border-stone-200"
            )}>
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <div className={cn(
                  "w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5",
                  waReminderEnabled ? "bg-emerald-600 text-white" : "bg-stone-200 text-stone-500"
                )}>
                  {waReminderEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-black text-stone-900 leading-snug">
                    Pengingat Jadwal & Target Hi Tikrar via WhatsApp
                  </p>
                  <p className="text-[11px] text-stone-600 leading-relaxed mt-0.5">
                    {waReminderEnabled
                      ? "Aktif — Konfirmasi target & pengingat porsi langkah harian dikirim ke WhatsApp Ukhti."
                      : "Nonaktif — Tidak ada pesan pengingat WhatsApp otomatis untuk Hi Tikrar."}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <span className={cn(
                  "text-[10px] font-black uppercase px-2 py-0.5 rounded-full",
                  waReminderEnabled ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-600"
                )}>
                  {waReminderEnabled ? "Aktif" : "Nonaktif"}
                </span>
                <Switch checked={waReminderEnabled} onCheckedChange={setWaReminderEnabled} />
              </div>
            </div>

            {waReminderEnabled && !alreadySavedAdminWa && (
              <SaveAdminWaCard
                checked={savedAdminWa}
                onCheckedChange={setSavedAdminWa}
                salutation="Ukhti"
                idPrefix="tikrar-sched-admin-wa"
              />
            )}

            <div className="bg-[#fdfbf7] border border-primary/20 rounded-xl p-4 text-xs text-stone-700 leading-relaxed space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black text-sm text-primary">
                  Ringkasan Akad: {paceMeta.label}
                </span>
                {paceMeta.isRecommended && (
                  <Badge className="bg-primary text-[#D4AF37] border-none text-[10px] font-black">
                    Rekomendasi Utama
                  </Badge>
                )}
              </div>
              <p className="text-stone-700">
                {paceMeta.portionLabel} ({previewPerPageLabel}), porsi{" "}
                <span className="text-primary font-bold">{formatQuotaRange(preview)} dari {STEPS_PER_PAGE} langkah per hari aktif</span>.
                Total <strong>{totalPagesSelected} halaman</strong> ({preview.totalSteps} langkah) selesai dalam{" "}
                <strong>{preview.activeDays} hari aktif</strong>{" "}
                <span className="text-stone-500 font-medium">
                  (≈ {formatMonthsID(previewEstimate.weeks)} pekan / ≈ {formatMonthsID(previewEstimate.months)} bulan)
                </span>
                .
              </p>
              <p className="text-[11px] text-stone-500">
                📅 Periode: <strong>{formatDate(preview.days[0]?.date || startDateKey, false, true)}</strong> s.d.{" "}
                <strong>{formatDate(preview.endDate, true, true)}</strong> dengan{" "}
                <strong>{activeDaysPerWeek} hari aktif per pekan</strong>.
                {paceMode === 'week' && preview.days[0] && preview.days[0].date !== startDateKey
                  ? ' Halaman pertama dimulai Senin depan karena akad per pekan selalu dimulai hari Senin.'
                  : ''}
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2 border-t border-stone-200/80">
              {target && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditing(false)}
                  className="border-stone-300 text-stone-700 hover:bg-stone-100 font-bold text-xs h-11 px-5 rounded-xl w-full sm:w-auto"
                >
                  Batal
                </Button>
              )}
              {isUserLoading ? (
                <Button type="button" disabled className="font-bold text-xs h-11 px-6 rounded-xl w-full sm:w-auto">
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Memeriksa...
                </Button>
              ) : user ? (
                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={handleSave}
                  className="bg-primary hover:bg-primary/90 text-white font-black text-xs sm:text-sm h-11 px-6 rounded-xl shadow-md w-full sm:w-auto"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> Menyimpan...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-1.5 text-[#D4AF37]" /> Simpan &amp; Buka Mushaf
                    </>
                  )}
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Riwayat Jadwal & Target Sebelumnya di Database (Tidak Pernah Dihapus) */}
      {(distinctPreviousTargets.length > 0 || savedBlockScheduleGroups.length > 0) && (
        <Card className="border border-stone-200 shadow-sm rounded-2xl overflow-hidden bg-white">
          <CardHeader className="pb-3 bg-stone-50/80 border-b border-stone-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-5 h-5 text-primary shrink-0" />
                <div>
                  <CardTitle className="text-base font-black text-stone-900">
                    Jadwal &amp; Riwayat Target Tersimpan di Database
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Seluruh jadwal TM dan target sebelumnya tetap tersimpan utuh di database dan dapat dibuka atau diaktifkan kembali kapan saja.
                  </CardDescription>
                </div>
              </div>
              {distinctPreviousTargets.length > 3 && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAllHistory((v) => !v)}
                  className="h-8 px-3 rounded-xl text-xs font-bold border-stone-300"
                >
                  {showAllHistory
                    ? 'Ringkas Riwayat'
                    : `Lihat Semua Riwayat (${distinctPreviousTargets.length})`}
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="p-4 sm:p-5 space-y-4">
            {savedBlockScheduleGroups.length > 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-stone-500">
                  Jadwal TM Tersimpan di Database per Juz
                </p>
                <div className="space-y-2.5">
                  {savedBlockScheduleGroups.map((grp) => {
                    const isCurrentJuz = target?.juz === grp.juz;
                    const isExpanded = Boolean(expandedSavedJuzMap[grp.juz]);
                    const items = grp.items || [];
                    const pageMap = new Map<number, typeof items>();
                    items.forEach((it) => {
                      if (!pageMap.has(it.pageNumber)) pageMap.set(it.pageNumber, []);
                      pageMap.get(it.pageNumber)!.push(it);
                    });
                    const pageEntries = Array.from(pageMap.entries()).sort((a, b) => a[0] - b[0]);
                    const earlierOrOutsidePages = pageEntries.filter(
                      ([p]) =>
                        !isCurrentJuz ||
                        !target ||
                        p < target.startPage ||
                        p > target.endPage
                    );
                    const blockLetter: Record<number, string> = { 1: 'A', 2: 'B', 3: 'C', 4: 'D' };

                    return (
                      <div
                        key={`sched-grp-${grp.juz}`}
                        className={cn(
                          'rounded-xl border p-3.5 space-y-2.5',
                          isCurrentJuz
                            ? 'bg-primary/[0.03] border-primary/25'
                            : 'bg-[#fdfbf7] border-stone-200'
                        )}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs sm:text-sm font-black text-stone-900">
                                Juz {grp.juz} • Hal. {grp.startPage}–{grp.endPage}
                              </span>
                              {isCurrentJuz && (
                                <Badge className="bg-primary text-white border-none text-[9.5px] font-black px-2 py-0">
                                  Juz Aktif
                                </Badge>
                              )}
                              <Badge
                                variant="outline"
                                className="bg-emerald-50 text-emerald-900 border-emerald-300 text-[9.5px] font-black"
                              >
                                {grp.completedBlocks}/{grp.totalBlocks} TM Tuntas
                              </Badge>
                            </div>
                            <p className="text-[11px] text-stone-600">
                              Periode terjadwal: {formatDate(grp.firstDate, true)} – {formatDate(grp.lastDate, true)} ({pageEntries.length} halaman tersimpan)
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {pageEntries.length > 0 && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  setExpandedSavedJuzMap((prev) => ({
                                    ...prev,
                                    [grp.juz]: !prev[grp.juz],
                                  }))
                                }
                                className="h-8 px-2.5 rounded-lg text-[11px] font-bold border-stone-300 bg-white"
                              >
                                {isExpanded ? (
                                  <>
                                    Tutup Rincian <ChevronUp className="w-3.5 h-3.5 ml-1" />
                                  </>
                                ) : (
                                  <>
                                    Rincian ({grp.totalBlocks} TM) <ChevronDown className="w-3.5 h-3.5 ml-1" />
                                  </>
                                )}
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                onOpenMushafTarget?.({ page: grp.startPage, juz: grp.juz })
                              }
                              className="h-8 px-2.5 rounded-lg text-[11px] font-black border-primary/30 text-primary bg-white hover:bg-primary/5"
                            >
                              <BookOpen className="w-3 h-3 mr-1" />
                              Hal. {grp.startPage}
                            </Button>
                          </div>
                        </div>

                        {/* Ringkasan otomatis jadwal halaman sebelumnya di luar rentang target aktif agar langsung terlihat */}
                        {!isExpanded && isCurrentJuz && earlierOrOutsidePages.length > 0 && (
                          <div className="rounded-lg bg-amber-50/80 border border-amber-200/90 px-3 py-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                            <span className="font-black text-amber-950">
                              Jadwal Sebelumnya di Juz {grp.juz}:
                            </span>
                            {earlierOrOutsidePages.map(([p, pItems]) => {
                              const doneCnt = pItems.filter((x) => x.status === 'completed').length;
                              return (
                                <button
                                  key={`earlier-p-${p}`}
                                  type="button"
                                  onClick={() => onOpenMushafTarget?.({ page: p, juz: grp.juz })}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-amber-300 text-stone-900 font-bold hover:border-primary hover:text-primary transition-colors"
                                  title={`Buka Mushaf Halaman ${p}`}
                                >
                                  <span>Hal. {p}</span>
                                  <span className="text-[10px] text-emerald-800 font-black">
                                    ({pItems.map((x) => `TM${x.blockNumber}`).join(', ')} • {doneCnt}/{pItems.length} ✓)
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}

                        {/* Tabel Rincian Lengkap Seluruh Jadwal TM Tersimpan per Halaman */}
                        {isExpanded && pageEntries.length > 0 && (
                          <div className="pt-2 border-t border-stone-200/80 space-y-1.5">
                            {pageEntries.map(([p, pItems]) => {
                              const isOutsideActive =
                                isCurrentJuz &&
                                target &&
                                (p < target.startPage || p > target.endPage);
                              return (
                                <div
                                  key={`saved-p-${grp.juz}-${p}`}
                                  className="rounded-lg border border-stone-200 bg-white px-3 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                >
                                  <div className="flex items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => onOpenMushafTarget?.({ page: p, juz: grp.juz })}
                                      className="text-xs font-black text-primary hover:underline inline-flex items-center gap-1"
                                    >
                                      <BookOpen className="w-3 h-3" />
                                      Hal. {p}
                                    </button>
                                    {isOutsideActive && (
                                      <Badge
                                        variant="outline"
                                        className="text-[9px] font-bold bg-amber-50 text-amber-900 border-amber-300 px-1.5 py-0"
                                      >
                                        Jadwal Sebelumnya
                                      </Badge>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap gap-1.5">
                                    {pItems.map((it) => {
                                      const isDone = it.status === 'completed';
                                      const ltr = blockLetter[it.blockNumber] || String(it.blockNumber);
                                      return (
                                        <span
                                          key={`saved-it-${p}-${it.blockNumber}`}
                                          className={cn(
                                            'inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold',
                                            isDone
                                              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                                              : 'bg-stone-50 border-stone-200 text-stone-700'
                                          )}
                                        >
                                          <strong className="font-black">
                                            TM{it.blockNumber} (Blok {ltr})
                                          </strong>
                                          <span>• {formatDate(it.scheduledDate, false)}</span>
                                          {isDone && <span className="font-black text-emerald-700">✓</span>}
                                        </span>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {distinctPreviousTargets.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-[11px] font-black uppercase tracking-wider text-stone-500">
                  Riwayat Target &amp; Akad Sebelumnya ({distinctPreviousTargets.length})
                </p>
                <div className="space-y-2">
                  {(showAllHistory
                    ? distinctPreviousTargets
                    : distinctPreviousTargets.slice(0, 3)
                  ).map((pt) => {
                    const ptPace = getTikrarPaceOption(
                      resolveTikrarPaceCode(pt.paceCode, pt.durationMonths)
                    );
                    const totalPages = Math.max(1, pt.endPage - pt.startPage + 1);
                    const isBusy = reactivatingId === pt.id;
                    return (
                      <div
                        key={pt.id}
                        className="rounded-xl border border-stone-200 bg-stone-50/70 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-black text-stone-900">
                              Juz {pt.juz} • Hal. {pt.startPage}–{pt.endPage} ({totalPages} Hal.)
                            </span>
                            <Badge
                              variant="outline"
                              className="text-[9.5px] font-bold border-stone-300 text-stone-700 bg-white"
                            >
                              {ptPace.label}
                            </Badge>
                            {pt.isLegacy && (
                              <Badge
                                variant="outline"
                                className="text-[9.5px] font-bold border-amber-300 text-amber-900 bg-amber-50"
                              >
                                Jadwal Awal
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-600">
                            Mulai {formatDate(pt.startDate, true)} • {pt.activeDaysPerWeek} hari aktif/pekan • Progres{' '}
                            <strong className="text-primary">
                              {pt.completedSteps}/{pt.totalSteps} langkah
                            </strong>{' '}
                            ({pt.clearedPagesCount}/{totalPages} hal. lulus)
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              onOpenMushafTarget?.({ page: pt.startPage, juz: pt.juz })
                            }
                            className="h-8 px-2.5 rounded-lg text-[11px] font-bold border-stone-300 bg-white"
                          >
                            <BookOpen className="w-3 h-3 mr-1" />
                            Mushaf
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={Boolean(reactivatingId)}
                            onClick={() =>
                              handleReactivateTarget(pt.id, pt.juz, pt.startPage)
                            }
                            className="h-8 px-3 rounded-lg bg-primary hover:bg-primary/90 text-white text-[11px] font-black"
                          >
                            {isBusy ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <>
                                <RotateCcw className="w-3 h-3 mr-1" />
                                Aktifkan
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Jadwal per langkah, dikelompokkan per pekan */}
      <Card className="border border-stone-200 shadow-sm rounded-2xl overflow-hidden bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-primary" />
            <CardTitle className="text-base font-black">
              {showForm ? 'Pratinjau Jadwal' : 'Jadwal Per Langkah'} ({activeSchedule.days.length} hari aktif)
            </CardTitle>
          </div>
          <CardDescription className="text-xs">
            Urutan baku tiap halaman: {TIKRAR_STEPS.map((s) => s.shortLabel).join(' → ')}.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 pt-0">
          {weeks.map(({ week, days }) => {
            const isOpen = openWeek === week;
            const weekDone = !showForm && days.every((d) => completedGlobal >= d.toStep);
            return (
              <div key={week} className="border border-stone-200 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setExpandedWeek(isOpen ? -1 : week)}
                  className="w-full flex items-center justify-between px-4 py-2.5 bg-stone-50 hover:bg-stone-100 text-left"
                >
                  <span className="text-xs font-black text-stone-800">
                    Pekan {week} • {formatDate(days[0].date, false, true)} – {formatDate(days[days.length - 1].date, false, true)}
                  </span>
                  <span className="flex items-center gap-2">
                    {weekDone && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </span>
                </button>
                {isOpen && (
                  <div className="divide-y divide-stone-100">
                    {days.map((d) => {
                      const done = !showForm && completedGlobal >= d.toStep;
                      const isToday = d.date === todayKey;
                      const overdue = !showForm && !done && d.date < todayKey;
                      return (
                        <div
                          key={d.date}
                          className={cn('px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-2', isToday && 'bg-amber-50/70')}
                        >
                          <div className="w-32 shrink-0">
                            <p className="text-xs font-black text-stone-900">
                              {DAY_NAMES_ID[getDayOfWeekFromKey(d.date)]}, {formatDate(d.date)}
                            </p>
                            <p
                              className={cn(
                                'text-[10px] font-bold',
                                done ? 'text-emerald-700' : overdue ? 'text-red-600' : isToday ? 'text-amber-700' : 'text-stone-400'
                              )}
                            >
                              {done ? '✓ Tuntas' : overdue ? 'Terlewat' : isToday ? 'Hari ini' : `Hari ke-${d.dayIndex}`}
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {d.isMurajaah && (
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold border bg-amber-50 border-amber-200 text-amber-900">
                                Hal. {d.page} • Murajaah (tanpa langkah baru)
                              </span>
                            )}
                            {d.items.map((it, idx) => {
                              const g = d.fromStep + idx;
                              const itemDone = !showForm && completedGlobal > g;
                              return (
                                <span
                                  key={`${it.page}-${it.stepIndex}`}
                                  className={cn(
                                    'px-2 py-0.5 rounded-md text-[10px] font-bold border',
                                    itemDone
                                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                      : it.stepIndex === STEPS_PER_PAGE - 1
                                      ? 'bg-amber-50 border-amber-300 text-amber-950'
                                      : 'bg-white border-stone-200 text-stone-700'
                                  )}
                                >
                                  Hal. {it.page} • {it.shortLabel}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

    </div>
  );
}
