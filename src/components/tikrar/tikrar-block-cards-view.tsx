'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Languages,
  Loader2,
  Lock,
  Minus,
  Palette,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Zap,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFontSize } from '@/contexts/font-size-context';
import { renderTajwidWord, TajwidLegendBar } from '@/lib/tajwid-warna';
import {
  formatVerseRange,
  type PageBlockConfig,
  splitBlockIntoSubBlocks,
  SYAAMIL_BLOCK_THEME,
} from '@/lib/tikrar-blocks';
import {
  getMetaThreshold,
  PASS_THRESHOLD,
  PREP_LISTEN_THRESHOLD,
} from '@/lib/tikrar-steps';
import { BLOCK_LETTERS } from '@/lib/tikrar-schedule-generator';
import {
  MUSHAF_BLOCK_COLOR_STYLE,
  toArabicIndicDigits,
  type BlockId,
  type MushafVerse,
  type MushafWord,
} from '@/components/tikrar/tikrar-madinah-mushaf';
import {
  MURAJAAH_TARGET_PRESETS,
  type MurajaahRecord,
} from '@/hooks/use-tikrar-murajaah-store';

interface LongPressCounterButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  onStep: (delta: number) => void;
  initialDelayMs?: number;
  repeatIntervalMs?: number;
}

function LongPressCounterButton({
  disabled,
  onStep,
  className,
  children,
  initialDelayMs = 520,
  repeatIntervalMs = 360,
  onPointerDown,
  onPointerUp,
  onPointerLeave,
  onPointerCancel,
  onBlur,
  onContextMenu,
  ...rest
}: LongPressCounterButtonProps) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const didLongPressRef = useRef(false);
  const resetClickTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onStepRef = useRef(onStep);
  const disabledRef = useRef(disabled);
  onStepRef.current = onStep;
  disabledRef.current = disabled;

  const clearTimers = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearTimers();
      if (resetClickTimerRef.current !== null) clearTimeout(resetClickTimerRef.current);
    };
  }, []);

  const stopAndScheduleClickReset = () => {
    clearTimers();
    if (didLongPressRef.current) {
      if (resetClickTimerRef.current !== null) clearTimeout(resetClickTimerRef.current);
      resetClickTimerRef.current = setTimeout(() => {
        didLongPressRef.current = false;
      }, 120);
    }
  };

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (disabledRef.current) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (resetClickTimerRef.current !== null) {
          clearTimeout(resetClickTimerRef.current);
          resetClickTimerRef.current = null;
        }
        clearTimers();
        didLongPressRef.current = false;
        timerRef.current = setTimeout(() => {
          if (disabledRef.current) return;
          didLongPressRef.current = true;
          onStepRef.current(5);
          intervalRef.current = setInterval(() => {
            if (disabledRef.current) {
              clearTimers();
              return;
            }
            onStepRef.current(5);
          }, repeatIntervalMs);
        }, initialDelayMs);
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e);
        stopAndScheduleClickReset();
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        stopAndScheduleClickReset();
      }}
      onPointerCancel={(e) => {
        onPointerCancel?.(e);
        stopAndScheduleClickReset();
      }}
      onBlur={(e) => {
        onBlur?.(e);
        stopAndScheduleClickReset();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu?.(e);
      }}
      onClick={(e) => {
        if (disabledRef.current) return;
        if (didLongPressRef.current) {
          e.preventDefault();
          e.stopPropagation();
          didLongPressRef.current = false;
          return;
        }
        onStepRef.current(1);
      }}
      className={className}
      {...rest}
    >
      {children}
    </button>
  );
}

interface CounterBoxProps {
  id?: string;
  label: string;
  count: number;
  isLocked: boolean;
  onInc: (delta: number) => void;
  color: 'maroon' | 'darkMaroon';
  threshold: number;
  canUndo: boolean;
  canReset: boolean;
  onReset?: () => void;
}

function CounterBox({
  id: elementId,
  label,
  count,
  isLocked,
  onInc,
  color,
  threshold,
  canUndo,
  canReset,
  onReset,
}: CounterBoxProps) {
  const isDone = !isLocked && count >= threshold;
  const themes = {
    maroon: isDone
      ? 'bg-[#991B1B] text-white border-[#991B1B]'
      : 'bg-white border-[#B91C1C]/35 text-[#991B1B] hover:bg-rose-50/70',
    darkMaroon: isDone
      ? 'bg-stone-900 text-white border-stone-900'
      : 'bg-white border-stone-800/35 text-stone-900 hover:bg-stone-100/70',
  };

  return (
    <div id={elementId} className="flex flex-col gap-1.5 h-full scroll-mt-36">
      <div className="relative">
        <LongPressCounterButton
          disabled={isLocked}
          onStep={(delta) => onInc(delta)}
          className={cn(
            'rounded-2xl border-2 flex flex-col items-center justify-center transition-all relative px-2 py-3 h-[96px] sm:h-[104px] w-full shadow-sm gap-1 touch-manipulation select-none',
            isLocked
              ? 'opacity-50 grayscale cursor-not-allowed bg-muted shadow-none'
              : themes[color],
            !isLocked && 'active:scale-[0.96] cursor-pointer'
          )}
        >
          <span className="text-[9.5px] sm:text-[10px] font-black uppercase opacity-85 tracking-wide w-full text-center leading-tight px-4 break-words">
            {label}
          </span>
          <div className="flex items-baseline gap-1 leading-none">
            <span className="text-3xl font-black tabular-nums">{count}</span>
            <span className="text-xs font-bold opacity-55 tabular-nums">/ {threshold}</span>
          </div>
          <span className="text-[9px] sm:text-[10px] font-black opacity-75 leading-tight text-center">
            {isLocked ? 'TERKUNCI' : isDone ? '+1 LAGI • TAHAN +5' : 'KETUK +1 • TAHAN +5'}
          </span>

          {isLocked && (
            <Lock className="absolute top-2 right-2 w-3.5 h-3.5 text-muted-foreground" />
          )}
          {isDone && <CheckCircle2 className="absolute top-2 right-2 w-5 h-5 text-current" />}
        </LongPressCounterButton>
      </div>
      {(canUndo || (canReset && count > 0 && onReset)) && (
        <div className="flex items-center justify-end gap-1.5 min-h-[22px]">
          {canReset && count > 0 && onReset && (
            <button
              type="button"
              onClick={onReset}
              title="Reset hitungan ini ke 0"
              className="h-6 px-2 rounded-lg border border-rose-200 bg-white text-rose-700 font-bold text-[10px] hover:bg-rose-50 active:scale-95 transition-all touch-manipulation inline-flex items-center gap-0.5"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>0</span>
            </button>
          )}
          {canUndo && (
            <button
              type="button"
              onClick={() => onInc(-1)}
              title="Kurangi 1 (kelebihan pencet)"
              aria-label="Kurangi 1"
              className="h-6 px-2.5 rounded-lg border border-stone-300 bg-white text-stone-700 font-black text-[11px] hover:bg-stone-100 active:scale-95 transition-all touch-manipulation shrink-0"
            >
              −1
            </button>
          )}
        </div>
      )}
    </div>
  );
}

type BlockToken =
  | {
      type: 'word';
      data: MushafWord;
      verse_key: string;
      word_idx: number;
    }
  | {
      type: 'marker';
      verse_key: string;
      ayahNumber: string;
    };

function buildSubTokens(subVerses: MushafVerse[], rawPageVerses: MushafVerse[]): BlockToken[] {
  const rawLastWordPos = new Map<string, number>();
  rawPageVerses.forEach((rv) => {
    const actualWords = (rv.words || []).filter((w) => w.char_type_name !== 'end');
    if (actualWords.length > 0) {
      const lastW = actualWords[actualWords.length - 1];
      const pos = lastW.position ?? (rv.words || []).indexOf(lastW) + 1;
      rawLastWordPos.set(rv.verse_key, pos);
    }
  });

  const tokens: BlockToken[] = [];
  subVerses.forEach((v) => {
    const words = v.words || [];
    let hasEndChar = false;
    let maxPosInSlice = -1;
    words.forEach((w, idx) => {
      if (w.char_type_name === 'end') {
        hasEndChar = true;
        return;
      }
      const pos = w.position ?? idx + 1;
      if (pos > maxPosInSlice) maxPosInSlice = pos;
      tokens.push({
        type: 'word',
        data: w,
        verse_key: v.verse_key,
        word_idx: idx,
      });
    });

    const expectedLastPos = rawLastWordPos.get(v.verse_key);
    const reachedEndOfAyah =
      hasEndChar || (expectedLastPos !== undefined && maxPosInSlice >= expectedLastPos);
    if (reachedEndOfAyah) {
      tokens.push({
        type: 'marker',
        verse_key: v.verse_key,
        ayahNumber: v.verse_key.split(':')[1] || '',
      });
    }
  });
  return tokens;
}

