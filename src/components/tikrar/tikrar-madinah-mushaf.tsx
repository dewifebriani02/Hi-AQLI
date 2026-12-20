'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Check, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFontSize } from '@/contexts/font-size-context';
import { QURAN_CHAPTERS } from '@/lib/quran-data';
import { SURAH_START_PAGES } from '@/lib/quran-mapping';
import { renderTajwidWord } from '@/lib/tajwid-warna';
import { getJuzForPage } from '@/lib/tikrar-schedule-generator';
import {
  generateDefaultPageBlockConfig,
  type PageBlockConfig,
  splitBlockIntoSubBlocks,
  splitPageInto4Blocks,
} from '@/lib/tikrar-blocks';

export type BlockId = 1 | 2 | 3 | 4;

export interface MushafWord {
  id?: number;
  position?: number;
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  char_type_name?: string;
  line_number?: number;
  page_number?: number;
  translation?: { text: string };
}

export interface MushafVerse {
  id: number;
  verse_key: string;
  text_uthmani: string;
  text_uthmani_tajweed?: string;
  words: MushafWord[];
  translations?: { text: string }[];
}

export type MushafLineItem =
  | {
      type: 'surah_header';
      surahId: number;
    }
  | {
      type: 'bismillah';
      surahId: number;
    }
  | {
      type: 'words';
      tokens: Array<
        | {
            kind: 'word';
            word: MushafWord;
            verseKey: string;
            wordIndex: number;
            wordPosition: number;
          }
        | {
            kind: 'end';
            verseKey: string;
            ayahNumber: string;
          }
      >;
    };

export const MUSHAF_CANVAS_WIDTH = 560;

export const MUSHAF_BLOCK_COLOR_STYLE: Record<
  BlockId,
  {
    letter: 'A' | 'B' | 'C' | 'D';
    tmLabel: 'TM1' | 'TM2' | 'TM3' | 'TM4';
    tmWithBlock: 'TM1 (Blok A)' | 'TM2 (Blok B)' | 'TM3 (Blok C)' | 'TM4 (Blok D)';
    sub1Label: 'TM1-1' | 'TM2-1' | 'TM3-1' | 'TM4-1';
    sub2Label: 'TM1-2' | 'TM2-2' | 'TM3-2' | 'TM4-2';
    name: string;
    blockBgClass: string;
    focusedBgClass: string;
    ayahBadgeClass: string;
    startTagClass: string;
    sub2TagClass: string;
    chipClass: string;
    chipActiveClass: string;
  }
> = {
  1: {
    letter: 'A',
    tmLabel: 'TM1',
    tmWithBlock: 'TM1 (Blok A)',
    sub1Label: 'TM1-1',
    sub2Label: 'TM1-2',
    name: 'Hijau',
    blockBgClass: 'bg-[#dcfce7]/80',
    focusedBgClass: 'bg-[#dcfce7] ring-1 ring-inset ring-emerald-600/45',
    ayahBadgeClass:
      'bg-white/95 text-[#047857] border-emerald-500/80 hover:bg-[#047857] hover:text-white',
    startTagClass: 'bg-emerald-700 text-white',
    sub2TagClass: 'bg-emerald-900 text-white',
    chipClass: 'bg-emerald-50 text-emerald-900 border-emerald-300 hover:bg-emerald-100',
    chipActiveClass: 'bg-emerald-700 text-white border-emerald-700',
  },
  2: {
    letter: 'B',
    tmLabel: 'TM2',
    tmWithBlock: 'TM2 (Blok B)',
    sub1Label: 'TM2-1',
    sub2Label: 'TM2-2',
    name: 'Kuning',
    blockBgClass: 'bg-[#fef3c7]/85',
    focusedBgClass: 'bg-[#fef3c7] ring-1 ring-inset ring-amber-600/50',
    ayahBadgeClass:
      'bg-white/95 text-[#b45309] border-amber-500/80 hover:bg-amber-600 hover:text-white',
    startTagClass: 'bg-amber-500 text-stone-950',
    sub2TagClass: 'bg-amber-700 text-white',
    chipClass: 'bg-amber-50 text-amber-950 border-amber-300 hover:bg-amber-100',
    chipActiveClass: 'bg-amber-500 text-stone-950 border-amber-600',
  },
  3: {
    letter: 'C',
    tmLabel: 'TM3',
    tmWithBlock: 'TM3 (Blok C)',
    sub1Label: 'TM3-1',
    sub2Label: 'TM3-2',
    name: 'Biru',
    blockBgClass: 'bg-[#dbeafe]/80',
    focusedBgClass: 'bg-[#dbeafe] ring-1 ring-inset ring-blue-600/45',
    ayahBadgeClass:
      'bg-white/95 text-[#1d4ed8] border-sky-500/80 hover:bg-[#1d4ed8] hover:text-white',
    startTagClass: 'bg-blue-700 text-white',
    sub2TagClass: 'bg-blue-950 text-white',
    chipClass: 'bg-sky-50 text-sky-950 border-sky-300 hover:bg-sky-100',
    chipActiveClass: 'bg-blue-700 text-white border-blue-700',
  },
  4: {
    letter: 'D',
    tmLabel: 'TM4',
    tmWithBlock: 'TM4 (Blok D)',
    sub1Label: 'TM4-1',
    sub2Label: 'TM4-2',
    name: 'Merah',
    blockBgClass: 'bg-[#ffe4e6]/80',
    focusedBgClass: 'bg-[#ffe4e6] ring-1 ring-inset ring-rose-600/45',
    ayahBadgeClass:
      'bg-white/95 text-[#be123c] border-rose-500/80 hover:bg-[#be123c] hover:text-white',
    startTagClass: 'bg-rose-700 text-white',
    sub2TagClass: 'bg-rose-950 text-white',
    chipClass: 'bg-rose-50 text-rose-950 border-rose-300 hover:bg-rose-100',
    chipActiveClass: 'bg-rose-700 text-white border-rose-700',
  },
};

export function toArabicIndicDigits(num: number | string): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num).replace(/\d/g, (d) => digits[Number(d)] || d);
}

export function getSurahNameForPage(page: number): string {
  let surahId = 1;
  Object.entries(SURAH_START_PAGES).forEach(([id, start]) => {
    if (start <= page) surahId = Number(id);
  });
  return QURAN_CHAPTERS.find((c) => c.id === surahId)?.name_simple || "Al-Qur'an";
}

