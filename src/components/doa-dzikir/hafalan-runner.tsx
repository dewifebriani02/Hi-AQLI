'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  Eye,
  Loader2,
  Lock,
  LogIn,
  RefreshCw,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { authFetch, useUser } from '@/db';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  BLUR_SETELAH,
  DZIKIR_ITEMS,
  LULUS_PERSEN,
  POIN_LULUS_HAFALAN,
  TARGET_MURAJAAH,
  applyHafalanPatch,
  arePreQuizStepsComplete,
  buildQuiz,
  buildSteps,
  createEmptyHafalanProgress,
  ensureItemWords,
  getActiveStep,
  getLastGabungStepKey,
  getStepCount,
  gradeQuiz,
  isStepCompleted,
  isStepUnlocked,
  isVisible,
  labelSumber,
  readGuestHafalan,
  shouldBlurAtCount,
  writeGuestHafalan,
  type DzikirItem,
  type HafalanProgress,
  type HafalanQuizGrade,
  type HafalanQuizQuestion,
  type HafalanStep,
} from '@/lib/doa-dzikir';
import { useViewer } from './hooks';
import { DraftNotice, EmptyReview, PageHeader } from './page-header';
import { SourceBadge } from './source-badge';
import { TapCounter } from './tap-counter';
import { WordByWordText } from './word-by-word-text';

const DEBOUNCE_SAVE_MS = 1500;
const STEP_ADVANCE_DELAY_MS = 550;

