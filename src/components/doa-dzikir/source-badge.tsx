import { BadgeCheck } from 'lucide-react';
import type { DzikirItem } from '@/lib/doa-dzikir';
import { labelDerajat, labelSumber } from '@/lib/doa-dzikir';

/** Lencana sumber + derajat; selalu terlihat di kartu doa dan dzikir. */
export function SourceBadge({ item }: { item: DzikirItem }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-[11px] leading-snug">
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-emerald-200">
        <BadgeCheck className="h-3 w-3" />
        {labelDerajat(item)}
      </span>
      <span className="min-w-0 break-words text-slate-500">{labelSumber(item)}</span>
      {item.status === 'draft' && (
        <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">Draft</span>
      )}
    </div>
  );
}
