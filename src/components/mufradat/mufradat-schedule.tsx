'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Flame,
  Loader2,
  MessageCircle,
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
  const [isSaving, setIsSaving] = useState(false);
  const [expandedWeek, setExpandedWeek] = useState<number | null>(1);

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

  const handleJuzChange = (val: string) => {
    const j = Number(val) || 30;
    const r = getJuzPageRange(j);
    setSelectedJuz(j);
    setStartFromPage(r.startPage);
    setEndAtPage(r.endPage);
  };

  const handleStartPageChange = (val: string) => {
    const p = Number(val) || juzRange.startPage;
    setStartFromPage(p);
    if (endAtPage < p) setEndAtPage(p);
  };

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
        }),
      });
      const json = await res.json();
      if (!res.ok || json.error) {
        throw new Error(json?.error?.message || 'Gagal menyimpan target Hi Mufradat.');
      }
      const waNote = json?.data?.whatsappSent
        ? ' • Notifikasi konfirmasi jadwal telah dikirim ke WhatsApp Ukhti.'
        : '';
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
    <div className="space-y-6">
      {/* ACTIVE TARGET HEADER */}
      {!showForm && target && (
        <>
          <Card className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <CardContent className="p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-primary/10 text-primary border border-primary/20 font-black text-[10px] uppercase tracking-widest">
                      Target Aktif • Juz {target.juz} (Hal. {target.startPage}–{target.endPage})
                    </Badge>
                    <Badge
                      className={cn(
                        'font-black text-[10px] uppercase tracking-widest border',
                        target.status === 'ahead' &&
                          'bg-emerald-50 text-emerald-700 border-emerald-200',
                        target.status === 'on_track' &&
                          'bg-amber-50 text-amber-800 border-amber-200',
                        target.status === 'behind' && 'bg-rose-50 text-rose-700 border-rose-200'
                      )}
                    >
                      {target.status === 'ahead'
                        ? `Lebih Cepat (+${target.deltaPages} Hal)`
                        : target.status === 'behind'
                        ? `Tertinggal (${Math.abs(target.deltaPages)} Hal)`
                        : 'Sesuai Jadwal'}
                    </Badge>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                    Juz {target.juz} • {target.paceTitle}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    Periode: {formatDateID(target.startDate)} —{' '}
                    {formatDateID(target.estimatedEndDate)} • {target.activeDaysPerWeek} hari
                    aktif/pekan • Pengingat WA Otomatis Aktif
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowChangeConfirmDialog(true)}
                  className="rounded-xl border-slate-200 text-slate-700 hover:bg-slate-50 font-black text-xs self-start md:self-center"
                >
                  Ubah Target
                </Button>
              </div>

              {/* 4 SUMMARY METRICS */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-black uppercase tracking-widest">
                    <Flame className="w-3.5 h-3.5 text-amber-500" /> Target Pekanan
                  </div>
                  <p className="text-base font-black text-slate-900">
                    {target.pagesPerWeek} Halaman / Pekan
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    {target.todayPages?.length > 0
                      ? `Hari ini: Hal. ${target.todayPages.join(', ')}`
                      : `Fokus: Hal. ${target.unlockedPage}`}
                  </p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-black uppercase tracking-widest">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600" /> Progres Target
                  </div>
                  <p className="text-base font-black text-slate-900">{target.progressPercent}%</p>
                  <Progress value={target.progressPercent} className="h-1.5 bg-slate-200" />
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-black uppercase tracking-widest">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Lulus Kuis Halaman
                  </div>
                  <p className="text-base font-black text-slate-900">
                    {target.passedCount} / {target.totalPages} Hal
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium">Skor kuis halaman ≥ 80%</p>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-black uppercase tracking-widest">
                    <Clock className="w-3.5 h-3.5 text-amber-600" /> Posisi Jadwal
                  </div>
                  <p className="text-base font-black text-slate-900">
                    Target s.d. Hari Ini: {target.expectedCompletedCount} Hal
                  </p>
                  <p className="text-[11px] text-slate-500 font-medium">
                    Tercapai: {target.passedCount} Halaman
                  </p>
                </div>
              </div>

              {/* DIRECT CTA + MONITORING GROUP */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="p-4 rounded-2xl bg-primary/5 border border-primary/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary">
                      Target Halaman Saat Ini
                    </p>
                    <p className="text-sm font-black text-slate-900">
                      Lanjutkan Halaman {target.unlockedPage} (Juz {target.juz})
                    </p>
                    <p className="text-[11px] text-slate-600 font-medium">
                      Hafalkan kosakata per ayat lalu selesaikan Ujian Halaman {target.unlockedPage}.
                    </p>
                  </div>
                  <Button
                    onClick={() => {
                      if (onStartStudy) {
                        onStartStudy(target.juz, target.unlockedPage);
                      } else {
                        router.push(`/mufradat/page/${target.unlockedPage}`);
                      }
                    }}
                    className="rounded-xl bg-primary hover:bg-primary/90 text-white font-black text-xs h-10 px-4 shrink-0"
                  >
                    Buka Halaman {target.unlockedPage} <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </Button>
                </div>

                {assignedGroup && (
                  <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <p className="text-[10px] font-black uppercase tracking-widest text-emerald-800 flex items-center gap-1">
                        <Users className="w-3 h-3" /> Grup Monitoring Hi Mufradat
                      </p>
                      <p className="text-sm font-black text-slate-900">{assignedGroup.name}</p>
                      <p className="text-[11px] text-slate-600 font-medium">
                        Grup pengingat target & leaderboard pekanan bersama thalibah lainnya.
                      </p>
                    </div>
                    {assignedGroup.whatsapp_link && (
                      <a
                        href={assignedGroup.whatsapp_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs h-10 px-4 shrink-0 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Grup WA
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* WEEKLY SCHEDULE BREAKDOWN */}
          <Card className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <CardContent className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" /> Rincian Jadwal Pekanan (Juz{' '}
                    {target.juz})
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Klik halaman untuk langsung membuka mushaf & kuis kosakata halaman tersebut.
                  </p>
                </div>
                <Badge
                  variant="outline"
                  className="text-[10px] font-black uppercase tracking-widest border-slate-200 text-slate-600 self-start sm:self-center"
                >
                  {weeksMap.length} Pekan • {target.totalPages} Halaman
                </Badge>
              </div>

              <div className="space-y-3">
                {weeksMap.map((week) => {
                  const isExpanded = expandedWeek === week.weekNumber;
                  const allDone =
                    week.totalCount > 0 && week.completedCount === week.totalCount;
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
                          : 'border-slate-200 bg-white'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedWeek(isExpanded ? null : week.weekNumber)
                        }
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              'w-9 h-9 rounded-xl flex items-center justify-center font-black text-xs shrink-0',
                              allDone
                                ? 'bg-emerald-600 text-white'
                                : isCurrentWeek
                                ? 'bg-primary text-white'
                                : 'bg-slate-100 text-slate-700'
                            )}
                          >
                            P{week.weekNumber}
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-black text-slate-900">
                                Pekan {week.weekNumber}
                              </span>
                              <span className="text-xs font-bold text-slate-600">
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
                            <p className="text-[11px] text-slate-500 font-medium truncate">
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
                                : 'bg-slate-50 text-slate-700 border-slate-200'
                            )}
                          >
                            {week.completedCount}/{week.totalCount} Lulus
                          </Badge>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4 text-slate-400" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-slate-400" />
                          )}
                        </div>
                      </button>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-1 border-t border-slate-100 space-y-2">
                          {week.days.map((day) => {
                            const isToday = day.date === todayKey;
                            return (
                              <div
                                key={day.date}
                                className={cn(
                                  'p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5',
                                  isToday
                                    ? 'bg-amber-50/70 border-amber-300'
                                    : 'bg-slate-50/70 border-slate-200/70'
                                )}
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-black text-slate-700">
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
                                              : 'bg-white text-slate-800 border-slate-200'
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
                                      onClick={() =>
                                        router.push(`/mufradat/page/${item.pageNumber}`)
                                      }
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
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* CONFIRMATION DIALOG FOR CHANGING TARGET */}
      <Dialog open={showChangeConfirmDialog} onOpenChange={setShowChangeConfirmDialog}>
        <DialogContent className="rounded-3xl max-w-md border border-slate-200 bg-white p-6">
          <DialogHeader className="space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <DialogTitle className="text-lg font-black text-slate-900">
              Istiqomah Lebih Utama
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600 leading-relaxed font-medium">
              Ukhti saat ini sedang menjalani target{' '}
              <span className="font-bold text-slate-900">
                Juz {target?.juz} (Hal. {target?.startPage}–{target?.endPage})
              </span>{' '}
              dengan progres{' '}
              <span className="font-bold text-emerald-700">
                {target?.passedCount || 0} dari {target?.totalPages || 0} halaman lulus
              </span>
              . Progres kuis halaman yang sudah lulus tetap tersimpan. Yakin ingin menyesuaikan
              target?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex flex-col-reverse sm:flex-row gap-2 pt-3">
            <Button
              variant="outline"
              onClick={() => setShowChangeConfirmDialog(false)}
              className="rounded-xl font-black text-xs"
            >
              Tetap Istiqomah
            </Button>
            <Button
              onClick={() => {
                setShowChangeConfirmDialog(false);
                setShowForm(true);
              }}
              className="rounded-xl bg-primary hover:bg-primary/90 text-white font-black text-xs"
            >
              Ya, Sesuaikan Target
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* FORM GENERATOR TARGET & JADWAL */}
      {showForm && (
        <Card className="rounded-3xl border border-slate-200 bg-white shadow-sm">
          <CardContent className="p-6 space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <Badge className="bg-primary/10 text-primary border border-primary/20 font-black text-[10px] uppercase tracking-widest">
                  <Sparkles className="w-3 h-3 mr-1" /> Perencanaan Target Hi Mufradat
                </Badge>
                <h3 className="text-lg font-black text-slate-900">
                  {hasExistingSchedule
                    ? 'Sesuaikan Target & Jadwal Hi Mufradat'
                    : 'Atur Target & Jadwal Hafalan Kosakata (Hi Mufradat)'}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Pilih Juz, rentang halaman, dan target halaman per pekan sesuai kelapangan waktu
                  Ukhti. Konfirmasi jadwal akan dikirim otomatis ke WhatsApp Ukhti.
                </p>
              </div>
              {hasExistingSchedule && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowForm(false)}
                  className="text-xs font-bold text-slate-500"
                >
                  Batal
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {/* 1. PILIH JUZ */}
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest text-slate-600">
                  1. Pilih Juz
                </Label>
                <Select value={String(selectedJuz)} onValueChange={handleJuzChange}>
                  <SelectTrigger className="rounded-xl h-11 font-bold border-slate-200">
                    <SelectValue placeholder="Pilih Juz" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {Array.from({ length: 30 }, (_, i) => i + 1).map((j) => {
                      const r = getJuzPageRange(j);
                      return (
                        <SelectItem key={j} value={String(j)} className="font-bold">
                          Juz {j} (Hal. {r.startPage}–{r.endPage})
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              {/* 2. MULAI DARI HALAMAN */}
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest text-slate-600">
                  2. Mulai Halaman
                </Label>
                <Select value={String(startFromPage)} onValueChange={handleStartPageChange}>
                  <SelectTrigger className="rounded-xl h-11 font-bold border-slate-200">
                    <SelectValue placeholder="Mulai halaman" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {Array.from(
                      { length: juzRange.endPage - juzRange.startPage + 1 },
                      (_, idx) => juzRange.startPage + idx
                    ).map((p) => (
                      <SelectItem key={p} value={String(p)} className="font-bold">
                        Halaman {p} {p === juzRange.startPage ? '(Awal Juz)' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 3. SAMPAI HALAMAN */}
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest text-slate-600">
                  3. Sampai Halaman
                </Label>
                <Select
                  value={String(endAtPage)}
                  onValueChange={(v) => setEndAtPage(Number(v) || juzRange.endPage)}
                >
                  <SelectTrigger className="rounded-xl h-11 font-bold border-slate-200">
                    <SelectValue placeholder="Sampai halaman" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    {Array.from(
                      { length: juzRange.endPage - startFromPage + 1 },
                      (_, idx) => startFromPage + idx
                    ).map((p) => (
                      <SelectItem key={p} value={String(p)} className="font-bold">
                        Halaman {p} {p === juzRange.endPage ? '(Akhir Juz)' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* 4. TANGGAL MULAI */}
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest text-slate-600">
                  4. Tanggal Mulai
                </Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-xl h-11 font-bold border-slate-200"
                />
              </div>

              {/* 5. HARI AKTIF PER PEKAN */}
              <div className="space-y-2">
                <Label className="text-xs font-black uppercase tracking-widest text-slate-600">
                  5. Hari Aktif / Pekan
                </Label>
                <Select
                  value={String(activeDaysPerWeek)}
                  onValueChange={(v) => setActiveDaysPerWeek(Number(v))}
                >
                  <SelectTrigger className="rounded-xl h-11 font-bold border-slate-200">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[3, 4, 5, 6, 7].map((d) => (
                      <SelectItem key={d} value={String(d)} className="font-bold">
                        {d} Hari / Pekan {d === 5 ? '(Rekomendasi)' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* 6. PILIHAN TARGET PEKANAN */}
            <div className="space-y-2.5">
              <Label className="text-xs font-black uppercase tracking-widest text-slate-600">
                6. Pilih Ritme & Target Halaman Pekanan
              </Label>
              <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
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
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPagesPerWeek(opt.pagesPerWeek)}
                      className={cn(
                        'p-4 rounded-2xl border text-left transition-all flex flex-col justify-between gap-2.5',
                        isSelected
                          ? 'border-primary bg-primary/5 ring-2 ring-primary/15'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      )}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-black text-slate-900">{opt.title}</span>
                          <Badge
                            variant="outline"
                            className={cn(
                              'text-[9px] font-black uppercase px-1.5 py-0',
                              isSelected
                                ? 'bg-primary text-white border-primary'
                                : 'bg-slate-50 text-slate-600 border-slate-200'
                            )}
                          >
                            {opt.badge}
                          </Badge>
                        </div>
                        <p className="text-[11px] font-bold text-primary">{opt.subtitle}</p>
                        <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
                          {opt.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-200/70 space-y-1 text-[10px] font-bold text-slate-600">
                        <div>
                          Durasi:{' '}
                          <span className="font-black text-slate-900">
                            {optPreview.totalWeeks} Pekan ({optPreview.totalActiveDays} Hari Aktif)
                          </span>
                        </div>
                        <div>
                          Est. Selesai:{' '}
                          <span className="font-black text-emerald-700">
                            {formatDateID(optPreview.estimatedEndDate)}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* RINGKASAN AKAD & SIMPAN */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-primary" /> Ringkasan Target Hi Mufradat: Juz{' '}
                  {selectedJuz} (Hal. {startFromPage}–{endAtPage} • {previewSchedule.totalPages}{' '}
                  Halaman)
                </p>
                <p className="text-[11px] text-slate-600 font-medium">
                  Target{' '}
                  <span className="font-black text-slate-900">{selectedPaceMeta.title}</span> dalam{' '}
                  <span className="font-black text-slate-900">
                    {activeDaysPerWeek} hari aktif/pekan
                  </span>
                  . Estimasi tuntas pada{' '}
                  <span className="font-black text-emerald-700">
                    {formatDateID(previewSchedule.estimatedEndDate)}
                  </span>{' '}
                  ({previewSchedule.totalWeeks} pekan). Notifikasi jadwal dikirim otomatis via WhatsApp.
                </p>
              </div>
              <Button
                onClick={handleSaveSchedule}
                disabled={isSaving}
                className="rounded-xl bg-primary hover:bg-primary/90 text-white font-black text-xs h-11 px-6 shrink-0 shadow-sm"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" /> Simpan & Aktifkan Target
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