function makeAttemptSeed(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function isQuestionAnswered(q: HafalanQuizQuestion, raw: unknown): boolean {
  if (q.kind === 'urutkan_penggalan') {
    const expectedLen = (q.correct as number[]).length;
    return Array.isArray(raw) && raw.length === expectedLen;
  }
  return typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw < q.options.length;
}

interface QuizAttemptOutcome {
  grade: HafalanQuizGrade;
  firstPass: boolean;
  pointsAwarded: number;
}

export function HafalanRunner({ item }: { item: DzikirItem }) {
  const searchParams = useSearchParams();
  const requestedMurajaah = searchParams.get('mode') === 'murajaah';

  const { user, isUserLoading } = useUser();
  const { isAdmin, isLoading: isViewerLoading } = useViewer();

  const steps = useMemo(() => buildSteps(item), [item]);
  const [enrichedItem, setEnrichedItem] = useState<DzikirItem>(item);
  const [progress, setProgress] = useState<HafalanProgress>(() =>
    createEmptyHafalanProgress(item.id)
  );
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [activeStepKey, setActiveStepKey] = useState<string>('pahami');
  const [replayCounts, setReplayCounts] = useState<Record<string, number>>({});
  const [isPeeking, setIsPeeking] = useState(false);
  const [showLatinHelper, setShowLatinHelper] = useState(true);
  const [showTerjemahHelper, setShowTerjemahHelper] = useState(true);

  // State Ujian
  const [quizSeed, setQuizSeed] = useState<string>(() => makeAttemptSeed());
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number | number[]>>({});
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizOutcome, setQuizOutcome] = useState<QuizAttemptOutcome | null>(null);
  const [wantsRetakeWhileHafal, setWantsRetakeWhileHafal] = useState(false);

  // State Mode Murajaah (?mode=murajaah)
  const [isMurajaahMode, setIsMurajaahMode] = useState(false);
  const [murajaahPhase, setMurajaahPhase] = useState<'tikrar' | 'quiz' | 'done'>('tikrar');
  const [murajaahTapCount, setMurajaahTapCount] = useState(0);
  const [murajaahSeed, setMurajaahSeed] = useState<string>(() => makeAttemptSeed());
  const [murajaahAnswers, setMurajaahAnswers] = useState<Record<string, number | number[]>>({});
  const [murajaahOutcome, setMurajaahOutcome] = useState<HafalanQuizGrade | null>(null);

  // Refs untuk antrian debounce & flush saat keluar halaman
  const dirtyPatchRef = useRef<{
    understood?: boolean;
    stepCounts: Record<string, number>;
  } | null>(null);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userIdRef = useRef<string | null>(null);
  userIdRef.current = user?.id ?? null;

  // Muat kata ayat Al-Qur'an bila belum tertanam di dataset
  useEffect(() => {
    let alive = true;
    setEnrichedItem(item);
    ensureItemWords(item).then((res) => {
      if (alive) setEnrichedItem(res);
    });
    return () => {
      alive = false;
    };
  }, [item]);

  const flushDirty = useCallback(
    async (keepalive = false) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
      const pending = dirtyPatchRef.current;
      if (!pending || !userIdRef.current) return;
      dirtyPatchRef.current = null;

      const payload: Record<string, unknown> = { itemId: item.id };
      if (pending.understood !== undefined) payload.understood = pending.understood;
      if (Object.keys(pending.stepCounts).length > 0) {
        payload.stepCounts = pending.stepCounts;
      }

      try {
        const res = await authFetch('/api/doa-hafalan', {
          method: 'POST',
          body: JSON.stringify(payload),
          keepalive,
        });
        if (!keepalive) {
          const json = await res.json().catch(() => null);
          if (!res.ok) {
            setSaveError(json?.error?.message || 'Gagal menyinkronkan progres ke server.');
          } else {
            setSaveError(null);
          }
        }
      } catch {
        if (!keepalive) {
          setSaveError('Koneksi terputus saat menyimpan progres. Pastikan internet aktif.');
        }
      }
    },
    [item.id]
  );

  const queueServerPatch = useCallback(
    (patch: { understood?: boolean; stepKey?: string; count?: number }, immediate = false) => {
      if (!userIdRef.current) return;
      const cur = dirtyPatchRef.current ?? { stepCounts: {} };
      if (patch.understood !== undefined) {
        cur.understood = cur.understood || patch.understood;
      }
      if (patch.stepKey !== undefined && typeof patch.count === 'number') {
        cur.stepCounts[patch.stepKey] = Math.max(cur.stepCounts[patch.stepKey] ?? 0, patch.count);
      }
      dirtyPatchRef.current = cur;

      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }

      if (immediate) {
        void flushDirty(false);
      } else {
        debounceTimerRef.current = setTimeout(() => {
          void flushDirty(false);
        }, DEBOUNCE_SAVE_MS);
      }
    },
    [flushDirty]
  );

  // Flush saat tab disembunyikan, keluar halaman, atau unmount
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        void flushDirty(true);
      }
    };
    const onPageHide = () => {
      void flushDirty(true);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      void flushDirty(true);
    };
  }, [flushDirty]);

  // Muat progres awal dari API (login) atau localStorage (tamu)
  useEffect(() => {
    if (isViewerLoading || isUserLoading) return;
    let alive = true;
    setLoaded(false);

    const applyLoaded = (loadedProg: HafalanProgress) => {
      if (!alive) return;
      setProgress(loadedProg);
      const isMemorized = loadedProg.status === 'hafal' || Boolean(loadedProg.hafalAt);
      if (requestedMurajaah && isMemorized) {
        setIsMurajaahMode(true);
        setMurajaahPhase('tikrar');
        setMurajaahTapCount(0);
        setMurajaahAnswers({});
        setMurajaahOutcome(null);
        setMurajaahSeed(makeAttemptSeed());
      } else {
        setIsMurajaahMode(false);
        setActiveStepKey(getActiveStep(item, loadedProg).key);
      }
      setLoaded(true);
    };

    if (!user?.id) {
      applyLoaded(readGuestHafalan(item));
      return () => {
        alive = false;
      };
    }

    authFetch(`/api/doa-hafalan?itemId=${encodeURIComponent(item.id)}`, { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json?.error?.message || 'Gagal memuat progres hafalan.');
        }
        applyLoaded(json?.data?.progress ?? createEmptyHafalanProgress(item.id));
      })
      .catch((err: any) => {
        if (alive) {
          setSaveError(err?.message || 'Gagal memuat progres hafalan.');
          applyLoaded(createEmptyHafalanProgress(item.id));
        }
      });

    return () => {
      alive = false;
    };
  }, [isViewerLoading, isUserLoading, user?.id, item, requestedMurajaah]);

  // Reset peek saat berpindah langkah atau fase
  useEffect(() => {
    setIsPeeking(false);
  }, [activeStepKey, isMurajaahMode, murajaahPhase]);

  const startMurajaahFlow = useCallback(() => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    setIsMurajaahMode(true);
    setMurajaahPhase('tikrar');
    setMurajaahTapCount(0);
    setMurajaahSeed(makeAttemptSeed());
    setMurajaahAnswers({});
    setMurajaahOutcome(null);
    setIsPeeking(false);
  }, []);

  const exitMurajaahFlow = useCallback(() => {
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    setIsMurajaahMode(false);
    setActiveStepKey(getActiveStep(item, progress).key);
    setIsPeeking(false);
  }, [item, progress]);

  const selectStep = useCallback(
    (step: HafalanStep) => {
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      if (!isStepUnlocked(steps, step.index, progress)) return;
      setActiveStepKey(step.key);
      if (step.kind === 'ujian') {
        setQuizOutcome(null);
        setQuizAnswers({});
        setQuizSeed(makeAttemptSeed());
      }
    },
    [steps, progress]
  );

  const handleMarkUnderstood = useCallback(() => {
    const res = applyHafalanPatch(item, progress, { understood: true });
    if (!res.ok) return;
    setProgress(res.progress);
    if (!user?.id) {
      writeGuestHafalan(res.progress);
    } else {
      queueServerPatch({ understood: true }, true);
    }
    const nextStep = steps[1] ?? steps[0];
    setActiveStepKey(nextStep.key);
  }, [item, progress, user?.id, queueServerPatch, steps]);

  const activeStep = useMemo(
    () => steps.find((s) => s.key === activeStepKey) ?? steps[0],
    [steps, activeStepKey]
  );

  const quizQuestions = useMemo(
    () => buildQuiz(enrichedItem, quizSeed, { poolItems: DZIKIR_ITEMS }),
    [enrichedItem, quizSeed]
  );

  const murajaahQuestions = useMemo(
    () => buildQuiz(enrichedItem, murajaahSeed, { count: 3, poolItems: DZIKIR_ITEMS }),
    [enrichedItem, murajaahSeed]
  );

  const startFreshQuizAttempt = useCallback(() => {
    setQuizOutcome(null);
    setQuizAnswers({});
    setQuizSeed(makeAttemptSeed());
    setWantsRetakeWhileHafal(true);
  }, []);

  const handleUlangiGabung = useCallback(() => {
    const gabungKey = getLastGabungStepKey(item);
    setQuizOutcome(null);
    setQuizAnswers({});
    setReplayCounts((prev) => ({ ...prev, [gabungKey]: 0 }));
    setActiveStepKey(gabungKey);
  }, [item]);

  const handleSubmitUjian = async () => {
    if (quizSubmitting) return;
    setQuizSubmitting(true);
    setSaveError(null);

    try {
      await flushDirty(false);

      if (!user?.id) {
        const grade = gradeQuiz(quizQuestions, quizAnswers);
        const nowIso = new Date().toISOString();
        const alreadyHafal = progress.status === 'hafal' || Boolean(progress.hafalAt);
        const nextProgress: HafalanProgress = {
          ...progress,
          quizBest:
            progress.quizBest === null ? grade.score : Math.max(progress.quizBest, grade.score),
          status: alreadyHafal || grade.passed ? 'hafal' : progress.status,
          hafalAt: progress.hafalAt ?? (grade.passed ? nowIso : null),
          updatedAt: nowIso,
        };
        setProgress(nextProgress);
        writeGuestHafalan(nextProgress);
        setQuizOutcome({ grade, firstPass: false, pointsAwarded: 0 });
        setWantsRetakeWhileHafal(false);
        return;
      }

      const res = await authFetch('/api/doa-hafalan/quiz', {
        method: 'POST',
        body: JSON.stringify({
          itemId: item.id,
          seed: quizSeed,
          answers: quizAnswers,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error?.message || 'Gagal mengirim jawaban ujian.');
      }
      if (json?.data?.progress) {
        setProgress(json.data.progress);
      }
      setQuizOutcome({
        grade: json.data.grade,
        firstPass: Boolean(json.data.firstPass),
        pointsAwarded: Number(json.data.pointsAwarded) || 0,
      });
      setWantsRetakeWhileHafal(false);
    } catch (err: any) {
      setSaveError(err?.message || 'Gagal menilai jawaban ujian.');
    } finally {
      setQuizSubmitting(false);
    }
  };

  const handleSubmitMurajaahQuiz = async () => {
    if (quizSubmitting) return;
    setQuizSubmitting(true);
    setSaveError(null);

    try {
      if (!user?.id) {
        const grade = gradeQuiz(murajaahQuestions, murajaahAnswers);
        const nowIso = new Date().toISOString();
        const nextProgress: HafalanProgress = {
          ...progress,
          lastMurajaahAt: nowIso,
          murajaahCount: (progress.murajaahCount || 0) + 1,
          updatedAt: nowIso,
        };
        setProgress(nextProgress);
        writeGuestHafalan(nextProgress);
        setMurajaahOutcome(grade);
        setMurajaahPhase('done');
        return;
      }

      const res = await authFetch('/api/doa-hafalan/quiz', {
        method: 'POST',
        body: JSON.stringify({
          itemId: item.id,
          seed: murajaahSeed,
          answers: murajaahAnswers,
          mode: 'murajaah',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.error?.message || 'Gagal menyimpan hasil murajaah.');
      }
      if (json?.data?.progress) {
        setProgress(json.data.progress);
      }
      setMurajaahOutcome(json.data.grade);
      setMurajaahPhase('done');
    } catch (err: any) {
      setSaveError(err?.message || 'Gagal menyimpan hasil murajaah.');
    } finally {
      setQuizSubmitting(false);
    }
  };

  if (isViewerLoading || isUserLoading || !loaded) {
    return (
      <>
        <PageHeader title={item.judul} backHref="/hafalan" backLabel="Kembali ke Hafalanku" />
        <div className="flex min-h-[45vh] items-center justify-center text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </>
    );
  }

  if (!isVisible(item, isAdmin)) {
    return (
      <>
        <PageHeader title="Hafalanku" backHref="/hafalan" backLabel="Kembali ke Hafalanku" />
        <EmptyReview />
      </>
    );
  }

  const isAlreadyHafal = progress.status === 'hafal' || Boolean(progress.hafalAt);

  return (
    <>
      <PageHeader
        title={item.judul}
        subtitle={
          isMurajaahMode
            ? `Mode Murajaah · Gabung ${TARGET_MURAJAAH}× & 3 Soal`
            : labelSumber(item)
        }
        backHref="/hafalan"
        backLabel="Kembali ke Hafalanku"
        right={
          isMurajaahMode ? (
            <button
              type="button"
              onClick={exitMurajaahFlow}
              className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 shadow-sm hover:text-[#800000]"
            >
              Mode Tikrar
            </button>
          ) : isAlreadyHafal ? (
            <button
              type="button"
              onClick={startMurajaahFlow}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Murajaah
            </button>
          ) : null
        }
      />

      {isAdmin && item.status === 'draft' && <DraftNotice />}

      {!user && (
        <div className="mb-4 flex flex-col gap-2 rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3 text-xs text-slate-700 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Kak sedang menghafal sebagai tamu (tersimpan di perangkat ini). Masuk akun untuk simpan
            lintas perangkat & raih <span className="font-semibold text-[#800000]">+{POIN_LULUS_HAFALAN} poin</span> saat lulus ujian.
          </p>
          <Link
            href="/login"
            className="inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-full bg-[#800000] px-3 text-xs font-semibold text-white hover:bg-[#650000]"
          >
            <LogIn className="h-3 w-3" />
            Masuk
          </Link>
        </div>
      )}

      {saveError && (
        <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
          {saveError}
        </p>
      )}

      {isMurajaahMode ? (
        <MurajaahView
          item={item}
          phase={murajaahPhase}
          tapCount={murajaahTapCount}
          isPeeking={isPeeking}
          onPeekChange={setIsPeeking}
          onIncrementTap={() => setMurajaahTapCount((c) => Math.min(TARGET_MURAJAAH, c + 1))}
          onDoneTap={() => {
            if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
            advanceTimerRef.current = setTimeout(() => {
              setIsPeeking(false);
              setMurajaahPhase('quiz');
            }, STEP_ADVANCE_DELAY_MS);
          }}
          questions={murajaahQuestions}
          answers={murajaahAnswers}
          onChangeAnswer={(qId, val) =>
            setMurajaahAnswers((prev) => ({ ...prev, [qId]: val }))
          }
          submitting={quizSubmitting}
          onSubmitQuiz={handleSubmitMurajaahQuiz}
          outcome={murajaahOutcome}
          murajaahCount={progress.murajaahCount}
          onRepeatMurajaah={startMurajaahFlow}
        />
      ) : (
        <>
          {/* Strip Langkah seperti tab Mushaf Hi Tikrar */}
          <nav
            aria-label="Langkah Tikrar"
            className="-mx-4 mb-4 overflow-x-auto px-4 pb-1"
          >
            <div className="flex min-w-max items-center gap-1.5">
              {steps.map((step) => {
                const completed = isStepCompleted(step, progress);
                const unlocked = isStepUnlocked(steps, step.index, progress);
                const active = activeStep.key === step.key;
                const storedCount = getStepCount(step, progress);
                const isCountStep = step.kind === 'penggalan' || step.kind === 'gabung';

                return (
                  <button
                    key={step.key}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => selectStep(step)}
                    aria-current={active ? 'step' : undefined}
                    className={cn(
                      'inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-all',
                      active
                        ? 'border-[#800000] bg-[#800000] text-white shadow-sm'
                        : completed
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-400'
                        : unlocked
                        ? 'border-slate-200 bg-white text-slate-700 hover:border-[#800000]/40'
                        : 'cursor-not-allowed border-slate-200/80 bg-slate-100 text-slate-400'
                    )}
                  >
                    {completed ? (
                      <Check
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          active ? 'text-white' : 'text-emerald-600'
                        )}
                      />
                    ) : !unlocked ? (
                      <Lock className="h-3 w-3 shrink-0 opacity-70" />
                    ) : null}
                    <span>{step.shortLabel}</span>
                    {isCountStep && !completed && unlocked && (
                      <span
                        className={cn(
                          'tabular-nums text-[11px]',
                          active ? 'text-white/85' : 'text-slate-500'
                        )}
                      >
                        {storedCount}/{step.target}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          {activeStep.kind === 'pahami' && (
            <PahamiView
              item={item}
              understood={progress.understood}
              onConfirm={handleMarkUnderstood}
            />
          )}

          {(activeStep.kind === 'penggalan' || activeStep.kind === 'gabung') && (
            <TikrarCountStepView
              item={item}
              step={activeStep}
              storedCount={getStepCount(activeStep, progress)}
              replayCount={replayCounts[activeStep.key]}
              isPeeking={isPeeking}
              onPeekChange={setIsPeeking}
              showLatin={showLatinHelper}
              showTerjemah={showTerjemahHelper}
              onToggleLatin={() => setShowLatinHelper((v) => !v)}
              onToggleTerjemah={() => setShowTerjemahHelper((v) => !v)}
              onStartReplay={() =>
                setReplayCounts((prev) => ({ ...prev, [activeStep.key]: 0 }))
              }
              onIncrement={() => {
                const isReplaying = replayCounts[activeStep.key] !== undefined;
                if (isReplaying) {
                  const nextReplay = Math.min(
                    activeStep.target,
                    (replayCounts[activeStep.key] ?? 0) + 1
                  );
                  setReplayCounts((prev) => ({ ...prev, [activeStep.key]: nextReplay }));
                  return;
                }

                const curStored = getStepCount(activeStep, progress);
                const nextCount = curStored + 1;
                const patched = applyHafalanPatch(item, progress, {
                  stepKey: activeStep.key,
                  count: nextCount,
                });
                if (!patched.ok) return;
                setProgress(patched.progress);
                if (!user?.id) {
                  writeGuestHafalan(patched.progress);
                } else {
                  queueServerPatch(
                    { stepKey: activeStep.key, count: nextCount },
                    nextCount >= activeStep.target
                  );
                }
              }}
              onDone={() => {
                if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
                advanceTimerRef.current = setTimeout(() => {
                  setIsPeeking(false);
                  setReplayCounts((prev) => {
                    if (prev[activeStep.key] === undefined) return prev;
                    const copy = { ...prev };
                    delete copy[activeStep.key];
                    return copy;
                  });
                  const nextStep = steps[activeStep.index + 1];
                  if (nextStep) {
                    setActiveStepKey(nextStep.key);
                  }
                }, STEP_ADVANCE_DELAY_MS);
              }}
            />
          )}

          {activeStep.kind === 'ujian' && (
            <UjianView
              item={item}
              isGuest={!user}
              isAlreadyHafal={isAlreadyHafal}
              preQuizComplete={arePreQuizStepsComplete(item, progress)}
              quizBest={progress.quizBest}
              wantsRetakeWhileHafal={wantsRetakeWhileHafal}
              questions={quizQuestions}
              answers={quizAnswers}
              onChangeAnswer={(qId, val) =>
                setQuizAnswers((prev) => ({ ...prev, [qId]: val }))
              }
              submitting={quizSubmitting}
              outcome={quizOutcome}
              onSubmit={handleSubmitUjian}
              onStartRetake={startFreshQuizAttempt}
              onUlangiGabung={handleUlangiGabung}
              onStartMurajaah={startMurajaahFlow}
            />
          )}
        </>
      )}
    </>
  );
}

// ============================================================================
// Sub-komponen Langkah 1: Pahami Makna
// ============================================================================

function PahamiView({
  item,
  understood,
  onConfirm,
}: {
  item: DzikirItem;
  understood: boolean;
  onConfirm: () => void;
}) {
  return (
    <div className="space-y-4">
      <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#800000]/10 px-2.5 py-0.5 text-xs font-semibold text-[#800000]">
            Langkah 1 · Pahami Lafaz & Arti Per Kata
          </span>
          <span className="text-xs text-slate-500">{item.penggalan.length} penggalan</span>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-slate-500">
          Sebelum mengulang lafaz, yuk pahami arti tiap kata dan makna keseluruhannya terlebih
          dahulu, Kak.
        </p>

        <div className="space-y-4">
          {item.penggalan.map((p, idx) => (
            <div
              key={idx}
              className={cn(
                'space-y-2.5',
                idx > 0 && 'border-t border-slate-100 pt-4'
              )}
            >
              {item.penggalan.length > 1 && (
                <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                  Penggalan {idx + 1}
                </span>
              )}
              <WordByWordText penggalan={[p]} item={item} mode="tampil" />
              <p className="text-sm italic leading-relaxed text-slate-600">{p.latin}</p>
              <p className="text-sm leading-relaxed text-slate-800">{p.terjemah}</p>
            </div>
          ))}
        </div>

        {item.fadhilah && (
          <p className="mt-4 rounded-xl bg-[#D4AF37]/10 px-3 py-2.5 text-xs leading-relaxed text-slate-700">
            <span className="font-semibold text-[#8a6d12]">Keutamaan: </span>
            {item.fadhilah}
          </p>
        )}

        <div className="mt-4 border-t border-slate-100 pt-3">
          <SourceBadge item={item} />
        </div>
      </article>

      <Button
        type="button"
        onClick={onConfirm}
        className="h-12 w-full rounded-2xl bg-[#800000] text-sm font-bold text-white shadow-md hover:bg-[#650000]"
      >
        <CheckCircle2 className="mr-2 h-4 w-4" />
        {understood ? 'Sudah paham · Lanjut ke Tikrar' : 'Sudah paham'}
      </Button>
    </div>
  );
}

// ============================================================================
// Sub-komponen Langkah Hitungan: Penggalan (20x) & Gabung (10x)
// ============================================================================

function TikrarCountStepView({
  item,
  step,
  storedCount,
  replayCount,
  isPeeking,
  onPeekChange,
  showLatin,
  showTerjemah,
  onToggleLatin,
  onToggleTerjemah,
  onStartReplay,
  onIncrement,
  onDone,
}: {
  item: DzikirItem;
  step: HafalanStep;
  storedCount: number;
  replayCount?: number;
  isPeeking: boolean;
  onPeekChange: (peeking: boolean) => void;
  showLatin: boolean;
  showTerjemah: boolean;
  onToggleLatin: () => void;
  onToggleTerjemah: () => void;
  onStartReplay: () => void;
  onIncrement: () => void;
  onDone: () => void;
}) {
  const isReplaying = replayCount !== undefined;
  const currentCount = isReplaying ? replayCount : storedCount;
  const isAlreadyDone = !isReplaying && storedCount >= step.target;
  const selectedPenggalan = step.penggalanIndices.map((idx) => item.penggalan[idx]);
  const blurThreshold = Math.ceil(BLUR_SETELAH * step.target);
  const inBlurZone = !isAlreadyDone && shouldBlurAtCount(currentCount, step.target);
  const effectiveBlur = inBlurZone && !isPeeking;

  return (
    <div className="space-y-4">
      <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-block rounded-full bg-[#800000]/10 px-2.5 py-0.5 text-xs font-semibold text-[#800000]">
              {step.label}
            </span>
            <p className="mt-1 text-xs text-slate-500">
              {inBlurZone
                ? 'Uji ingatan tanpa melihat teks, Kak. Tekan & tahan tombol intip bila lupa.'
                : `Baca dengan melihat lafaz hingga hitungan ke-${blurThreshold}, lalu lanjut bil-ghaib (teks diburamkan).`}
            </p>
          </div>
          {isReplaying && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              Mengulang latihan
            </span>
          )}
        </div>

        <WordByWordText
          penggalan={selectedPenggalan}
          item={item}
          mode="tap"
          blur={effectiveBlur}
        />

        {inBlurZone && (
          <div className="mt-3">
            <PeekHoldButton isPeeking={isPeeking} onPeekChange={onPeekChange} />
          </div>
        )}

        {!effectiveBlur && showLatin && (
          <p className="mt-3 text-sm italic leading-relaxed text-slate-600">
            {selectedPenggalan.map((p) => p.latin).join(' ')}
          </p>
        )}

        {showTerjemah && (
          <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
            {selectedPenggalan.map((p) => p.terjemah).join(' ')}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <HelperToggleChip
              label="Latin"
              active={showLatin && !effectiveBlur}
              disabled={effectiveBlur}
              onClick={onToggleLatin}
            />
            <HelperToggleChip
              label="Terjemah"
              active={showTerjemah}
              onClick={onToggleTerjemah}
            />
          </div>
          <span className="text-[11px] text-slate-400">Ketuk kata Arab untuk lihat arti</span>
        </div>
      </article>

      <div className="sticky bottom-0 -mx-4 bg-gradient-to-t from-[#F8FAFC] via-[#F8FAFC] to-transparent px-4 pb-4 pt-4">
        <TapCounter
          target={step.target}
          count={Math.min(step.target, currentCount)}
          onIncrement={onIncrement}
          onDone={onDone}
          hint={
            inBlurZone
              ? 'Baca bil-ghaib lalu ketuk setiap selesai 1 ulangan'
              : 'Ketuk setiap selesai membaca 1 ulangan'
          }
        />

        {isAlreadyDone && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onStartReplay}
            className="mt-2 w-full rounded-xl"
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Ulangi latihan langkah ini (0/{step.target}) tanpa mengurangi progres
          </Button>
        )}
      </div>
    </div>
  );
}

function PeekHoldButton({
  isPeeking,
  onPeekChange,
}: {
  isPeeking: boolean;
  onPeekChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onPointerDown={(e) => {
        e.preventDefault();
        onPeekChange(true);
      }}
      onPointerUp={() => onPeekChange(false)}
      onPointerLeave={() => onPeekChange(false)}
      onPointerCancel={() => onPeekChange(false)}
      onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onPeekChange(true);
        }
      }}
      onKeyUp={() => onPeekChange(false)}
      onBlur={() => onPeekChange(false)}
      className={cn(
        'flex w-full select-none items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors',
        isPeeking
          ? 'border-[#800000] bg-[#800000]/10 text-[#800000]'
          : 'border-amber-200 bg-amber-50/80 text-amber-900 hover:bg-amber-100/70'
      )}
    >
      <Eye className="h-4 w-4 shrink-0" />
      <span>{isPeeking ? 'Melepas untuk memburamkan kembali' : 'Tekan & tahan untuk mengintip lafaz'}</span>
    </button>
  );
}

function HelperToggleChip({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1 text-xs font-medium',
        disabled
          ? 'cursor-not-allowed border-slate-200 text-slate-300'
          : active
          ? 'border-[#800000]/30 bg-[#800000]/5 text-[#800000]'
          : 'border-slate-200 text-slate-400 line-through'
      )}
    >
      {label}
    </button>
  );
}

// ============================================================================
// Sub-komponen Ujian Hafalan
// ============================================================================

function UjianView({
  item,
  isGuest,
  isAlreadyHafal,
  preQuizComplete,
  quizBest,
  wantsRetakeWhileHafal,
  questions,
  answers,
  onChangeAnswer,
  submitting,
  outcome,
  onSubmit,
  onStartRetake,
  onUlangiGabung,
  onStartMurajaah,
}: {
  item: DzikirItem;
  isGuest: boolean;
  isAlreadyHafal: boolean;
  preQuizComplete: boolean;
  quizBest: number | null;
  wantsRetakeWhileHafal: boolean;
  questions: HafalanQuizQuestion[];
  answers: Record<string, number | number[]>;
  onChangeAnswer: (questionId: string, val: number | number[]) => void;
  submitting: boolean;
  outcome: QuizAttemptOutcome | null;
  onSubmit: () => void;
  onStartRetake: () => void;
  onUlangiGabung: () => void;
  onStartMurajaah: () => void;
}) {
  if (!isAlreadyHafal && !preQuizComplete) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-center text-sm text-amber-900">
        Selesaikan seluruh langkah Tikrar terlebih dahulu sebelum memulai ujian hafalan ya, Kak.
      </div>
    );
  }

  // Hasil Ujian setelah submit
  if (outcome) {
    const { grade, firstPass, pointsAwarded } = outcome;
    if (grade.passed) {
      return (
        <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <Award className="h-7 w-7" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-slate-800">
            Masyaallah, Kak — doa ini sudah hafal!
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Nilai ujian: <span className="font-bold text-emerald-700">{grade.score}%</span> (
            {grade.correctCount} dari {grade.total} soal benar).
          </p>

          {firstPass && pointsAwarded > 0 && (
            <div className="mx-auto mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/20 px-3.5 py-1 text-xs font-bold text-[#8a6d12]">
              <Sparkles className="h-3.5 w-3.5" />+{pointsAwarded} poin hafalan pertama!
            </div>
          )}

          {isGuest && (
            <p className="mx-auto mt-3 max-w-md rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Masuk akun agar capaian hafalan Kak tersimpan di semua perangkat dan mendapat poin.
            </p>
          )}

          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button asChild className="bg-[#800000] hover:bg-[#650000]">
              <Link href="/hafalan">Lihat Hafalanku</Link>
            </Button>
            <Button type="button" variant="outline" onClick={onStartMurajaah}>
              <RefreshCw className="mr-1.5 h-4 w-4" />
              Murajaah ({TARGET_MURAJAAH}×)
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Sedikit lagi, Kak — nilai saat ini {grade.score}%
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Kak menjawab benar {grade.correctCount} dari {grade.total} soal (batas lulus{' '}
                {LULUS_PERSEN}%). Mari perhatikan koreksi di bawah lalu ulangi langkah gabung agar
                makin mutqin.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              onClick={onUlangiGabung}
              className="flex-1 bg-[#800000] hover:bg-[#650000]"
            >
              <RotateCcw className="mr-1.5 h-4 w-4" />
              Ulangi gabung
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onStartRetake}
              className="flex-1"
            >
              Coba ujian lagi
            </Button>
          </div>
        </div>

        <WrongAnswersReview wrongResults={grade.wrongResults} />
      </div>
    );
  }

  // Bila butir sudah pernah lulus hafal dan pengguna belum meminta ujian ulang
  if (isAlreadyHafal && !wantsRetakeWhileHafal) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h2 className="mt-3 text-lg font-bold text-slate-800">
          Masyaallah, Kak — {item.judul} sudah tercatat hafal
        </h2>
        {quizBest !== null && (
          <p className="mt-1 text-sm text-slate-600">
            Nilai terbaik ujian: <span className="font-semibold text-emerald-700">{quizBest}%</span>
          </p>
        )}
        <div className="mt-5 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button
            type="button"
            onClick={onStartMurajaah}
            className="bg-emerald-700 text-white hover:bg-emerald-800"
          >
            <RefreshCw className="mr-1.5 h-4 w-4" />
            Murajaah ({TARGET_MURAJAAH}× + 3 Soal)
          </Button>
          <Button type="button" variant="outline" onClick={onStartRetake}>
            Uji ulang ({questions.length} soal)
          </Button>
        </div>
      </div>
    );
  }

  const answeredCount = questions.filter((q) => isQuestionAnswered(q, answers[q.id])).length;
  const allAnswered = answeredCount === questions.length;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#800000]/20 bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#800000]">
            Ujian Hafalan · {questions.length} Soal
          </h2>
          <span className="text-xs font-semibold tabular-nums text-slate-500">
            {answeredCount}/{questions.length} terjawab · Lulus ≥ {LULUS_PERSEN}%
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Jawab seluruh soal berikut tanpa membuka catatan ya, Kak.
        </p>
      </div>

      <QuizQuestionList
        questions={questions}
        answers={answers}
        onChangeAnswer={onChangeAnswer}
      />

      <Button
        type="button"
        disabled={!allAnswered || submitting}
        onClick={onSubmit}
        className="h-12 w-full rounded-2xl bg-[#800000] text-sm font-bold text-white shadow-md hover:bg-[#650000]"
      >
        {submitting ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Menilai jawaban...
          </>
        ) : allAnswered ? (
          'Kumpulkan Jawaban Ujian'
        ) : (
          `Jawab ${questions.length - answeredCount} soal lagi untuk mengumpulkan`
        )}
      </Button>
    </div>
  );
}

