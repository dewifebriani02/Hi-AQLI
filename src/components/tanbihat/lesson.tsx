'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Loader2,
  Lock,
  Minus,
  Plus,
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
import { useFontSize } from '@/contexts/font-size-context';
import type { present } from '@/lib/tanbihat/progress';

type View = ReturnType<typeof present>;

// Matches contiguous Arabic script words (including harakat/punctuation between Arabic words)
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
          className="font-arabic text-[1.35em] leading-[1.85] text-[#800000] font-normal px-1 inline-block align-baseline"
        >
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const CHAPTER_PILLS = [
  { num: 1, short: 'Husnul Adā’' },
  { num: 2, short: 'Tadabbur & Uslūb' },
  { num: 3, short: 'Tahqīq & Nabr' },
  { num: 4, short: 'Ikhtilās & Tanwin' },
  { num: 5, short: 'Batas Kata & Sukun' },
  { num: 6, short: 'Tasydid & الَّذِينَ' },
];

export function TanbihatLesson({
  meeting,
  meetingTitle,
  arabicTitle,
}: {
  meeting: string;
  meetingTitle?: string;
  arabicTitle?: string;
}) {
  const { fontSize, increaseFontSize, decreaseFontSize } = useFontSize();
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
  const activeBab = view ? Math.min(6, Math.floor(view.index / 10) + 1) : 1;
  const arabicDisplaySize = Math.max(24, Math.min(44, fontSize + 4));

  return (
    <div className="max-w-3xl mx-auto px-3.5 sm:px-4 pt-3 pb-28 space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-8 px-3 rounded-xl text-xs font-bold bg-white border-slate-200 hover:border-[#800000]/30 hover:text-[#800000]"
        >
          <Link href="/matan/tanbihat">
            <ChevronLeft className="w-4 h-4 mr-1 text-[#800000]" /> Daftar Modul Kitab
          </Link>
        </Button>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-xl px-2 py-0.5 shadow-2xs"
            title="Ukuran Huruf Arab"
          >
            <button
              type="button"
              onClick={decreaseFontSize}
              aria-label="Perkecil huruf Arab"
              className="w-6 h-6 rounded-lg flex items-center justify-center text-[#800000] hover:bg-slate-100 transition-colors"
            >
              <Minus className="w-3 h-3" />
            </button>
            <span className="font-arabic text-sm text-[#800000] px-1 select-none">ع</span>
            <button
              type="button"
              onClick={increaseFontSize}
              aria-label="Perbesar huruf Arab"
              className="w-6 h-6 rounded-lg flex items-center justify-center text-[#800000] hover:bg-slate-100 transition-colors"
            >
              <Plus className="w-3 h-3" />
            </button>
          </div>

          <Badge
            variant="outline"
            className="border-[#D4AF37]/50 bg-[#FDFBF5] text-[#800000] text-[10px] font-black uppercase tracking-wider px-2.5 py-1"
          >
            Modul {meeting} • 60 Bagian
          </Badge>
        </div>
      </div>

      {/* Book Title Banner — Judul Arab di Atas, Judul Indonesia di Bawah */}
      <div className="rounded-2xl bg-gradient-to-br from-[#800000] via-[#6b0000] to-[#4d0000] text-white p-4 sm:p-6 shadow-md relative overflow-hidden text-center">
        <div className="absolute -right-6 -bottom-8 opacity-[0.07] pointer-events-none">
          <BookOpen className="w-40 h-40 rotate-12" />
        </div>
        <div className="relative z-10 flex flex-col items-center gap-2 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#F3D98B]">
            <Sparkles className="w-3 h-3" /> Kitab Tanbīhāt fil Adā’ • Modul {meeting}
          </div>
          {arabicTitle && (
            <p
              dir="rtl"
              className="font-arabic text-2xl sm:text-3xl text-[#F7E3A1] leading-relaxed w-full text-center"
            >
              {arabicTitle}
            </p>
          )}
          <div className="h-px w-16 bg-[#D4AF37]/45" />
          <h1 className="text-base sm:text-xl font-black font-headline tracking-tight leading-snug">
            {meetingTitle || 'Kaidah Penyempurnaan Pelaksanaan Tilawah'}
          </h1>
        </div>
      </div>

      {error && (
        <Card role="alert" className="border-amber-200 bg-amber-50/80 rounded-2xl shadow-sm">
          <CardContent className="p-5 space-y-3">
            <p className="text-sm font-semibold text-slate-800">{error}</p>
            {login ? (
              <Button
                asChild
                className="bg-[#800000] hover:bg-[#660000] text-white rounded-xl font-bold text-xs h-10 px-4"
              >
                <Link href={`/login?redirectTo=${encodeURIComponent(`/matan/tanbihat/${meeting}`)}`}>
                  Masuk Akun untuk Membuka Kitab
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
        <Card className="rounded-3xl border-slate-200/80 bg-white shadow-sm">
          <CardContent
            className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground"
            role="status"
          >
            <Loader2 className="w-8 h-8 animate-spin text-[#800000]" />
            <p className="text-xs font-black uppercase tracking-widest text-slate-400">
              Membuka Lembaran Kitab…
            </p>
          </CardContent>
        </Card>
      )}

      {view && (
        <>
          {/* Progress & 6-Bab Strip */}
          <Card className="rounded-2xl border-slate-200/80 bg-white shadow-sm">
            <CardContent className="p-3.5 sm:p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-slate-700">
                  Capaian Modul: <strong className="text-[#800000]">{view.answered}</strong> / {view.total} bagian tuntas
                </span>
                <span className="text-[#800000] font-black">{progressPercent}%</span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#800000] to-[#B8860B] transition-all duration-300 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <progress
                className="sr-only"
                aria-label="Progres soal"
                value={view.answered}
                max={view.total}
              />

              {/* 6 Bab Indicator */}
              {view.phase !== 'complete' && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                  {CHAPTER_PILLS.map((bab) => {
                    const babDone = view.answered >= bab.num * 10;
                    const isCurrent = activeBab === bab.num;
                    return (
                      <div
                        key={bab.num}
                        className={cn(
                          'px-2.5 py-1 rounded-lg text-[10px] font-bold shrink-0 flex items-center gap-1 border transition-colors',
                          isCurrent
                            ? 'bg-[#800000] text-white border-[#800000] shadow-2xs'
                            : babDone
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-slate-50 text-slate-500 border-slate-200/70'
                        )}
                      >
                        {babDone && (
                          <CheckCircle2
                            className={cn(
                              'w-3 h-3 shrink-0',
                              isCurrent ? 'text-[#F3D98B]' : 'text-emerald-600'
                            )}
                          />
                        )}
                        <span>
                          Bab {bab.num}: {renderRichText(bab.short)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Main Book / Quiz Card */}
          <Card
            className="rounded-[1.75rem] sm:rounded-[2rem] border border-slate-200/90 bg-white shadow-xl overflow-hidden"
            aria-live="polite"
            aria-busy={busy}
          >
            {/* Ornamental Top Ribbon */}
            <div className="h-1.5 bg-gradient-to-r from-[#800000] via-[#D4AF37] to-[#800000]" />

            <CardContent className="p-5 sm:p-8 space-y-6">
              {/* ================= FASE MATERI (LEMBARAN KITAB) ================= */}
              {view.phase === 'material' && (
                <>
                  {/* Chapter & Page Header */}
                  <div className="space-y-2.5 border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#800000] bg-[#800000]/8 px-3 py-1 rounded-full">
                        <BookOpen className="w-3.5 h-3.5" /> Lembar Materi {view.index + 1} / {view.total}
                      </span>
                      <span className="text-[11px] font-bold text-amber-900 bg-[#FDFBF5] border border-[#D4AF37]/40 px-2.5 py-0.5 rounded-full">
                        {renderRichText(view.section)}
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug pt-1">
                      {renderRichText(view.title)}
                    </h2>
                  </div>

                  {/* Ornamental Arabic Showcase Box */}
                  {view.arabicHighlight && (
                    <div className="relative rounded-2xl bg-gradient-to-b from-[#FCF9F1] via-[#FAF4E4] to-[#FCF9F1] border border-[#D4AF37]/45 px-4 py-6 sm:px-8 sm:py-7 text-center shadow-inner overflow-hidden">
                      <div className="flex items-center justify-center gap-3 mb-3">
                        <div className="h-[1px] w-10 sm:w-14 bg-[#D4AF37]/60" />
                        <Sparkles className="w-4 h-4 text-[#B8860B]" />
                        <div className="h-[1px] w-10 sm:w-14 bg-[#D4AF37]/60" />
                      </div>

                      <p
                        dir="rtl"
                        style={{ fontSize: `${arabicDisplaySize}px`, lineHeight: 2.05 }}
                        className="font-arabic text-slate-900 font-normal px-1 sm:px-3 select-text"
                      >
                        {view.arabicHighlight}
                      </p>

                      {view.arabicCaption && (
                        <p className="mt-3 pt-3 border-t border-[#D4AF37]/25 text-xs sm:text-sm text-slate-600 italic leading-relaxed max-w-xl mx-auto">
                          {renderRichText(view.arabicCaption)}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Book Syarah Prose */}
                  <div
                    className={cn(
                      'text-[15px] sm:text-base text-slate-700 leading-[1.9]',
                      '[&_p]:mb-3.5 [&_p:last-child]:mb-0',
                      '[&_ul]:my-3 [&_ol]:my-3 [&_li]:leading-[1.85]',
                      '[&_strong]:text-slate-900 [&_strong]:font-bold'
                    )}
                    dangerouslySetInnerHTML={{ __html: view.material }}
                  />

                  {/* Intisari Kaidah Callout */}
                  {view.keyTakeaway && (
                    <div className="rounded-2xl bg-gradient-to-r from-[#800000]/[0.04] via-[#FAF6EC] to-[#D4AF37]/[0.10] border border-[#D4AF37]/40 border-l-4 border-l-[#800000] p-4 sm:p-5 space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-[#800000]">
                        <BookmarkCheck className="w-3.5 h-3.5 text-[#B8860B]" /> Intisari Kaidah
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-800 leading-relaxed">
                        {renderRichText(view.keyTakeaway)}
                      </p>
                    </div>
                  )}

                  {/* Footer Notice & CTA */}
                  <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <EyeOff className="w-4 h-4 text-[#800000] shrink-0" />
                      <span>Lembar materi ini akan ditutup selama menjawab soal evaluasi.</span>
                    </div>

                    <Button
                      disabled={busy}
                      onClick={() => void act('start')}
                      className="w-full sm:w-auto bg-[#800000] hover:bg-[#660000] text-white font-black rounded-xl h-12 px-6 text-xs sm:text-sm uppercase tracking-wider shadow-md shadow-[#800000]/15 shrink-0"
                    >
                      {busy ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Membuka Soal…
                        </>
                      ) : (
                        <>
                          Pahami &amp; Buka Soal {view.index + 1}
                          <ChevronRight className="w-4 h-4 ml-1.5 text-[#F3D98B]" />
                        </>
                      )}
                    </Button>
                  </div>
                </>
              )}

              {/* ================= FASE KUIS (MATERI DITUTUP) ================= */}
              {view.phase === 'quiz' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                    <Badge className="bg-[#800000] hover:bg-[#800000] text-white text-[11px] font-black uppercase tracking-wider rounded-full px-3 py-1">
                      Evaluasi Soal {view.index + 1} / {view.total}
                    </Badge>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200/80 px-3 py-1 rounded-full">
                      <Lock className="w-3.5 h-3.5 text-[#800000]" /> Lembar Materi Ditutup
                    </span>
                  </div>

                  <fieldset disabled={busy} className="space-y-4">
                    <legend className="w-full rounded-2xl bg-[#FCF9F2] border border-[#D4AF37]/35 p-4 sm:p-5 text-base sm:text-xl font-bold text-slate-900 leading-relaxed mb-1">
                      {renderRichText(view.question)}
                    </legend>

                    <div className="space-y-2.5">
                      {view.options.map((option, i) => {
                        const isSelected = selected === option;
                        const letter = String.fromCharCode(65 + i);
                        return (
                          <label
                            key={option}
                            className={cn(
                              'flex items-start gap-3.5 border-2 rounded-2xl p-3.5 sm:p-4 cursor-pointer transition-all text-sm sm:text-base',
                              isSelected
                                ? 'border-[#800000] bg-[#800000]/[0.04] shadow-sm text-slate-900'
                                : 'border-slate-200/90 hover:border-[#D4AF37] bg-white text-slate-700'
                            )}
                          >
                            <input
                              className="sr-only"
                              type="radio"
                              name="answer"
                              value={option}
                              checked={isSelected}
                              onChange={() => setSelected(option)}
                            />
                            <span
                              className={cn(
                                'w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 mt-0.5 transition-colors',
                                isSelected
                                  ? 'bg-[#800000] text-white'
                                  : 'bg-slate-100 text-slate-600'
                              )}
                            >
                              {letter}
                            </span>
                            <span className="leading-relaxed pt-0.5 flex-1">
                              {renderRichText(option)}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="pt-2 flex justify-end">
                    <Button
                      disabled={busy || !selected}
                      onClick={() => void act('answer')}
                      className="w-full sm:w-auto bg-[#800000] hover:bg-[#660000] text-white font-black rounded-xl h-12 px-7 text-xs sm:text-sm uppercase tracking-wider shadow-md"
                    >
                      {busy ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Memeriksa Jawaban…
                        </>
                      ) : (
                        'Kirim Jawaban'
                      )}
                    </Button>
                  </div>
                </>
              )}

              {/* ================= FASE PEMBAHASAN (FEEDBACK) ================= */}
              {view.phase === 'feedback' && (
                <>
                  <div
                    className={cn(
                      'flex items-center gap-3 rounded-2xl p-4 border',
                      view.correct
                        ? 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50/90 border-amber-200 text-amber-950'
                    )}
                  >
                    {view.correct ? (
                      <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    ) : (
                      <XCircle className="w-6 h-6 text-amber-600 shrink-0" />
                    )}
                    <div>
                      <p className="text-sm sm:text-base font-black">
                        {view.correct
                          ? 'Masyaallah, Jawaban Tepat!'
                          : 'Belum Tepat — Mari Simak Ulasan Kaidahnya'}
                      </p>
                      <p className="text-xs opacity-85">
                        Pembahasan Bagian {view.index + 1} dari {view.total} • {renderRichText(view.title)}
                      </p>
                    </div>
                  </div>

                  {view.arabicHighlight && (
                    <div className="rounded-2xl bg-[#FCF9F1] border border-[#D4AF37]/40 px-4 py-4 text-center">
                      <p
                        dir="rtl"
                        style={{ fontSize: `${Math.max(22, arabicDisplaySize - 2)}px`, lineHeight: 1.95 }}
                        className="font-arabic text-slate-900"
                      >
                        {view.arabicHighlight}
                      </p>
                    </div>
                  )}

                  <div className="space-y-3 text-sm sm:text-base">
                    {!view.correct && view.selectedAnswer && (
                      <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5 text-xs sm:text-sm text-rose-950">
                        <span className="font-black uppercase text-[10px] tracking-wider text-rose-700 block mb-1">
                          Jawaban yang Dipilih
                        </span>
                        {renderRichText(view.selectedAnswer)}
                      </div>
                    )}

                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 text-xs sm:text-sm text-emerald-950">
                      <span className="font-black uppercase text-[10px] tracking-wider text-emerald-800 block mb-1">
                        ✓ Jawaban yang Tepat
                      </span>
                      <span className="font-semibold">{renderRichText(view.answer)}</span>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5 space-y-1.5">
                      <p className="text-[10px] font-black uppercase tracking-widest text-[#800000]">
                        Syarah &amp; Pembahasan
                      </p>
                      <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
                        {renderRichText(view.explanation)}
                      </p>
                    </div>
                  </div>

                  <div className="pt-1 flex justify-end">
                    <Button
                      disabled={busy}
                      onClick={() => void act('next')}
                      className="w-full sm:w-auto bg-[#800000] hover:bg-[#660000] text-white font-black rounded-xl h-12 px-6 text-xs sm:text-sm uppercase tracking-wider shadow-md"
                    >
                      {busy ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Memuat…
                        </>
                      ) : view.index + 1 === view.total ? (
                        <>
                          Lihat Hasil Modul <Trophy className="w-4 h-4 ml-1.5 text-[#F3D98B]" />
                        </>
                      ) : (
                        <>
                          Lanjut ke Lembar Materi {view.index + 2}
                          <ChevronRight className="w-4 h-4 ml-1.5 text-[#F3D98B]" />
                        </>
                      )}
                    </Button>
                  </div>
                </>
              )}

              {/* ================= FASE SELESAI (COMPLETE) ================= */}
              {view.phase === 'complete' && (
                <>
                  <div className="flex flex-col items-center text-center gap-3 py-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#FAF4E4] border border-[#D4AF37]/50 text-[#800000] flex items-center justify-center shadow-sm">
                      <Trophy className="w-8 h-8 text-[#B8860B]" />
                    </div>
                    <Badge className="bg-emerald-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-0.5">
                      <Sparkles className="w-3 h-3 mr-1" /> Modul {meeting} Tuntas
                    </Badge>
                    <p dir="rtl" className="font-arabic text-2xl text-[#800000]">
                      الْحَمْدُ لِلَّهِ الَّذِي بِنِعْمَتِهِ تَتِمُّ الصَّالِحَاتُ
                    </p>
                    <h2 className="text-2xl font-black text-slate-900">
                      Modul {meeting} Selesai Dipelajari
                    </h2>
                    <p className="text-lg font-black text-[#800000]">
                      Skor Evaluasi: {view.score} / {view.total} Benar (
                      {Math.round((view.score / Math.max(1, view.total)) * 100)}%)
                    </p>
                    <p className="text-sm text-muted-foreground max-w-lg leading-relaxed">
                      Seluruh 60 lembaran kaidah dan 60 evaluasi pemahaman pada modul ini telah diselesaikan. Ikatlah ilmu dengan murāja‘ah serta sempurnakan praktiknya melalui talaqqī dan musyāfahah.
                    </p>
                  </div>

                  <div className="flex flex-wrap justify-center gap-3 pt-2">
                    <Button
                      asChild
                      className="bg-[#800000] hover:bg-[#660000] text-white rounded-xl font-bold text-xs h-10 px-5"
                    >
                      <Link href="/matan/tanbihat">Kembali ke Daftar Modul Kitab</Link>
                    </Button>
                  </div>

                  <details className="border border-slate-200 rounded-2xl p-4 bg-slate-50/60 text-sm">
                    <summary className="cursor-pointer font-bold text-slate-700 flex items-center gap-2">
                      <RotateCcw className="w-4 h-4 text-[#800000]" /> Murāja‘ah Ulang Modul {meeting} dari Awal
                    </summary>
                    <div className="pt-3 space-y-3 text-xs text-muted-foreground">
                      <p>
                        Mengulangi modul akan mengatur ulang progres ke Lembar Materi 1 dari {view.total} untuk latihan penguatan dari awal.
                      </p>
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => void act('restart')}
                        className="rounded-xl font-bold text-xs h-9 bg-white"
                      >
                        Mulai Ulang 60 Lembar Materi &amp; Soal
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
