'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Headphones,
  Lock,
  Minus,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  getMetaThreshold,
  PASS_THRESHOLD,
  PREP_LISTEN_THRESHOLD,
} from '@/lib/tikrar-steps';
import {
  MUSHAF_BLOCK_COLOR_STYLE,
  type BlockId,
} from '@/components/tikrar/tikrar-madinah-mushaf';
import {
  MURAJAAH_TARGET_PRESETS,
  type MurajaahRecord,
} from '@/hooks/use-tikrar-murajaah-store';

export type ZiyadahDockSelection =
  | { kind: 'block'; blockId: BlockId; tab: 'listen' | 'a' | 'b' | 'combined' }
  | { kind: 'meta'; metaKey: '1_2' | '2_3' | '1_2_3' | '3_4' | '2_3_4' | '1_2_3_4' };

export const META_STEP_LABELS: Record<
  '1_2' | '2_3' | '1_2_3' | '3_4' | '2_3_4' | '1_2_3_4',
  { short: string; full: string; blocks: BlockId[] }
> = {
  '1_2': { short: 'TM1+2', full: 'Gabung TM1 & TM2 (Blok A+B)', blocks: [1, 2] },
  '2_3': { short: 'TM2+3', full: 'Gabung TM2 & TM3 (Blok B+C)', blocks: [2, 3] },
  '1_2_3': { short: 'TM1–3', full: 'Gabung TM1–TM3 (Blok A–C)', blocks: [1, 2, 3] },
  '3_4': { short: 'TM3+4', full: 'Gabung TM3 & TM4 (Blok C+D)', blocks: [3, 4] },
  '2_3_4': { short: 'TM2–4', full: 'Gabung TM2–TM4 (Blok B–D)', blocks: [2, 3, 4] },
  '1_2_3_4': { short: 'TM1–4', full: 'Gabung 1 Halaman (TM1–TM4 / Blok A–D)', blocks: [1, 2, 3, 4] },
};

/**
 * Posisi mengambang penuh di atas BottomNav + tombol bulat menonjol "HI NGAJI" (-top-4)
 * dengan latar putih solid (bg-white) agar semua tombol aksi & counter 100% terlihat jelas.
 */
const DOCK_BASE_CLASS =
  'fixed bottom-[5.5rem] sm:bottom-[6rem] bottom-[calc(5.5rem_+_env(safe-area-inset-bottom))] sm:bottom-[calc(6rem_+_env(safe-area-inset-bottom))] left-2 right-2 sm:left-auto sm:right-6 sm:w-[468px] z-[45] rounded-2xl bg-white shadow-[0_-10px_35px_rgba(0,0,0,0.22)] p-2.5 sm:p-3 space-y-2 animate-in slide-in-from-bottom-4 duration-200';

function LongPressActionBtn({
  disabled,
  onStep,
  className,
  children,
}: {
  disabled?: boolean;
  onStep: (delta: number) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didLongPressRef = useRef(false);

  const clearTimers = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    if (intervalRef.current) clearInterval(intervalRef.current);
    timeoutRef.current = null;
    intervalRef.current = null;
  };

  useEffect(() => clearTimers, []);

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(e) => {
        if (disabled || e.button !== 0) return;
        didLongPressRef.current = false;
        clearTimers();
        timeoutRef.current = setTimeout(() => {
          didLongPressRef.current = true;
          onStep(5);
          intervalRef.current = setInterval(() => {
            onStep(5);
          }, 380);
        }, 520);
      }}
      onPointerUp={clearTimers}
      onPointerLeave={clearTimers}
      onPointerCancel={clearTimers}
      onClick={() => {
        if (disabled) return;
        if (didLongPressRef.current) {
          didLongPressRef.current = false;
          return;
        }
        onStep(1);
      }}
      className={className}
    >
      {children}
    </button>
  );
}

export interface TikrarBlockCounterDockProps {
  open: boolean;
  onClose: () => void;
  page: number;
  /** 'murajaah' bila halaman sudah hafal (kecuali user menyalakan latihan ulang 40x), 'ziyadah' bila halaman belum/sedang dihafal */
  effectiveMode: 'ziyadah' | 'murajaah';
  isPageMemorized: boolean;
  onTogglePractice40x?: (enable40x: boolean) => void;