// ============================================================================
// Sub-komponen Mode Murajaah (Gabung 5x + 3 Soal Acak)
// ============================================================================

function MurajaahView({
  item,
  phase,
  tapCount,
  isPeeking,
  onPeekChange,
  onIncrementTap,
  onDoneTap,
  questions,
  answers,
  onChangeAnswer,
  submitting,
  onSubmitQuiz,
  outcome,
  murajaahCount,
  onRepeatMurajaah,
}: {
  item: DzikirItem;
  phase: 'tikrar' | 'quiz' | 'done';
  tapCount: number;
  isPeeking: boolean;
  onPeekChange: (v: boolean) => void;
  onIncrementTap: () => void;
  onDoneTap: () => void;
  questions: HafalanQuizQuestion[];
  answers: Record<string, number | number[]>;
  onChangeAnswer: (qId: string, val: number | number[]) => void;
  submitting: boolean;
  onSubmitQuiz: () => void;
  outcome: HafalanQuizGrade | null;
  murajaahCount: number;
  onRepeatMurajaah: () => void;
}) {
  if (phase === 'tikrar') {
    const inBlurZone = shouldBlurAtCount(tapCount, TARGET_MURAJAAH);
    const effectiveBlur = inBlurZone && !isPeeking;

    return (
      <div className="space-y-4">
        <article className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
              Tahap 1/2 · Gabung Seluruh Lafaz ({TARGET_MURAJAAH}×)
            </span>
          </div>
          <p className="mb-3 text-xs text-slate-500">
            Baca seluruh lafaz {TARGET_MURAJAAH}× untuk menyegarkan hafalan, Kak, lalu lanjut 3 soal
            kilat.
          </p>

          <WordByWordText
            penggalan={item.penggalan}
            item={item}
            mode="tap"
            blur={effectiveBlur}
          />

          {inBlurZone && (
            <div className="mt-3">
              <PeekHoldButton isPeeking={isPeeking} onPeekChange={onPeekChange} />
            </div>
          )}
        </article>

        <TapCounter
          target={TARGET_MURAJAAH}
          count={tapCount}
          onIncrement={onIncrementTap}
          onDone={onDoneTap}
          hint="Ketuk setiap selesai membaca seluruh lafaz"
        />
      </div>
    );
  }

  if (phase === 'quiz') {
    const answeredCount = questions.filter((q) => isQuestionAnswered(q, answers[q.id])).length;
    const allAnswered = answeredCount === questions.length;

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-emerald-800">
              Tahap 2/2 · 3 Soal Acak Murajaah
            </h2>
            <span className="text-xs font-semibold tabular-nums text-slate-500">
              {answeredCount}/{questions.length} terjawab
            </span>
          </div>
        </div>

        <QuizQuestionList
          questions={questions}
          answers={answers}
          onChangeAnswer={onChangeAnswer}
        />

        <Button
          type="button"
          disabled={!allAnswered || submitting}
          onClick={onSubmitQuiz}
          className="h-12 w-full rounded-2xl bg-emerald-700 text-sm font-bold text-white shadow-md hover:bg-emerald-800"
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Menyimpan murajaah...
            </>
          ) : (
            'Selesaikan Murajaah'
          )}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h2 className="mt-3 text-lg font-bold text-slate-800">
          Alhamdulillah, Kak — murajaah tuntas!
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {outcome
            ? `Benar ${outcome.correctCount} dari ${outcome.total} soal · `
            : ''}
          Total murajaah: <span className="font-semibold text-emerald-700">{murajaahCount}×</span>
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
          <Button asChild className="bg-[#800000] hover:bg-[#650000]">
            <Link href="/hafalan">Kembali ke Hafalanku</Link>
          </Button>
          <Button type="button" variant="outline" onClick={onRepeatMurajaah}>
            <RefreshCw className="mr-1.5 h-4 w-4" />
            Murajaah sekali lagi
          </Button>
        </div>
      </div>

      {outcome && outcome.wrongResults.length > 0 && (
        <WrongAnswersReview wrongResults={outcome.wrongResults} />
      )}
    </div>
  );
}

