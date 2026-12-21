'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  Loader2,
  LogIn,
  RefreshCw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { authFetch, useUser } from '@/db';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  DZIKIR_ITEMS,
  getActiveStep,
  groupHafalanEntries,
  labelSumber,
  readAllGuestHafalan,
  visibleItems,
  type HafalanListEntry,
  type HafalanProgress,
} from '@/lib/doa-dzikir';
import { useViewer } from './hooks';
import { DraftNotice, EmptyReview, PageHeader } from './page-header';

function formatRelativeDate(iso: string | null): string {
  if (!iso) return 'Belum pernah murajaah';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Belum pernah murajaah';
  const diffMs = Date.now() - ts;
  const diffDays = Math.floor(diffMs / 86_400_000);
  if (diffDays <= 0) return 'Murajaah hari ini';
  if (diffDays === 1) return 'Murajaah kemarin';
  if (diffDays < 30) return `Murajaah ${diffDays} hari lalu`;
  return `Murajaah ${new Date(ts).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })}`;
}

export function HafalanList() {
  const { user, isUserLoading } = useUser();
  const { isAdmin, isLoading: isViewerLoading } = useViewer();
  const [progressById, setProgressById] = useState<Record<string, HafalanProgress | undefined>>({});
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const items = useMemo(() => visibleItems(DZIKIR_ITEMS, isAdmin), [isAdmin]);

  useEffect(() => {
    if (isViewerLoading || isUserLoading) return;
    let alive = true;

    if (!user?.id) {
      setFetchError(null);
      setProgressById(readAllGuestHafalan(items));
      setFetching(false);
      return;
    }

    setFetching(true);
    setFetchError(null);
    authFetch('/api/doa-hafalan', { cache: 'no-store' })
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(json?.error?.message || 'Gagal memuat daftar hafalan.');
        }
        if (alive) {
          setProgressById(json?.data?.items || {});
        }
      })
      .catch((err: any) => {
        if (alive) {
          setFetchError(err?.message || 'Gagal memuat daftar hafalan.');
        }
      })
      .finally(() => {
        if (alive) setFetching(false);
      });

    return () => {
      alive = false;
    };
  }, [isViewerLoading, isUserLoading, user?.id, items]);

  const grouped = useMemo(() => groupHafalanEntries(items, progressById), [items, progressById]);
  const totalCount =
    grouped.sedangDihafal.length + grouped.siapUjian.length + grouped.sudahHafal.length;

  if (isViewerLoading || isUserLoading || fetching) {
    return (
      <>
        <PageHeader
          title="Hafalanku"
          subtitle="Metode Tikrar untuk doa & dzikir"
          backHref="/doa"
          backLabel="Kembali ke Hi Doa"
        />
        <div className="flex min-h-[40vh] items-center justify-center text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </>
    );
  }

  const draftShown = isAdmin && items.some((it) => it.status === 'draft');

  return (
    <>
      <PageHeader
        title="Hafalanku"
        subtitle="Metode Tikrar untuk doa & dzikir"
        backHref="/doa"
        backLabel="Kembali ke Hi Doa"
        right={
          <div className="flex items-center gap-1.5">
            <Link
              href="/doa"
              className="inline-flex h-8 items-center rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:border-[#800000]/30 hover:text-[#800000]"
            >
              Hi Doa
            </Link>
            <Link
              href="/dzikir"
              className="inline-flex h-8 items-center rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm hover:border-[#800000]/30 hover:text-[#800000]"
            >
              Hi Dzikir
            </Link>
          </div>
        }
      />

      {items.length === 0 ? (
        <EmptyReview />
      ) : (
        <>
          {draftShown && <DraftNotice />}

          {!user && (
            <div className="mb-4 flex flex-col gap-2.5 rounded-2xl border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-3.5 text-xs text-slate-700 sm:flex-row sm:items-center sm:justify-between">
              <p className="leading-relaxed">
                <span className="font-semibold text-[#800000]">Mode Tamu:</span> Kak belum login —
                progres hafalan disimpan di perangkat ini. Masuk akun agar tersimpan lintas perangkat
                dan memperoleh poin saat lulus ujian.
              </p>
              <Link
                href="/login"
                className="inline-flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#800000] px-3.5 text-xs font-semibold text-white shadow-sm hover:bg-[#650000]"
              >
                <LogIn className="h-3.5 w-3.5" />
                Masuk
              </Link>
            </div>
          )}

          {fetchError && (
            <p className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {fetchError}
            </p>
          )}

          {totalCount === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center shadow-sm">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#800000]/10 text-[#800000]">
                <GraduationCap className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-base font-bold text-slate-800">
                Belum ada hafalan yang dimulai, Kak
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-slate-500">
                Pilih doa harian atau bacaan dzikir, lalu ketuk tombol{' '}
                <span className="font-semibold text-[#800000]">Hafalkan</span> untuk mulai menghafal
                bertahap dengan metode Tikrar.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
                <Button asChild className="bg-[#800000] hover:bg-[#650000]">
                  <Link href="/doa">
                    <BookOpen className="mr-1.5 h-4 w-4" />
                    Pilih dari Hi Doa
                  </Link>
                </Button>
                <Button asChild variant="outline">
                  <Link href="/dzikir">
                    <Sun className="mr-1.5 h-4 w-4" />
                    Pilih dari Hi Dzikir
                  </Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {grouped.siapUjian.length > 0 && (
                <section aria-labelledby="group-siap-ujian" className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2
                      id="group-siap-ujian"
                      className="flex items-center gap-1.5 text-sm font-bold text-slate-800"
                    >
                      <Sparkles className="h-4 w-4 text-[#D4AF37]" />
                      Siap ujian ({grouped.siapUjian.length})
                    </h2>
                  </div>
                  <ul className="space-y-2.5">
                    {grouped.siapUjian.map((entry) => (
                      <SiapUjianCard key={entry.item.id} entry={entry} />
                    ))}
                  </ul>
                </section>
              )}

              {grouped.sedangDihafal.length > 0 && (
                <section aria-labelledby="group-sedang-dihafal" className="space-y-2.5">
                  <h2
                    id="group-sedang-dihafal"
                    className="flex items-center gap-1.5 text-sm font-bold text-slate-800"
                  >
                    <GraduationCap className="h-4 w-4 text-[#800000]" />
                    Sedang dihafal ({grouped.sedangDihafal.length})
                  </h2>
                  <ul className="space-y-2.5">
                    {grouped.sedangDihafal.map((entry) => (
                      <SedangDihafalCard key={entry.item.id} entry={entry} />
                    ))}
                  </ul>
                </section>
              )}

              {grouped.sudahHafal.length > 0 && (
                <section aria-labelledby="group-sudah-hafal" className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h2
                      id="group-sudah-hafal"
                      className="flex items-center gap-1.5 text-sm font-bold text-slate-800"
                    >
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Sudah hafal ({grouped.sudahHafal.length})
                    </h2>
                    <span className="text-[11px] text-slate-500">
                      Urut dari murajaah terlama
                    </span>
                  </div>
                  <ul className="space-y-2.5">
                    {grouped.sudahHafal.map((entry) => (
                      <SudahHafalCard key={entry.item.id} entry={entry} />
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}

function SedangDihafalCard({ entry }: { entry: HafalanListEntry }) {
  const activeStep = getActiveStep(entry.item, entry.progress);
  return (
    <li>
      <Link
        href={`/hafalan/${entry.item.id}`}
        className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-colors hover:border-[#800000]/30"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold leading-snug text-slate-800">{entry.item.judul}</h3>
            <p className="mt-0.5 text-xs text-slate-500">{labelSumber(entry.item)}</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#800000]/10 px-2.5 py-1 text-xs font-bold tabular-nums text-[#800000]">
            {entry.percent}%
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </div>
        <div className="mt-3 space-y-1.5">
          <Progress
            value={entry.percent}
            className="h-1.5 bg-slate-100"
            indicatorClassName="bg-[#800000]"
          />
          <p className="text-xs text-slate-500">
            Langkah berikutnya: <span className="font-medium text-slate-700">{activeStep.label}</span>
          </p>
        </div>
      </Link>
    </li>
  );
}

function SiapUjianCard({ entry }: { entry: HafalanListEntry }) {
  return (
    <li className="rounded-2xl border border-[#D4AF37]/50 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#D4AF37]/20 px-2 py-0.5 text-[11px] font-semibold text-[#8a6d12]">
              Langkah Tikrar tuntas
            </span>
            {entry.progress.quizBest !== null && (
              <span className="text-[11px] text-slate-500">
                Skor terbaik: {entry.progress.quizBest}%
              </span>
            )}
          </div>
          <h3 className="mt-1 font-semibold leading-snug text-slate-800">{entry.item.judul}</h3>
          <p className="mt-0.5 text-xs text-slate-500">{labelSumber(entry.item)}</p>
        </div>
        <Button asChild size="sm" className="shrink-0 bg-[#800000] hover:bg-[#650000]">
          <Link href={`/hafalan/${entry.item.id}`}>
            <Award className="mr-1.5 h-4 w-4" />
            Mulai Ujian
          </Link>
        </Button>
      </div>
    </li>
  );
}

function SudahHafalCard({ entry }: { entry: HafalanListEntry }) {
  const { item, progress } = entry;
  return (
    <li className="rounded-2xl border border-emerald-200/80 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <Link
            href={`/hafalan/${item.id}`}
            className="font-semibold leading-snug text-slate-800 hover:text-[#800000]"
          >
            {item.judul}
          </Link>
          <p className="mt-0.5 text-xs text-slate-500">{labelSumber(item)}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
            <span
              className={
                progress.lastMurajaahAt
                  ? 'text-slate-600'
                  : 'font-medium text-amber-700'
              }
            >
              {formatRelativeDate(progress.lastMurajaahAt)}
            </span>
            {progress.murajaahCount > 0 && (
              <span>· {progress.murajaahCount}× murajaah</span>
            )}
            {progress.quizBest !== null && (
              <span>· Nilai terbaik {progress.quizBest}%</span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            asChild
            size="sm"
            className="bg-emerald-700 text-white hover:bg-emerald-800"
          >
            <Link href={`/hafalan/${item.id}?mode=murajaah`}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Murajaah
            </Link>
          </Button>
        </div>
      </div>
    </li>
  );
}
