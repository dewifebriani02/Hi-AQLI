'use client';

import { useRef } from 'react';
import { cn } from '@/lib/utils';

export interface TapCounterProps {
  target: number;
  count: number;
  onIncrement: () => void;
  onDone: () => void;
  /** Teks bantu di bawah angka. */
  hint?: string;
  className?: string;
}

/** Jeda minimum antar-tap agar ketukan ganda tak sengaja tidak terhitung dua kali. */
const MIN_TAP_GAP_MS = 80;

/**
 * Penghitung tap generik (dipakai juga oleh langkah Tikrar di T5).
 * Hitungan dikendalikan pemanggil; `onDone` dipanggil sekali saat tap mencapai target.
 */
export function TapCounter({ target, count, onIncrement, onDone, hint = 'Ketuk setiap selesai membaca', className }: TapCounterProps) {
  const lastTap = useRef(0);
  const tuntas = count >= target;

  return (
    <button
      type="button"
      disabled={tuntas}
      onClick={() => {
        const now = Date.now();
        if (tuntas || now - lastTap.current < MIN_TAP_GAP_MS) return;
        lastTap.current = now;
        onIncrement();
        if (count + 1 >= target) {
          try {
            navigator.vibrate?.(35);
          } catch {
            /* Getar opsional. */
          }
          onDone();
        }
      }}
      className={cn(
        'flex h-24 w-full select-none flex-col items-center justify-center gap-1 rounded-2xl text-white shadow-lg transition-transform active:scale-[0.98]',
        tuntas ? 'bg-emerald-600' : 'bg-[#800000] hover:bg-[#650000]',
        className
      )}
    >
      <span className="text-3xl font-bold tabular-nums" aria-live="polite">
        {count} / {target}
      </span>
      <span className="text-xs opacity-90">{tuntas ? 'Bacaan tuntas' : hint}</span>
    </button>
  );
}
