'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Loader2, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import { itemsForSesi } from '@/lib/doa-dzikir';
import type { DzikirSesi } from '@/lib/doa-dzikir';
import { SESI_SELESAI_EVENT, STORE_KEYS, type SesiSelesaiDetail } from '@/lib/doa-dzikir/local-store';
import {
  cleanOldProgress,
  completedCount,
  localDay,
  readProgress,
  writeProgress,
  type DzikirProgress,
} from '@/lib/doa-dzikir/progress';
import { ArtiToggle, DzikirCard } from './dzikir-card';
import { usePersistedFlag, useViewer } from './hooks';
import { DraftNotice, EmptyReview, PageHeader } from './page-header';
import { TapCounter } from './tap-counter';

const ADVANCE_DELAY_MS = 700;

export interface DzikirReaderProps {
  sesi: DzikirSesi;
  /** Dipanggil sekali saat sesi berubah menjadi tuntas (T4 menyambungkannya ke Mutabaah). */
  onSesiSelesai?: (sesiId: string) => void;
}

export function DzikirReader({ sesi, onSesiSelesai }: DzikirReaderProps) {
  const { isAdmin, isLoading } = useViewer();
  const entries = useMemo(() => itemsForSesi(sesi, isAdmin), [sesi, isAdmin]);
  const [day, setDay] = useState<string>();
  const [progress, setProgress] = useState<DzikirProgress>({ index: 0, counts: {} });
  const [showArti, setShowArti] = usePersistedFlag(STORE_KEYS.arti, false);
  const [showLatin, setShowLatin] = usePersistedFlag(STORE_KEYS.dzikirLatin, true);
  const [showTerjemah, setShowTerjemah] = usePersistedFlag(STORE_KEYS.dzikirTerjemah, true);
  const advanceTimer = useRef<ReturnType<typeof setTimeout>>();

  // Muat progres hari ini setelah daftar butir pasti (status admin sudah diketahui).
  useEffect(() => {
    if (isLoading) return;
    const today = localDay();
    cleanOldProgress(today);
    setDay(today);
    setProgress(readProgress(today, sesi.id, entries));
  }, [isLoading, sesi.id, entries]);

  useEffect(() => () => clearTimeout(advanceTimer.current), []);

  const update = useCallback(
    (fn: (p: DzikirProgress) => DzikirProgress) => {
      setProgress((prev) => {
        const next = fn(prev);
        if (day) writeProgress(day, sesi.id, next);
        return next;
      });
    },
    [day, sesi.id]
  );

  const done = completedCount(progress, entries);
  const finished = entries.length > 0 && done === entries.length;
  const wasFinished = useRef<boolean>();

  useEffect(() => {
    if (!day) return;
    // Pemuatan awal hanya mencatat keadaan; event dipancarkan saat berubah menjadi tuntas.
    if (wasFinished.current === false && finished) {
      onSesiSelesai?.(sesi.id);
      const detail: SesiSelesaiDetail = { sesiId: sesi.id, day, mutabaahActivityId: sesi.mutabaahActivityId };
      window.dispatchEvent(new CustomEvent(SESI_SELESAI_EVENT, { detail }));
    }
    wasFinished.current = finished;
  }, [finished, day, sesi.id, sesi.mutabaahActivityId, onSesiSelesai]);

  const goTo = (index: number) => {
    clearTimeout(advanceTimer.current);
    update((p) => ({ ...p, index: Math.max(0, Math.min(entries.length - 1, index)) }));
  };

  if (isLoading || !day) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-slate-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  const header = (
    <PageHeader title={sesi.judul} subtitle={sesi.waktu} backHref="/dzikir" backLabel="Kembali ke daftar sesi" />
  );

  if (entries.length === 0) {
    return (
      <>
        {header}
        <EmptyReview />
      </>
    );
  }

  if (finished) {
    return (
      <>
        {header}
        <div className="rounded-2xl border border-emerald-200 bg-white px-4 py-10 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h2 className="mt-3 text-lg font-bold text-slate-800">Sesi selesai</h2>
          <p className="mt-1 text-sm text-slate-500">
            {entries.length} bacaan {sesi.judul.toLowerCase()} tuntas hari ini. Barakallahu fiiki.
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button asChild className="bg-[#800000] hover:bg-[#650000]">
              <Link href="/dzikir">Kembali ke daftar sesi</Link>
            </Button>
            <Button variant="outline" onClick={() => update(() => ({ index: 0, counts: {} }))}>
              <RotateCcw className="mr-1.5 h-4 w-4" />
              Baca ulang
            </Button>
          </div>
        </div>
      </>
    );
  }

  const index = Math.min(progress.index, entries.length - 1);
  const entry = entries[index];
  const count = progress.counts[entry.item.id] || 0;

  const increment = () =>
    update((p) => ({
      ...p,
      counts: { ...p.counts, [entry.item.id]: Math.min(entry.ulang, (p.counts[entry.item.id] || 0) + 1) },
    }));

  const onItemDone = () => {
    clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => {
      update((p) => {
        // Lompat ke butir berikutnya yang belum tuntas (bila ada).
        for (let step = 1; step <= entries.length; step++) {
          const j = (index + step) % entries.length;
          if ((p.counts[entries[j].item.id] || 0) < entries[j].ulang) return { ...p, index: j };
        }
        return p;
      });
    }, ADVANCE_DELAY_MS);
  };

  return (
    <>
      {header}
      {isAdmin && entries.some((e) => e.item.status === 'draft') && <DraftNotice />}

      <div className="mb-3 space-y-1.5">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>
            Bacaan {index + 1} dari {entries.length}
          </span>
          <span>{done} tuntas</span>
        </div>
        <Progress value={(done / entries.length) * 100} className="h-1.5 bg-slate-200" indicatorClassName="bg-[#800000]" />
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="mb-3 text-base font-bold text-slate-800">{entry.item.judul}</h2>
        <DzikirCard
          item={entry.item}
          penggalan={entry.penggalan}
          showArti={showArti}
          showLatin={showLatin}
          showTerjemah={showTerjemah}
        />
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
          <ArtiToggle checked={showArti} onChange={setShowArti} />
          <ToggleChip label="Latin" active={showLatin} onClick={() => setShowLatin(!showLatin)} />
          <ToggleChip label="Terjemah" active={showTerjemah} onClick={() => setShowTerjemah(!showTerjemah)} />
        </div>
      </article>

      <div className="sticky bottom-0 -mx-4 mt-4 bg-gradient-to-t from-[#F8FAFC] via-[#F8FAFC] to-transparent px-4 pb-4 pt-6">
        <TapCounter target={entry.ulang} count={count} onIncrement={increment} onDone={onItemDone} />
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Button variant="outline" size="sm" disabled={index === 0} onClick={() => goTo(index - 1)}>
            <ChevronLeft className="mr-1 h-4 w-4" />
            Mundur
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={count === 0}
            onClick={() => {
              clearTimeout(advanceTimer.current);
              update((p) => ({ ...p, counts: { ...p.counts, [entry.item.id]: 0 } }));
            }}
          >
            <RotateCcw className="mr-1 h-4 w-4" />
            Reset
          </Button>
          <Button variant="outline" size="sm" disabled={index === entries.length - 1} onClick={() => goTo(index + 1)}>
            Lewati
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      </div>
    </>
  );
}

function ToggleChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1 text-xs font-medium',
        active ? 'border-[#800000]/30 bg-[#800000]/5 text-[#800000]' : 'border-slate-200 text-slate-400 line-through'
      )}
    >
      {label}
    </button>
  );
}
