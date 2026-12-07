'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ArrowRight,
  Bell,
  BellOff,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Flame,
  Loader2,
  MessageCircle,
  Pencil,
  Scale,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { authFetch } from '@/db/client';
import { cn } from '@/lib/utils';
import { formatDateID, getJuzPageRange, toDateKeyWIB } from '@/lib/tikrar-schedule-generator';
import {
  generateMufradatSchedule,
  MUFRADAT_PACE_OPTIONS,
  MufradatScheduleDay,
} from '@/lib/mufradat-schedule-generator';
import { useRouter } from 'next/navigation';
import { SaveAdminWaCard } from '@/components/common/save-admin-wa-card';
import { ADMIN_WHATSAPP_LOCAL, ADMIN_WHATSAPP_NAME } from '@/lib/whatsapp';

interface MufradatScheduleProps {
  userData: any;
  summaryData: any;
  onRefresh?: () => Promise<void> | void;
  onStartStudy?: (juz: number, page: number) => void;
}

export function MufradatSchedule({
  userData,
  summaryData,
  onRefresh,
  onStartStudy,
}: MufradatScheduleProps) {
  const { toast } = useToast();
  const router = useRouter();

  const target = summaryData?.target || null;
  const schedule = summaryData?.schedule || null;
  const groups: any[] = Array.isArray(summaryData?.groups) ? summaryData.groups : [];
  const passedPagesSet = useMemo(
    () => new Set<number>(Array.isArray(summaryData?.passedPages) ? summaryData.passedPages : []),
    [summaryData?.passedPages]
  );

  const hasExistingSchedule = Boolean(target?.id);
  const [showForm, setShowForm] = useState(!hasExistingSchedule);
  const [showChangeConfirmDialog, setShowChangeConfirmDialog] = useState(false);

  const [selectedJuz, setSelectedJuz] = useState<number>(target?.juz || 30);
  const initialRange = getJuzPageRange(target?.juz || 30);
  const [startFromPage, setStartFromPage] = useState<number>(
    target?.startPage || initialRange.startPage
  );
  const [endAtPage, setEndAtPage] = useState<number>(
    target?.endPage || initialRange.endPage
  );
  const [pagesPerWeek, setPagesPerWeek] = useState<number>(target?.pagesPerWeek || 2);
  const [activeDaysPerWeek, setActiveDaysPerWeek] = useState<number>(
    target?.activeDaysPerWeek || 5
  );
  const [startDate, setStartDate] = useState<string>(
    target?.startDate || toDateKeyWIB(new Date())
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string>(
    target?.groupId || summaryData?.userGroupId || userData?.mufradat_group_id || ''
  );
  const [waReminderEnabled, setWaReminderEnabled] = useState<boolean>(
    summaryData?.waReminderEnabled !== false
  );
  const alreadySavedAdminWa = Boolean(
    summaryData?.hasSavedAdminWa || userData?.metadata?.has_saved_admin_wa
  );
  const [savedAdminWa, setSavedAdminWa] = useState<boolean>(alreadySavedAdminWa);

  useEffect(() => {
    if (alreadySavedAdminWa) setSavedAdminWa(true);
  }, [alreadySavedAdminWa]);
  const [isSaving, setIsSaving] = useState(false);
  const [expandedWeek, setExpandedWeek] = useState<number | null>(1);

  useEffect(() => {
    if (typeof summaryData?.waReminderEnabled === 'boolean') {
      setWaReminderEnabled(summaryData.waReminderEnabled);
    }
  }, [summaryData?.waReminderEnabled]);

  useEffect(() => {
    setShowForm(!Boolean(target?.id));
    if (target) {
      setSelectedJuz(target.juz);
      setStartFromPage(target.startPage);
      setEndAtPage(target.endPage);
      setPagesPerWeek(target.pagesPerWeek);
      setActiveDaysPerWeek(target.activeDaysPerWeek);
      setStartDate(target.startDate);
      if (target.groupId) setSelectedGroupId(target.groupId);
    }
  }, [target?.id]);

  const juzRange = useMemo(() => getJuzPageRange(selectedJuz), [selectedJuz]);

  const previewSchedule = useMemo(
    () =>
      generateMufradatSchedule({
        juz: selectedJuz,
        startPage: startFromPage,
        endPage: endAtPage,
        startDate,
        pagesPerWeek,
        activeDaysPerWeek,
      }),
    [selectedJuz, startFromPage, endAtPage, startDate, pagesPerWeek, activeDaysPerWeek]
  );

  const selectedPaceMeta = useMemo(
    () =>
      MUFRADAT_PACE_OPTIONS.find((p) => p.pagesPerWeek === pagesPerWeek) ||
      MUFRADAT_PACE_OPTIONS[1],
    [pagesPerWeek]
  );

  const assignedGroup = useMemo(() => {
    const gid = target?.groupId || selectedGroupId || userData?.mufradat_group_id;
    return groups.find((g) => String(g.id) === String(gid)) || groups[0] || null;
  }, [groups, target?.groupId, selectedGroupId, userData?.mufradat_group_id]);

  const handleSaveSchedule = async () => {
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
      const res = await authFetch('/api/mufradat/schedule', {
        method: 'POST',
        body: JSON.stringify({
          juz: selectedJuz,
          start_page: startFromPage,
          end_page: endAtPage,
          pages_per_week: pagesPerWeek,
          active_days_per_week: activeDaysPerWeek,
          start_date: startDate,
          group_id: selectedGroupId || undefined,
          wa_reminder_enabled: waReminderEnabled,
          saved_admin_wa: savedAdminWa || alreadySavedAdminWa,
        }),
      });
      const json = await res.json();
      if (!res.ok || json.error) {
        throw new Error(json?.error?.message || 'Gagal menyimpan target Hi Mufradat.');
      }
      const waNote = json?.data?.whatsappSent
        ? ' • Notifikasi konfirmasi jadwal telah dikirim ke WhatsApp Ukhti.'
        : waReminderEnabled
          ? ''
          : ' • Pengingat WhatsApp dinonaktifkan.';
      toast({
        title: 'Target & Jadwal Hi Mufradat Tersimpan!',
        description: `Juz ${selectedJuz} (Hal. ${startFromPage}–${endAtPage}) • ${selectedPaceMeta.title}${waNote}`,
      });
      setShowForm(false);
      await onRefresh?.();
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Gagal Menyimpan Target',
        description: err?.message || 'Terjadi kesalahan.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Group scheduled days by weekNumber
  const weeksMap = useMemo(() => {
    const map = new Map<number, MufradatScheduleDay[]>();
    const days: MufradatScheduleDay[] = schedule?.days || [];
    for (const d of days) {
      const w = d.weekNumber || 1;
      if (!map.has(w)) map.set(w, []);
      map.get(w)!.push(d);
    }
    return Array.from(map.entries()).map(([weekNumber, days]) => {
      const weekPagesSet = new Set<number>();
      for (const day of days) {
        for (const it of day.items) {
          weekPagesSet.add(it.pageNumber);
        }
      }
      const weekPages = Array.from(weekPagesSet).sort((a, b) => a - b);
      const completedPages = weekPages.filter((p) => passedPagesSet.has(p));
      return {
        weekNumber,
        days,
        weekPages,
        completedCount: completedPages.length,
        totalCount: weekPages.length,
        startDate: days[0]?.date,
        endDate: days[days.length - 1]?.date,
      };
    });
  }, [schedule?.days, passedPagesSet]);

  const todayKey = toDateKeyWIB(new Date());

  return (
    <div className="space-y-6 pb-20">
      {/* DIALOG ISTIQOMAH LEBIH UTAMA (IDENTIK DENGAN HI TIKRAR) */}
      <Dialog open={showChangeConfirmDialog} onOpenChange={setShowChangeConfirmDialog}>
        <DialogContent className="max-w-md w-[calc(100%-2rem)] max-h-[88dvh] flex flex-col p-0 overflow-hidden rounded-2xl">
          <DialogHeader className="p-5 pb-3 shrink-0 border-b border-stone-100">
            <DialogTitle className="text-primary font-black">Istiqomah Lebih Utama</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Sebelum mengubah target, renungkan sejenak pesan berikut.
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
              Ukhti saat ini sedang menjalani target{' '}
              <strong className="text-stone-900">
                Juz {target?.juz} (Hal. {target?.startPage}–{target?.endPage})
              </strong>{' '}
              dengan progres{' '}
              <strong className="text-emerald-700">
                {target?.passedCount || 0} dari {target?.totalPages || 0} halaman lulus
              </strong>
              . Progres kuis halaman yang sudah lulus tetap tersimpan.
            </p>
          </div>
          <DialogFooter className="p-4 bg-stone-50 border-t border-stone-200/60 shrink-0 flex-col sm:flex-row gap-2">
            <Button
              type="button"
              onClick={() => setShowChangeConfirmDialog(false)}
              className="bg-primary hover:bg-primary/90 text-white font-black rounded-xl h-10 sm:h-11 text-xs sm:text-sm"
            >
              Tetap dengan Target Sekarang
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowChangeConfirmDialog(false);
                setShowForm(true);
              }}
              className="font-bold rounded-xl h-10 sm:h-11 text-xs sm:text-sm border-stone-300"
            >
              Saya Tetap Ingin Mengubah
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* TARGET & JADWAL BERJALAN (CARD STYLE IDENTIK DENGAN HI TIKRAR) */}
      {!showForm && target ? (
        <>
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
                    Target: {target.paceTitle} ({target.pagesPerWeek} Halaman / Pekan) •{' '}
                    {target.activeDaysPerWeek} hari aktif/pekan • Periode{' '}
                    {formatDateID(target.startDate)} – {formatDateID(target.estimatedEndDate)} •{' '}
                    {waReminderEnabled ? 'Pengingat WA Otomatis Aktif' : 'Pengingat WA Nonaktif'}
                  </CardDescription>
                </div>
                <div className="flex flex-col items-start sm:items-end gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowChangeConfirmDialog(true)}
                    className="bg-white/10 hover:bg-white/20 text-white border-white/30 font-black text-xs h-9 px-3.5 rounded-xl"
                  >
                    <Pencil className="w-3.5 h-3.5 mr-1.5 text-[#D4AF37]" />
                    Ubah Target
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-5 sm:p-6 space-y-5">
              {/* 4 SUMMARY METRICS (IDENTIK DENGAN HI TIKRAR) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="bg-[#fdfbf7] border border-stone-200 rounded-xl p-3.5 space-y-1">
                  <p className="text-[10px] font-black uppercase text-stone-500">Target Pekanan</p>
                  <p className="text-sm font-black text-stone-900">
                    {target.pagesPerWeek} Halaman / Pekan
                  </p>
                  <p className="text-[11px] text-stone-600 font-bold">
                    {target.todayPages?.length > 0
                      ? `Hari ini: Hal. ${target.todayPages.join(', ')}`
                      : `Fokus: Hal. ${target.unlockedPage}`}
                  </p>
                </div>

                <div className="bg-[#fdfbf7] border border-stone-200 rounded-xl p-3.5 space-y-1">
                  <p className="text-[10px] font-black uppercase text-stone-500">Progres Target</p>
                  <p className="text-sm font-black text-primary">{target.progressPercent}%</p>
                  <p className="text-[10px] text-stone-600 font-bold">
                    {target.passedCount} / {target.totalPages} Halaman Tuntas
                  </p>
                  <Progress value={target.progressPercent} className="h-1.5" />
                </div>

                <div className="bg-[#fdfbf7] border border-stone-200 rounded-xl p-3.5 space-y-1">
                  <p className="text-[10px] font-black uppercase text-stone-500">
                    Halaman Lulus Ujian
                  </p>
                  <p className="text-sm font-black text-stone-900">
                    {target.passedCount} / {target.totalPages} Hal.
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Halaman aktif: {target.unlockedPage} (Skor ≥ 80%)
                  </p>
                </div>

                <div className="bg-[#fdfbf7] border border-stone-200 rounded-xl p-3.5 space-y-1">
                  <p className="text-[10px] font-black uppercase text-stone-500">Posisi Jadwal</p>
                  <p
                    className={cn(
                      'text-sm font-black',
                      target.status === 'behind' ? 'text-amber-700' : 'text-emerald-700'
                    )}
                  >
                    {target.status === 'ahead'
                      ? `Lebih Cepat (+${target.deltaPages} Hal)`
                      : target.status === 'behind'
                      ? `Tertinggal ${Math.abs(target.deltaPages)} Halaman`
                      : 'Sesuai jadwal'}
                  </p>
                  <p className="text-[11px] text-stone-500">
                    Seharusnya s.d. hari ini: {target.expectedCompletedCount} halaman
                  </p>
                </div>
              </div>

              {/* CALL TO ACTION BANNER (IDENTIK DENGAN HI TIKRAR) */}
              <div className="bg-amber-50/70 border border-amber-200/90 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
                    <BookOpen className="w-5 h-5 text-[#D4AF37]" />
                  </div>
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-stone-900">
                      Lanjutkan Halaman {target.unlockedPage} (Juz {target.juz})
                    </h4>
                    <p className="text-xs text-stone-600">
                      Hafalkan kosakata per ayat lalu selesaikan Ujian Halaman {target.unlockedPage}.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {assignedGroup?.whatsapp_link && (
                    <a
                      href={assignedGroup.whatsapp_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs h-10 px-4 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Grup WA
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <Button
                    type="button"
                    onClick={() => {
                      if (onStartStudy) {
                        onStartStudy(target.juz, target.unlockedPage);
                      } else {
                        router.push(`/mufradat/page/${target.unlockedPage}`);
                      }
                    }}
                    className="bg-primary hover:bg-primary/90 text-white font-black text-xs h-10 px-5 rounded-xl gap-2"
                  >
                    <BookOpen className="w-4 h-4 text-[#D4AF37]" /> Buka Mushaf Hal.{' '}
                    {target.unlockedPage} <ArrowRight className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* WEEKLY SCHEDULE BREAKDOWN CARD */}
          <Card className="border border-stone-200 shadow-md rounded-2xl overflow-hidden bg-white">
            <CardHeader className="bg-stone-50 border-b border-stone-200 p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base font-headline font-black text-stone-900 flex items-center gap-2">
                    <CalendarDays className="w-4 h-4 text-primary" /> Rincian Jadwal Pekanan (Juz{' '}
                    {target.juz})
                  </CardTitle>
                  <CardDescription className="text-xs text-stone-500 mt-0.5">
                    Klik halaman untuk langsung membuka mushaf &amp; kuis kosakata halaman tersebut.
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="text-[10px] font-black uppercase tracking-widest border-stone-300 text-stone-700 self-start sm:self-center"
                >
                  {weeksMap.length} Pekan • {target.totalPages} Halaman
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-5 sm:p-6 space-y-3">
              {weeksMap.map((week) => {
                const isExpanded = expandedWeek === week.weekNumber;
                const allDone = week.totalCount > 0 && week.completedCount === week.totalCount;
                const isCurrentWeek =
                  week.startDate &&
                  week.endDate &&
                  todayKey >= week.startDate &&
                  todayKey <= week.endDate;

                return (
                  <div
                    key={week.weekNumber}
                    className={cn(
                      'rounded-2xl border transition-all overflow-hidden',
                      allDone
                        ? 'border-emerald-200 bg-emerald-50/30'
                        : isCurrentWeek
                        ? 'border-primary/30 bg-primary/[0.02]'
                        : 'border-stone-200 bg-white'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedWeek(isExpanded ? null : week.weekNumber)}
                      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-stone-50/80 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={cn(
                            'w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0',
                            allDone
                              ? 'bg-emerald-600 text-white'
                              : isCurrentWeek
                              ? 'bg-primary text-white'
                              : 'bg-stone-100 text-stone-700'
                          )}
                        >
                          P{week.weekNumber}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-black text-stone-900">
                              Pekan {week.weekNumber}
                            </span>
                            <span className="text-xs font-bold text-stone-600">
                              • Hal. {week.weekPages[0]}
                              {week.weekPages.length > 1
                                ? `–${week.weekPages[week.weekPages.length - 1]}`
                                : ''}
                            </span>
                            {isCurrentWeek && (
                              <Badge className="bg-primary text-white text-[9px] font-black uppercase px-2 py-0">
                                Pekan Ini
                              </Badge>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500 font-medium truncate">
                            {formatDateID(week.startDate)} — {formatDateID(week.endDate)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <Badge
                          variant="outline"
                          className={cn(
                            'text-[10px] font-black',
                            allDone
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-stone-50 text-stone-700 border-stone-200'
                          )}
                        >
                          {week.completedCount}/{week.totalCount} Lulus
                        </Badge>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-stone-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-stone-400" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-4 pb-4 pt-1 border-t border-stone-100 space-y-2">
                        {week.days.map((day) => {
                          const isToday = day.date === todayKey;
                          return (
                            <div
                              key={day.date}
                              className={cn(
                                'p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5',
                                isToday
                                  ? 'bg-amber-50/70 border-amber-300'
                                  : 'bg-[#fdfbf7] border-stone-200/80'
                              )}
                            >
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-black text-stone-700">
                                    Hari Aktif #{day.dayNumber} • {formatDateID(day.date)}
                                  </span>
                                  {isToday && (
                                    <Badge className="bg-amber-500 text-white text-[9px] font-black uppercase px-1.5 py-0">
                                      Hari Ini
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                  {day.items.map((item, idx) => {
                                    const isPassed = passedPagesSet.has(item.pageNumber);
                                    return (
                                      <span
                                        key={`${day.date}-${item.pageNumber}-${idx}`}
                                        className={cn(
                                          'inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg border',
                                          isPassed
                                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                            : 'bg-white text-stone-800 border-stone-200'
                                        )}
                                      >
                                        {isPassed ? (
                                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                        ) : (
                                          <BookOpen className="w-3.5 h-3.5 text-primary" />
                                        )}
                                        Hal. {item.pageNumber} — {item.portionLabel}
                                      </span>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                {day.items.map((item, idx) => (
                                  <Button
                                    key={`btn-${day.date}-${item.pageNumber}-${idx}`}
                                    size="sm"
                                    variant={
                                      passedPagesSet.has(item.pageNumber) ? 'outline' : 'default'
                                    }
                                    onClick={() => router.push(`/mufradat/page/${item.pageNumber}`)}
                                    className="rounded-xl text-[11px] font-black h-8 px-3"
                                  >
                                    {passedPagesSet.has(item.pageNumber)
                                      ? `Murojaah Hal. ${item.pageNumber}`
                                      : `Mulai Hal. ${item.pageNumber}`}
                                  </Button>
                                ))}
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
        </>
      ) : (
        /* FORM GENERATOR TARGET & JADWAL (CARD STYLE IDENTIK DENGAN HI TIKRAR) */
        <Card className="border border-stone-200 shadow-md rounded-2xl overflow-hidden bg-white">
          <CardHeader className="bg-primary text-white border-b-4 border-[#D4AF37]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 text-[#D4AF37] text-[10px] font-black uppercase tracking-widest mb-1">
                  <Target className="w-3.5 h-3.5" />{' '}
                  {hasExistingSchedule ? 'Ubah Target' : 'Langkah Awal Wajib'}
                </div>
                <CardTitle className="text-xl font-headline font-black">
                  Target Hafalan Kosakata &amp; Jadwal Pekanan
                </CardTitle>
                <CardDescription className="text-white/80 text-xs mt-1">
                  Pilih Juz, halaman mulai sampai halaman akhir, dan ritme halaman per pekan.
                  Konfirmasi jadwal akan dikirim otomatis ke WhatsApp Ukhti, dan progres kuis yang
                  sudah lulus tidak akan hilang saat target diubah.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-center">
                {hasExistingSchedule && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowForm(false)}
                    className="bg-white/10 hover:bg-white/20 text-white border-white/30 font-bold text-xs h-9 px-3 rounded-xl"
                  >
                    Batal
                  </Button>
                )}
                <Button
                  type="button"
                  size="sm"
                  disabled={isSaving}
                  onClick={handleSaveSchedule}
                  className="bg-[#D4AF37] hover:bg-[#D4AF37]/90 text-stone-950 font-black text-xs h-9 px-4 rounded-xl border border-amber-300"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> Menyimpan...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 mr-1.5" /> Simpan &amp; Aktifkan Target
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-5 sm:p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* 1. JUZ */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">
                  1. Juz
                </label>
                <select
                  aria-label="Pilih Juz"
                  value={selectedJuz}
                  onChange={(e) => {
                    const j = Number(e.target.value) || 30;
                    const r = getJuzPageRange(j);
                    setSelectedJuz(j);
                    setStartFromPage(r.startPage);
                    setEndAtPage(r.endPage);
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

              {/* 2. MULAI HALAMAN */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">
                  2. Mulai Halaman
                </label>
                <select
                  aria-label="Halaman mulai"
                  value={startFromPage}
                  onChange={(e) => {
                    const p = Number(e.target.value) || juzRange.startPage;
                    setStartFromPage(p);
                    if (endAtPage < p) setEndAtPage(p);
                  }}
                  className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-stone-800"
                >
                  {Array.from(
                    { length: juzRange.endPage - juzRange.startPage + 1 },
                    (_, i) => juzRange.startPage + i
                  ).map((p) => (
                    <option key={p} value={p}>
                      Hal. {p} {p === juzRange.startPage ? '(Awal Juz)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. SAMPAI HALAMAN */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">
                  3. Sampai Halaman
                </label>
                <select
                  aria-label="Halaman akhir"
                  value={endAtPage}
                  onChange={(e) => setEndAtPage(Number(e.target.value) || juzRange.endPage)}
                  className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-stone-800"
                >
                  {Array.from(
                    { length: juzRange.endPage - startFromPage + 1 },
                    (_, i) => startFromPage + i
                  ).map((p) => (
                    <option key={p} value={p}>
                      Hal. {p} {p === juzRange.endPage ? '(Akhir Juz)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4. TANGGAL MULAI */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">
                  4. Tanggal Mulai
                </label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => e.target.value && setStartDate(e.target.value)}
                  className="h-10 rounded-xl border-stone-300 text-sm font-bold"
                />
              </div>

              {/* 5. HARI AKTIF / PEKAN */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">
                  5. Hari Aktif / Pekan
                </label>
                <select
                  aria-label="Hari aktif per pekan"
                  value={activeDaysPerWeek}
                  onChange={(e) => setActiveDaysPerWeek(Number(e.target.value))}
                  className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-stone-800"
                >
                  <option value={5}>5 Hari (Senin – Jumat) • Rekomendasi</option>
                  <option value={4}>4 Hari (Senin – Kamis)</option>
                  <option value={6}>6 Hari (Senin – Sabtu)</option>
                  <option value={7}>7 Hari (Setiap Hari)</option>
                  <option value={3}>3 Hari (Senin – Rabu)</option>
                </select>
              </div>

              {/* 6. GRUP MONITORING */}
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">
                  6. Grup Monitoring
                </label>
                <select
                  aria-label="Grup monitoring"
                  value={selectedGroupId}
                  onChange={(e) => setSelectedGroupId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-bold text-stone-800"
                >
                  {groups.length === 0 ? (
                    <option value="">Grup Utama Hi Mufradat</option>
                  ) : (
                    groups.map((g: any) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* 7. PILIHAN TARGET PEKANAN (CARD GRID IDENTIK DENGAN HI TIKRAR) */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <label className="text-xs font-black uppercase tracking-wider text-stone-700">
                  7. Pilihan Target Halaman Pekanan &amp; Estimasi Selesai
                </label>
                <span className="text-[11px] text-stone-500 font-medium">
                  Klik pilihan untuk memilih ritme hafalan kosakata per pekan
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {MUFRADAT_PACE_OPTIONS.map((opt) => {
                  const isSelected = pagesPerWeek === opt.pagesPerWeek;
                  const optPreview = generateMufradatSchedule({
                    juz: selectedJuz,
                    startPage: startFromPage,
                    endPage: endAtPage,
                    startDate,
                    pagesPerWeek: opt.pagesPerWeek,
                    activeDaysPerWeek,
                  });
                  const isRecommended = opt.pagesPerWeek === 2;
                  return (
                    <div
                      key={opt.id}
                      onClick={() => setPagesPerWeek(opt.pagesPerWeek)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setPagesPerWeek(opt.pagesPerWeek);
                        }
                      }}
                      className={cn(
                        'relative text-left rounded-2xl border-2 p-3.5 transition-all flex flex-col justify-between gap-2.5 cursor-pointer select-none',
                        isSelected
                          ? 'border-primary bg-primary/5 shadow-md ring-2 ring-primary/25'
                          : 'border-stone-200 hover:border-stone-300 bg-white'
                      )}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            className={cn(
                              'text-[10px] font-black border-none px-2 py-0.5',
                              isRecommended
                                ? 'bg-primary text-[#D4AF37]'
                                : isSelected
                                ? 'bg-primary text-white'
                                : 'bg-stone-100 text-stone-600'
                            )}
                          >
                            {opt.badge}
                          </Badge>
                          {isSelected && (
                            <Badge className="bg-emerald-600 text-white border-none text-[10px] font-black px-2 py-0.5">
                              ✓ Dipilih
                            </Badge>
                          )}
                        </div>
                        <p className="text-base font-black text-stone-900 pt-0.5">{opt.title}</p>
                        <p className="text-xs font-bold text-primary">{opt.subtitle}</p>
                        <p className="text-[11px] text-stone-600 leading-relaxed">
                          {opt.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-stone-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px] text-stone-700 font-bold">
                        <span>
                          ⏱️ {optPreview.totalWeeks} Pekan ({optPreview.totalActiveDays} Hari Aktif)
                        </span>
                        <span className="text-emerald-700 font-black">
                          Selesai: {formatDateID(optPreview.estimatedEndDate)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 8. TOGGLE PENGINGAT WHATSAPP HI MUFRADAT */}
            <div className="rounded-2xl border-2 border-emerald-200/80 bg-emerald-50/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={cn(
                    'p-2 rounded-xl shrink-0',
                    waReminderEnabled ? 'bg-emerald-600 text-white' : 'bg-stone-200 text-stone-500'
                  )}
                >
                  {waReminderEnabled ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4" />}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-stone-900">
                      8. Pengingat Jadwal via WhatsApp
                    </span>
                    <Badge
                      className={cn(
                        'text-[9px] font-black uppercase border-none px-2 py-0',
                        waReminderEnabled
                          ? 'bg-emerald-600 text-white'
                          : 'bg-stone-300 text-stone-700'
                      )}
                    >
                      {waReminderEnabled ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </div>
                  <p className="text-xs text-stone-600 mt-0.5">
                    {waReminderEnabled
                      ? 'Notifikasi jadwal dan pengingat kuis halaman Hi Mufradat akan dikirim ke WhatsApp Ukhti.'
                      : 'Pengingat WhatsApp Hi Mufradat dinonaktifkan. Ukhti dapat mengaktifkannya kembali kapan saja.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                <span className="text-xs font-bold text-stone-600">
                  {waReminderEnabled ? 'Aktif' : 'Nonaktif'}
                </span>
                <Switch checked={waReminderEnabled} onCheckedChange={setWaReminderEnabled} />
              </div>
            </div>

            {waReminderEnabled && !alreadySavedAdminWa && (
              <SaveAdminWaCard
                checked={savedAdminWa}
                onCheckedChange={setSavedAdminWa}
                salutation={userData?.salutation || 'Ukhti'}
                idPrefix="mufradat-sched-admin-wa"
              />
            )}

            {/* RINGKASAN AKAD & SIMPAN (IDENTIK DENGAN HI TIKRAR) */}
            <div className="bg-[#fdfbf7] border border-primary/20 rounded-xl p-4 text-xs text-stone-700 leading-relaxed space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black text-sm text-primary">
                  Ringkasan Akad &amp; Target Hi Mufradat: Juz {selectedJuz} (Hal. {startFromPage}–
                  {endAtPage} • {previewSchedule.totalPages} Halaman)
                </span>
                {selectedPaceMeta.pagesPerWeek === 2 && (
                  <Badge className="bg-primary text-[#D4AF37] border-none text-[10px] font-black">
                    Rekomendasi Utama
                  </Badge>
                )}
              </div>
              <p className="text-stone-700">
                Target ritme: <strong className="text-primary">{selectedPaceMeta.title}</strong> (
                {selectedPaceMeta.subtitle}) dengan komitmen{' '}
                <strong>{activeDaysPerWeek} hari aktif per pekan</strong>. Total{' '}
                <strong>{previewSchedule.totalPages} halaman</strong> diselesaikan dalam waktu{' '}
                <strong>
                  {previewSchedule.totalWeeks} pekan ({previewSchedule.totalActiveDays} hari aktif)
                </strong>
                .
              </p>
              <p className="text-[11px] text-stone-500">
                📅 Periode estimasi: <strong>{formatDateID(startDate)}</strong> s.d.{' '}
                <strong>{formatDateID(previewSchedule.estimatedEndDate)}</strong> •{' '}
                {waReminderEnabled
                  ? 'Notifikasi jadwal dikirim otomatis via WhatsApp.'
                  : 'Pengingat WhatsApp dinonaktifkan.'}
              </p>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2 border-t border-stone-200/80">
              {hasExistingSchedule && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowForm(false)}
                  className="border-stone-300 text-stone-700 hover:bg-stone-100 font-bold text-xs h-11 px-5 rounded-xl w-full sm:w-auto"
                >
                  Batal
                </Button>
              )}
              <Button
                type="button"
                onClick={handleSaveSchedule}
                disabled={isSaving}
                className="bg-primary hover:bg-primary/90 text-white font-black text-xs h-11 px-6 rounded-xl shadow-sm w-full sm:w-auto"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2 text-[#D4AF37]" /> Simpan &amp; Aktifkan
                    Target
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