interface MaqtaBlockCardProps {
  id: BlockId;
  page: number;
  state: {
    a: { count: number };
    b: { count: number };
    combined: { count: number };
    listen: { count: number };
    understood?: boolean;
  };
  verses: MushafVerse[];
  allPageVerses: MushafVerse[];
  customConfig: PageBlockConfig | null;
  rangeLabel: string;
  subARangeLabel: string;
  subBRangeLabel: string;
  loading: boolean;
  isSavedInDb: boolean;
  isLocked: boolean;
  lockHint: string;
  listenDone: boolean;
  blockPlayback: { block: BlockId; verseIdx: number; loop: number } | null;
  playingVerseKey: string | null;
  loadingAudioKey: string | null;
  onPlayBlockSimak: () => void;
  onStopAudio: () => void;
  onPlaySingleVerse: (verseKey: string) => void;
  onAnswerComprehension: (understood: boolean) => void;
  salutation: string;
  onAdjustSubCount: (part: 'a' | 'b' | 'combined', delta: number) => void;
  canUndoPart: (part: 'a' | 'b' | 'combined') => boolean;
  canReset: boolean;
  onResetBlock: () => void;
  onResetCounter: (key: string, label: string) => void;
  arabicFontSizePx: number;
  showTajwid: boolean;
  onToggleTajwid: () => void;
  globalShowPerKata: boolean;
  globalShowTranslation: boolean;
  bilGhaibAll: boolean;
}