export function getPageSurahRangeLabel(verses: MushafVerse[]): string {
  if (!verses || verses.length === 0) return '';
  const first = verses[0].verse_key;
  const last = verses[verses.length - 1].verse_key;
  const [s1, a1] = first.split(':');
  const [s2, a2] = last.split(':');
  const ch1 = QURAN_CHAPTERS.find((c) => c.id === Number(s1));
  const name1 = ch1 ? `${ch1.id}. ${ch1.name_simple}` : `QS. ${s1}`;
  if (s1 === s2) {
    return a1 === a2 ? `${name1}: ${a1}` : `${name1}: ${a1}–${a2}`;
  }
  const ch2 = QURAN_CHAPTERS.find((c) => c.id === Number(s2));
  const name2 = ch2 ? `${ch2.id}. ${ch2.name_simple}` : `QS. ${s2}`;
  return `${name1}: ${a1} – ${name2}: ${a2}`;
}

/**
 * Menyusun 15 baris standar Mushaf Madinah Rasm Utsmani dari line_number setiap kata.
 */
export function buildMushafLines(verses: MushafVerse[]): Map<number, MushafLineItem> {
  const wordsByLine = new Map<
    number,
    Array<
      | {
          kind: 'word';
          word: MushafWord;
          verseKey: string;
          wordIndex: number;
          wordPosition: number;
        }
      | { kind: 'end'; verseKey: string; ayahNumber: string }
    >
  >();

  const surahStartLine = new Map<number, number>();

  verses.forEach((v) => {
    const [surahStr, ayahStr] = v.verse_key.split(':');
    const surahId = Number(surahStr);
    const ayahNum = Number(ayahStr);

    let lastWordLine = 1;
    (v.words || []).forEach((w, idx) => {
      const ln = w.line_number || lastWordLine || 1;
      lastWordLine = ln;

      if (ayahNum === 1 && !surahStartLine.has(surahId)) {
        surahStartLine.set(surahId, ln);
      }

      if (!wordsByLine.has(ln)) {
        wordsByLine.set(ln, []);
      }

      if (w.char_type_name === 'end') {
        wordsByLine.get(ln)!.push({
          kind: 'end',
          verseKey: v.verse_key,
          ayahNumber: ayahStr,
        });
      } else {
        wordsByLine.get(ln)!.push({
          kind: 'word',
          word: w,
          verseKey: v.verse_key,
          wordIndex: idx,
          wordPosition: w.position ?? idx + 1,
        });
      }
    });
  });

  const lineItems = new Map<number, MushafLineItem>();

  surahStartLine.forEach((firstWordLine, surahId) => {
    const needsBismillah = surahId !== 1 && surahId !== 9;
    if (needsBismillah) {
      const headerLine = firstWordLine - 2;
      const bismillahLine = firstWordLine - 1;
      if (headerLine >= 1 && !wordsByLine.has(headerLine)) {
        lineItems.set(headerLine, { type: 'surah_header', surahId });
      }
      if (bismillahLine >= 1 && !wordsByLine.has(bismillahLine)) {
        lineItems.set(bismillahLine, { type: 'bismillah', surahId });
      }
    } else {
      const headerLine = firstWordLine - 1;
      if (headerLine >= 1 && !wordsByLine.has(headerLine)) {
        lineItems.set(headerLine, { type: 'surah_header', surahId });
      }
    }
  });

  wordsByLine.forEach((tokens, ln) => {
    lineItems.set(ln, { type: 'words', tokens });
  });

  return lineItems;
}

export interface WordBlockSubAssignment {
  wordBlockMap: Map<string, BlockId>;
  verseEndBlockMap: Map<string, BlockId>;
  firstWordKeyByBlock: Record<BlockId, string | null>;
  wordSubPartMap: Map<string, 1 | 2>;
  firstWordKeyBySub2: Record<BlockId, string | null>;
}

/**
 * Memetakan setiap kata (verseKey:wordPosition) dan akhir ayat ke TM1..TM4 (Blok A/B/C/D)
 * sekaligus Sub-Blok 1 / 2 (mis. TM2-1 & TM2-2) secara inline tanpa menggeser tata letak 15 baris.
 */
