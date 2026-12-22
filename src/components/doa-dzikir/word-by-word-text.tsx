'use client';

import { useEffect, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { getAyahWords } from '@/lib/doa-dzikir';
import type { DzikirItem, Kata, Penggalan } from '@/lib/doa-dzikir';

export type WordMode = 'tap' | 'tampil';

export interface WordByWordTextProps {
  penggalan: Penggalan[];
  /** Untuk mengambil arti kata ayat bila `penggalan.kata` kosong. */
  item: DzikirItem;
  mode: WordMode;
  /** Teks dibuat buram (dipakai mode Hafalan T5). */
  blur?: boolean;
  className?: string;
}

/**
 * Lafaz Arab per penggalan dengan arti per kata.
 * - `tap`: tiap kata adalah tombol; tap → popover arti.
 * - `tampil`: arti tertulis kecil di bawah tiap kata.
 * Penggalan tanpa data kata dirender sebagai teks biasa.
 */
export function WordByWordText({ penggalan, item, mode, blur, className }: WordByWordTextProps) {
  const ayahWords = useAyahFallback(penggalan, item);

  return (
    <div dir="rtl" lang="ar" className={cn('space-y-3 text-right', blur && 'select-none blur-[6px]', className)}>
      {penggalan.map((p, i) => {
        const kata = p.kata?.length ? p.kata : ayahWords?.[i];
        if (!kata?.length) {
          return (
            <p key={i} className="font-arabic text-[1.7rem] leading-[2.4]">
              {p.arab}
            </p>
          );
        }
        return (
          <p key={i} className="flex flex-wrap items-start gap-x-2 gap-y-1 font-arabic text-[1.7rem] leading-[2.2]">
            {kata.map((k, j) => (
              <Word key={j} kata={k} mode={mode} disabled={blur} />
            ))}
          </p>
        );
      })}
    </div>
  );
}

function Word({ kata, mode, disabled }: { kata: Kata; mode: WordMode; disabled?: boolean }) {
  if (mode === 'tampil') {
    return (
      <span className="inline-flex max-w-full flex-col items-center">
        <span>{kata.ar}</span>
        <span dir="ltr" className="max-w-[8rem] break-words text-center font-sans text-[11px] leading-tight text-[#800000]/80">
          {kata.arti}
        </span>
      </span>
    );
  }
  return (
    <Popover>
      <PopoverTrigger asChild disabled={disabled}>
        <button
          type="button"
          aria-label={`${kata.ar}: ${kata.arti}`}
          className="rounded-md px-0.5 transition-colors hover:bg-[#D4AF37]/15 focus-visible:bg-[#D4AF37]/20 focus-visible:outline-none data-[state=open]:bg-[#D4AF37]/25 data-[state=open]:text-[#800000]"
        >
          {kata.ar}
        </button>
      </PopoverTrigger>
      <PopoverContent side="top" collisionPadding={8} className="w-auto max-w-[16rem] px-3 py-2 text-center" dir="ltr">
        <p className="font-arabic text-xl leading-relaxed" dir="rtl">
          {kata.ar}
        </p>
        <p className="text-sm font-medium text-slate-700">{kata.arti}</p>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Untuk butir ayat yang penggalannya tidak memuat `kata`, ambil arti kata dari
 * quran.com bila tiap penggalan tepat satu ayat. Gagal → teks biasa, tanpa error.
 */
function useAyahFallback(penggalan: Penggalan[], item: DzikirItem): (Kata[] | undefined)[] | undefined {
  const s = item.sumber;
  const needs =
    s.jenis === 'quran' &&
    penggalan.some((p) => !p.kata?.length) &&
    penggalan.length === s.ayatAkhir - s.ayatAwal + 1;
  const [words, setWords] = useState<(Kata[] | undefined)[]>();

  useEffect(() => {
    if (!needs || s.jenis !== 'quran') return;
    let alive = true;
    Promise.all(penggalan.map((_, i) => getAyahWords(s.surah, s.ayatAwal + i))).then((res) => {
      if (alive) setWords(res.map((k) => (k.length ? k : undefined)));
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needs, item.id]);

  return needs ? words : undefined;
}