  // --- Props Ziyadah ---
  ziyadahSelection: ZiyadahDockSelection;
  onChangeZiyadahSelection: (next: ZiyadahDockSelection) => void;
  blocksState: Record<
    BlockId,
    {
      a: { count: number };
      b: { count: number };
      combined: { count: number };
      listen: { count: number };
      understood?: boolean;
    }
  >;
  metaCounts: Record<string, number>;
  blockRanges: Record<BlockId, { full: string; subA: string; subB: string }>;
  isBlockLocked: (bId: BlockId) => boolean;
  blockLockHint: (bId: BlockId) => string;
  isBlockListenDone: (bId: BlockId) => boolean;
  blockPlayback: { block: BlockId; verseIdx: number; loop: number } | null;
  onPlayBlockSimak: (bId: BlockId) => void;
  onStopBlockSimak: () => void;
  onAnswerComprehension: (bId: BlockId, understood: boolean) => void;
  onAdjustSubCount: (bId: BlockId, part: 'a' | 'b' | 'combined', delta: number) => void;
  canUndoSub: (bId: BlockId, part: 'a' | 'b' | 'combined') => boolean;
  isMetaLocked: (metaKey: string) => boolean;
  onAdjustMetaCount: (metaKey: string, delta: number) => void;
  canUndoMeta: (metaKey: string) => boolean;
  isSubHidden: boolean;
  onToggleSubHidden: () => void;
  showTranslation: boolean;
  onToggleTranslation: () => void;
  showPerKata: boolean;
  onTogglePerKata: () => void;
  isExamReady: boolean;
  pageLockReason: string | null;
  onRequestResetCounter?: (key: string, label: string) => void;

  // --- Props Murajaah ---
  murajaahBlockId: BlockId;
  onSelectMurajaahBlock: (bId: BlockId) => void;
  murajaahGranularity: 'block' | 'page';
  onChangeMurajaahGranularity: (g: 'block' | 'page') => void;
  murajaahRecord: MurajaahRecord;
  onSetMurajaahTarget: (reps: number) => void;
  onIncrementMurajaahBlock: (bId: BlockId) => void;
  onDecrementMurajaahBlock: (bId: BlockId) => void;
  onIncrementMurajaahPage: () => void;
  onDecrementMurajaahPage: () => void;
  onResetMurajaahCycle: () => void;
  isMurajaahBlockHidden: boolean;
  onToggleMurajaahBlockHidden: () => void;
  onPlayMurajaahBlockAudio: (bId: BlockId) => void;
  isAudioPlaying: boolean;
  onStopAudio: () => void;
  nextWirdPage?: number | null;
  onJumpToPage?: (nextP: number) => void;
}

