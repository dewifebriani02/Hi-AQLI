import { useEffect } from 'react';
import { scrollToTopInstant } from '@/lib/utils';

/**
 * Memastikan halaman kuis selalu dimulai dari paling atas (scrollY = 0)
 * saat proses loading selesai atau ketika berpindah tahap kuis.
 */
export function useQuizScrollTop(isLoading: boolean, ...deps: unknown[]) {
  useEffect(() => {
    if (isLoading) return;
    scrollToTopInstant();
    const rafId = requestAnimationFrame(() => {
      scrollToTopInstant();
    });
    return () => cancelAnimationFrame(rafId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading, ...deps]);
}
