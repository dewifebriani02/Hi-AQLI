import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';

export function PageHeader({
  title,
  subtitle,
  backHref,
  backLabel = 'Kembali',
  right,
}: {
  title: string;
  subtitle?: string;
  backHref: string;
  backLabel?: string;
  right?: ReactNode;
}) {
  return (
    <header className="mb-4 flex items-start gap-3">
      <Link
        href={backHref}
        aria-label={backLabel}
        className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:text-[#800000]"
      >
        <ArrowLeft className="h-4 w-4" />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="text-xl font-bold leading-tight text-[#800000]">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function DraftNotice() {
  return (
    <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
      Pratinjau admin: konten berstatus draft belum direview asatidzah dan belum terlihat oleh pengguna.
    </p>
  );
}

export function EmptyReview() {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-4 py-10 text-center">
      <p className="font-semibold text-slate-700">Konten sedang ditinjau asatidzah</p>
      <p className="mt-1 text-sm text-slate-500">Insyaa Allah segera hadir. Jazakillahu khairan atas kesabarannya.</p>
    </div>
  );
}