export function buildWordBlockAssignment(
  pageNumber: number,
  verses: MushafVerse[],
  customConfig: PageBlockConfig | null
): WordBlockSubAssignment {
  const wordBlockMap = new Map<string, BlockId>();
  const verseEndBlockMap = new Map<string, BlockId>();
  const wordSubPartMap = new Map<string, 1 | 2>();
  const firstWordKeyByBlock: Record<BlockId, string | null> = {
    1: null,
    2: null,
    3: null,
    4: null,
  };
  const firstWordKeyBySub2: Record<BlockId, string | null> = {
    1: null,
    2: null,
    3: null,
    4: null,
  };

  if (!verses || verses.length === 0) {
    return {
      wordBlockMap,
      verseEndBlockMap,
      firstWordKeyByBlock,
      wordSubPartMap,
      firstWordKeyBySub2,
    };
  }

  const orderedTokens: Array<{ key: string; verseKey: string; wordPos: number }> = [];
  const tokenIdxByKey = new Map<string, number>();

  verses.forEach((v) => {
    (v.words || []).forEach((w, idx) => {
      if (w.char_type_name === 'end') return;
      const wordPos = w.position ?? idx + 1;
      const key = `${v.verse_key}:${wordPos}`;
      tokenIdxByKey.set(key, orderedTokens.length);
      orderedTokens.push({ key, verseKey: v.verse_key, wordPos });
    });
  });

  const effectiveConfig: PageBlockConfig | null =
    customConfig && customConfig[1] && customConfig[2] && customConfig[3] && customConfig[4]
      ? customConfig
      : verses.length < 4
      ? generateDefaultPageBlockConfig(pageNumber, verses)
      : null;

  const findTokenIndex = (verseKey: string, wordIdx: number, isEnd: boolean): number => {
    const exact = tokenIdxByKey.get(`${verseKey}:${wordIdx}`);
    if (exact !== undefined) return exact;
    const matching = orderedTokens
      .map((t, i) => ({ t, i }))
      .filter(({ t }) => t.verseKey === verseKey);
    if (matching.length === 0) return isEnd ? orderedTokens.length - 1 : 0;
    return isEnd ? matching[matching.length - 1].i : matching[0].i;
  };

  if (effectiveConfig) {
    ([1, 2, 3, 4] as const).forEach((bId) => {
      const cfg = effectiveConfig[bId];
      if (!cfg?.sub_1 || !cfg?.sub_2) return;

      const s1Start = findTokenIndex(cfg.sub_1.start_verse_key, cfg.sub_1.start_word_index || 1, false);
      const s1End = findTokenIndex(cfg.sub_1.end_verse_key, cfg.sub_1.end_word_index || 999, true);
      const s2Start = findTokenIndex(cfg.sub_2.start_verse_key, cfg.sub_2.start_word_index || 1, false);
      const s2End = findTokenIndex(cfg.sub_2.end_verse_key, cfg.sub_2.end_word_index || 999, true);

      const lo = Math.max(0, Math.min(s1Start, s2End));
      const hi = Math.min(orderedTokens.length - 1, Math.max(s1Start, s2End));
      const sub1Hi = Math.min(hi, Math.max(lo, s1End));
      const sub2Lo = Math.max(lo, Math.min(hi, s2Start));

      for (let i = lo; i <= hi; i++) {
        const tok = orderedTokens[i];
        if (!tok) continue;
        wordBlockMap.set(tok.key, bId);
        if (!firstWordKeyByBlock[bId]) {
          firstWordKeyByBlock[bId] = tok.key;
        }
        const subPart: 1 | 2 = i >= sub2Lo && i > sub1Hi ? 2 : i >= sub2Lo && sub2Lo > lo ? 2 : 1;
        wordSubPartMap.set(tok.key, subPart);
        if (subPart === 2 && !firstWordKeyBySub2[bId]) {
          firstWordKeyBySub2[bId] = tok.key;
        }
      }
    });
  } else {
    const split = splitPageInto4Blocks(pageNumber, verses, null);
    const verseToBlock = new Map<string, BlockId>();
    ([1, 2, 3, 4] as const).forEach((bId) => {
      (split[bId] || []).forEach((v) => {
        if (!verseToBlock.has(v.verse_key)) {
          verseToBlock.set(v.verse_key, bId);
        }
      });
    });

    orderedTokens.forEach((tok) => {
      const bId = verseToBlock.get(tok.verseKey) || 1;
      wordBlockMap.set(tok.key, bId);
      if (!firstWordKeyByBlock[bId]) {
        firstWordKeyByBlock[bId] = tok.key;
      }
    });

    // Hitung batas Sub-Blok 1 & 2 untuk tiap TM agar selaras dengan splitBlockIntoSubBlocks
    ([1, 2, 3, 4] as const).forEach((bId) => {
      const bVerses = split[bId] || [];
      if (bVerses.length === 0) return;
      const subSplit = splitBlockIntoSubBlocks(bId, pageNumber, bVerses, null, verses);
      const blockTokens = orderedTokens.filter((t) => wordBlockMap.get(t.key) === bId);
      if (blockTokens.length === 0) return;

      if (subSplit.isSingleVerseSplit) {
        const mid = Math.ceil(blockTokens.length / 2);
        blockTokens.forEach((t, idx) => {
          const part: 1 | 2 = idx < mid ? 1 : 2;
          wordSubPartMap.set(t.key, part);
          if (part === 2 && !firstWordKeyBySub2[bId]) {
            firstWordKeyBySub2[bId] = t.key;
          }
        });
      } else {
        const subBKeys = new Set(subSplit.subBVerses.map((v) => v.verse_key));
        blockTokens.forEach((t) => {
          const part: 1 | 2 = subBKeys.has(t.verseKey) ? 2 : 1;
          wordSubPartMap.set(t.key, part);
          if (part === 2 && !firstWordKeyBySub2[bId]) {
            firstWordKeyBySub2[bId] = t.key;
          }
        });
      }
    });
  }

  let runningBlock: BlockId = 1;
  verses.forEach((v) => {
    (v.words || []).forEach((w, idx) => {
      if (w.char_type_name === 'end') return;
      const wordPos = w.position ?? idx + 1;
      const key = `${v.verse_key}:${wordPos}`;
      const assigned = wordBlockMap.get(key);
      if (assigned) {
        runningBlock = assigned;
      } else {
        wordBlockMap.set(key, runningBlock);
        if (!firstWordKeyByBlock[runningBlock]) {
          firstWordKeyByBlock[runningBlock] = key;
        }
      }
      if (!wordSubPartMap.has(key)) {
        wordSubPartMap.set(key, 1);
      }
    });
    verseEndBlockMap.set(v.verse_key, runningBlock);
  });

  return {
    wordBlockMap,
    verseEndBlockMap,
    firstWordKeyByBlock,
    wordSubPartMap,
    firstWordKeyBySub2,
  };
}

export interface TikrarMadinahMushafProps {
  page: number;
  verses: MushafVerse[];
  customPageConfig: PageBlockConfig | null;
  loading?: boolean;
  pageZoomFactor?: number;
  showBlockBg?: boolean;
  showTajwid?: boolean;
  showPerKata?: boolean;
  /** Daftar TM yang sedang aktif dipilih di Floating Counter Dock (1 TM atau gabungan TM1+2, dst.) */
  focusedBlocks?: BlockId[];
  /** Jika sedang fokus pada sub-bagian tertentu di Mode Ziyadah ('a' = TMn-1, 'b' = TMn-2, 'combined' = utuh) */
  focusedSubPart?: 'a' | 'b' | 'combined' | null;
  /** Sinyal eksplisit saat pengguna mengetuk TM1–TM4 / sub-tab agar Mushaf langsung memposisikan ulang ke blok tersebut */
  focusScrollTrigger?: number;
  /** Set TM yang seluruh teksnya disembunyikan/blur (Bil-Ghaib / hitungan >= 21x) */
  hiddenBlocks?: Partial<Record<BlockId, boolean>>;
  /** Sembunyikan spesifik sub-bagian (mis. {'2.1': true} saat TM2-1 hitungan 21..40) */
  hiddenSubParts?: Record<string, boolean>;
  /** Status selesai tikrar untuk tiap blok utuh (TM1..TM4) agar muncul tanda ✓ di badge Mushaf */
  completedBlocks?: Partial<Record<BlockId, boolean>>;
  /** Status selesai tikrar 40x untuk sub-blok (mis. {'2.1': true, '2.2': true}) agar muncul TM2-1 ✓ / TM2-2 ✓ */
  completedSubParts?: Record<string, boolean>;
  /** Tampilkan pemecahan badge TMn-1 & TMn-2 saat fokus 1 blok di mode Ziyadah (default: true) */
  enableSubBlockBadges?: boolean;
  playingVerseKey?: string | null;
  loadingAudioKey?: string | null;
  onSelectBlock?: (blockId: BlockId) => void;
  onTogglePeekBlock?: (blockId: BlockId) => void;
  onTogglePeekSubPart?: (blockId: BlockId, part: 1 | 2) => void;
  onPlayVerse?: (verseKey: string) => void;
  onNavigatePage?: (nextPage: number) => void;
}

