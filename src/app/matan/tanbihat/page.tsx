'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Layers,
  Lock,
  Play,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { useUser } from '@/db';
import { authFetch } from '@/db/client';
import { TANBIHAT_MEETINGS, TANBIHAT_UPCOMING_MEETINGS } from '@/lib/tanbihat/data';
import type { present } from '@/lib/tanbihat/progress';

type MeetingView = ReturnType<typeof present>;

export default function TanbihatBookPage() {
  const { user } = useUser();
  const [progressMap, setProgressMap] = useState<Record<number, MeetingView>>({});

  useEffect(() => {
    if (!user?.id) {
      setProgressMap({});
      return;
    }
    let active = true;
    Promise.all(
      TANBIHAT_MEETINGS.map(async (m) => {
        try {
          const res = await authFetch(`/api/tanbihat/${m.number}`, { cache: 'no-store' });
          if (!res.ok) return null;
          const data = (await res.json()) as MeetingView;
          return [m.number, data] as const;
        } catch {
          return null;
        }
      })
    ).then((entries) => {
      if (!active) return;
      const next: Record<number, MeetingView> = {};
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      setProgressMap(next);
    });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const completedMeetings = TANBIHAT_MEETINGS.filter(
    (m) => progressMap[m.number]?.phase === 'complete'
  ).length;

  return (
    <div className="flex flex-col gap-6 max-w-5xl mx-auto px-4 pt-4 pb-32">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-primary">
            <BookOpen className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Hi Matan • Ada’ Tilawah
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button asChild variant="outline" size="sm" className="h-8 px-2.5 rounded-xl text-xs font-bold bg-white">
              <Link href="/matan">
                <ChevronLeft className="w-4 h-4 mr-1" /> Kembali
              </Link>
            </Button>
            <h1 className="text-2xl sm:text-3xl font-bold font-headline tracking-tight text-slate-900">
              100 Ringkasan Manzhumah Tanbihat fil Ada’
            </h1>
          </div>
          <p className="text-muted-foreground text-xs sm:text-sm max-w-2xl leading-relaxed">
            Karya Syaikh Ibrahim Al-Akhdar • Daurah bersama Ustadz Miftahul Khair. Setiap pertemuan disusun menjadi satu modul mandiri: baca satu penggal materi singkat, jawab satu soal tanpa melihat materi, lalu simak pembahasannya.
          </p>
        </div>

        <Card className="border-slate-200/80 shadow-sm rounded-2xl bg-white shrink-0">
          <CardContent className="p-3.5 px-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Modul Aktif
              </p>
              <p className="text-base font-black text-slate-900">
                {completedMeetings} / {TANBIHAT_MEETINGS.length} Pertemuan Tuntas
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Penjelasan Metode Belajar-Soal-Belajar-Soal */}
      <Card className="border-primary/20 bg-gradient-to-br from-[#800000] to-[#5a0000] text-white rounded-2xl shadow-md overflow-hidden">
        <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/15 text-amber-200 text-[10px] font-black uppercase tracking-wider">
              <Sparkles className="w-3 h-3" /> Metode Belajar → Soal Bergantian
            </div>
            <h2 className="text-lg sm:text-xl font-black font-headline tracking-tight">
              Satu Pertemuan Satu Modul • Materi Ditutup Saat Menjawab Soal
            </h2>
            <p className="text-xs text-white/85 leading-relaxed">
              Setiap pertemuan dibagi menjadi 60 penggal materi dan 60 soal pemahaman secara bergantian. Begitu soal dibuka, teks materi disembunyikan sampai jawaban dikirim agar fokus melatih daya tangkap dan ingatan.
            </p>
          </div>
          <div className="shrink-0">
            <Button
              asChild
              className="bg-amber-400 hover:bg-amber-300 text-stone-950 font-black text-xs h-11 px-5 rounded-xl shadow-md"
            >
              <Link href="/matan/tanbihat/1">
                <Play className="w-4 h-4 mr-1.5 fill-current" />
                {progressMap[1]?.answered
                  ? progressMap[1]?.phase === 'complete'
                    ? 'Lihat Hasil Pertemuan 1'
                    : `Lanjutkan (${progressMap[1].answered}/${progressMap[1].total} Soal)`
                  : 'Mulai Pertemuan 1'}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Daftar Pertemuan */}
      <Card className="border-slate-200/80 rounded-2xl bg-white shadow-sm">
        <CardContent className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">
                Daftar Modul Pertemuan
              </h2>
            </div>
            <Badge variant="outline" className="text-[10px] font-bold border-primary/20 text-primary gap-1">
              <EyeOff className="w-3 h-3" /> Materi Terkunci Saat Fase Soal
            </Badge>
          </div>

          <div className="space-y-3">
            {TANBIHAT_MEETINGS.map((meeting) => {
              const p = progressMap[meeting.number];
              const isCompleted = p?.phase === 'complete';
              const hasStarted = Boolean(p && (p.answered > 0 || p.phase !== 'material'));

              return (
                <div
                  key={meeting.number}
                  className={cn(
                    'p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all',
                    isCompleted
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : 'border-slate-200 bg-white hover:border-primary/30'
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0 mt-0.5',
                        isCompleted ? 'bg-emerald-600 text-white' : 'bg-primary text-white'
                      )}
                    >
                      {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : meeting.number}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-black uppercase tracking-wider text-primary">
                          Pertemuan {meeting.number} • {meeting.segments.length} Materi &amp; {meeting.segments.length} Soal
                        </span>
                        {isCompleted && p.phase === 'complete' && (
                          <Badge className="bg-emerald-600 text-white text-[10px] px-2 py-0">
                            Tuntas • Skor {p.score}/{p.total}
                          </Badge>
                        )}
                        {!isCompleted && hasStarted && p && (
                          <Badge variant="outline" className="border-amber-300 bg-amber-50 text-amber-800 text-[10px] px-2 py-0">
                            Progres {p.answered}/{p.total} Soal
                          </Badge>
                        )}
                      </div>
                      <h3 className="text-base font-bold text-slate-900">{meeting.title}</h3>
                      <p className="text-xs text-muted-foreground leading-relaxed">{meeting.summary}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end shrink-0">
                    <Button
                      asChild
                      size="sm"
                      variant={isCompleted ? 'outline' : 'default'}
                      className={cn(
                        'rounded-xl text-xs font-bold h-9 px-4',
                        isCompleted
                          ? 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                          : 'bg-primary hover:bg-primary/90 text-white'
                      )}
                    >
                      <Link href={`/matan/tanbihat/${meeting.number}`}>
                        {isCompleted
                          ? 'Hasil & Murajaah'
                          : hasStarted
                            ? 'Lanjutkan Modul'
                            : 'Mulai Pertemuan 1'}
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })}

            {TANBIHAT_UPCOMING_MEETINGS.map((upcoming) => (
              <div
                key={upcoming.meeting_number}
                className="p-4 rounded-xl border border-slate-100 bg-slate-50/70 opacity-75 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-500 flex items-center justify-center font-black text-xs shrink-0 mt-0.5">
                    {upcoming.meeting_number}
                  </div>
                  <div className="space-y-0.5">
                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      Modul Berikutnya
                    </span>
                    <h3 className="text-sm font-bold text-slate-800">{upcoming.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{upcoming.summary}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 px-3 shrink-0 self-end sm:self-center">
                  <Lock className="w-3.5 h-3.5" /> Segera Hadir
                </span>
              </div>
            ))}
          </div>

          <p className="text-[11px] text-muted-foreground pt-2 border-t border-slate-100 leading-relaxed">
            Catatan ilmiah: Modul ini disusun dari ringkasan transkrip kajian Ustadz Miftahul Khair (bukan salinan utuh seluruh bait kitab). Soal tertulis menguji pemahaman konsep; ketepatan bunyi dan kadar bacaan tetap dilatih melalui talaqqi dan koreksi guru.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