// ============================================================================
// Komponen Daftar Soal & Koreksi Jawaban Salah
// ============================================================================

function QuizQuestionList({
  questions,
  answers,
  onChangeAnswer,
}: {
  questions: HafalanQuizQuestion[];
  answers: Record<string, number | number[]>;
  onChangeAnswer: (questionId: string, val: number | number[]) => void;
}) {
  return (
    <div className="space-y-4">
      {questions.map((q, idx) => (
        <section
          key={q.id}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <div className="mb-2 flex items-center justify-between">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
              Soal {idx + 1}
            </span>
            <span className="text-[11px] text-slate-400">{labelJenisSoal(q.kind)}</span>
          </div>

          <p className="mb-3 text-sm font-semibold text-slate-800">{q.prompt}</p>

          {/* Konteks Lafaz Arab */}
          {q.kind === 'arti_kata' && q.contextTokens ? (
            <div
              dir="rtl"
              lang="ar"
              className="mb-4 rounded-xl bg-slate-50 p-3.5 text-right font-arabic text-2xl leading-[2.3]"
            >
              {q.contextTokens.map((tok, tIdx) => (
                <span key={tIdx}>
                  {tIdx > 0 && ' '}
                  <span
                    className={
                      tIdx === q.targetWordIndex
                        ? 'rounded-lg bg-[#D4AF37]/30 px-2 py-0.5 text-[#800000] ring-1 ring-[#D4AF37]'
                        : undefined
                    }
                  >
                    {tok}
                  </span>
                </span>
              ))}
            </div>
          ) : q.kind === 'lengkapi_lafaz' && q.contextTokens ? (
            <div
              dir="rtl"
              lang="ar"
              className="mb-4 rounded-xl bg-slate-50 p-3.5 text-right font-arabic text-2xl leading-[2.3]"
            >
              {q.contextTokens.map((tok, tIdx) => {
                const chosenIdx =
                  typeof answers[q.id] === 'number' ? (answers[q.id] as number) : -1;
                const chosenText =
                  chosenIdx >= 0 && chosenIdx < q.options.length ? q.options[chosenIdx] : null;
                return (
                  <span key={tIdx}>
                    {tIdx > 0 && ' '}
                    {tIdx === q.targetWordIndex ? (
                      <span className="inline-block min-w-[3.5rem] rounded-lg border border-dashed border-[#800000]/50 bg-[#800000]/5 px-2.5 py-0.5 text-center text-[#800000]">
                        {chosenText ?? '……'}
                      </span>
                    ) : (
                      <span>{tok}</span>
                    )}
                  </span>
                );
              })}
            </div>
          ) : q.arabicContext ? (
            <p
              dir="rtl"
              lang="ar"
              className="mb-4 rounded-xl bg-slate-50 p-3.5 text-right font-arabic text-2xl leading-[2.3]"
            >
              {q.arabicContext}
            </p>
          ) : null}

          {/* Input Pilihan */}
          {q.kind === 'urutkan_penggalan' ? (
            <UrutkanPenggalanInput
              options={q.options}
              selected={Array.isArray(answers[q.id]) ? (answers[q.id] as number[]) : []}
              onChange={(next) => onChangeAnswer(q.id, next)}
            />
          ) : (
            <div
              className={cn(
                'grid gap-2',
                q.kind === 'lengkapi_lafaz' ? 'grid-cols-2' : 'grid-cols-1'
              )}
            >
              {q.options.map((opt, optIdx) => {
                const selected = answers[q.id] === optIdx;
                const isArabicOption = q.kind === 'lengkapi_lafaz';
                return (
                  <button
                    key={optIdx}
                    type="button"
                    dir={isArabicOption ? 'rtl' : 'ltr'}
                    lang={isArabicOption ? 'ar' : 'id'}
                    aria-pressed={selected}
                    onClick={() => onChangeAnswer(q.id, optIdx)}
                    className={cn(
                      'rounded-xl border px-3.5 py-2.5 transition-all',
                      isArabicOption
                        ? 'text-center font-arabic text-xl leading-relaxed'
                        : 'text-left text-sm leading-snug',
                      selected
                        ? 'border-[#800000] bg-[#800000]/10 font-semibold text-[#800000] ring-1 ring-[#800000]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#800000]/30'
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}

function UrutkanPenggalanInput({
  options,
  selected,
  onChange,
}: {
  options: string[];
  selected: number[];
  onChange: (next: number[]) => void;
}) {
  const toggleOption = (optIdx: number) => {
    const pos = selected.indexOf(optIdx);
    if (pos >= 0) {
      // Ketuk ulang untuk melepas pilihan tersebut
      onChange(selected.filter((v) => v !== optIdx));
    } else {
      onChange([...selected, optIdx]);
    }
  };

  return (
    <div className="space-y-3">
      {/* Area urutan yang sudah dipilih */}
      <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-3">
        <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
          <span>
            Urutan pilihan Kak ({selected.length}/{options.length})
          </span>
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="font-semibold text-[#800000] hover:underline"
            >
              Ulangi susunan
            </button>
          )}
        </div>
        {selected.length === 0 ? (
          <p className="py-2 text-center text-xs text-slate-400">
            Ketuk penggalan di bawah satu per satu mulai dari penggalan pertama.
          </p>
        ) : (
          <ol className="space-y-1.5">
            {selected.map((optIdx, orderIdx) => (
              <li key={`${optIdx}-${orderIdx}`}>
                <button
                  type="button"
                  onClick={() => toggleOption(optIdx)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-[#800000]/30 bg-white px-3 py-2 text-right shadow-sm hover:border-rose-300"
                >
                  <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#800000] text-[11px] font-bold text-white">
                    {orderIdx + 1}
                  </span>
                  <span dir="rtl" lang="ar" className="flex-1 font-arabic text-lg leading-relaxed">
                    {options[optIdx]}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Pilihan penggalan acak */}
      <div className="space-y-2">
        {options.map((opt, optIdx) => {
          const orderPos = selected.indexOf(optIdx);
          const isChosen = orderPos >= 0;
          return (
            <button
              key={optIdx}
              type="button"
              onClick={() => toggleOption(optIdx)}
              aria-pressed={isChosen}
              className={cn(
                'flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-right transition-all',
                isChosen
                  ? 'border-emerald-300 bg-emerald-50/60 text-slate-400'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-[#800000]/30'
              )}
            >
              <span
                className={cn(
                  'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  isChosen
                    ? 'bg-emerald-600 text-white'
                    : 'border border-slate-300 text-slate-400'
                )}
              >
                {isChosen ? orderPos + 1 : '·'}
              </span>
              <span dir="rtl" lang="ar" className="flex-1 font-arabic text-xl leading-[2.1]">
                {opt}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function WrongAnswersReview({
  wrongResults,
}: {
  wrongResults: HafalanQuizGrade['wrongResults'];
}) {
  if (wrongResults.length === 0) return null;
  return (
    <section className="space-y-2.5">
      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
        Koreksi Jawaban ({wrongResults.length})
      </h3>
      <ul className="space-y-2.5">
        {wrongResults.map((w) => (
          <li
            key={w.questionId}
            className="rounded-2xl border border-rose-200/80 bg-white p-4 text-xs shadow-sm"
          >
            <p className="font-semibold text-slate-700">{w.prompt}</p>
            {w.arabicContext && (
              <p
                dir="rtl"
                lang="ar"
                className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-right font-arabic text-xl leading-[2.1]"
              >
                {w.arabicContext}
              </p>
            )}
            <div className="mt-2.5 space-y-1">
              <p className="text-rose-700">
                <span className="font-semibold">Jawaban Kak:</span> {w.userAnswerLabel}
              </p>
              <p className="text-emerald-700">
                <span className="font-semibold">Jawaban benar:</span> {w.correctLabel}
              </p>
              <p className="text-slate-600">
                <span className="font-semibold">Arti yang benar:</span> {w.correctMeaning}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function labelJenisSoal(kind: HafalanQuizQuestion['kind']): string {
  switch (kind) {
    case 'lengkapi_lafaz':
      return 'Lengkapi lafaz';
    case 'urutkan_penggalan':
      return 'Urutkan penggalan';
    case 'arti_kata':
      return 'Arti per kata';
    case 'terjemah_penggalan':
      return 'Terjemah penggalan';
  }
}
