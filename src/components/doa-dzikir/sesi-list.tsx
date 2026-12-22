'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, ChevronRight, GraduationCap, Loader2, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DZIKIR_SESI, HAFALAN_ENABLED, itemsForSesi } from '@/lib/doa-dzikir';
import { readLocal } from '@/lib/doa-dzikir/local-store';
import {
  cleanOldProgress,
  completedCount,
  highlightedSession,
  localDay,
  readProgress,
  type PrayerWindow,
} from '@/lib/doa-dzikir/progress';
import { useViewer } from './hooks';
import { DraftNotice, EmptyReview, PageHeader } from './page-header';

/**
 * Waktu shalat dari koordinat terakhir yang disimpan beranda (`last_lat`/`last_lon`),
 * lewat API yang sama (aladhan, method 11). Tanpa koordinat atau bila gagal → jam tetap.
 */
function usePrayerWindow(): PrayerWindow | undefined {
  const [timings, setTimings] = useState<PrayerWindow>();
  useEffect(() => {
    const lat = readLocal('last_lat');
    const lon = readLocal('last_lon');
    if (!lat || !lon) return;
    let alive = true;
    const ts = Math.floor(Date.now() / 1000);
    fetch(`https://api.aladhan.com/v1/timings/${ts}?latitude=${lat}&longitude=${lon}&method=11`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const t = json?.data?.timings;
        if (alive && t) setTimings({ Fajr: t.Fajr, Dhuhr: t.Dhuhr, Asr: t.Asr, Isha: t.Isha });
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return timings;
}

export function SesiList() {
  const { isAdmin, isLoading } = useViewer();
  const timings = usePrayerWindow();
  const [now, setNow] = useState<Date>();
  const [progress, setProgress] = useState<Record<string, number>>({});

  const sesiList = useMemo(
    () =>
      DZIKIR_SESI.map((sesi) => ({ sesi, entries: itemsForSesi(sesi, isAdmin) })).filter((s) => s.entries.length > 0),
    [isAdmin]
  );

  useEffect(() => {
    if (isLoading) return;
    const today = localDay();
    cleanOldProgress(today);
    const map: Record<string, number> = {};
    for (const { sesi, entries } of sesiList) map[sesi.id] = completedCount(readProgress(today, sesi.id, entries), entries);
    setProgress(map);
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, [isLoading, sesiList]);

  const highlight = now ? highlightedSession(now, timings) : undefined;

  return (
    <>
      <PageHeader
        title="Hi Dzikir"
        subtitle="Dzikir harian dari Al-Qur'an dan sunnah yang shahih"
        backHref="/"
        backLabel="Kembali ke beranda"
        right={
          HAFALAN_ENABLED ? (
            <Link
              href="/hafalan"
              className="mt-0.5 inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#800000]/20 bg-white px-3 text-xs font-semibold text-[#800000] shadow-sm hover:bg-[#800000]/5"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Hafalanku
            </Link>
          ) : undefined
        }
      />
      {isLoading ? (
        <div className="flex min-h-[40vh] items-center justify-center text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : sesiList.length === 0 ? (
        <EmptyReview />
      ) : (
        <>
          {isAdmin && sesiList.some((s) => s.entries.some((e) => e.item.status === 'draft')) && <DraftNotice />}
          <ul className="space-y-3">
            {sesiList.map(({ sesi, entries }) => {
              const done = progress[sesi.id] || 0;
              const tuntas = done === entries.length;
              const active = highlight === sesi.id;
              return (
                <li key={sesi.id}>
                  <Link
                    href={`/dzikir/${sesi.id}`}
                    className={cn(
                      'flex items-center gap-3 rounded-2xl border bg-white p-4 shadow-sm transition-colors hover:border-[#800000]/30',
                      active ? 'border-[#D4AF37] ring-2 ring-[#D4AF37]/30' : 'border-slate-200'
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-bold text-slate-800">{sesi.judul}</h2>
                        {active && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#D4AF37]/15 px-2 py-0.5 text-[11px] font-semibold text-[#8a6d12]">
                            <Sparkles className="h-3 w-3" />
                            Waktunya sekarang
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{sesi.waktu}</p>
                      <p className={cn('mt-2 text-xs font-semibold', tuntas ? 'text-emerald-600' : 'text-slate-600')}>
                        {tuntas ? (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Tuntas hari ini
                          </span>
                        ) : (
                          `${done}/${entries.length} bacaan hari ini`
                        )}
                      </p>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-slate-400" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
