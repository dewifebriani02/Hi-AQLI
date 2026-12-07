'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Loader2,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { authFetch } from '@/db/client';
import type { present } from '@/lib/tanbihat/progress';

type View = ReturnType<typeof present>;

export function TanbihatLesson({
  meeting,
  meetingTitle,
}: {
  meeting: string;
  meetingTitle?: string;
}) {
  const [view, setView] = useState<View | null>(null);
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [login, setLogin] = useState(false);
  const busyRef = useRef(false);

  const load = useCallback(async () => {
    if (busyRef.current) return;
    setError('');
    try {
      const response = await authFetch(`/api/tanbihat/${meeting}`, { cache: 'no-store' });
      const data = await response.json();
      setLogin(response.status === 401);
      if (!response.ok) throw new Error(data.error || 'Gagal memuat progres.');
      setView((prev) => {
        if (!prev || prev.revision !== data.revision) {
          setSelected('');
        }
        return data;
      });
    } catch (e) {
      setView(null);
      setError(e instanceof Error ? e.message : 'Gagal memuat progres.');
    }
  }, [meeting]);

  useEffect(() => {
    void load();
    // Clear stale study material when another tab is used or a page is restored from bfcache.
    const onVisibilityChange = () => {
      if (document.hidden) {
        setView((prev) => (prev?.phase === 'material' ? null : prev));
      } else {
        void load();
      }
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        void load();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [load]);

  async function act(action: 'start' | 'answer' | 'next' | 'restart') {
    if (!view || busy) return;
    busyRef.current = true;
    setBusy(true);
    setError('');
    try {
      const response = await authFetch(`/api/tanbihat/${meeting}`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          answer: action === 'answer' ? selected : undefined,
          revision: view.revision,
        }),
      });
      const data = await response.json();
      setLogin(response.status === 401);
      if (!response.ok) {
        if (data.progress) {
          setView(data.progress);
          setSelected('');
        }
        throw new Error(data.error || 'Gagal menyimpan. Silakan coba lagi.');
      }
      setView(data);
      setSelected('');
      window.scrollTo({ top: 0, behavior: 'instant' });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan. Silakan coba lagi.');
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  const progressPercent = view ? Math.round((view.answered / Math.max(1, view.total)) * 100) : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 pt-4 pb-28 space-y-5">
      <div className="flex items-center justify-between gap-2">
        <Button asChild variant="outline" size="sm" className="h-8 px-2.5 rounded-xl text-xs font-bold bg-white">
          <Link href="/matan/tanbihat">
            <ChevronLeft className="w-4 h-4 mr-1" /> Daftar Pertemuan
          </Link>
        </Button>
        <Badge variant="outline" className="border-primary/20 text-primary bg-white text-[10px] font-bold uppercase tracking-wider">
          Pertemuan {meeting} • 60 Materi &amp; Soal
        </Badge>
      </div>

      <header className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-primary">
          <BookOpen className="w-4 h-4" />
          <p className="text-xs font-bold tracking-widest text-primary uppercase">
            Tanbihat fil Ada’ • Pertemuan {meeting}
          </p>
        </div>
        <h1 className="text-xl sm:text-2xl font-bold font-headline tracking-tight text-slate-900">
          {meetingTitle || 'Belajar Sedikit, Uji Pemahaman'}
        </h1>
      </header>

      {error && (
        <Card role="alert" className="border-amber-200 bg-amber-50/70 rounded-2xl shadow-sm">
          <CardContent className="p-5 space-y-3">
            <p className="text-sm font-semibold text-slate-800">{error}</p>
            {login ? (
              <Button asChild className="bg-primary hover:bg-primary/90 text-white rounded-xl font-bold text-xs h-10 px-4">
                <Link href={`/login?redirectTo=${encodeURIComponent(`/matan/tanbihat/${meeting}`)}`}>
                  Masuk Akun untuk Mulai Belajar
                </Link>
              </Button>
            ) : (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => void load()}
                className="rounded-xl text-xs font-bold h-9 bg-white"
              >
                Muat Ulang Progres
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {!view && !error && (
        <Card className="rounded-2xl border-slate-200/80 bg-white shadow-sm">
          <CardContent className="py-16 flex flex-col items-center justify-center gap-3 text-muted-foreground" role="status">
            <Loader2 className="w-7 h-7 animate-spin text-primary" />
            <p className="text-xs font-semibold">Memuat progres belajar…</p>
          </CardContent>
        </Card>
      )}

      {view && (
        <>
          {/* Progress Bar */}
          <Card className="rounded-2xl border-slate-200/80 bg-white shadow-sm">
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700">
                  Progres Pertemuan {meeting}: <strong className="text-primary">{view.answered}</strong> / {view.total} soal dijawab
                </span>
                <span className="text-primary">{progressPercent}%</span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <progress
                className="sr-only"
                aria-label="Progres soal"
                value={view.answered}
                max={view.total}
              />
            </CardContent>
          </Card>

          {/* Main Step Card */}
          <Card
            className="rounded-2xl border-slate-200/80 bg-white shadow-sm overflow-hidden"
            aria-live="polite"
            aria-busy={busy}
          >
            <CardContent className="p-5 sm:p-7 space-y-5">
              {view.phase === 'material' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge className="bg-primary/10 text-primary hover:bg-primary/15 text-[11px] font-bold rounded-lg px-2.5 py-0.5">
                      Materi {view.index + 1} dari {view.total}
                    </Badge>
                    <span className="text-[11px] font-semibold text-muted-foreground">
                      {view.section} • Rujukan {view.sourceTime}
                    </span>
                  </div>

                  <div className="space-y-3">
                    <h2 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                      {view.title}
                    </h2>
                    <div
                      className="text-base text-slate-700 leading-relaxed bg-slate-50/80 border border-slate-100 rounded-xl p-4 sm:p-5"
                      dangerouslySetInnerHTML={{ __html: view.material }}
                    />
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl bg-amber-50/80 border border-amber-200/70 p-3.5 text-xs text-amber-900">
                    <EyeOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong>Perhatian:</strong> Begitu tombol di bawah ditekan, penggal materi ini akan <strong>ditutup</strong> dan tidak dapat dilihat kembali selama menjawab soal.
                    </p>
                  </div>

                  <Button
                    disabled={busy}
                    onClick={() => void act('start')}
                    className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white font-bold rounded-xl h-11 px-5 text-sm"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Membuka Soal…
                      </>
                    ) : (
                      <>
                        Saya Sudah Membaca • Buka Soal <ChevronRight className="w-4 h-4 ml-1.5" />
                      </>
                    )}
                  </Button>
                </>
              )}

              {view.phase === 'quiz' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge className="bg-primary text-white text-[11px] font-bold rounded-lg px-2.5 py-0.5">
                      Soal {view.index + 1} dari {view.total}
                    </Badge>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                      <Lock className="w-3.5 h-3.5 text-primary" /> Materi Ditutup
                    </span>
                  </div>

                  <fieldset disabled={busy} className="space-y-3">
                    <legend className="text-lg sm:text-xl font-bold text-slate-900 leading-snug mb-3">
                      {view.question}
                    </legend>
                    <div className="space-y-2.5">
                      {view.options.map((option, i) => {
                        const isSelected = selected === option;
                        return (
                          <label
                            key={option}
                            className={cn(
                              'flex items-start gap-3 border rounded-xl p-3.5 sm:p-4 cursor-pointer transition-all text-sm sm:text-base',
                              isSelected
                                ? 'border-primary bg-primary/5 ring-1 ring-primary/20 font-medium text-slate-900'
                                : 'border-slate-200 hover:border-primary/40 bg-white text-slate-700'
                            )}
                          >
                            <input
                              className="mt-1 accent-[#800000] shrink-0"
                              type="radio"
                              name="answer"
                              value={option}
                              checked={isSelected}
                              onChange={() => setSelected(option)}
                            />
                            <span className="leading-relaxed">
                              <strong className="text-primary mr-1.5">{String.fromCharCode(65 + i)}.</strong>
                              {option}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <Button
                    disabled={busy || !selected}
                    onClick={() => void act('answer')}
                    className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white font-bold rounded-xl h-11 px-6 text-sm"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan Jawaban…
                      </>
                    ) : (
                      'Kirim Jawaban'
                    )}
                  </Button>
                </>
              )}

              {view.phase === 'feedback' && (
                <>
                  <div
                    className={cn(
                      'flex items-center gap-2.5 rounded-xl p-3.5 border',
                      view.correct
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                    )}
                  >
                    {view.correct ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-5 h-5 text-amber-600 shrink-0" />
                    )}
                    <div>
                      <p className="text-sm font-black">
                        {view.correct ? 'Masyaallah, Jawaban Tepat!' : 'Belum Tepat — Mari Pahami Kembali'}
                      </p>
                      <p className="text-xs opacity-85">
                        Pembahasan Soal {view.index + 1} dari {view.total} • {view.title}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 text-sm sm:text-base">
                    {!view.correct && view.selectedAnswer && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs sm:text-sm text-slate-600">
                        <span className="font-bold text-slate-800">Jawaban yang dipilih:</span> {view.selectedAnswer}
                      </div>
                    )}
                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3.5 text-xs sm:text-sm text-emerald-950">
                      <span className="font-bold">Jawaban yang tepat:</span> {view.answer}
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                        Ringkasan Pembahasan
                      </p>
                      <p className="text-slate-700 leading-relaxed">{view.explanation}</p>
                    </div>
                  </div>

                  <Button
                    disabled={busy}
                    onClick={() => void act('next')}
                    className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-white font-bold rounded-xl h-11 px-5 text-sm"
                  >
                    {busy ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Memuat…
                      </>
                    ) : view.index + 1 === view.total ? (
                      <>
                        Lihat Hasil Pertemuan <Trophy className="w-4 h-4 ml-1.5" />
                      </>
                    ) : (
                      <>
                        Lanjut ke Materi {view.index + 2} <ChevronRight className="w-4 h-4 ml-1.5" />
                      </>
                    )}
                  </Button>
                </>
              )}

              {view.phase === 'complete' && (
                <>
                  <div className="flex flex-col items-center text-center gap-3 py-4">
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">
                      <Trophy className="w-7 h-7" />
                    </div>
                    <Badge className="bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider px-3 py-0.5">
                      <Sparkles className="w-3 h-3 mr-1" /> Modul Pertemuan {meeting} Tuntas
                    </Badge>
                    <h2 className="text-2xl font-black text-slate-900">
                      Alhamdulillah, Pertemuan {meeting} Selesai!
                    </h2>
                    <p className="text-lg font-bold text-primary">
                      Skor: {view.score} dari {view.total} soal benar ({Math.round((view.score / Math.max(1, view.total)) * 100)}%)
                    </p>
                    <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
                      Seluruh 60 penggal materi dan 60 soal pemahaman pada pertemuan ini telah dipelajari. Teruskan murajaah serta latihan pelafalan (talaqqi) bersama guru.
                    </p>
                  </div>

                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <Button asChild className="bg-primary hover:bg-primary/90 text-white rounded-xl font-bold text-xs h-10 px-5">
                      <Link href="/matan/tanbihat">Kembali ke Daftar Pertemuan</Link>
                    </Button>
                  </div>

                  <details className="border border-slate-200 rounded-xl p-4 bg-slate-50/60 text-sm">
                    <summary className="cursor-pointer font-bold text-slate-700 flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 text-primary" /> Ulangi Pertemuan {meeting} dari Awal
                    </summary>
                    <div className="pt-3 space-y-3 text-xs text-muted-foreground">
                      <p>
                        Mengulangi modul akan mereset progres ke Materi 1 dari {view.total} agar dapat berlatih kembali dari awal.
                      </p>
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => void act('restart')}
                        className="rounded-xl font-bold text-xs h-9 bg-white"
                      >
                        Mulai Ulang 60 Materi &amp; Soal
                      </Button>
                    </div>
                  </details>
                </>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