export function TikrarMadinahMushaf({
  page,
  verses,
  customPageConfig,
  loading = false,
  pageZoomFactor: externalZoomFactor,
  showBlockBg = true,
  showTajwid = false,
  showPerKata = false,
  focusedBlocks = [],
  focusedSubPart = null,
  focusScrollTrigger = 0,
  hiddenBlocks = {},
  hiddenSubParts = {},
  completedBlocks = {},
  completedSubParts = {},
  enableSubBlockBadges = true,
  playingVerseKey = null,
  loadingAudioKey = null,
  onSelectBlock,
  onTogglePeekBlock,
  onTogglePeekSubPart,
  onPlayVerse,
  onNavigatePage,
}: TikrarMadinahMushafProps) {
  const { fontSize } = useFontSize();
  const mushafViewportRef = useRef<HTMLDivElement | null>(null);
  const mushafCanvasRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(360);
  const [canvasBaseHeight, setCanvasBaseHeight] = useState<number>(912);
  const [internalZoomFactor, setInternalZoomFactor] = useState<number>(1);
  const prevFontSizeRef = useRef<number | null>(null);

  const pageZoomFactor = externalZoomFactor ?? internalZoomFactor;

  const [openWord, setOpenWord] = useState<string | null>(null);
  const [pinnedWord, setPinnedWord] = useState<string | null>(null);
  const hideWordTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setOpenWord(null);
    setPinnedWord(null);
  }, [page]);

  useEffect(() => {
    return () => {
      if (hideWordTimerRef.current) clearTimeout(hideWordTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (externalZoomFactor !== undefined) return;
    if (prevFontSizeRef.current === null) {
      prevFontSizeRef.current = fontSize;
      return;
    }
    const delta = fontSize - prevFontSizeRef.current;
    prevFontSizeRef.current = fontSize;
    if (delta !== 0) {
      setInternalZoomFactor((prev) => {
        const next = prev + (delta / 2) * 0.12;
        return Math.max(0.85, Math.min(2.2, Number(next.toFixed(2))));
      });
    }
  }, [fontSize, externalZoomFactor]);

  useEffect(() => {
    const updateMeasurements = () => {
      if (mushafViewportRef.current) {
        const w = mushafViewportRef.current.clientWidth;
        if (w > 0) setViewportWidth(w);
      }
      if (mushafCanvasRef.current) {
        const h = mushafCanvasRef.current.offsetHeight;
        if (h > 0) setCanvasBaseHeight(h);
      }
    };

    updateMeasurements();
    const ro =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateMeasurements) : null;
    if (ro && mushafViewportRef.current) ro.observe(mushafViewportRef.current);
    if (ro && mushafCanvasRef.current) ro.observe(mushafCanvasRef.current);
    window.addEventListener('resize', updateMeasurements);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateMeasurements);
    };
  }, [verses, loading, showPerKata]);

  const showWord = useCallback((wid: string) => {
    if (hideWordTimerRef.current) clearTimeout(hideWordTimerRef.current);
    setOpenWord(wid);
  }, []);

  const hideWordLater = useCallback((wid: string) => {
    if (hideWordTimerRef.current) clearTimeout(hideWordTimerRef.current);
    hideWordTimerRef.current = setTimeout(() => {
      setOpenWord((cur) => (cur === wid ? null : cur));
    }, 150);
  }, []);

  const {
    wordBlockMap,
    verseEndBlockMap,
    firstWordKeyByBlock,
    wordSubPartMap,
    firstWordKeyBySub2,
  } = useMemo(
    () => buildWordBlockAssignment(page, verses, customPageConfig),
    [page, verses, customPageConfig]
  );

  const mushafLines = useMemo(() => buildMushafLines(verses), [verses]);
  const lineNumbers = useMemo(() => {
    const maxLine = Math.max(15, ...Array.from(mushafLines.keys()));
    if (page === 1 || page === 2) {
      return Array.from(mushafLines.keys()).sort((a, b) => a - b);
    }
    return Array.from({ length: maxLine }, (_, i) => i + 1);
  }, [mushafLines, page]);

  // Peta baris awal, baris akhir, dan baris awal Sub-2 (TMn-2) untuk setiap TM1..TM4
  const { firstLineByBlock, lastLineByBlock, firstLineBySub2 } = useMemo(() => {
    const first: Partial<Record<BlockId, number>> = {};
    const last: Partial<Record<BlockId, number>> = {};
    const sub2First: Partial<Record<BlockId, number>> = {};
    lineNumbers.forEach((ln) => {
      const item = mushafLines.get(ln);
      if (!item || item.type !== 'words') return;
      item.tokens.forEach((tok) => {
        if (tok.kind === 'end') {
          const bId = verseEndBlockMap.get(tok.verseKey) || 1;
          if (!first[bId]) first[bId] = ln;
          last[bId] = ln;
        } else {
          const wKey = `${tok.verseKey}:${tok.wordPosition}`;
          const bId = wordBlockMap.get(wKey) || 1;
          const sub = wordSubPartMap.get(wKey) || 1;
          if (!first[bId]) first[bId] = ln;
          last[bId] = ln;
          if (sub === 2 && !sub2First[bId]) {
            sub2First[bId] = ln;
          }
        }
      });
    });
    return { firstLineByBlock: first, lastLineByBlock: last, firstLineBySub2: sub2First };
  }, [lineNumbers, mushafLines, verseEndBlockMap, wordBlockMap, wordSubPartMap]);

  // Posisikan baris awal TM yang diklik tepat di bagian atas area baca (tepat di bawah sticky toolbar,
  // di atas Floating Counter Dock) agar posisi Al-Qur'an langsung berada pada blok tersebut
  // tanpa terdorong baris blok-blok sebelumnya dari atas.
  const prevFocusScrollSignatureRef = useRef<string>('');
  useEffect(() => {
    if (loading || verses.length === 0 || focusedBlocks.length === 0) {
      prevFocusScrollSignatureRef.current = '';
      return;
    }
    const signature = `${page}:${focusedBlocks.join(',')}:${focusedSubPart || 'all'}:${focusScrollTrigger}:${showPerKata ? 'pk' : 'npk'}:${Math.round(pageZoomFactor * 100)}`;
    if (signature === prevFocusScrollSignatureRef.current) {
      return;
    }
    prevFocusScrollSignatureRef.current = signature;

    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const alignFocusedBlockToTop = () => {
      const primaryBlock = focusedBlocks[0];
      const firstLn = firstLineByBlock[primaryBlock];
      if (!firstLn) return;

      const headerEl = document.querySelector('header.sticky') as HTMLElement | null;
      const headerBottom = headerEl ? Math.max(0, headerEl.getBoundingClientRect().bottom) : 0;

      const toolbarEl = document.querySelector(
        '[data-tikrar-sticky-toolbar="true"]'
      ) as HTMLElement | null;
      let visibleTop = headerBottom + 10;
      if (toolbarEl) {
        const tbRect = toolbarEl.getBoundingClientRect();
        const tbStyle = window.getComputedStyle(toolbarEl);
        const stickyTopPx = Number.parseFloat(tbStyle.top);
        const effectiveToolbarTop = Number.isFinite(stickyTopPx) ? stickyTopPx : headerBottom;
        visibleTop = Math.max(headerBottom, effectiveToolbarTop + tbRect.height) + 8;
      }

      const dockEl = document.querySelector(
        '[role="region"][aria-label*="Counter"]'
      ) as HTMLElement | null;
      let visibleBottom = window.innerHeight - 96;
      if (dockEl) {
        const dockRect = dockEl.getBoundingClientRect();
        const dockStyle = window.getComputedStyle(dockEl);
        const dockBottomOffset = Number.parseFloat(dockStyle.bottom);
        const settledDockTop = Number.isFinite(dockBottomOffset)
          ? window.innerHeight - dockBottomOffset - dockRect.height
          : dockRect.top;
        visibleBottom = Math.min(visibleBottom, settledDockTop - 8);
      }
      const availableSlotHeight = Math.max(140, visibleBottom - visibleTop);

      let targetLn = firstLn;
      if (focusedBlocks.length === 1 && focusedSubPart === 'b') {
        const sub2Ln = firstLineBySub2[primaryBlock];
        const lastLn = lastLineByBlock[primaryBlock] || firstLn;
        const firstEl = document.getElementById(`mushaf-p${page}-ln${firstLn}`);
        const lastEl = document.getElementById(`mushaf-p${page}-ln${lastLn}`);
        if (sub2Ln && firstEl && lastEl) {
          const blockHeight =
            lastEl.getBoundingClientRect().bottom - firstEl.getBoundingClientRect().top;
          if (blockHeight > availableSlotHeight) {
            targetLn = sub2Ln;
          }
        }
      }

      let anchorEl: HTMLElement | null = document.getElementById(`mushaf-p${page}-ln${targetLn}`);
      if (primaryBlock === 1 && targetLn === firstLn && mushafCanvasRef.current) {
        const lastLn1 = lastLineByBlock[1] || firstLn;
        const lastEl1 = document.getElementById(`mushaf-p${page}-ln${lastLn1}`);
        const canvasTop = mushafCanvasRef.current.getBoundingClientRect().top;
        if (lastEl1) {
          const fromTopToBlock1End = lastEl1.getBoundingClientRect().bottom - canvasTop;
          if (fromTopToBlock1End <= availableSlotHeight) {
            anchorEl = mushafCanvasRef.current;
          }
        }
      }

      if (!anchorEl) return;
      const anchorDocTop = window.scrollY + anchorEl.getBoundingClientRect().top;
      const targetScrollY = Math.max(0, Math.round(anchorDocTop - visibleTop));

      if (Math.abs(window.scrollY - targetScrollY) > 2) {
        window.scrollTo({
          top: targetScrollY,
          behavior: 'instant' as ScrollBehavior,
        });
      }
    };

    alignFocusedBlockToTop();
    const timerId = window.setTimeout(alignFocusedBlockToTop, 35);

    return () => window.clearTimeout(timerId);
  }, [
    focusedBlocks,
    focusedSubPart,
    focusScrollTrigger,
    firstLineByBlock,
    lastLineByBlock,
    firstLineBySub2,
    loading,
    verses.length,
    page,
    showPerKata,
    pageZoomFactor,
  ]);

  const isCenteredSpecialPage = page === 1 || page === 2;
  const surahName = useMemo(() => getSurahNameForPage(page), [page]);
  const juz = useMemo(() => getJuzForPage(page), [page]);

  const fitScale = useMemo(() => {
    const usableWidth = Math.max(280, Math.min(viewportWidth, 600));
    return usableWidth / MUSHAF_CANVAS_WIDTH;
  }, [viewportWidth]);

  const effectivePageScale = fitScale * pageZoomFactor;
  const scaledWidth = Math.round(MUSHAF_CANVAS_WIDTH * effectivePageScale);
  const scaledHeight = Math.round(canvasBaseHeight * effectivePageScale);

  const hasFocus = focusedBlocks.length > 0;
  const focusedSet = useMemo(() => new Set<BlockId>(focusedBlocks), [focusedBlocks]);
  const isSingleBlockSubFocus = focusedBlocks.length === 1 && (focusedSubPart === 'a' || focusedSubPart === 'b');

  if (loading || verses.length === 0) {
    return (
      <Card className="border-2 border-stone-200 bg-white shadow-sm rounded-2xl">
        <CardContent className="py-20 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="text-xs font-bold">Memuat Mushaf Madinah Halaman {page}...</span>
        </CardContent>
      </Card>
    );
  }

  return (
    <TooltipProvider delayDuration={0}>
      <div ref={mushafViewportRef} className="w-full overflow-x-auto overflow-y-hidden pb-2">
        <div
          className="mx-auto transition-[width,height] duration-150 ease-out"
          style={{
            width: `${scaledWidth}px`,
            height: `${scaledHeight}px`,
          }}
        >
          {/* Kanvas Standar Mushaf Madinah 15 Baris */}
          <div
            ref={mushafCanvasRef}
            style={{
              width: `${MUSHAF_CANVAS_WIDTH}px`,
              transform: `scale(${effectivePageScale})`,
              transformOrigin: 'top left',
            }}
            className="rounded-2xl bg-white border-2 border-[#d6c79c] shadow-md p-2.5 select-none"
          >
            <div className="rounded-xl border border-stone-200/90 bg-white px-4 py-3.5 space-y-2.5">
              {/* Header Klasik Atas Mushaf Madinah */}
              <div className="flex items-center justify-between text-[11px] font-black text-stone-700 pb-2 border-b-2 border-[#D4AF37]/40">
                <span>Juz {juz}</span>
                <span className="text-stone-400 text-[9.5px] uppercase tracking-widest">
                  {onSelectBlock
                    ? hasFocus
                      ? `Fokus ${
                          focusedBlocks.length === 1
                            ? `${MUSHAF_BLOCK_COLOR_STYLE[focusedBlocks[0]].tmWithBlock}${
                                completedBlocks[focusedBlocks[0]] ? ' ✓' : ''
                              }`
                            : focusedBlocks
                                .map(
                                  (b) =>
                                    `${MUSHAF_BLOCK_COLOR_STYLE[b].tmLabel}${
                                      completedBlocks[b] ? ' ✓' : ''
                                    }`
                                )
                                .join(' + ')
                        } • Ketuk TM lain untuk pindah`
                      : 'Mushaf Madinah 15 Baris • Ketuk TM1–TM4 untuk Counter'
                    : 'Mushaf Madinah • 15 Baris'}
                </span>
                <span>{surahName}</span>
              </div>

              {/* 15 Baris Mushaf Madinah */}
              <div className="flex flex-col" dir="rtl">
                {lineNumbers.map((ln) => {
                  const item = mushafLines.get(ln);
                  if (!item) {
                    return <div key={`line-${ln}`} id={`mushaf-p${page}-ln${ln}`} className="h-[52px]" />;
                  }

                  if (item.type === 'surah_header') {
                    const ch = QURAN_CHAPTERS.find((c) => c.id === item.surahId);
                    return (
                      <div
                        key={`line-${ln}`}
                        id={`mushaf-p${page}-ln${ln}`}
                        dir="ltr"
                        className="my-1 min-h-[48px] px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#faf3dd] via-white to-[#faf3dd] border-2 border-[#D4AF37]/60 flex items-center justify-between shadow-2xs"
                      >
                        <span className="text-[10.5px] font-black uppercase tracking-wider text-[#996515]">
                          {ch ? `${ch.id}. ${ch.name_simple}` : `Surah ${item.surahId}`}
                        </span>
                        <span className="font-arabic text-xl font-bold text-stone-950 leading-none">
                          سُورَةُ {ch?.name_arabic || ''}
                        </span>
                        <span className="text-[10.5px] font-bold text-stone-600">
                          {ch?.verses_count || ''} Ayat
                        </span>
                      </div>
                    );
                  }

                  if (item.type === 'bismillah') {
                    return (
                      <div
                        key={`line-${ln}`}
                        id={`mushaf-p${page}-ln${ln}`}
                        className="min-h-[48px] flex items-center justify-center font-arabic text-[22px] text-[#09090b]"
                      >
                        بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
                      </div>
                    );
                  }

                  const totalTokens = item.tokens.length;
                  type LineEntry = {
                    tok: (typeof item.tokens)[number];
                    idx: number;
                    blockId: BlockId;
                    weight: number;
                    alignClass: string;
                  };
                  const entries: LineEntry[] = item.tokens.map((tok, idx) => {
                    const blockId: BlockId =
                      tok.kind === 'end'
                        ? verseEndBlockMap.get(tok.verseKey) || 1
                        : wordBlockMap.get(`${tok.verseKey}:${tok.wordPosition}`) || 1;
                    const weight =
                      totalTokens <= 1
                        ? 1
                        : idx === 0 || idx === totalTokens - 1
                        ? 1
                        : 2;
                    const alignClass =
                      totalTokens <= 1
                        ? 'justify-center'
                        : idx === 0
                        ? 'justify-start'
                        : idx === totalTokens - 1
                        ? 'justify-end'
                        : 'justify-center';
                    return { tok, idx, blockId, weight, alignClass };
                  });

                  const runs: Array<{
                    blockId: BlockId;
                    totalWeight: number;
                    items: LineEntry[];
                  }> = [];
                  entries.forEach((entry) => {
                    const lastRun = runs[runs.length - 1];
                    if (lastRun && lastRun.blockId === entry.blockId) {
                      lastRun.items.push(entry);
                      lastRun.totalWeight += entry.weight;
                    } else {
                      runs.push({
                        blockId: entry.blockId,
                        totalWeight: entry.weight,
                        items: [entry],
                      });
                    }
                  });

                  const getRunSurfaceClass = (bId: BlockId) => {
                    const rStyle = MUSHAF_BLOCK_COLOR_STYLE[bId];
                    const isFocused = focusedSet.has(bId);
                    const isDimmed = hasFocus && !isFocused;
                    const hasHidden =
                      Boolean(hiddenBlocks[bId]) ||
                      Boolean(hiddenSubParts[`${bId}.1`]) ||
                      Boolean(hiddenSubParts[`${bId}.2`]);
                    return cn(
                      onSelectBlock && 'cursor-pointer transition-opacity duration-150',
                      showBlockBg || hasHidden || hasFocus
                        ? isFocused
                          ? rStyle.focusedBgClass
                          : rStyle.blockBgClass
                        : 'bg-white',
                      isDimmed && 'opacity-40 hover:opacity-75'
                    );
                  };

                  const handleRunClick = (bId: BlockId) => {
                    onSelectBlock?.(bId);
                  };

                  const renderToken = (entry: LineEntry) => {
                    const { tok, idx, blockId } = entry;
                    const bStyle = MUSHAF_BLOCK_COLOR_STYLE[blockId];

                    if (tok.kind === 'end') {
                      const isCurVerse = playingVerseKey === tok.verseKey;
                      const isLoadingCurVerse = loadingAudioKey === tok.verseKey;
                      return (
                        <button
                          key={`end-${ln}-${idx}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayVerse?.(tok.verseKey);
                          }}
                          title={
                            isCurVerse
                              ? `Hentikan audio QS ${tok.verseKey}`
                              : `Putar murottal QS ${tok.verseKey} (${bStyle.tmWithBlock})`
                          }
                          className={cn(
                            'inline-flex items-center justify-center w-[23px] h-[23px] rounded-full border-2 text-[10.5px] font-arabic font-bold shrink-0 transition-all select-none cursor-pointer relative z-10',
                            isCurVerse
                              ? 'bg-primary text-white border-primary shadow-sm scale-110'
                              : showBlockBg || hasFocus
                              ? bStyle.ayahBadgeClass
                              : 'bg-stone-50 text-stone-800 border-stone-300 hover:bg-primary hover:text-white hover:border-primary'
                          )}
                        >
                          {isLoadingCurVerse ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <span className="leading-none">
                              {toArabicIndicDigits(tok.ayahNumber)}
                            </span>
                          )}
                        </button>
                      );
                    }

                    const wordKey = `${tok.verseKey}:${tok.wordPosition}`;
                    const subPart = wordSubPartMap.get(wordKey) || 1;
                    const isFirstWordOfBlock = firstWordKeyByBlock[blockId] === wordKey;
                    const isFirstWordOfSub2 = firstWordKeyBySub2[blockId] === wordKey;
                    const isBlockDone = Boolean(completedBlocks[blockId]);
                    const isSub1Done = Boolean(completedSubParts[`${blockId}.1`]) || isBlockDone;
                    const isSub2Done = Boolean(completedSubParts[`${blockId}.2`]) || isBlockDone;
                    const isFocusedSingleBlock =
                      focusedSet.has(blockId) && focusedBlocks.length === 1;
                    const hasDistinctSub2 =
                      Boolean(firstWordKeyBySub2[blockId]) &&
                      firstWordKeyBySub2[blockId] !== firstWordKeyByBlock[blockId];
                    const showSubBadges = enableSubBlockBadges && hasDistinctSub2;

                    const isWholeBlockHidden = Boolean(hiddenBlocks[blockId]);
                    const isSubPartHidden = Boolean(hiddenSubParts[`${blockId}.${subPart}`]);
                    const isWordHidden = isWholeBlockHidden || isSubPartHidden;

                    // Redup halus pada sub-bagian pasangan saat sedang fokus menghafal TMn-1 atau TMn-2
                    const isOtherSubSoftened =
                      !isWordHidden &&
                      isSingleBlockSubFocus &&
                      focusedBlocks[0] === blockId &&
                      ((focusedSubPart === 'a' && subPart === 2) ||
                        (focusedSubPart === 'b' && subPart === 1));

                    const wid = `mushaf-p${page}-l${ln}-${tok.verseKey}-${tok.wordIndex}`;
                    const isCurVerse = playingVerseKey === tok.verseKey;

                    const isFirstBadgeDone = showSubBadges ? isSub1Done : isBlockDone;
                    const isCurrentSubDone = subPart === 2 ? isSub2Done : isSub1Done;

                    const renderInlineBadges = () => (
                      <>
                        {isFirstWordOfBlock && (
                          <span
                            dir="ltr"
                            data-tm-badge={showSubBadges ? bStyle.sub1Label : bStyle.tmLabel}
                            data-tm-done={isFirstBadgeDone ? 'true' : 'false'}
                            title={
                              showSubBadges
                                ? `Awal ${bStyle.sub1Label} (Blok ${bStyle.letter}-1)${
                                    isSub1Done ? ' • Selesai ditikrar ✓' : ''
                                  }`
                                : `Awal ${bStyle.tmWithBlock} - ${bStyle.name}${
                                    isBlockDone ? ' • Selesai ditikrar ✓' : ''
                                  }`
                            }
                            className="inline-flex flex-col items-center justify-center ml-0.5 shrink-0 leading-none"
                          >
                            <span
                              className={cn(
                                'inline-flex items-center justify-center text-[7.5px] font-sans font-black h-3.5 px-1 rounded-full shadow-2xs tracking-tight leading-none whitespace-nowrap',
                                showSubBadges && isFocusedSingleBlock && focusedSubPart === 'a'
                                  ? 'bg-[#800000] text-white'
                                  : bStyle.startTagClass
                              )}
                            >
                              {showSubBadges ? bStyle.sub1Label : bStyle.tmLabel}
                            </span>
                            {isFirstBadgeDone && (
                              <Check
                                aria-label="Selesai ditikrar"
                                className="w-2.5 h-2.5 text-emerald-700 stroke-[3.5] mt-[1.5px] drop-shadow-[0_0.5px_0_rgba(255,255,255,0.9)]"
                              />
                            )}
                          </span>
                        )}
                        {showSubBadges && isFirstWordOfSub2 && !isFirstWordOfBlock && (
                          <span
                            dir="ltr"
                            data-tm-badge={bStyle.sub2Label}
                            data-tm-done={isSub2Done ? 'true' : 'false'}
                            title={`Awal ${bStyle.sub2Label} (Blok ${bStyle.letter}-2)${
                              isSub2Done ? ' • Selesai ditikrar ✓' : ''
                            }`}
                            className="inline-flex flex-col items-center justify-center ml-0.5 shrink-0 leading-none"
                          >
                            <span
                              className={cn(
                                'inline-flex items-center justify-center text-[7.5px] font-sans font-black h-3.5 px-1 rounded-full shadow-2xs tracking-tight leading-none whitespace-nowrap',
                                isFocusedSingleBlock && focusedSubPart === 'b'
                                  ? 'bg-[#800000] text-white'
                                  : bStyle.sub2TagClass
                              )}
                            >
                              {bStyle.sub2Label}
                            </span>
                            {isSub2Done && (
                              <Check
                                aria-label="Selesai ditikrar"
                                className="w-2.5 h-2.5 text-emerald-700 stroke-[3.5] mt-[1.5px] drop-shadow-[0_0.5px_0_rgba(255,255,255,0.9)]"
                              />
                            )}
                          </span>
                        )}
                      </>
                    );

                    if (isWordHidden) {
                      return (
                        <span
                          key={wid}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isSubPartHidden && onTogglePeekSubPart) {
                              onTogglePeekSubPart(blockId, subPart);
                            } else if (onTogglePeekBlock) {
                              onTogglePeekBlock(blockId);
                            } else {
                              onSelectBlock?.(blockId);
                            }
                          }}
                          title={`${
                            isSubPartHidden ? `TM${blockId}-${subPart}` : bStyle.tmWithBlock
                          } disembunyikan • Ketuk untuk mengintip`}
                          className="relative inline-flex items-center cursor-pointer transition-all"
                        >
                          {renderInlineBadges()}
                          <span
                            style={{ fontSize: '19.5px', lineHeight: 2.25 }}
                            className="font-arabic whitespace-nowrap text-[#09090b] blur-[7px] opacity-25 select-none"
                          >
                            {tok.word.text_uthmani}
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
                            onClick={(e) => {
                              if (onSelectBlock && !focusedSet.has(blockId)) {
                                // Ketukan pertama pada TM yang belum aktif langsung memilih TM & membuka Counter Dock
                                e.stopPropagation();
                                onSelectBlock(blockId);
                                return;
                              }
                              e.stopPropagation();
                              setPinnedWord((cur) => (cur === wid ? null : wid));
                              showWord(wid);
                              if (onSelectBlock && !hasFocus) {
                                onSelectBlock(blockId);
                              }
                            }}
                            style={{
                              fontSize: '19.5px',
                              lineHeight: showPerKata ? 1.85 : 2.25,
                            }}
                            className={cn(
                              'relative inline-flex items-center font-arabic text-[#09090b] cursor-pointer rounded px-0.5 hover:bg-black/[0.06] outline-none transition-all select-none whitespace-nowrap',
                              showPerKata && 'flex-col justify-center py-0.5',
                              isOtherSubSoftened && 'opacity-45',
                              isCurVerse && 'bg-white/90 ring-1 ring-primary/40 shadow-2xs',
                              pinnedWord === wid && 'ring-2 ring-primary/40 bg-white/80'
                            )}
                          >
                            <span className="inline-flex items-center">
                              {renderInlineBadges()}
                              <span>
                                {showTajwid
                                  ? renderTajwidWord(tok.word, true)
                                  : tok.word.text_uthmani}
                              </span>
                            </span>
                            {showPerKata && tok.word.translation?.text && (
                              <span
                                dir="ltr"
                                className="text-[8.5px] font-sans font-bold text-primary leading-tight max-w-[74px] truncate"
                              >
                                {tok.word.translation.text}
                              </span>
                            )}
                          </span>
                        </TooltipTrigger>
                        <TooltipPortal>
                          <TooltipContent className="bg-primary text-white border-none shadow-lg py-1.5 px-3 z-[100]">
                            <p className="text-xs font-bold font-sans">
                              <span className="opacity-80 mr-1">
                                [
                                {showSubBadges
                                  ? `TM${blockId}-${subPart}${isCurrentSubDone ? ' ✓' : ''}`
                                  : `${bStyle.tmWithBlock}${isBlockDone ? ' ✓' : ''}`}
                                ]
                              </span>
                              {tok.word.translation?.text || `QS ${tok.verseKey}`}
                            </p>
                          </TooltipContent>
                        </TooltipPortal>
                      </Tooltip>
                    );
                  };

                  if (isCenteredSpecialPage) {
                    const singleBlockId = runs[0]?.blockId || 1;
                    return (
                      <div
                        key={`line-${ln}`}
                        id={`mushaf-p${page}-ln${ln}`}
                        onClick={runs.length === 1 ? () => handleRunClick(singleBlockId) : undefined}
                        className={cn(
                          'w-full flex items-center justify-center rounded-lg',
                          runs.length === 1
                            ? cn(getRunSurfaceClass(singleBlockId), 'py-1 px-3 gap-2.5')
                            : 'gap-0'
                        )}
                      >
                        {runs.length === 1
                          ? runs[0].items.map((entry) => renderToken(entry))
                          : runs.map((run, rIdx) => (
                              <div
                                key={`run-${ln}-${rIdx}`}
                                onClick={() => handleRunClick(run.blockId)}
                                className={cn(
                                  'flex items-center gap-2.5 py-1 px-2.5',
                                  getRunSurfaceClass(run.blockId),
                                  rIdx === 0 && 'rounded-r-lg',
                                  rIdx === runs.length - 1 && 'rounded-l-lg'
                                )}
                              >
                                {run.items.map((entry) => renderToken(entry))}
                              </div>
                            ))}
                      </div>
                    );
                  }

                  // Baris 1 TM penuh: satu strip latar mulus dari tepi kanan ke kiri
                  if (runs.length === 1) {
                    const singleBlockId = runs[0].blockId;
                    return (
                      <div
                        key={`line-${ln}`}
                        id={`mushaf-p${page}-ln${ln}`}
                        onClick={() => handleRunClick(singleBlockId)}
                        className={cn(
                          'w-full min-h-[52px] flex items-center px-2.5 py-1 border-b border-stone-900/[0.06] last:border-b-0',
                          totalTokens <= 1 ? 'justify-center' : 'justify-between',
                          getRunSurfaceClass(singleBlockId)
                        )}
                      >
                        {runs[0].items.map((entry) => renderToken(entry))}
                      </div>
                    );
                  }

                  // Baris pergantian TM di tengah baris: warna terbagi tepat di batas kata tanpa menggeser rata kanan-kiri 15 baris!
                  return (
                    <div
                      key={`line-${ln}`}
                      id={`mushaf-p${page}-ln${ln}`}
                      className="w-full min-h-[52px] flex items-stretch border-b border-stone-900/[0.06] last:border-b-0"
                    >
                      {runs.map((run, rIdx) => {
                        const isFirstRun = rIdx === 0;
                        const isLastRun = rIdx === runs.length - 1;
                        return (
                          <div
                            key={`run-${ln}-${rIdx}`}
                            onClick={() => handleRunClick(run.blockId)}
                            style={{
                              flexGrow: run.totalWeight,
                              flexShrink: 0,
                              flexBasis: 'auto',
                            }}
                            className={cn(
                              'flex items-center py-1',
                              getRunSurfaceClass(run.blockId),
                              isFirstRun && 'pr-2.5',
                              isLastRun && 'pl-2.5',
                              !isFirstRun && 'border-r border-stone-900/15'
                            )}
                          >
                            {run.items.map((entry) => (
                              <div
                                key={`cell-${ln}-${entry.idx}`}
                                style={{
                                  flexGrow: entry.weight,
                                  flexShrink: 0,
                                  flexBasis: 'auto',
                                }}
                                className={cn('flex items-center', entry.alignClass)}
                              >
                                {renderToken(entry)}
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Footer Nomor Halaman Mushaf */}
              <div className="pt-2 border-t border-stone-200 flex items-center justify-between text-[11px] text-stone-500 font-bold">
                <div className="flex items-center gap-1">
                  {onNavigatePage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={page >= 604}
                      onClick={() => onNavigatePage(page + 1)}
                      className="h-6 px-2 text-[10.5px] font-bold text-stone-600"
                    >
                      <ChevronLeft className="w-3 h-3 mr-0.5" /> Hal. {Math.min(604, page + 1)}
                    </Button>
                  )}
                </div>
                <span className="inline-flex items-center justify-center px-4 py-0.5 rounded-full bg-[#800000] text-white text-xs font-black tracking-wider shadow-sm">
                  {page}
                </span>
                <div className="flex items-center gap-1">
                  {onNavigatePage && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => onNavigatePage(page - 1)}
                      className="h-6 px-2 text-[10.5px] font-bold text-stone-600"
                    >
                      Hal. {Math.max(1, page - 1)} <ChevronRight className="w-3 h-3 ml-0.5" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
