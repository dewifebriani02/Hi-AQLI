'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  BookmarkCheck,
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

const ARABIC_RUN_RE =
  /([\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*)/g;

function renderRichText(text: string): React.ReactNode {
  if (!text) return null;
  const parts = text.split(ARABIC_RUN_RE);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      return (
        <span
          key={idx}
          dir="rtl"
          className="font-arabic text-[1.3em] leading-[1.8] text-[#800000] font-normal px-1 inline-block align-baseline"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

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
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-[#800000]">
            <BookOpen className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-widest text-[#800000]">
              Hi Matan • Ilmu Adā’ Tilawah
            </span>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-8 px-3 rounded-xl text-xs font-bold bg-white border-slate-200 hover:border-[#800000]/30 hover:text-[#800000]"
            >
              <Link href="/matan">
                <ChevronLeft className="w-4 h-4 mr-1 text-[#800000]" /> Kembali
              </Link>
            </Button>
            <h1 className="text-2xl sm:text-3xl font-black font-headline tracking-tight text-slate-900">
              Kitab Tanbīhāt fil Adā’
            </h1>
          </div>
          <p className="text-muted-foreground text-xs sm:text-sm max-w-2xl leading-relaxed">
            Rujukan kaidah penyempurnaan pelafalan Al-Qur’an (Manhaj Syaikh Ibrahim Al-Akhdar &amp; Syaikh Abdullah bin Jarallah). Disusun dalam lembaran syarah ringkas berharakat lengkap dan evaluasi pemahaman bertahap.
          </p>
        </div>

        <Card className="border-[#D4AF37]/40 shadow-sm rounded-2xl bg-[#FCF9F1] shrink-0">
          <CardContent className="p-3.5 px-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#800000] text-[#F3D98B] flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-[#800000]/80">
                Capaian Kitab
              </p>
              <p className="text-base font-black text-slate-900">
                {completedMeetings} / {TANBIHAT_MEETINGS.length} Modul Tuntas
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ornamental Kitab Hero Banner */}
      <Card className="border-[#D4AF37]/40 bg-gradient-to-br from-[#800000] via-[#680000] to-[#4a0000] text-white rounded-3xl shadow-lg overflow-hidden relative">
        <div className="h-1.5 bg-gradient-to-r from-[#D4AF37] via-[#F7E3A1] to-[#D4AF37]" />
        <CardContent className="p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[#F7E3A1] text-[10px] font-black uppercase tracking-widest">
              <Sparkles className="w-3.5 h-3.5" /> Metode Lembar Syarah → Evaluasi Bergantian
            </div>

            <div className="space-y-2 pt-1">
              <p dir="rtl" className="font-arabic text-2xl sm:text-3xl text-[#F7E3A1] leading-[1.85] text-center sm:text-left">
                مَنْظُومَةُ تَنْبِيهَاتٍ فِي الْأَدَاءِ
              </p>
              <div className="h-px w-16 bg-[#D4AF37]/45 mx-auto sm:mx-0" />
              <h2 className="text-lg sm:text-2xl font-black font-headline tracking-tight leading-snug text-center sm:text-left">
                Seratus Kaidah Penyempurnaan Pelaksanaan Tilawah &amp; Timbangan Lafazh Al-Qur’an
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
              Setiap modul menyajikan lembaran kaidah kitab lengkap dengan lafazh Arab berharakat, perbandingan pengucapan fasih vs kekeliruan yang dihindari, serta intisari kaidah. Saat evaluasi dibuka, lembar materi ditutup otomatis untuk menguji ketajaman pemahaman secara jujur.
            </p>
          </div>

          <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col gap-2.5">
            <Button
              asChild
              className="bg-[#E5C158] hover:bg-[#edd074] text-stone-950 font-black text-xs sm:text-sm h-12 px-6 rounded-xl shadow-md"
            >
              <Link href="/matan/tanbihat/1">
                <Play className="w-4 h-4 mr-1.5 fill-current" />
                {progressMap[1]?.answered
                  ? progressMap[1]?.phase === 'complete'
                    ? 'Lihat Hasil Modul 1'
                    : `Lanjutkan Modul 1 (${progressMap[1].answered}/${progressMap[1].total})`
                  : 'Buka Modul 1 Sekarang'}
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Daftar Modul Kitab */}
      <Card className="border-slate-200/90 rounded-3xl bg-white shadow-sm overflow-hidden">
        <CardContent className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#800000]" />
              <h2 className="text-xs sm:text-sm font-black uppercase tracking-wider text-slate-900">
                Susunan Modul &amp; Bab Kitab
              </h2>
            </div>
            <Badge
              variant="outline"
              className="text-[10px] font-bold border-[#D4AF37]/50 bg-[#FCF9F1] text-[#800000] gap-1"
            >
              <EyeOff className="w-3 h-3" /> Lembar Materi Ditutup Saat Menjawab Soal
            </Badge>
          </div>

          <div className="space-y-4">
            {TANBIHAT_MEETINGS.map((meeting) => {
              const p = progressMap[meeting.number];
              const isCompleted = p?.phase === 'complete';
              const hasStarted = Boolean(p && (p.answered > 0 || p.phase !== 'material'));

              return (
                <div
                  key={meeting.number}
                  className={cn(
                    'p-5 rounded-2xl border transition-all space-y-4',
                    isCompleted
                      ? 'border-emerald-200 bg-emerald-50/35'
                      : 'border-[#D4AF37]/45 bg-gradient-to-br from-white via-[#FFFEFA] to-[#FAF5E8]/60 hover:border-[#800000]/40 shadow-2xs'
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div
                        className={cn(
                          'w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shrink-0 mt-0.5 shadow-2xs',
                          isCompleted ? 'bg-emerald-600 text-white' : 'bg-[#800000] text-[#F7E3A1]'
                        )}
                      >
                        {isCompleted ? <CheckCircle2 className="w-5 h-5" /> : meeting.number}
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#800000]">
                            Modul {meeting.number} • {meeting.segments.length} Lembar Syarah &amp;{' '}
                            {meeting.segments.length} Soal Evaluasi
                          </span>
                          {isCompleted && p?.phase === 'complete' && (
                            <Badge className="bg-emerald-600 text-white text-[10px] px-2.5 py-0">
                              Tuntas • Skor {p.score}/{p.total}
                            </Badge>
                          )}
                          {!isCompleted && hasStarted && p && (
                            <Badge
                              variant="outline"
                              className="border-amber-300 bg-amber-50 text-amber-900 text-[10px] px-2.5 py-0 font-bold"
                            >
                              Progres {p.answered}/{p.total} Bagian
                            </Badge>
                          )}
                        </div>

                        <div className="rounded-xl bg-[#FCF9F1] border border-[#D4AF37]/35 px-3.5 py-2.5 text-center space-y-1.5 mt-1">
                          <p dir="rtl" className="font-arabic text-xl sm:text-2xl text-[#800000] leading-[1.8] text-center">
                            {meeting.arabicTitle}
                          </p>
                          <div className="h-px w-12 mx-auto bg-[#D4AF37]/40" />
                          <div>
                            <h3 className="text-base sm:text-lg font-black text-slate-900 leading-snug">
                              {meeting.title}
                            </h3>
                            <p className="text-[11px] font-semibold text-amber-900/80 mt-0.5">
                              {meeting.author}
                            </p>
                          </div>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pt-0.5">
                          {renderRichText(meeting.summary)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-end shrink-0">
                      <Button
                        asChild
                        size="sm"
                        variant={isCompleted ? 'outline' : 'default'}
                        className={cn(
                          'rounded-xl text-xs font-black h-10 px-5',
                          isCompleted
                            ? 'border-emerald-300 text-emerald-800 hover:bg-emerald-50'
                            : 'bg-[#800000] hover:bg-[#660000] text-white shadow-sm'
                        )}
                      >
                        <Link href={`/matan/tanbihat/${meeting.number}`}>
                          {isCompleted
                            ? 'Hasil & Murāja‘ah'
                            : hasStarted
                              ? 'Lanjutkan Modul'
                              : 'Mulai Modul 1'}
                          <ChevronRight className="w-4 h-4 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  </div>

                  {/* Rincian 6 Bab dalam Modul */}
                  {meeting.chapters?.length > 0 && (
                    <div className="pt-3 border-t border-[#D4AF37]/25">
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#800000] mb-2 flex items-center gap-1.5">
                        <BookmarkCheck className="w-3.5 h-3.5 text-[#B8860B]" /> Cakupan Bab dalam Modul {meeting.number}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {meeting.chapters.map((chapter) => (
                          <div
                            key={chapter}
                            className="rounded-xl bg-white/90 border border-slate-200/80 px-3 py-2 text-xs font-semibold text-slate-700 leading-snug"
                          >
                            {renderRichText(chapter)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {TANBIHAT_UPCOMING_MEETINGS.map((upcoming) => (
              <div
                key={upcoming.meeting_number}
                className="p-4 rounded-2xl border border-slate-100 bg-slate-50/70 opacity-80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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
            Catatan ilmiah: Pemahaman kaidah tertulis mengenai timbangan kata (<em>wazan</em>), kejelasan huruf (<em>tahqīq</em>), dan <em>uslūb</em> ayat di dalam kitab ini sangat dianjurkan untuk dipadukan dengan praktik <em>talaqqī</em> dan <em>musyāfahah</em> di hadapan guru yang mutqin.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
