'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  CloudRain,
  Compass,
  Copy,
  Droplets,
  Heart,
  HeartPulse,
  Home,
  Loader2,
  Moon,
  Plane,
  Search,
  Share2,
  Shield,
  Shirt,
  Star,
  Sun,
  Utensils,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  DOA_KATEGORI,
  HAFALAN_ENABLED,
  getItem,
  getKategori,
  itemsForKategori,
  searchDoa,
  teksSalin,
} from '@/lib/doa-dzikir';
import type { DoaKategori, DzikirItem } from '@/lib/doa-dzikir';
import { STORE_KEYS, readJson, writeLocal } from '@/lib/doa-dzikir/local-store';
import { ArtiToggle, DzikirCard } from './dzikir-card';
import { usePersistedFlag, useViewer } from './hooks';
import { DraftNotice, EmptyReview, PageHeader } from './page-header';

const ICONS: Record<string, LucideIcon> = {
  BookOpen,
  CloudRain,
  Compass,
  Droplets,
  Heart,
  HeartPulse,
  Home,
  Moon,
  Plane,
  Shield,
  Shirt,
  Sun,
  Utensils,
};
const SHARE_BASE = 'https://hiaqli.pro/doa';

type Tab = 'kategori' | 'favorit';

function useFavorit() {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    const v = readJson<unknown>(STORE_KEYS.favorit, []);
    if (Array.isArray(v)) setIds(v.filter((x): x is string => typeof x === 'string'));
  }, []);
  const toggle = useCallback((id: string) => {
    setIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      writeLocal(STORE_KEYS.favorit, JSON.stringify(next));
      return next;
    });
  }, []);
  return { ids, toggle };
}