export function TikrarBlockCounterDock({
  open,
  onClose,
  page,
  effectiveMode,
  isPageMemorized,
  onTogglePractice40x,
  ziyadahSelection,
  onChangeZiyadahSelection,
  blocksState,
  metaCounts,
  blockRanges,
  isBlockLocked,
  blockLockHint,
  isBlockListenDone,
  blockPlayback,
  onPlayBlockSimak,
  onStopBlockSimak,
  onAnswerComprehension,
  onAdjustSubCount,
  canUndoSub,
  isMetaLocked,
  onAdjustMetaCount,
  canUndoMeta,
  isSubHidden,
  onToggleSubHidden,
  showTranslation,
  onToggleTranslation,
  showPerKata,
  onTogglePerKata,
  isExamReady,
  pageLockReason,
  onRequestResetCounter,
  murajaahBlockId,
  onSelectMurajaahBlock,
  murajaahGranularity,
  onChangeMurajaahGranularity,
  murajaahRecord,
  onSetMurajaahTarget,
  onIncrementMurajaahBlock,
  onDecrementMurajaahBlock,
  onIncrementMurajaahPage,
  onDecrementMurajaahPage,
  onResetMurajaahCycle,
  isMurajaahBlockHidden,
  onToggleMurajaahBlockHidden,
  onPlayMurajaahBlockAudio,
  isAudioPlaying,
  onStopAudio,
  nextWirdPage,
  onJumpToPage,
}: TikrarBlockCounterDockProps) {
  if (!open) return null;

  // =========================================================================
  // MODE 2: AUTO MURAJAAH DOCK (Halaman Sudah Hafal)
  // =========================================================================
  if (effectiveMode === 'murajaah') {
    const bStyle = MUSHAF_BLOCK_COLOR_STYLE[murajaahBlockId];
    const target = murajaahRecord.targetReps || 5;
    const blockCount = Number(murajaahRecord.blockCounts?.[String(murajaahBlockId)]) || 0;
    const pageCount = murajaahRecord.currentCount || 0;
    const activeCount = murajaahGranularity === 'block' ? blockCount : pageCount;
    const isBlockFull = murajaahGranularity === 'block' && blockCount >= target;
    const nextUnfinishedBlock = ([1, 2, 3, 4] as const).find(
      (b) => (Number(murajaahRecord.blockCounts?.[String(b)]) || 0) < target
    );

    return (
      <div
        role="region"
        aria-label={`Counter Siklus Muraja'ah Halaman ${page}`}
        className={cn(DOCK_BASE_CLASS, 'border-2 border-emerald-700')}
      >
        {/* Baris Atas: Judul TM / Halaman + Siklus + Tutup */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={cn(
                'inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[10px] font-black shrink-0',
                bStyle.startTagClass
              )}
            >
              {murajaahGranularity === 'block' ? bStyle.tmWithBlock : `Hal. ${page}`}
            </span>
            <span className="text-xs font-black text-stone-900 truncate">
              Muraja&apos;ah{' '}
              {murajaahGranularity === 'block'
                ? `${bStyle.tmLabel} (${blockRanges[murajaahBlockId]?.full || bStyle.name})`
                : '1 Halaman Penuh'}
            </span>
            <Badge className="bg-emerald-100 text-emerald-900 hover:bg-emerald-100 border border-emerald-300 text-[9.5px] font-black shrink-0">
              Siklus #{murajaahRecord.cycleCount || 0}
            </Badge>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel counter"
            className="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Strip Pilih TM1 / TM2 / TM3 / TM4 atau 1 Halaman */}
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <div className="flex items-center gap-1 flex-1 min-w-0">
            {([1, 2, 3, 4] as const).map((bId) => {
              const st = MUSHAF_BLOCK_COLOR_STYLE[bId];
              const c = Number(murajaahRecord.blockCounts?.[String(bId)]) || 0;
              const isSel = murajaahGranularity === 'block' && murajaahBlockId === bId;
              return (
                <button
                  key={`m-dock-b-${bId}`}
                  type="button"
                  onClick={() => {
                    onChangeMurajaahGranularity('block');
                    onSelectMurajaahBlock(bId);
                  }}
                  title={st.tmWithBlock}
                  className={cn(
                    'flex-1 px-1.5 py-1 rounded-lg border text-[10px] font-black transition-all truncate text-center',
                    isSel ? st.chipActiveClass : st.chipClass
                  )}
                >
                  {st.tmLabel} • {c}/{target}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => onChangeMurajaahGranularity('page')}
              className={cn(
                'px-2 py-1 rounded-lg border text-[10px] font-black transition-all shrink-0',
                murajaahGranularity === 'page'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              )}
            >
              1 Hal ({pageCount}/{target})
            </button>
          </div>
        </div>

        {/* Tombol Utama Counter Siklus */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={activeCount <= 0}
            onClick={() =>
              murajaahGranularity === 'block'
                ? onDecrementMurajaahBlock(murajaahBlockId)
                : onDecrementMurajaahPage()
            }
            aria-label="Kurangi 1 putaran"
            className="w-10 h-10 sm:h-11 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-700 font-black flex items-center justify-center disabled:opacity-40 shrink-0"
          >
            <Minus className="w-4 h-4" />
          </button>

          {isBlockFull && nextUnfinishedBlock ? (
            <button
              type="button"
              onClick={() => onSelectMurajaahBlock(nextUnfinishedBlock)}
              className="flex-1 h-10 sm:h-11 rounded-xl bg-amber-500 hover:bg-amber-600 text-stone-950 font-black text-xs px-3.5 flex items-center justify-between shadow-sm transition-all"
            >
              <span>
                {bStyle.tmLabel} Tuntas ✓ • Lanjut{' '}
                {MUSHAF_BLOCK_COLOR_STYLE[nextUnfinishedBlock].tmWithBlock}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                murajaahGranularity === 'block'
                  ? onIncrementMurajaahBlock(murajaahBlockId)
                  : onIncrementMurajaahPage()
              }
              className="flex-1 h-10 sm:h-11 rounded-xl bg-emerald-700 hover:bg-emerald-800 active:scale-[0.98] text-white font-black text-xs px-3.5 flex items-center justify-between shadow-sm transition-all touch-manipulation"
            >
              <span>
                {murajaahGranularity === 'block'
                  ? `Ulang ${bStyle.tmLabel} (Blok ${bStyle.letter}) +1`
                  : `Ulang Hal. ${page} (+1)`}
              </span>
              <span className="bg-white/20 px-2.5 py-0.5 rounded-full text-xs font-black tabular-nums">
                {activeCount} / {target}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMurajaahBlockHidden}
            title={isMurajaahBlockHidden ? 'Tampilkan teks ayat' : 'Sembunyikan teks TM (Bil-Ghaib)'}
            className={cn(
              'h-10 sm:h-11 px-2.5 rounded-xl border text-[10.5px] font-black flex items-center gap-1 shrink-0 transition-colors',
              isMurajaahBlockHidden
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
            )}
          >
            {isMurajaahBlockHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span className="hidden xs:inline">{isMurajaahBlockHidden ? 'Intip' : 'Tutup'}</span>
          </button>
        </div>

        {/* Baris Bawah: Target Preset (3x/5x/10x), Audio TM, Reset Putaran, atau Latih Ulang 40x */}
        <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-stone-100 text-[10px]">
          <div className="flex items-center gap-1">
            <span className="font-bold text-stone-500">Target:</span>
            {MURAJAAH_TARGET_PRESETS.map((n) => (
              <button
                key={`preset-${n}`}
                type="button"
                onClick={() => onSetMurajaahTarget(n)}
                className={cn(
                  'px-1.5 py-0.5 rounded font-black border transition-colors',
                  target === n
                    ? 'bg-emerald-700 text-white border-emerald-700'
                    : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                )}
              >
                {n}x
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                isAudioPlaying ? onStopAudio() : onPlayMurajaahBlockAudio(murajaahBlockId)
              }
              className="px-2 py-0.5 rounded border border-stone-200 bg-stone-50 hover:bg-stone-100 font-bold text-stone-700 inline-flex items-center gap-1"
            >
              {isAudioPlaying ? <Pause className="w-2.5 h-2.5" /> : <Play className="w-2.5 h-2.5" />}
              <span>Audio</span>
            </button>
            {(pageCount > 0 || blockCount > 0) && (
              <button
                type="button"
                onClick={onResetMurajaahCycle}
                title="Mulai putaran siklus baru dari 0"
                className="px-2 py-0.5 rounded border border-stone-200 bg-stone-50 hover:bg-stone-100 font-bold text-stone-600"
              >
                Reset
              </button>
            )}
            {nextWirdPage && onJumpToPage && (
              <button
                type="button"
                onClick={() => onJumpToPage(nextWirdPage)}
                className="px-2 py-0.5 rounded bg-amber-100 text-amber-950 font-black inline-flex items-center gap-0.5"
              >
                <span>Muraja&apos;ah Hal. {nextWirdPage}</span>
                <ArrowRight className="w-2.5 h-2.5" />
              </button>
            )}
            {onTogglePractice40x && (
              <button
                type="button"
                onClick={() => onTogglePractice40x(true)}
                className="px-2 py-0.5 rounded border border-primary/25 text-primary hover:bg-primary/5 font-bold"
                title="Gunakan counter 40x Ziyadah untuk menguatkan ulang halaman ini"
              >
                40x
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODE 1: AUTO ZIYADAH 40X DOCK (Halaman Belum / Sedang Dihafal)
  // =========================================================================
  if (ziyadahSelection.kind === 'meta') {
    const mk = ziyadahSelection.metaKey;
    const metaInfo = META_STEP_LABELS[mk];
    const count = Number(metaCounts[mk]) || 0;
    const threshold = getMetaThreshold(mk);
    const locked = Boolean(pageLockReason) || isMetaLocked(mk);
    const isDone = count >= threshold;

    return (
      <div
        role="region"
        aria-label={`Counter ${metaInfo.full}`}
        className={cn(DOCK_BASE_CLASS, 'border-2 border-primary')}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[10px] font-black bg-primary text-white shrink-0">
              {metaInfo.short}
            </span>
            <span className="text-xs font-black text-stone-900 truncate">{metaInfo.full}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel counter"
            className="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pilihan Semua Langkah Sambung Antar-TM */}
        <div className="grid grid-cols-6 gap-1">
          {(['1_2', '2_3', '3_4', '1_2_3', '2_3_4', '1_2_3_4'] as const).map((k) => {
            const inf = META_STEP_LABELS[k];
            const c = Number(metaCounts[k]) || 0;
            const th = getMetaThreshold(k);
            const lk = isMetaLocked(k);
            const active = k === mk;
            return (
              <button
                key={`meta-tab-${k}`}
                type="button"
                onClick={() => onChangeZiyadahSelection({ kind: 'meta', metaKey: k })}
                title={inf.full}
                className={cn(
                  'py-1 px-1 rounded-lg border text-[9px] sm:text-[9.5px] font-black text-center transition-all truncate',
                  active
                    ? 'bg-primary text-white border-primary'
                    : c >= th
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                    : lk
                    ? 'bg-stone-50 text-stone-400 border-stone-200'
                    : 'bg-amber-50 text-amber-950 border-amber-300'
                )}
              >
                {inf.short} {c}/{th}
              </button>
            );
          })}
        </div>

        {locked ? (
          <div className="rounded-xl bg-stone-100 border border-stone-200 px-3 py-2 flex items-center gap-2 text-xs font-bold text-stone-700">
            <Lock className="w-4 h-4 text-stone-500 shrink-0" />
            <span>
              {pageLockReason ||
                `Tuntaskan TM prasyarat (${metaInfo.short}) terlebih dahulu untuk membuka sambungan ini.`}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!canUndoMeta(mk)}
              onClick={() => onAdjustMetaCount(mk, -1)}
              aria-label="Kurangi 1"
              className="w-10 h-10 sm:h-11 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-700 font-black flex items-center justify-center disabled:opacity-35 shrink-0"
            >
              <Minus className="w-4 h-4" />
            </button>

            <LongPressActionBtn
              onStep={(d) => onAdjustMetaCount(mk, d)}
              className={cn(
                'flex-1 h-10 sm:h-11 rounded-xl font-black text-xs px-3.5 flex items-center justify-between shadow-sm transition-all touch-manipulation select-none active:scale-[0.98]',
                isDone
                  ? 'bg-[#D4AF37] text-stone-950 hover:bg-[#D4AF37]/90'
                  : 'bg-primary text-white hover:bg-primary/90'
              )}
            >
              <span>
                {isDone ? `${metaInfo.short} Tuntas ✓ (+1 / Tahan +5)` : `Ketuk ${metaInfo.short} (+1 • Tahan +5)`}
              </span>
              <span className="bg-black/15 px-2.5 py-0.5 rounded-full text-xs font-black tabular-nums">
                {count} / {threshold}
              </span>
            </LongPressActionBtn>

            <button
              type="button"
              onClick={onToggleSubHidden}
              title={isSubHidden ? 'Intip teks TM' : 'Sembunyikan teks TM (Bil-Ghaib)'}
              className={cn(
                'h-10 sm:h-11 px-2.5 rounded-xl border text-[10.5px] font-black flex items-center gap-1 shrink-0',
                isSubHidden
                  ? 'bg-stone-900 text-white border-stone-900'
                  : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
              )}
            >
              {isSubHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span className="hidden xs:inline">{isSubHidden ? 'Intip' : 'Tutup'}</span>
            </button>
          </div>
        )}

        {isExamReady && (
          <div className="pt-1 border-t border-stone-100 flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-black text-emerald-800 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 text-[#D4AF37]" /> 22/22 Langkah Tuntas!
            </span>
            <Button
              asChild
              size="sm"
              className="h-8 px-3 rounded-xl bg-[#D4AF37] hover:bg-[#D4AF37]/90 text-stone-950 font-black text-[11px]"
            >
              <Link href={`/tikrar/ujian?page=${page}`}>
                Ujian 60 Soal <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    );
  }

  // Ziyadah Single TM (TM1 / TM2 / TM3 / TM4)
  const bId = ziyadahSelection.blockId;
  const tab = ziyadahSelection.tab;
  const bStyle = MUSHAF_BLOCK_COLOR_STYLE[bId];
  const bState = blocksState[bId] || {
    a: { count: 0 },
    b: { count: 0 },
    combined: { count: 0 },
    listen: { count: 0 },
  };
  const listenCount = Number(bState.listen?.count) || 0;
  const listenDone = isBlockListenDone(bId);
  const blockOrderLocked = Boolean(pageLockReason) || isBlockLocked(bId);
  const needsComprehension =
    listenDone &&
    bState.understood !== true &&
    (bState.understood === false || (bState.a?.count || 0) === 0);
  const isPlayingThisBlock = blockPlayback?.block === bId;

  const subACount = Number(bState.a?.count) || 0;
  const subBCount = Number(bState.b?.count) || 0;
  const combCount = Number(bState.combined?.count) || 0;

  // Next meta step suggestion right after completing a block
  const nextMetaForBlock: Record<BlockId, '1_2' | '2_3' | '3_4' | null> = {
    1: null,
    2: '1_2',
    3: '2_3',
    4: '3_4',
  };
  const suggestedMeta = combCount >= PASS_THRESHOLD ? nextMetaForBlock[bId] : null;

  return (
    <div
      role="region"
      aria-label={`Counter ${bStyle.tmWithBlock} Halaman ${page}`}
      className={cn(DOCK_BASE_CLASS, 'border-2 border-primary')}
    >
      {/* Header Dock */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={cn(
              'inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[10px] font-black shrink-0',
              bStyle.startTagClass
            )}
          >
            {bStyle.tmWithBlock}
          </span>
          <span className="text-xs font-black text-stone-900 truncate">
            {tab === 'listen'
              ? `Simak Audio (${blockRanges[bId]?.full || bStyle.name})`
              : tab === 'a'
              ? `${bStyle.sub1Label} (${blockRanges[bId]?.subA || 'Bagian 1'})`
              : tab === 'b'
              ? `${bStyle.sub2Label} (${blockRanges[bId]?.subB || 'Bagian 2'})`
              : `Gabung ${bStyle.tmLabel} (${blockRanges[bId]?.full || 'Utuh'})`}
          </span>
          {bState.understood === true && (
            <Badge className="bg-emerald-50 text-emerald-800 hover:bg-emerald-50 border border-emerald-200 text-[9px] font-black shrink-0">
              Paham ✓
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {isPageMemorized && onTogglePractice40x && (
            <button
              type="button"
              onClick={() => onTogglePractice40x(false)}
              className="px-2 h-7 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-[10px] font-black"
              title="Kembali ke Counter Siklus Muraja'ah"
            >
              ← Muraja&apos;ah
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel counter"
            className="w-7 h-7 rounded-lg border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-600 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Sub-Step Tabs untuk TM Ini: Simak 5x | TMn-1 (40x) | TMn-2 (40x) | Gab TMn (40x) */}
      <div className="grid grid-cols-4 gap-1">
        <button
          type="button"
          onClick={() =>
            onChangeZiyadahSelection({ kind: 'block', blockId: bId, tab: 'listen' })
          }
          className={cn(
            'py-1.5 px-1 rounded-lg border text-[10px] font-black text-center transition-all truncate',
            tab === 'listen'
              ? 'bg-primary text-white border-primary'
              : listenDone
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-stone-50 text-stone-700 border-stone-200'
          )}
        >
          Simak {Math.min(PREP_LISTEN_THRESHOLD, listenCount)}/5 {listenDone ? '✓' : ''}
        </button>

        <button
          type="button"
          onClick={() => onChangeZiyadahSelection({ kind: 'block', blockId: bId, tab: 'a' })}
          className={cn(
            'py-1.5 px-1 rounded-lg border text-[10px] font-black text-center transition-all truncate',
            tab === 'a'
              ? 'bg-amber-100 text-amber-950 border-amber-500 ring-1 ring-amber-500/40'
              : subACount >= PASS_THRESHOLD
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-stone-50 text-stone-700 border-stone-200'
          )}
        >
          {bStyle.sub1Label} • {subACount}/40
        </button>

        <button
          type="button"
          onClick={() => onChangeZiyadahSelection({ kind: 'block', blockId: bId, tab: 'b' })}
          className={cn(
            'py-1.5 px-1 rounded-lg border text-[10px] font-black text-center transition-all truncate',
            tab === 'b'
              ? 'bg-amber-100 text-amber-950 border-amber-500 ring-1 ring-amber-500/40'
              : subBCount >= PASS_THRESHOLD
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-stone-50 text-stone-700 border-stone-200'
          )}
        >
          {bStyle.sub2Label} • {subBCount}/40
        </button>

        <button
          type="button"
          onClick={() =>
            onChangeZiyadahSelection({ kind: 'block', blockId: bId, tab: 'combined' })
          }
          className={cn(
            'py-1.5 px-1 rounded-lg border text-[10px] font-black text-center transition-all truncate',
            tab === 'combined'
              ? 'bg-amber-100 text-amber-950 border-amber-500 ring-1 ring-amber-500/40'
              : combCount >= PASS_THRESHOLD
              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
              : 'bg-stone-50 text-stone-700 border-stone-200'
          )}
        >
          Gab {bStyle.tmLabel} • {combCount}/40
        </button>
      </div>

      {/* Konten Aksi Berdasarkan Status Gembok / Simak / Pemahaman / Counter */}
      {blockOrderLocked ? (
        <div className="rounded-xl bg-stone-100 border border-stone-200 px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-4 h-4 text-stone-500 shrink-0" />
            <span className="text-[11px] font-bold text-stone-700 leading-snug">
              {pageLockReason || blockLockHint(bId)}
            </span>
          </div>
          {!pageLockReason && bId > 1 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                onChangeZiyadahSelection({
                  kind: 'block',
                  blockId: (bId - 1) as BlockId,
                  tab: 'a',
                })
              }
              className="h-8 px-2.5 rounded-lg text-[10.5px] font-black shrink-0"
            >
              {MUSHAF_BLOCK_COLOR_STYLE[(bId - 1) as BlockId].tmWithBlock}
            </Button>
          )}
        </div>
      ) : tab === 'listen' || !listenDone ? (
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <Button
              type="button"
              onClick={() => (isPlayingThisBlock ? onStopBlockSimak() : onPlayBlockSimak(bId))}
              className={cn(
                'flex-1 h-10 sm:h-11 rounded-xl font-black text-xs gap-2',
                isPlayingThisBlock
                  ? 'bg-rose-700 hover:bg-rose-800 text-white'
                  : listenDone
                  ? 'bg-[#D4AF37] hover:bg-[#D4AF37]/90 text-stone-950'
                  : 'bg-primary hover:bg-primary/90 text-white'
              )}
            >
              {isPlayingThisBlock ? (
                <>
                  <Pause className="w-4 h-4 fill-current" />
                  <span>Jeda Simak • Putaran {(blockPlayback?.loop ?? 0) + 1}/5</span>
                </>
              ) : (
                <>
                  <Headphones className="w-4 h-4" />
                  <span>
                    {listenDone
                      ? `Ulangi Simak ${bStyle.tmLabel} (5/5 ✓)`
                      : `Putar Simak ${bStyle.tmWithBlock} (${listenCount}/5)`}
                  </span>
                </>
              )}
            </Button>
            {listenDone && !needsComprehension && (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  onChangeZiyadahSelection({ kind: 'block', blockId: bId, tab: 'a' })
                }
                className="h-10 sm:h-11 px-3 rounded-xl font-black text-xs border-primary/30 text-primary"
              >
                Ke {bStyle.sub1Label} →
              </Button>
            )}
          </div>
          {!listenDone && (
            <p className="text-[10px] font-semibold text-stone-600 text-center leading-tight">
              Simak audio {bStyle.tmWithBlock} 5x sambil menyimak Mushaf di atas untuk membuka counter 40x.
            </p>
          )}
          {needsComprehension && !isPlayingThisBlock && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-2 space-y-1.5">
              <p className="text-[11px] font-bold text-amber-950 leading-snug">
                {bState.understood === false
                  ? `Silakan baca arti per kata / terjemahan ${bStyle.tmWithBlock}, lalu konfirmasi bila sudah paham:`
                  : `Alhamdulillah Simak 5x selesai! Apakah makna ayat ${bStyle.tmWithBlock} sudah dipahami?`}
              </p>
              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onAnswerComprehension(bId, true);
                    onChangeZiyadahSelection({ kind: 'block', blockId: bId, tab: 'a' });
                  }}
                  className="flex-1 h-8 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black"
                >
                  <Check className="w-3.5 h-3.5 mr-1" /> Sudah Paham, Buka Counter
                </Button>
                {bState.understood !== false && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onAnswerComprehension(bId, false);
                      if (!showTranslation) onToggleTranslation();
                      if (!showPerKata) onTogglePerKata();
                    }}
                    className="h-8 px-2.5 rounded-lg border-amber-400 bg-white text-amber-950 text-[10.5px] font-bold"
                  >
                    Lihat Arti Dulu
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      ) : needsComprehension ? (
        <div className="rounded-xl bg-amber-50 border border-amber-300 p-2 space-y-1.5">
          <p className="text-[11px] font-bold text-amber-950 leading-snug">
            Konfirmasi pemahaman makna {bStyle.tmWithBlock} terlebih dahulu sebelum menghitung 40x:
          </p>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              onClick={() => onAnswerComprehension(bId, true)}
              className="flex-1 h-8 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-black"
            >
              <Check className="w-3.5 h-3.5 mr-1" /> Sudah Paham Maknanya
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                onAnswerComprehension(bId, false);
                if (!showTranslation) onToggleTranslation();
                if (!showPerKata) onTogglePerKata();
              }}
              className="h-8 px-2.5 rounded-lg border-amber-400 bg-white text-amber-950 text-[10.5px] font-bold"
            >
              Buka Terjemah
            </Button>
          </div>
        </div>
      ) : (
        (() => {
          const activePart: 'a' | 'b' | 'combined' = tab;
          const partLocked =
            (activePart === 'b' && subACount < PASS_THRESHOLD) ||
            (activePart === 'combined' &&
              (subACount < PASS_THRESHOLD || subBCount < PASS_THRESHOLD));
          const curVal =
            activePart === 'a' ? subACount : activePart === 'b' ? subBCount : combCount;
          const isPartDone = curVal >= PASS_THRESHOLD;
          const partTitle =
            activePart === 'a'
              ? bStyle.sub1Label
              : activePart === 'b'
              ? bStyle.sub2Label
              : `Gabung ${bStyle.tmLabel}`;

          if (partLocked) {
            return (
              <div className="rounded-xl bg-stone-100 border border-stone-200 px-3 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lock className="w-4 h-4 text-stone-500 shrink-0" />
                  <span className="text-[11px] font-bold text-stone-700">
                    {activePart === 'b'
                      ? `Tuntaskan ${bStyle.sub1Label} (40x) terlebih dahulu.`
                      : `Tuntaskan ${bStyle.sub1Label} & ${bStyle.sub2Label} (40x) terlebih dahulu.`}
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    onChangeZiyadahSelection({
                      kind: 'block',
                      blockId: bId,
                      tab: subACount < PASS_THRESHOLD ? 'a' : 'b',
                    })
                  }
                  className="h-8 px-2.5 rounded-lg bg-primary text-white text-[10.5px] font-black shrink-0"
                >
                  Ke {subACount < PASS_THRESHOLD ? bStyle.sub1Label : bStyle.sub2Label}
                </Button>
              </div>
            );
          }

          return (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!canUndoSub(bId, activePart)}
                  onClick={() => onAdjustSubCount(bId, activePart, -1)}
                  aria-label="Kurangi 1"
                  className="w-10 h-10 sm:h-11 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-700 font-black flex items-center justify-center disabled:opacity-35 shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>

                <LongPressActionBtn
                  onStep={(delta) => onAdjustSubCount(bId, activePart, delta)}
                  className={cn(
                    'flex-1 h-10 sm:h-11 rounded-xl font-black text-xs px-3.5 flex items-center justify-between shadow-sm transition-all touch-manipulation select-none active:scale-[0.98]',
                    isPartDone
                      ? 'bg-[#D4AF37] text-stone-950 hover:bg-[#D4AF37]/90'
                      : 'bg-primary text-white hover:bg-primary/90'
                  )}
                >
                  <span>
                    {isPartDone
                      ? `${partTitle} Tuntas ✓ (+1 / Tahan +5)`
                      : `Ketuk Ulang ${partTitle} (+1 • Tahan +5)`}
                  </span>
                  <span className="bg-black/15 px-2.5 py-0.5 rounded-full text-xs font-black tabular-nums">
                    {curVal} / {PASS_THRESHOLD}
                  </span>
                </LongPressActionBtn>

                {suggestedMeta ? (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeZiyadahSelection({ kind: 'meta', metaKey: suggestedMeta })
                    }
                    className="h-10 sm:h-11 px-2.5 rounded-xl bg-amber-100 border border-amber-400 text-amber-950 text-[10.5px] font-black shrink-0 flex items-center gap-1"
                  >
                    <span>{META_STEP_LABELS[suggestedMeta].short}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onToggleSubHidden}
                    title={
                      isSubHidden
                        ? 'Intip kembali ayat'
                        : 'Sembunyikan ayat (hitungan ≥ 21 otomatis tertutup)'
                    }
                    className={cn(
                      'h-10 sm:h-11 px-2.5 rounded-xl border text-[10.5px] font-black flex items-center gap-1 shrink-0 transition-colors',
                      isSubHidden
                        ? 'bg-stone-900 text-white border-stone-900'
                        : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                    )}
                  >
                    {isSubHidden ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    <span className="hidden xs:inline">{isSubHidden ? 'Intip' : 'Tutup'}</span>
                  </button>
                )}
              </div>

              {/* Aksi bantu ringkas di bawah tombol counter */}
              <div className="flex items-center justify-between gap-2 pt-0.5 text-[10px] text-stone-500">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onTogglePerKata}
                    className={cn(
                      'px-2 py-0.5 rounded border font-bold transition-colors',
                      showPerKata
                        ? 'bg-primary/10 text-primary border-primary/30'
                        : 'bg-stone-50 text-stone-600 border-stone-200'
                    )}
                  >
                    Arti Kata
                  </button>
                  <button
                    type="button"
                    onClick={onToggleTranslation}
                    className={cn(
                      'px-2 py-0.5 rounded border font-bold transition-colors',
                      showTranslation
                        ? 'bg-primary/10 text-primary border-primary/30'
                        : 'bg-stone-50 text-stone-600 border-stone-200'
                    )}
                  >
                    Terjemah
                  </button>
                  {curVal >= 21 && (
                    <span className="text-[9.5px] font-bold text-amber-800">
                      • 21–40 Tanpa Lihat Teks
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {curVal > 0 && onRequestResetCounter && (
                    <button
                      type="button"
                      onClick={() =>
                        onRequestResetCounter(
                          `${bId}.${activePart}`,
                          `${bStyle.tmWithBlock} (${partTitle})`
                        )
                      }
                      className="px-2 py-0.5 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold inline-flex items-center gap-0.5"
                    >
                      <RotateCcw className="w-2.5 h-2.5" /> Reset
                    </button>
                  )}
                  {isExamReady && (
                    <Link
                      href={`/tikrar/ujian?page=${page}`}
                      className="px-2 py-0.5 rounded bg-[#D4AF37] text-stone-950 font-black inline-flex items-center gap-0.5"
                    >
                      Ujian 60 Soal <ArrowRight className="w-2.5 h-2.5" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          );
        })()
      )}
    </div>
  );
}
