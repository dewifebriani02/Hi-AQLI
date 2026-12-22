'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { GraduationCap } from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { HAFALAN_ENABLED } from '@/lib/doa-dzikir';
import type { DzikirItem, Penggalan } from '@/lib/doa-dzikir';
import { SourceBadge } from './source-badge';
import { WordByWordText } from './word-by-word-text';

export interface DzikirCardProps {
  item: DzikirItem;
  penggalan: Penggalan[];
  showArti: boolean;
  showLatin?: boolean;
  showTerjemah?: boolean;
  /** Tombol tambahan (favorit, salin, bagikan) di baris bawah. */
  actions?: ReactNode;
}

/** Isi butir doa/dzikir: Arab per kata, latin, terjemah, fadhilah, dan sumber + derajat. */
export function DzikirCard({ item, penggalan, showArti, showLatin = true, showTerjemah = true, actions }: DzikirCardProps) {
  return (
    <div className="space-y-4">
      <WordByWordText penggalan={penggalan} item={item} mode={showArti ? 'tampil' : 'tap'} />
      {showLatin && (
        <p className="text-[15px] italic leading-relaxed text-slate-600">{penggalan.map((p) => p.latin).join(' ')}</p>
      )}
      {showTerjemah && (
        <p className="text-[15px] leading-relaxed text-slate-800">{penggalan.map((p) => p.terjemah).join(' ')}</p>
      )}
      {item.fadhilah && (
        <p className="rounded-lg bg-[#D4AF37]/10 px-3 py-2 text-sm leading-relaxed text-slate-700">
          <span className="font-semibold text-[#8a6d12]">Keutamaan: </span>
          {item.fadhilah}
        </p>
      )}
      <SourceBadge item={item} />
      {(actions || HAFALAN_ENABLED) && (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          {HAFALAN_ENABLED && (
            <Link
              href={`/hafalan/${item.id}`}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#800000]/20 px-3 text-xs font-semibold text-[#800000] hover:bg-[#800000]/5"
            >
              <GraduationCap className="h-3.5 w-3.5" />
              Hafalkan
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

export function ArtiToggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
      <Switch checked={checked} onCheckedChange={onChange} aria-label="Tampilkan arti per kata" />
      Tampilkan arti per kata
    </label>
  );
}