export function DoaLibrary() {
  const router = useRouter();
  const params = useSearchParams();
  const { isAdmin, isLoading } = useViewer();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('kategori');
  const [showArti, setShowArti] = usePersistedFlag(STORE_KEYS.arti, false);
  const favorit = useFavorit();

  const kategoriList = useMemo(
    () => DOA_KATEGORI.map((k) => ({ kategori: k, items: itemsForKategori(k, isAdmin) })).filter((k) => k.items.length > 0),
    [isAdmin]
  );
  const activeKategori = useMemo(() => {
    const k = getKategori(params.get('k') || '');
    return k && kategoriList.find((x) => x.kategori.id === k.id);
  }, [params, kategoriList]);
  const hasil = useMemo(() => (query.trim() ? searchDoa(query, isAdmin) : []), [query, isAdmin]);

  /** Kategori pertama tempat sebuah doa muncul, untuk label & tautan bagikan. */
  const kategoriOf = useCallback(
    (id: string) => kategoriList.find((k) => k.items.some((it) => it.id === id))?.kategori,
    [kategoriList]
  );
  const favoritItems = useMemo(
    () =>
      favorit.ids
        .map((id) => getItem(id))
        .filter((it): it is DzikirItem => !!it && !!kategoriOf(it.id)),
    [favorit.ids, kategoriOf]
  );

  if (isLoading) {
    return (
      <>
        <PageHeader title="Hi Doa" backHref="/" backLabel="Kembali ke beranda" />
        <div className="flex min-h-[40vh] items-center justify-center text-slate-500">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </>
    );
  }

  const cardProps = { showArti, favoritIds: favorit.ids, onToggleFavorit: favorit.toggle };
  const draftShown = isAdmin && kategoriList.some((k) => k.items.some((it) => it.status === 'draft'));

  if (activeKategori && !query.trim()) {
    const { kategori, items } = activeKategori;
    return (
      <>
        <PageHeader
          title={kategori.judul}
          subtitle={`${items.length} doa`}
          backHref="/doa"
          backLabel="Kembali ke kategori doa"
        />
        {draftShown && <DraftNotice />}
        <div className="mb-3">
          <ArtiToggle checked={showArti} onChange={setShowArti} />
        </div>
        <DoaList items={items} kategoriOf={() => kategori} {...cardProps} />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Hi Doa" subtitle="Doa harian dari Al-Qur'an dan sunnah yang shahih" backHref="/" backLabel="Kembali ke beranda" />
      {kategoriList.length === 0 ? (
        <EmptyReview />
      ) : (
        <>
          {draftShown && <DraftNotice />}
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari doa, mis. makan, tidur, hujan"
              aria-label="Cari doa"
              className="h-11 rounded-xl bg-white pl-9 pr-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {query.trim() ? (
            <>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-slate-500">{hasil.length} doa ditemukan</p>
                <ArtiToggle checked={showArti} onChange={setShowArti} />
              </div>
              {hasil.length === 0 ? (
                <p className="rounded-xl bg-white px-4 py-8 text-center text-sm text-slate-500">
                  Belum ada doa yang cocok dengan &ldquo;{query}&rdquo;.
                </p>
              ) : (
                <DoaList
                  items={hasil.map((h) => h.item)}
                  kategoriOf={(id) => hasil.find((h) => h.item.id === id)?.kategori}
                  showKategori
                  {...cardProps}
                />
              )}
            </>
          ) : (
            <>
              <div role="tablist" className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 text-sm font-semibold">
                <TabButton active={tab === 'kategori'} onClick={() => setTab('kategori')}>
                  Kategori
                </TabButton>
                <TabButton active={tab === 'favorit'} onClick={() => setTab('favorit')}>
                  Favorit{favoritItems.length > 0 && ` (${favoritItems.length})`}
                </TabButton>
                {HAFALAN_ENABLED ? (
                  <Link href="/hafalan" className="rounded-lg px-2 py-2 text-center text-slate-500 hover:text-[#800000]">
                    Hafalanku
                  </Link>
                ) : (
                  <span
                    className="cursor-not-allowed rounded-lg px-2 py-2 text-center text-slate-400"
                    title="Segera hadir"
                    aria-disabled="true"
                  >
                    Hafalanku
                  </span>
                )}
              </div>

              {tab === 'kategori' ? (
                <ul className="grid grid-cols-2 gap-3">
                  {kategoriList.map(({ kategori, items }) => {
                    const Icon = ICONS[kategori.ikon] ?? BookOpen;
                    return (
                      <li key={kategori.id}>
                        <button
                          type="button"
                          onClick={() => router.push(`/doa?k=${kategori.id}`)}
                          className="flex h-full w-full flex-col items-start gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition-colors hover:border-[#800000]/30"
                        >
                          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#800000]/10 text-[#800000]">
                            <Icon className="h-5 w-5" />
                          </span>
                          <span className="text-sm font-bold leading-snug text-slate-800">{kategori.judul}</span>
                          <span className="text-xs text-slate-500">{items.length} doa</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : favoritItems.length === 0 ? (
                <p className="rounded-xl bg-white px-4 py-8 text-center text-sm text-slate-500">
                  Belum ada favorit. Ketuk <Star className="inline h-3.5 w-3.5" /> pada doa untuk menyimpannya di sini.
                </p>
              ) : (
                <>
                  <div className="mb-3">
                    <ArtiToggle checked={showArti} onChange={setShowArti} />
                  </div>
                  <DoaList items={favoritItems} kategoriOf={kategoriOf} showKategori {...cardProps} />
                </>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn('rounded-lg px-2 py-2', active ? 'bg-white text-[#800000] shadow-sm' : 'text-slate-500 hover:text-slate-700')}
    >
      {children}
    </button>
  );
}

interface DoaListProps {
  items: DzikirItem[];
  kategoriOf: (id: string) => DoaKategori | undefined;
  showKategori?: boolean;
  showArti: boolean;
  favoritIds: string[];
  onToggleFavorit: (id: string) => void;
}

function DoaList({ items, kategoriOf, showKategori, showArti, favoritIds, onToggleFavorit }: DoaListProps) {
  const [open, setOpen] = useState<string | null>(items.length === 1 ? items[0].id : null);
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.id}>
          <DoaItemCard
            item={item}
            kategori={kategoriOf(item.id)}
            showKategori={showKategori}
            showArti={showArti}
            open={open === item.id}
            onToggleOpen={() => setOpen((o) => (o === item.id ? null : item.id))}
            favorit={favoritIds.includes(item.id)}
            onToggleFavorit={() => onToggleFavorit(item.id)}
          />
        </li>
      ))}
    </ul>
  );
}

interface DoaItemCardProps {
  item: DzikirItem;
  kategori?: DoaKategori;
  showKategori?: boolean;
  showArti: boolean;
  open: boolean;
  onToggleOpen: () => void;
  favorit: boolean;
  onToggleFavorit: () => void;
}

function DoaItemCard({ item, kategori, showKategori, showArti, open, onToggleOpen, favorit, onToggleFavorit }: DoaItemCardProps) {
  const { toast } = useToast();
  const bodyId = `doa-${item.id}`;

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(teksSalin(item));
      toast({ title: 'Tersalin', description: item.judul });
    } catch {
      toast({ title: 'Gagal menyalin', description: 'Perangkat tidak mengizinkan akses papan klip.', variant: 'destructive' });
    }
  };
  const shareHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    `${teksSalin(item)}\n\nBaca doa lainnya di Hi Doa:\n${SHARE_BASE}${kategori ? `?k=${kategori.id}` : ''}`
  )}`;

  return (
    <article className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center gap-1 p-2 pl-4">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={open}
          aria-controls={bodyId}
          className="flex min-w-0 flex-1 items-center gap-2 py-2 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="block font-semibold leading-snug text-slate-800">{item.judul}</span>
            {showKategori && kategori && <span className="mt-0.5 block text-xs text-slate-500">{kategori.judul}</span>}
          </span>
          {open ? <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" /> : <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />}
        </button>
        <button
          type="button"
          onClick={onToggleFavorit}
          aria-pressed={favorit}
          aria-label={favorit ? 'Hapus dari favorit' : 'Tambah ke favorit'}
          className="rounded-full p-2 text-slate-400 hover:text-[#D4AF37]"
        >
          <Star className={cn('h-5 w-5', favorit && 'fill-[#D4AF37] text-[#D4AF37]')} />
        </button>
      </div>
      {open && (
        <div id={bodyId} className="border-t border-slate-100 p-4">
          <DzikirCard
            item={item}
            penggalan={item.penggalan}
            showArti={showArti}
            actions={
              <>
                <ActionButton onClick={salin} icon={Copy} label="Salin" />
                <a
                  href={shareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:border-emerald-300 hover:text-emerald-700"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Bagikan
                </a>
              </>
            }
          />
        </div>
      )}
    </article>
  );
}

function ActionButton({ onClick, icon: Icon, label }: { onClick: () => void; icon: LucideIcon; label: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:border-[#800000]/30 hover:text-[#800000]"
    >
      <Icon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