function MaqtaBlockCard({
  id,
  page,
  state,
  verses,
  allPageVerses,
  customConfig,
  rangeLabel,
  subARangeLabel,
  subBRangeLabel,
  loading,
  isSavedInDb,
  isLocked,
  lockHint,
  listenDone,
  blockPlayback,
  playingVerseKey,
  loadingAudioKey,
  onPlayBlockSimak,
  onStopAudio,
  onPlaySingleVerse,
  onAnswerComprehension,
  salutation,
  onAdjustSubCount,
  canUndoPart,
  canReset,
  onResetBlock,
  onResetCounter,
  arabicFontSizePx,
  showTajwid,
  onToggleTajwid,
  globalShowPerKata,
  globalShowTranslation,
  bilGhaibAll,
}: MaqtaBlockCardProps) {
  const theme = SYAAMIL_BLOCK_THEME[id];
  const letter = BLOCK_LETTERS[id];
  const listenCount = Number(state?.listen?.count) || 0;
  const subACount = Number(state?.a?.count) || 0;
  const subBCount = Number(state?.b?.count) || 0;
  const combCount = Number(state?.combined?.count) || 0;

  const isPlayingThisBlock = blockPlayback?.block === id;
  const needsComprehensionConfirm =
    listenDone &&
    state?.understood !== true &&
    (state?.understood === false || subACount === 0);
  const countersLocked = isLocked || !listenDone || needsComprehensionConfirm;
  const isCombinedLocked =
    countersLocked || subACount < PASS_THRESHOLD || subBCount < PASS_THRESHOLD;
  const isCombinedDone = !isLocked && listenDone && subACount >= PASS_THRESHOLD && subBCount >= PASS_THRESHOLD && combCount >= PASS_THRESHOLD;

  const [localPerKata, setLocalPerKata] = useState<boolean | null>(null);
  const [localTranslation, setLocalTranslation] = useState<boolean | null>(null);
  const [cardHidden, setCardHidden] = useState<boolean>(() => bilGhaibAll);
  const [subAHidden, setSubAHidden] = useState<boolean>(
    () => subACount >= 21 && subACount < PASS_THRESHOLD
  );
  const [subBHidden, setSubBHidden] = useState<boolean>(
    () => subBCount >= 21 && subBCount < PASS_THRESHOLD
  );

  const prevCountsRef = useRef({ a: subACount, b: subBCount, combined: combCount });

  useEffect(() => {
    setLocalPerKata(null);
    setLocalTranslation(null);
    setCardHidden(bilGhaibAll);
    setSubAHidden(subACount >= 21 && subACount < PASS_THRESHOLD);
    setSubBHidden(subBCount >= 21 && subBCount < PASS_THRESHOLD);
    prevCountsRef.current = { a: subACount, b: subBCount, combined: combCount };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  useEffect(() => {
    setCardHidden(bilGhaibAll);
  }, [bilGhaibAll]);

  useEffect(() => {
    const prev = prevCountsRef.current;
    if (prev.a < 21 && subACount >= 21) setSubAHidden(true);
    if (subACount < 21 && prev.a >= 21) setSubAHidden(false);

    if (prev.b < 21 && subBCount >= 21) setSubBHidden(true);
    if (subBCount < 21 && prev.b >= 21) setSubBHidden(false);

    if (prev.combined < 21 && combCount >= 21) setCardHidden(true);
    if (combCount < 21 && prev.combined >= 21 && !bilGhaibAll) setCardHidden(false);

    prevCountsRef.current = { a: subACount, b: subBCount, combined: combCount };
  }, [subACount, subBCount, combCount, bilGhaibAll]);

  useEffect(() => {
    if (state?.understood === false) {
      setLocalPerKata(true);
      setLocalTranslation(true);
      setCardHidden(false);
    }
  }, [state?.understood]);

  const effectiveShowPerKata = localPerKata ?? globalShowPerKata;
  const effectiveShowTranslation = localTranslation ?? globalShowTranslation;

  const [openWord, setOpenWord] = useState<string | null>(null);
  const [pinnedWord, setPinnedWord] = useState<string | null>(null);
  const closeWordTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (closeWordTimer.current) clearTimeout(closeWordTimer.current);
    };
  }, []);

  const showWord = (wid: string) => {
    if (closeWordTimer.current) clearTimeout(closeWordTimer.current);
    setOpenWord(wid);
  };
  const hideWordLater = (wid: string) => {
    if (closeWordTimer.current) clearTimeout(closeWordTimer.current);
    closeWordTimer.current = setTimeout(() => {
      setOpenWord((cur) => (cur === wid ? null : cur));
    }, 2000);
  };

  const subSplit = useMemo(
    () => splitBlockIntoSubBlocks(id, page, verses, customConfig, allPageVerses),
    [id, page, verses, customConfig, allPageVerses]
  );

  const { tokensA, tokensB } = useMemo(() => {
    if (subSplit.isSingleVerseSplit) {
      const all = buildSubTokens(verses, allPageVerses);
      const wordIndices = all
        .map((t, i) => (t.type === 'word' ? i : -1))
        .filter((i) => i >= 0);
      if (wordIndices.length <= 1) {
        return { tokensA: all, tokensB: [] as BlockToken[] };
      }
      const midWordIdx = wordIndices[Math.ceil(wordIndices.length / 2)];
      return {
        tokensA: all.slice(0, midWordIdx),
        tokensB: all.slice(midWordIdx),
      };
    }
    return {
      tokensA: buildSubTokens(subSplit.subAVerses, allPageVerses),
      tokensB: buildSubTokens(subSplit.subBVerses, allPageVerses),
    };
  }, [subSplit, verses, allPageVerses]);

  const { partAVerses, partBVerses, isPlayingInPartA, isPlayingInPartB } = useMemo(() => {
    const keysA = new Set<string>(tokensA.map((t) => t.verse_key));
    const keysB = new Set<string>(tokensB.map((t) => t.verse_key));
    const vA = verses.filter((v) => keysA.has(v.verse_key));
    const vBExclusive = verses.filter(
      (v) => keysB.has(v.verse_key) && (!keysA.has(v.verse_key) || vA.length === 0)
    );
    const vB = vBExclusive.length > 0 ? vBExclusive : verses.filter((v) => keysB.has(v.verse_key));
    const playA = Boolean(playingVerseKey && keysA.has(playingVerseKey));
    const playB = Boolean(playingVerseKey && keysB.has(playingVerseKey) && !playA);
    return {
      partAVerses: vA,
      partBVerses: vB,
      isPlayingInPartA: playA,
      isPlayingInPartB: playB,
    };
  }, [tokensA, tokensB, verses, playingVerseKey]);

  const renderToken = (token: BlockToken, textColorClass: string) => {
    if (token.type === 'marker') {
      const isCur = playingVerseKey === token.verse_key;
      const isLoadingCur = loadingAudioKey === token.verse_key;
      return (
        <button
          key={`marker-${id}-${token.verse_key}`}
          type="button"
          onClick={() => onPlaySingleVerse(token.verse_key)}
          title={
            isCur
              ? `Hentikan audio QS ${token.verse_key}`
              : `Putar murottal QS ${token.verse_key}`
          }
          className={cn(
            'inline-flex items-center justify-center w-6 h-6 rounded-full border text-[11px] font-arabic font-bold mx-1 translate-y-[-2px] transition-all cursor-pointer shrink-0',
            isCur
              ? 'bg-primary text-white border-primary shadow-xs scale-105'
              : 'bg-white text-primary border-primary/25 hover:bg-primary hover:text-white'
          )}
        >
          {isLoadingCur ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            toArabicIndicDigits(token.ayahNumber)
          )}
        </button>
      );
    }

    const wid = `card-${id}-${token.verse_key}-${token.word_idx}`;
    const isActiveVerse = playingVerseKey === token.verse_key;

    if (effectiveShowPerKata) {
      return (
        <span
          key={wid}
          className={cn(
            'inline-flex flex-col items-center justify-start rounded-lg px-1.5 py-1 transition-colors',
            isActiveVerse ? 'bg-amber-200/75 ring-1 ring-amber-400/70' : 'bg-white/85'
          )}
        >
          <span
            style={{ fontSize: `${arabicFontSizePx}px`, lineHeight: 1.65 }}
            className={cn('font-arabic', textColorClass)}
          >
            {renderTajwidWord(token.data, showTajwid)}
          </span>
          <span
            dir="ltr"
            className="text-[10px] font-sans font-semibold text-primary leading-tight text-center mt-0.5 max-w-[96px] break-words"
          >
            {token.data.translation?.text || '—'}
          </span>
        </span>
      );
    }

    return (
      <Tooltip
        key={wid}
        open={openWord === wid || pinnedWord === wid}
        onOpenChange={() => {}}
      >
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            onMouseEnter={() => showWord(wid)}
            onMouseLeave={() => hideWordLater(wid)}
            onFocus={() => showWord(wid)}
            onBlur={() => hideWordLater(wid)}
            onClick={() => {
              setPinnedWord((cur) => (cur === wid ? null : wid));
              showWord(wid);
            }}
            style={{ fontSize: `${arabicFontSizePx}px`, lineHeight: 1.9 }}
            className={cn(
              'font-arabic cursor-help hover:bg-[#D4AF37]/20 rounded px-0.5 outline-none transition-colors',
              textColorClass,
              isActiveVerse && 'bg-amber-200/70',
              pinnedWord === wid && 'bg-[#D4AF37]/35'
            )}
          >
            {renderTajwidWord(token.data, showTajwid)}
          </span>
        </TooltipTrigger>
        <TooltipPortal>
          <TooltipContent className="bg-primary text-white border-none shadow-lg py-1.5 px-3 z-[100]">
            <p className="text-xs font-bold">{token.data.translation?.text || '...'}</p>
          </TooltipContent>
        </TooltipPortal>
      </Tooltip>
    );
  };

  const renderSubTranslations = (partVerses: MushafVerse[], isPlayingHere: boolean) => {
    if (!effectiveShowTranslation && !isPlayingHere) return null;
    if (partVerses.length === 0) return null;

    const playingVerseObj = isPlayingHere
      ? partVerses.find((v) => v.verse_key === playingVerseKey) || null
      : null;

    return (
      <div className="pt-2 mt-1 border-t border-stone-200/70 space-y-1.5" dir="ltr">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-black uppercase tracking-wider text-primary">
            {isPlayingHere && playingVerseObj && !effectiveShowTranslation
              ? `Terjemahan QS ${playingVerseObj.verse_key}`
              : 'Terjemahan Ayat'}
          </span>
          {isPlayingThisBlock && blockPlayback && isPlayingHere && (
            <span className="text-[10px] font-black text-primary bg-amber-100 px-2 py-0.5 rounded-full border border-[#D4AF37]/50">
              Putaran {blockPlayback.loop + 1}/5
            </span>
          )}
        </div>
        {effectiveShowTranslation ? (
          <div className="space-y-1.5">
            {partVerses.map((v) => {
              const isCur = v.verse_key === playingVerseKey;
              const cleanText =
                v.translations?.[0]?.text?.replace(/<[^>]*>?/gm, '') || '—';
              return (
                <p
                  key={`tr-${id}-${v.verse_key}`}
                  className={cn(
                    'text-xs leading-relaxed rounded-lg px-2.5 py-1.5 border-l-4 transition-colors text-left',
                    isCur
                      ? 'bg-amber-100/90 border-[#D4AF37] text-stone-950 font-semibold'
                      : 'bg-stone-50/95 border-primary/40 text-stone-800'
                  )}
                >
                  <span className="font-black text-primary mr-1.5">
                    ({v.verse_key.split(':')[1]})
                  </span>
                  &ldquo;{cleanText}&rdquo;
                </p>
              );
            })}
          </div>
        ) : playingVerseObj ? (
          <p className="text-xs text-stone-900 leading-relaxed italic font-medium bg-amber-50/90 rounded-lg p-2.5 border-l-4 border-[#D4AF37] text-left">
            <span className="font-black not-italic text-primary mr-1.5">
              ({playingVerseObj.verse_key.split(':')[1]})
            </span>
            &ldquo;
            {playingVerseObj.translations?.[0]?.text?.replace(/<[^>]*>?/gm, '') || '—'}
            &rdquo;
          </p>
        ) : null}
      </div>
    );
  };

  const hasAnyBlockCount =
    listenCount > 0 || subACount > 0 || subBCount > 0 || combCount > 0;

  return (
    <Card
      id={`maqta-card-${id}`}
      className={cn(
        'border-2 transition-all shadow-md overflow-hidden flex flex-col scroll-mt-36',
        isCombinedDone
          ? 'border-[#D4AF37] bg-[#D4AF37]/5 shadow-[#D4AF37]/10'
          : theme.cardBorder,
        isLocked && 'opacity-65'
      )}
    >
      {/* Header Kartu Blok (Syaamil Color Theme) */}
      <div
        className={cn(
          'py-2.5 px-3 sm:px-4 border-b flex items-center justify-between gap-2 shrink-0',
          theme.softHeaderBg
        )}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Badge
            className={cn(
              'text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 border-none shrink-0',
              theme.badgeClass
            )}
          >
            {theme.badgeText}
          </Badge>
          <span className="text-[10.5px] font-black uppercase tracking-wider opacity-85 truncate min-w-0">
            Hal. {page} {rangeLabel ? `• ${rangeLabel}` : ''}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isLocked ? (
            <Badge
              variant="outline"
              className="bg-white/80 text-stone-700 border-stone-300 text-[9px] font-black gap-1"
            >
              <Lock className="w-2.5 h-2.5" /> TERKUNCI
            </Badge>
          ) : isCombinedDone ? (
            <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white font-black text-[9.5px] gap-1">
              <CheckCircle2 className="w-3 h-3" />
              {isSavedInDb ? 'TUNTAS ✓' : 'TUNTAS'}
            </Badge>
          ) : null}

          {canReset && hasAnyBlockCount && !isLocked && (
            <button
              type="button"
              onClick={onResetBlock}
              title={`Reset seluruh hitungan TM ${id} (Blok ${letter})`}
              className="h-6 px-2 rounded-lg border border-stone-300/80 bg-white/85 hover:bg-white text-stone-700 text-[9.5px] font-bold inline-flex items-center gap-1 transition-colors"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span className="hidden sm:inline">Reset Blok</span>
            </button>
          )}
        </div>
      </div>

      <CardContent className="p-3.5 sm:p-4 flex flex-col gap-3.5">
        {/* Info alasan gembok urutan blok */}
        {isLocked && lockHint && (
          <div className="rounded-xl bg-stone-100 border border-stone-200 px-3 py-2 flex items-center gap-2 text-[11px] font-bold text-stone-700">
            <Lock className="w-3.5 h-3.5 text-stone-500 shrink-0" />
            <span>{lockHint}</span>
          </div>
        )}

        {/* Langkah 1: Simak Audio Blok 5x */}
        <div
          id={id === 1 ? 'step-prep' : `step-${id}.listen`}
          className={cn(
            'rounded-2xl border-2 p-3 space-y-2 scroll-mt-36',
            listenDone ? 'border-[#D4AF37]/50 bg-[#D4AF37]/5' : 'border-primary/20 bg-white'
          )}
        >
          <Button
            type="button"
            disabled={isLocked}
            onClick={isPlayingThisBlock ? onStopAudio : onPlayBlockSimak}
            className={cn(
              'w-full h-11 sm:h-12 rounded-xl font-black text-xs uppercase tracking-wider gap-2 touch-manipulation',
              isPlayingThisBlock
                ? 'bg-rose-700 text-white hover:bg-rose-800'
                : listenDone
                ? 'bg-[#D4AF37] text-stone-950 hover:bg-[#D4AF37]/90'
                : 'bg-primary text-white hover:bg-primary/90'
            )}
          >
            {isPlayingThisBlock ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>Jeda • Putaran {(blockPlayback?.loop ?? 0) + 1}/5</span>
              </>
            ) : (
              <>
                <Headphones className="w-4 h-4" />
                <span>
                  {listenDone
                    ? `Ulangi Simak TM ${id} (Blok ${letter}) • 5/5 ✓`
                    : `Simak TM ${id} (${Math.min(PREP_LISTEN_THRESHOLD, listenCount)}/5)`}
                </span>
              </>
            )}
          </Button>

          {!listenDone && !isLocked && (
            <p className="text-[10.5px] font-bold text-center text-stone-600">
              Simak audio blok ini 5x terlebih dahulu untuk membuka counter hafalan 40x.
            </p>
          )}

          {!isLocked && !isPlayingThisBlock && needsComprehensionConfirm && (
            <div
              className={cn(
                'mt-2 rounded-xl border-2 p-3 space-y-2',
                state?.understood === false
                  ? 'bg-amber-50 border-amber-400 text-amber-950'
                  : 'bg-primary/5 border-primary/25 text-stone-900'
              )}
            >
              {state?.understood === false ? (
                <>
                  <div className="space-y-1">
                    <p className="text-xs font-black text-primary">
                      Pahami dulu makna Blok {letter} (TM {id})
                    </p>
                    <p className="text-[11px] font-medium text-stone-700 leading-relaxed">
                      <strong>Per Kata</strong> dan <strong>Terjemah</strong> sudah dibuka di bawah.
                      Klik <strong>Sekarang Sudah Paham</strong> setelah selesai membaca artinya.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onAnswerComprehension(true)}
                      className="flex-1 h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Sekarang Sudah Paham
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={onPlayBlockSimak}
                      className="h-9 rounded-lg border-primary/30 text-primary hover:bg-primary/10 font-bold text-[11px] gap-1.5"
                    >
                      <Headphones className="w-3.5 h-3.5" /> Putar Ulang
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="text-xs font-black text-primary text-center leading-snug">
                    Apakah {salutation} sudah paham makna ayat pada Blok {letter} (TM {id}) ini?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onAnswerComprehension(true)}
                      className="h-9 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Sudah Paham
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setLocalPerKata(true);
                        setLocalTranslation(true);
                        setCardHidden(false);
                        onAnswerComprehension(false);
                      }}
                      className="h-9 rounded-lg border-amber-500 bg-amber-50 hover:bg-amber-100 text-amber-950 font-black text-[11px] gap-1.5"
                    >
                      <Languages className="w-3.5 h-3.5" /> Belum Paham
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}

          {!isLocked && !isPlayingThisBlock && state?.understood === true && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[10.5px]">
              <span className="font-black text-emerald-800 inline-flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Paham makna Blok {letter}
              </span>
              <button
                type="button"
                onClick={() => {
                  setLocalPerKata((p) => !(p ?? globalShowPerKata));
                  setLocalTranslation((p) => !(p ?? globalShowTranslation));
                  setCardHidden(false);
                }}
                className="font-bold text-primary hover:underline"
              >
                {effectiveShowTranslation ? 'Tutup Arti & Terjemah' : 'Buka Arti & Terjemah'}
              </button>
            </div>
          )}
        </div>

        {/* Kotak Teks Ayat Sub-Blok 1 (TM x-1) & Sub-Blok 2 (TM x-2) */}
        <div
          className={cn(
            'relative p-3 sm:p-4 rounded-2xl border-2',
            theme.verseBg
          )}
        >
          {cardHidden && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center p-4 gap-3 bg-white/95 backdrop-blur-sm rounded-2xl">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm border border-primary/15">
                <EyeOff className="w-5 h-5 text-primary" />
              </div>
              <div className="space-y-1 max-w-xs">
                <p className="text-xs font-black text-primary">
                  {combCount >= 21 && !bilGhaibAll
                    ? 'Hitungan 21–40: Teks Ayat Otomatis Tertutup'
                    : `Teks Ayat Blok ${letter} Disembunyikan (Bil-Ghaib)`}
                </p>
                <p className="text-[11px] font-medium text-stone-700 leading-relaxed">
                  Lanjutkan hafalan Blok {letter} tanpa melihat teks. Ketuk tombol di bawah bila
                  perlu mengintip ayat.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCardHidden(false);
                  setSubAHidden(false);
                  setSubBHidden(false);
                }}
                className="h-8 px-3.5 rounded-full bg-white hover:bg-primary hover:text-white border-primary/30 text-primary text-[11px] font-black transition-colors touch-manipulation"
              >
                <Eye className="w-3.5 h-3.5 mr-1.5" />
                Tampilkan Ayat
              </Button>
            </div>
          )}

          <div
            aria-hidden={cardHidden}
            className={cn(
              'space-y-3',
              cardHidden && 'invisible pointer-events-none select-none'
            )}
          >
            {/* Kontrol Tampilan di dalam Kartu */}
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <span className="text-[10px] font-bold text-stone-600 hidden sm:inline">
                Ketuk kata untuk arti • Ketuk nomor ayat untuk audio
              </span>
              <div className="flex items-center gap-1 flex-wrap ml-auto">
                <button
                  type="button"
                  onClick={onToggleTajwid}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-black border transition-colors touch-manipulation',
                    showTajwid
                      ? 'bg-emerald-700 text-white border-emerald-700'
                      : 'bg-white/85 text-primary border-primary/20 hover:bg-white'
                  )}
                >
                  <Palette className="w-3 h-3 shrink-0" />
                  Tajwid
                </button>
                <button
                  type="button"
                  onClick={() => setLocalPerKata(!(localPerKata ?? globalShowPerKata))}
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-black border transition-colors touch-manipulation',
                    effectiveShowPerKata
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white/85 text-primary border-primary/20 hover:bg-white'
                  )}
                >
                  <Languages className="w-3 h-3 shrink-0" />
                  Per Kata
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setLocalTranslation(!(localTranslation ?? globalShowTranslation))
                  }
                  className={cn(
                    'inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-black border transition-colors touch-manipulation',
                    effectiveShowTranslation
                      ? 'bg-primary text-white border-primary'
                      : 'bg-white/85 text-primary border-primary/20 hover:bg-white'
                  )}
                >
                  <BookOpen className="w-3 h-3 shrink-0" />
                  Terjemah
                </button>
                <button
                  type="button"
                  onClick={() => setCardHidden(true)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-black border bg-stone-900 text-white border-stone-900 hover:bg-stone-800 transition-colors touch-manipulation"
                >
                  <EyeOff className="w-3 h-3 shrink-0" />
                  <span>Tutup Ayat</span>
                </button>
              </div>
            </div>

            {/* Sub-Blok 1 (TM x-1) */}
            <div
              className={cn(
                'rounded-xl p-3 border border-white/60 border-r-4 border-r-[#B91C1C] shadow-xs space-y-2 transition-colors',
                showTajwid ? 'bg-white' : 'bg-white/65'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#B91C1C] text-white text-[10px] font-black tracking-wide">
                  TM {id}-1 ({letter}-1)
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-extrabold text-[#991B1B]">
                    {subARangeLabel}
                  </span>
                  {verses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSubAHidden((v) => !v)}
                      className={cn(
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-black border transition-colors touch-manipulation',
                        subAHidden
                          ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                          : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                      )}
                    >
                      {subAHidden ? (
                        <Eye className="w-2.5 h-2.5" />
                      ) : (
                        <EyeOff className="w-2.5 h-2.5" />
                      )}
                      <span>{subAHidden ? 'Intip' : 'Tutup'}</span>
                    </button>
                  )}
                </div>
              </div>

              {loading || verses.length === 0 ? (
                <div className="min-h-[84px] flex flex-col justify-center gap-2 py-2 animate-pulse">
                  <div className="h-5 bg-primary/10 rounded-lg w-5/6 mx-auto" />
                  <div className="h-5 bg-primary/10 rounded-lg w-4/6 mx-auto" />
                </div>
              ) : (
                <div className="relative">
                  {subAHidden && (
                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center p-2 gap-1.5 bg-stone-50/95 backdrop-blur-sm rounded-lg border border-dashed border-[#B91C1C]/40">
                      <div className="flex items-center gap-1.5 text-[11px] font-black text-[#991B1B]">
                        <EyeOff className="w-3.5 h-3.5 shrink-0" />
                        <span>Hitungan 21–40: Hafalan Tanpa Melihat Ayat</span>
                      </div>
                    </div>
                  )}
                  <div
                    aria-hidden={subAHidden}
                    className={cn(
                      'space-y-2',
                      subAHidden && 'invisible pointer-events-none select-none'
                    )}
                  >
                    <div
                      className="flex flex-wrap justify-center items-start gap-x-1.5 gap-y-2"
                      dir="rtl"
                    >
                      {tokensA.map((t) =>
                        renderToken(
                          t,
                          showTajwid ? 'text-[#09090b]' : 'text-[#991B1B]'
                        )
                      )}
                    </div>
                    {renderSubTranslations(partAVerses, isPlayingInPartA)}
                  </div>
                </div>
              )}
            </div>

            {/* Sub-Blok 2 (TM x-2) */}
            {tokensB.length > 0 && (
              <div
                className={cn(
                  'rounded-xl p-3 border border-white/60 border-r-4 border-r-stone-900 shadow-xs space-y-2 transition-colors',
                  showTajwid ? 'bg-white/95' : 'bg-white/55'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-stone-900 text-white text-[10px] font-black tracking-wide">
                    TM {id}-2 ({letter}-2)
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-extrabold text-stone-800">
                      {subBRangeLabel}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSubBHidden((v) => !v)}
                      className={cn(
                        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-black border transition-colors touch-manipulation',
                        subBHidden
                          ? 'bg-stone-900 text-white border-stone-900'
                          : 'bg-white text-stone-700 border-stone-300 hover:bg-stone-100'
                      )}
                    >
                      {subBHidden ? (
                        <Eye className="w-2.5 h-2.5" />
                      ) : (
                        <EyeOff className="w-2.5 h-2.5" />
                      )}
                      <span>{subBHidden ? 'Intip' : 'Tutup'}</span>
                    </button>
                  </div>
                </div>

                <div className="relative">
                  {subBHidden && (
                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center p-2 gap-1.5 bg-stone-50/95 backdrop-blur-sm rounded-lg border border-dashed border-stone-900/40">
                      <div className="flex items-center gap-1.5 text-[11px] font-black text-stone-900">
                        <EyeOff className="w-3.5 h-3.5 shrink-0" />
                        <span>Hitungan 21–40: Hafalan Tanpa Melihat Ayat</span>
                      </div>
                    </div>
                  )}
                  <div
                    aria-hidden={subBHidden}
                    className={cn(
                      'space-y-2',
                      subBHidden && 'invisible pointer-events-none select-none'
                    )}
                  >
                    <div
                      className="flex flex-wrap justify-center items-start gap-x-1.5 gap-y-2"
                      dir="rtl"
                    >
                      {tokensB.map((t) => renderToken(t, 'text-[#09090b]'))}
                    </div>
                    {renderSubTranslations(partBVerses, isPlayingInPartB)}
                  </div>
                </div>
              </div>
            )}

            {showTajwid && <TajwidLegendBar />}
          </div>
        </div>

        {/* Info bila Simak 5x selesai tetapi belum konfirmasi pemahaman */}
        {!isLocked && needsComprehensionConfirm && (
          <div className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-[10.5px] font-black text-amber-950 text-center">
            <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>
              {state?.understood === false
                ? `Pahami arti dulu lalu ketuk "Sekarang Sudah Paham" di atas untuk membuka kotak TM ${id}-1.`
                : `Jawab "Sudah Paham" di atas terlebih dahulu untuk membuka kotak TM ${id}-1.`}
            </span>
          </div>
        )}

        {/* 2 Tombol Counter Sejajar: TM x-1 (40x) & TM x-2 (40x) */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3 items-stretch">
          <CounterBox
            id={`step-${id}.a`}
            label={`TM ${id}-1 (${letter}-1) • ${subARangeLabel}`}
            count={subACount}
            isLocked={countersLocked}
            onInc={(delta) => onAdjustSubCount('a', delta)}
            canUndo={canUndoPart('a')}
            canReset={canReset && !isLocked}
            onReset={() => onResetCounter(`${id}.a`, `TM ${id}-1 (Blok ${letter}-1)`)}
            color="maroon"
            threshold={PASS_THRESHOLD}
          />
          <CounterBox
            id={`step-${id}.b`}
            label={`TM ${id}-2 (${letter}-2) • ${subBRangeLabel}`}
            count={subBCount}
            isLocked={countersLocked || subACount < PASS_THRESHOLD}
            onInc={(delta) => onAdjustSubCount('b', delta)}
            canUndo={canUndoPart('b')}
            canReset={canReset && !isLocked}
            onReset={() => onResetCounter(`${id}.b`, `TM ${id}-2 (Blok ${letter}-2)`)}
            color="darkMaroon"
            threshold={PASS_THRESHOLD}
          />
        </div>

        {/* Tombol Counter Penuh: GABUNG TM x (40x) */}
        <div id={`step-${id}.combined`} className="flex flex-col gap-1.5 scroll-mt-36">
          <div className="relative">
            <LongPressCounterButton
              disabled={isCombinedLocked}
              onStep={(delta) => onAdjustSubCount('combined', delta)}
              className={cn(
                'w-full min-h-[4.75rem] flex flex-col items-center justify-center rounded-2xl font-black uppercase tracking-wider py-2.5 px-3 transition-all relative touch-manipulation select-none active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50',
                isCombinedDone
                  ? 'bg-[#D4AF37] text-stone-950 hover:bg-[#D4AF37]/90 shadow-md'
                  : 'bg-primary text-white hover:bg-primary/90'
              )}
            >
              <span className="text-[9.5px] sm:text-[10px] flex flex-wrap items-center justify-center gap-x-1 leading-tight opacity-90 mb-1 text-center px-6">
                {isCombinedLocked ? <Lock className="w-3 h-3 shrink-0" /> : null}
                <span>
                  GABUNG TM {id} (BLOK {letter})
                </span>
                <span>
                  •{' '}
                  {isCombinedLocked
                    ? 'TERKUNCI'
                    : isCombinedDone
                    ? '+1 LAGI • TAHAN +5'
                    : 'KETUK +1 • TAHAN +5'}
                </span>
              </span>
              <span className="text-2xl leading-none tabular-nums">
                {combCount} <span className="text-sm opacity-75">/ {PASS_THRESHOLD}</span>
              </span>
              {isCombinedDone && (
                <div className="absolute top-2.5 right-2.5">
                  <CheckCircle2 className="w-5 h-5 text-stone-950" />
                </div>
              )}
            </LongPressCounterButton>
          </div>
          {(canUndoPart('combined') || (canReset && !isLocked && combCount > 0)) && (
            <div className="flex items-center justify-end gap-1.5">
              {canReset && !isLocked && combCount > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    onResetCounter(`${id}.combined`, `Gabung TM ${id} (Blok ${letter})`)
                  }
                  title="Reset Gabung Blok ini ke 0"
                  className="h-6 px-2 rounded-lg border border-rose-200 bg-white text-rose-700 font-bold text-[10px] hover:bg-rose-50 active:scale-95 transition-all touch-manipulation inline-flex items-center gap-0.5"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>0</span>
                </button>
              )}
              {canUndoPart('combined') && (
                <button
                  type="button"
                  onClick={() => onAdjustSubCount('combined', -1)}
                  title="Kurangi 1 (kelebihan pencet)"
                  aria-label="Kurangi 1"
                  className="h-6 px-2.5 rounded-lg border border-stone-300 bg-white text-stone-700 font-black text-[11px] hover:bg-stone-100 active:scale-95 transition-all touch-manipulation shrink-0"
                >
                  −1
                </button>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface MetaStepCardProps {
  stepKey: '1_2' | '2_3' | '1_2_3' | '3_4' | '2_3_4' | '1_2_3_4';
  label: string;
  count: number;
  threshold: number;
  isLocked: boolean;
  onIncrement: (delta: number) => void;
  canUndo: boolean;
  canReset: boolean;
  onReset: () => void;
}

function MetaStepCard({
  stepKey,
  label,
  count,
  threshold,
  isLocked,
  onIncrement,
  canUndo,
  canReset,
  onReset,
}: MetaStepCardProps) {
  const isDone = !isLocked && count >= threshold;
  const isFullPageMeta = stepKey === '1_2_3_4';

  return (
    <div
      id={`step-meta-${stepKey}`}
      className={cn(
        'relative p-4 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center justify-between transition-all gap-3 scroll-mt-36',
        isDone
          ? 'bg-[#D4AF37]/10 border-[#D4AF37]'
          : isFullPageMeta
          ? 'bg-primary/5 border-primary/30'
          : 'bg-white border-primary/15',
        isLocked && 'opacity-50 grayscale select-none'
      )}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div
          className={cn(
            'w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs shrink-0',
            isDone
              ? 'bg-[#D4AF37] text-stone-950 shadow-xs'
              : isFullPageMeta
              ? 'bg-primary text-white'
              : 'bg-primary/10 text-primary'
          )}
        >
          {isLocked ? <Lock className="w-4 h-4" /> : <Zap className="w-4 h-4 fill-current" />}
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-[9.5px] font-black uppercase text-muted-foreground tracking-widest truncate">
            {isFullPageMeta
              ? 'Tahap Puncak Gabungan 1 Halaman'
              : 'Sub-Repetisi Gabungan Antar Blok'}
          </span>
          <span className="text-xs font-black uppercase tracking-tight leading-snug text-stone-950 break-words">
            {label}
          </span>
          <span className="text-[9px] font-bold text-stone-500">
            WAJIB MIN. {threshold}x SEBELUM MEMBUKA TAHAP BERIKUTNYA (ANJURAN {PASS_THRESHOLD}x)
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0 w-full sm:w-auto">
        <div
          className="text-right flex flex-col items-end mr-1 gap-1"
          title={`Syarat minimal membuka tahap berikutnya: ${threshold}x`}
        >
          <span className="text-base font-black text-stone-950 tabular-nums leading-none">
            {count} / {threshold}
          </span>
          <div className="w-16 h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-[#D4AF37] transition-all"
              style={{ width: `${Math.min(100, (count / threshold) * 100)}%` }}
            />
          </div>
          <span className="text-[8.5px] font-bold text-stone-500 uppercase tracking-wider leading-none">
            Min. {threshold}x
          </span>
        </div>

        <div className="flex-1 sm:flex-none sm:w-44 flex flex-col gap-1.5">
          <LongPressCounterButton
            onStep={(delta) => onIncrement(delta)}
            disabled={isLocked}
            className={cn(
              'h-14 sm:h-16 w-full rounded-2xl p-0 font-black transition-all shadow-sm touch-manipulation select-none active:scale-[0.96] flex flex-col items-center justify-center disabled:pointer-events-none disabled:opacity-50 relative',
              isDone
                ? 'bg-[#D4AF37] text-stone-950 hover:bg-[#D4AF37]/90'
                : 'bg-primary text-white hover:bg-primary/90'
            )}
          >
            <span className="flex items-baseline justify-center gap-1 text-xl leading-none tabular-nums">
              {isDone && <Check className="w-4 h-4 stroke-[3] self-center mr-0.5" />}
              <span>{count}</span>
              <span className="text-xs font-bold opacity-75">/ {threshold}</span>
            </span>
            {!isLocked && (
              <span className="text-[9px] font-bold opacity-85 leading-none mt-1 tracking-wide uppercase">
                {isDone ? '+1 Lagi • Tahan +5' : 'Ketuk +1 • Tahan +5'}
              </span>
            )}
          </LongPressCounterButton>

          {(canUndo || (canReset && !isLocked && count > 0)) && (
            <div className="flex items-center justify-end gap-1.5">
              {canReset && !isLocked && count > 0 && (
                <button
                  type="button"
                  onClick={onReset}
                  title="Reset sambungan ini ke 0"
                  className="h-6 px-2 rounded-lg border border-rose-200 bg-white text-rose-700 font-bold text-[10px] hover:bg-rose-50 active:scale-95 transition-all touch-manipulation inline-flex items-center gap-0.5"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>0</span>
                </button>
              )}
              {canUndo && (
                <button
                  type="button"
                  onClick={() => onIncrement(-1)}
                  title="Kurangi 1 (kelebihan pencet)"
                  aria-label="Kurangi 1"
                  className="h-6 px-2.5 rounded-lg border border-stone-300 bg-white text-stone-700 font-black text-[11px] hover:bg-stone-100 active:scale-95 transition-all touch-manipulation shrink-0"
                >
                  −1
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

interface MurajaahBlockCardProps {
  id: BlockId;
  page: number;
  verses: MushafVerse[];
  allPageVerses: MushafVerse[];
  rangeLabel: string;
  loading: boolean;
  count: number;
  target: number;
  onIncrement: () => void;
  onDecrement: () => void;
  onPlayBlockAudio: () => void;
  onStopAudio: () => void;
  isPlayingThisBlock: boolean;
  playingVerseKey: string | null;
  loadingAudioKey: string | null;
  onPlaySingleVerse: (verseKey: string) => void;
  arabicFontSizePx: number;
  showTajwid: boolean;
  globalShowPerKata: boolean;
  globalShowTranslation: boolean;
  bilGhaibAll: boolean;
}

function MurajaahBlockCard({
  id,
  page,
  verses,
  allPageVerses,
  rangeLabel,
  loading,
  count,
  target,
  onIncrement,
  onDecrement,
  onPlayBlockAudio,
  onStopAudio,
  isPlayingThisBlock,
  playingVerseKey,
  loadingAudioKey,
  onPlaySingleVerse,
  arabicFontSizePx,
  showTajwid,
  globalShowPerKata,
  globalShowTranslation,
  bilGhaibAll,
}: MurajaahBlockCardProps) {
  const theme = SYAAMIL_BLOCK_THEME[id];
  const letter = BLOCK_LETTERS[id];
  const bStyle = MUSHAF_BLOCK_COLOR_STYLE[id];
  const isDone = count >= target;

  const [hidden, setHidden] = useState<boolean>(() => bilGhaibAll);
  useEffect(() => {
    setHidden(bilGhaibAll);
  }, [bilGhaibAll, page]);

  const tokens = useMemo(
    () => buildSubTokens(verses, allPageVerses),
    [verses, allPageVerses]
  );

  return (
    <Card
      id={`maqta-card-${id}`}
      className={cn(
        'border-2 transition-all shadow-sm overflow-hidden scroll-mt-36',
        isDone ? 'border-emerald-500 bg-emerald-50/25' : theme.cardBorder
      )}
    >
      <div
        className={cn(
          'py-2.5 px-3 sm:px-4 border-b flex items-center justify-between gap-2',
          theme.softHeaderBg
        )}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Badge
            className={cn(
              'text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 border-none shrink-0',
              theme.badgeClass
            )}
          >
            {theme.badgeText}
          </Badge>
          <span className="text-[10.5px] font-black uppercase tracking-wider opacity-85 truncate">
            Hal. {page} {rangeLabel ? `• ${rangeLabel}` : ''}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={isPlayingThisBlock ? onStopAudio : onPlayBlockAudio}
            className="h-6 px-2 rounded-lg border border-stone-300/80 bg-white/90 hover:bg-white text-stone-800 text-[10px] font-bold inline-flex items-center gap-1"
          >
            {isPlayingThisBlock ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{isPlayingThisBlock ? 'Jeda' : 'Audio'}</span>
          </button>
          <button
            type="button"
            onClick={() => setHidden((v) => !v)}
            className={cn(
              'h-6 px-2 rounded-lg border text-[10px] font-black inline-flex items-center gap-1',
              hidden
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white/90 text-stone-700 border-stone-300 hover:bg-white'
            )}
          >
            {hidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>{hidden ? 'Intip' : 'Tutup'}</span>
          </button>
        </div>
      </div>

      <CardContent className="p-3.5 sm:p-4 space-y-3">
        <div className={cn('relative p-3 sm:p-4 rounded-2xl border', theme.verseBg)}>
          {hidden && (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center text-center p-3 gap-2 bg-white/95 backdrop-blur-sm rounded-2xl">
              <div className="flex items-center gap-1.5 text-xs font-black text-emerald-900">
                <EyeOff className="w-4 h-4" />
                <span>Uji Muraja&apos;ah Bil-Ghaib {bStyle.tmWithBlock}</span>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setHidden(false)}
                className="h-7 px-3 rounded-full text-[10.5px] font-black border-emerald-400 text-emerald-900 bg-white"
              >
                <Eye className="w-3 h-3 mr-1" /> Intip Ayat
              </Button>
            </div>
          )}

          <div
            aria-hidden={hidden}
            className={cn('space-y-2.5', hidden && 'invisible pointer-events-none select-none')}
          >
            {loading || verses.length === 0 ? (
              <div className="min-h-[72px] flex flex-col justify-center gap-2 animate-pulse">
                <div className="h-5 bg-primary/10 rounded-lg w-5/6 mx-auto" />
              </div>
            ) : (
              <>
                <div
                  className="flex flex-wrap justify-center items-start gap-x-1.5 gap-y-2 bg-white/90 rounded-xl p-3"
                  dir="rtl"
                >
                  {tokens.map((token) => {
                    if (token.type === 'marker') {
                      const isCur = playingVerseKey === token.verse_key;
                      const isLoadingCur = loadingAudioKey === token.verse_key;
                      return (
                        <button
                          key={`m-mk-${id}-${token.verse_key}`}
                          type="button"
                          onClick={() => onPlaySingleVerse(token.verse_key)}
                          className={cn(
                            'inline-flex items-center justify-center w-6 h-6 rounded-full border text-[11px] font-arabic font-bold mx-1 translate-y-[-2px] transition-all',
                            isCur
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-700 hover:text-white'
                          )}
                        >
                          {isLoadingCur ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            toArabicIndicDigits(token.ayahNumber)
                          )}
                        </button>
                      );
                    }
                    const wid = `m-card-${id}-${token.verse_key}-${token.word_idx}`;
                    const isCur = playingVerseKey === token.verse_key;
                    if (globalShowPerKata) {
                      return (
                        <span
                          key={wid}
                          className={cn(
                            'inline-flex flex-col items-center rounded-lg px-1.5 py-1',
                            isCur ? 'bg-amber-200/70' : 'bg-stone-50/80'
                          )}
                        >
                          <span
                            style={{ fontSize: `${arabicFontSizePx}px`, lineHeight: 1.65 }}
                            className="font-arabic text-[#09090b]"
                          >
                            {renderTajwidWord(token.data, showTajwid)}
                          </span>
                          <span
                            dir="ltr"
                            className="text-[10px] font-sans font-semibold text-emerald-800 leading-tight text-center mt-0.5 max-w-[96px]"
                          >
                            {token.data.translation?.text || '—'}
                          </span>
                        </span>
                      );
                    }
                    return (
                      <span
                        key={wid}
                        style={{ fontSize: `${arabicFontSizePx}px`, lineHeight: 1.9 }}
                        className={cn(
                          'font-arabic text-[#09090b] px-0.5 rounded',
                          isCur && 'bg-amber-200/70'
                        )}
                      >
                        {renderTajwidWord(token.data, showTajwid)}
                      </span>
                    );
                  })}
                </div>

                {globalShowTranslation && (
                  <div className="space-y-1.5 pt-1" dir="ltr">
                    {verses.map((v) => (
                      <p
                        key={`m-tr-${id}-${v.verse_key}`}
                        className="text-xs leading-relaxed rounded-lg px-2.5 py-1.5 bg-white/95 border-l-4 border-emerald-600 text-stone-800"
                      >
                        <span className="font-black text-emerald-800 mr-1.5">
                          ({v.verse_key.split(':')[1]})
                        </span>
                        &ldquo;{v.translations?.[0]?.text?.replace(/<[^>]*>?/gm, '') || '—'}&rdquo;
                      </p>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Counter Muraja'ah Langsung di Bawah Kartu */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={count <= 0}
            onClick={onDecrement}
            aria-label="Kurangi 1 putaran"
            className="w-11 h-11 rounded-xl border border-stone-300 bg-white hover:bg-stone-100 text-stone-700 font-black flex items-center justify-center disabled:opacity-35 shrink-0"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onIncrement}
            className={cn(
              'flex-1 h-11 rounded-xl font-black text-xs px-4 flex items-center justify-between shadow-xs transition-all active:scale-[0.98] touch-manipulation',
              isDone
                ? 'bg-[#D4AF37] hover:bg-[#D4AF37]/90 text-stone-950'
                : 'bg-emerald-700 hover:bg-emerald-800 text-white'
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              {isDone && <CheckCircle2 className="w-4 h-4 shrink-0" />}
              <span>
                {isDone
                  ? `TM ${id} (Blok ${letter}) Tuntas • Tambah +1`
                  : `Ulang TM ${id} (Blok ${letter}) +1`}
              </span>
            </span>
            <span className="bg-black/15 px-2.5 py-0.5 rounded-full text-xs font-black tabular-nums">
              {count} / {target}
            </span>
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

export interface TikrarBlockCardsViewProps {
  page: number;
  effectiveMode: 'ziyadah' | 'murajaah';
  isPageMemorized: boolean;
  practice40xOverride: boolean;
  onTogglePractice40x: (enable40x: boolean) => void;
  verses: MushafVerse[];
  blockVerses: Record<BlockId, MushafVerse[]>;
  blockRanges: Record<BlockId, { full: string; subA: string; subB: string }>;
  customPageConfig: PageBlockConfig | null;
  loading: boolean;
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
  completedBlocksAllTime: Set<number>;
  pageLockReason: string | null;
  isBlockLocked: (bId: BlockId) => boolean;
  blockLockHint: (bId: BlockId) => string;
  isBlockListenDone: (bId: BlockId) => boolean;
  isMetaLocked: (metaKey: string) => boolean;
  blockPlayback: { block: BlockId; verseIdx: number; loop: number } | null;
  playingVerseKey: string | null;
  loadingAudioKey: string | null;
  onPlayBlockSimak: (bId: BlockId) => void;
  onPlayMurajaahBlockAudio: (bId: BlockId) => void;
  onStopAudio: () => void;
  onPlaySingleVerse: (verseKey: string) => void;
  onAnswerComprehension: (bId: BlockId, understood: boolean) => void;
  salutation: string;
  onAdjustSubCount: (bId: BlockId, part: 'a' | 'b' | 'combined', delta: number) => void;
  canUndoSub: (bId: BlockId, part: 'a' | 'b' | 'combined') => boolean;
  onAdjustMetaCount: (metaKey: string, delta: number) => void;
  canUndoMeta: (metaKey: string) => boolean;
  onRequestResetBlock: (bId: BlockId) => void;
  onRequestResetCounter: (key: string, label: string) => void;
  pageZoomFactor: number;
  showTajwid: boolean;
  onToggleTajwid: () => void;
  showPerKata: boolean;
  showTranslation: boolean;
  bilGhaibAll: boolean;
  murajaahRecord: MurajaahRecord;
  onSetMurajaahTarget: (reps: number) => void;
  onIncrementMurajaahBlock: (bId: BlockId) => void;
  onDecrementMurajaahBlock: (bId: BlockId) => void;
  onIncrementMurajaahPage: () => void;
  onDecrementMurajaahPage: () => void;
  onResetMurajaahCycle: () => void;
  nextWirdPage: number | null;
  onJumpToPage: (nextP: number) => void;
}

export function TikrarBlockCardsView({
  page,
  effectiveMode,
  isPageMemorized,
  practice40xOverride,
  onTogglePractice40x,
  verses,
  blockVerses,
  blockRanges,
  customPageConfig,
  loading,
  blocksState,
  metaCounts,
  completedBlocksAllTime,
  pageLockReason,
  isBlockLocked,
  blockLockHint,
  isBlockListenDone,
  isMetaLocked,
  blockPlayback,
  playingVerseKey,
  loadingAudioKey,
  onPlayBlockSimak,
  onPlayMurajaahBlockAudio,
  onStopAudio,
  onPlaySingleVerse,
  onAnswerComprehension,
  salutation,
  onAdjustSubCount,
  canUndoSub,
  onAdjustMetaCount,
  canUndoMeta,
  onRequestResetBlock,
  onRequestResetCounter,
  pageZoomFactor,
  showTajwid,
  onToggleTajwid,
  showPerKata,
  showTranslation,
  bilGhaibAll,
  murajaahRecord,
  onSetMurajaahTarget,
  onIncrementMurajaahBlock,
  onDecrementMurajaahBlock,
  onIncrementMurajaahPage,
  onDecrementMurajaahPage,
  onResetMurajaahCycle,
  nextWirdPage,
  onJumpToPage,
}: TikrarBlockCardsViewProps) {
  const { fontSize } = useFontSize();
  const arabicFontSizePx = Math.round(Math.max(22, Math.min(44, (fontSize + 10) * pageZoomFactor)));
  const canReset = !pageLockReason;

  // =========================================================================
  // TAMPILAN KARTU BLOK — MODE MURAJA'AH SIKLUS (Halaman Sudah Hafal)
  // =========================================================================
  if (effectiveMode === 'murajaah') {
    const target = murajaahRecord.targetReps || 5;
    const pageCount = murajaahRecord.currentCount || 0;
    const hasAnyCycleCount =
      pageCount > 0 ||
      ([1, 2, 3, 4] as const).some(
        (b) => (Number(murajaahRecord.blockCounts?.[String(b)]) || 0) > 0
      );

    return (
      <TooltipProvider delayDuration={0}>
        <div className="space-y-4">
          {/* Banner Kontrol Siklus Muraja'ah + Opsi Latih Ulang 40x */}
          <div className="rounded-2xl border-2 border-emerald-700/40 bg-emerald-50/70 p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-black text-emerald-950 flex items-center gap-1.5 flex-wrap">
                  <span>Kartu Blok Muraja&apos;ah • Hal. {page}</span>
                  <Badge className="bg-emerald-700 text-white hover:bg-emerald-700 text-[9.5px] font-black">
                    Siklus #{murajaahRecord.cycleCount || 0}
                  </Badge>
                </div>
                <p className="text-[11px] font-medium text-emerald-900/85">
                  Ulang per blok di bawah atau gunakan counter 40x bila ingin menguatkan ulang.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <div className="inline-flex items-center gap-1 bg-white rounded-xl border border-emerald-200 px-2 py-1 text-[10.5px]">
                <span className="font-bold text-stone-600">Target:</span>
                {MURAJAAH_TARGET_PRESETS.map((n) => (
                  <button
                    key={`card-m-preset-${n}`}
                    type="button"
                    onClick={() => onSetMurajaahTarget(n)}
                    className={cn(
                      'px-1.5 py-0.5 rounded font-black transition-colors',
                      target === n
                        ? 'bg-emerald-700 text-white'
                        : 'text-stone-700 hover:bg-stone-100'
                    )}
                  >
                    {n}x
                  </button>
                ))}
              </div>

              {hasAnyCycleCount && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onResetMurajaahCycle}
                  className="h-8 px-2.5 rounded-xl border-emerald-300 bg-white text-emerald-900 text-[11px] font-bold"
                >
                  Reset Putaran
                </Button>
              )}

              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onTogglePractice40x(true)}
                className="h-8 px-3 rounded-xl border-primary/30 bg-white text-primary hover:bg-primary/5 text-[11px] font-black"
              >
                Buka Counter 40x
              </Button>
            </div>
          </div>

          {/* 4 Kartu Blok Muraja'ah (TM 1 – TM 4) */}
          {([1, 2, 3, 4] as const).map((bId) => (
            <MurajaahBlockCard
              key={`m-block-card-${bId}`}
              id={bId}
              page={page}
              verses={blockVerses[bId] || []}
              allPageVerses={verses}
              rangeLabel={loading ? 'Memuat...' : blockRanges[bId]?.full || ''}
              loading={loading}
              count={Number(murajaahRecord.blockCounts?.[String(bId)]) || 0}
              target={target}
              onIncrement={() => onIncrementMurajaahBlock(bId)}
              onDecrement={() => onDecrementMurajaahBlock(bId)}
              onPlayBlockAudio={() => onPlayMurajaahBlockAudio(bId)}
              onStopAudio={onStopAudio}
              isPlayingThisBlock={blockPlayback?.block === bId}
              playingVerseKey={playingVerseKey}
              loadingAudioKey={loadingAudioKey}
              onPlaySingleVerse={onPlaySingleVerse}
              arabicFontSizePx={arabicFontSizePx}
              showTajwid={showTajwid}
              globalShowPerKata={showPerKata}
              globalShowTranslation={showTranslation}
              bilGhaibAll={bilGhaibAll}
            />
          ))}

          {/* Kartu Muraja'ah 1 Halaman Penuh */}
          <div
            id="murajaah-full-page-card"
            className="rounded-2xl border-2 border-emerald-700 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm scroll-mt-36"
          >
            <div className="space-y-0.5">
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-800">
                Gabungan Muraja&apos;ah 1 Halaman
              </span>
              <h4 className="text-sm font-black text-stone-950">
                Ulang 1 Halaman Penuh (TM 1–TM 4 • Hal. {page})
              </h4>
              <p className="text-[11px] text-stone-600">
                Ketuk setiap selesai membaca 1 halaman utuh untuk mencatat 1 siklus penuh.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={pageCount <= 0}
                onClick={onDecrementMurajaahPage}
                className="w-11 h-11 rounded-xl border border-stone-300 bg-stone-50 hover:bg-stone-100 text-stone-700 font-black flex items-center justify-center disabled:opacity-35"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onIncrementMurajaahPage}
                className="h-11 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-black text-xs inline-flex items-center gap-2.5 shadow-xs active:scale-[0.98]"
              >
                <span>Ulang 1 Halaman (+1)</span>
                <span className="bg-white/20 px-2.5 py-0.5 rounded-full tabular-nums">
                  {pageCount} / {target}
                </span>
              </button>
              {nextWirdPage && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onJumpToPage(nextWirdPage)}
                  className="h-11 px-3 rounded-xl bg-[#D4AF37] hover:bg-[#D4AF37]/90 text-stone-950 font-black text-xs"
                >
                  Hal. {nextWirdPage} <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </TooltipProvider>
    );
  }

  // =========================================================================
  // TAMPILAN KARTU BLOK — MODE ZIYADAH 40X (Urutan Klasik TM 1..4 + Sambungan)
  // =========================================================================
  const renderMaqta = (bId: BlockId) => {
    const locked = Boolean(pageLockReason) || isBlockLocked(bId);
    const hint = pageLockReason || (isBlockLocked(bId) ? blockLockHint(bId) : '');
    const bState = blocksState[bId] || {
      a: { count: 0 },
      b: { count: 0 },
      combined: { count: 0 },
      listen: { count: 0 },
    };

    return (
      <MaqtaBlockCard
        key={`maqta-${bId}`}
        id={bId}
        page={page}
        state={bState}
        verses={blockVerses[bId] || []}
        allPageVerses={verses}
        customConfig={customPageConfig}
        rangeLabel={loading ? 'Memuat...' : blockRanges[bId]?.full || ''}
        subARangeLabel={blockRanges[bId]?.subA || 'Bagian 1'}
        subBRangeLabel={blockRanges[bId]?.subB || 'Bagian 2'}
        loading={loading}
        isSavedInDb={completedBlocksAllTime.has(bId)}
        isLocked={locked}
        lockHint={hint}
        listenDone={isBlockListenDone(bId)}
        blockPlayback={blockPlayback}
        playingVerseKey={playingVerseKey}
        loadingAudioKey={loadingAudioKey}
        onPlayBlockSimak={() => onPlayBlockSimak(bId)}
        onStopAudio={onStopAudio}
        onPlaySingleVerse={onPlaySingleVerse}
        onAnswerComprehension={(u) => onAnswerComprehension(bId, u)}
        salutation={salutation}
        onAdjustSubCount={(part, delta) => onAdjustSubCount(bId, part, delta)}
        canUndoPart={(part) => canUndoSub(bId, part)}
        canReset={canReset}
        onResetBlock={() => onRequestResetBlock(bId)}
        onResetCounter={onRequestResetCounter}
        arabicFontSizePx={arabicFontSizePx}
        showTajwid={showTajwid}
        onToggleTajwid={onToggleTajwid}
        globalShowPerKata={showPerKata}
        globalShowTranslation={showTranslation}
        bilGhaibAll={bilGhaibAll}
      />
    );
  };

  const renderMeta = (
    stepKey: '1_2' | '2_3' | '1_2_3' | '3_4' | '2_3_4' | '1_2_3_4',
    label: string
  ) => {
    const threshold = getMetaThreshold(stepKey);
    const count = Number(metaCounts[stepKey]) || 0;
    const locked = Boolean(pageLockReason) || isMetaLocked(stepKey);
    return (
      <MetaStepCard
        key={`meta-${stepKey}`}
        stepKey={stepKey}
        label={label}
        count={count}
        threshold={threshold}
        isLocked={locked}
        onIncrement={(delta) => onAdjustMetaCount(stepKey, delta)}
        canUndo={canUndoMeta(stepKey)}
        canReset={canReset}
        onReset={() => onRequestResetCounter(`meta.${stepKey}`, label)}
      />
    );
  };

  return (
    <TooltipProvider delayDuration={0}>
      <div className="space-y-4">
        {isPageMemorized && practice40xOverride && (
          <div className="rounded-2xl border border-emerald-300 bg-emerald-50/80 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-emerald-950">
              Sedang membuka latihan counter 40x pada Halaman {page} yang sudah hafal.
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onTogglePractice40x(false)}
              className="h-7 px-3 rounded-lg border-emerald-400 bg-white text-emerald-900 font-black text-[11px]"
            >
              ← Kembali ke Siklus Muraja&apos;ah
            </Button>
          </div>
        )}

        {/* TM 1 (Blok A) */}
        {renderMaqta(1)}

        {/* TM 2 (Blok B) */}
        {renderMaqta(2)}

        {/* Sambung TM 1 & TM 2 */}
        {renderMeta('1_2', 'GABUNG TM 1 & TM 2 (BLOK A & B)')}

        {/* TM 3 (Blok C) */}
        {renderMaqta(3)}

        {/* Sambung TM 2 & TM 3 -> TM 1–3 */}
        <div className="space-y-3">
          {renderMeta('2_3', 'GABUNG TM 2 & TM 3 (BLOK B & C)')}
          {renderMeta('1_2_3', 'GABUNG TM 1–3 (BLOK A–C)')}
        </div>

        {/* TM 4 (Blok D) */}
        {renderMaqta(4)}

        {/* Sambung TM 3 & TM 4 -> TM 2–4 -> Gabung 1 Halaman Penuh TM 1–4 */}
        <div className="space-y-3">
          {renderMeta('3_4', 'GABUNG TM 3 & TM 4 (BLOK C & D)')}
          {renderMeta('2_3_4', 'GABUNG TM 2–4 (BLOK B–D)')}
          {renderMeta('1_2_3_4', 'GABUNG 1 HALAMAN PENUH • TM 1–4 (BLOK A–D)')}
        </div>
      </div>
    </TooltipProvider>
  );
}
