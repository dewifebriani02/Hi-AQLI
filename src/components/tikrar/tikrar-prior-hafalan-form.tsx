'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authFetch } from '@/db/client';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getJuzForPage, getJuzPageRange } from '@/lib/tikrar-schedule-generator';
import { ChevronDown, ChevronUp, ClipboardCheck, History, Loader2, Plus, Trash2 } from 'lucide-react';

type PriorStatus = 'tested_external' | 'untested';
interface PriorRow {
  page: number;
  status: PriorStatus;
  testedBy: string | null;
  quizPassed?: boolean;
  lastQuizScore?: number | null;
}

const STATUS_LABEL: Record<PriorStatus, string> = {
  tested_external: 'Sudah diuji di luar AQLI',
  untested: 'Belum diuji',
};

/** Ringkas halaman berurutan dengan status & penguji yang sama menjadi rentang */
function groupRanges(rows: PriorRow[]) {
  const out: {
    start: number;
    end: number;
    status: PriorStatus;
    testedBy: string | null;
    quizPassedCount: number;
    nextQuizPage: number | null;
    unquizzedPages: { page: number; lastQuizScore: number | null }[];
  }[] = [];
  for (const r of rows) {
    const last = out[out.length - 1];
    if (last && last.end + 1 === r.page && last.status === r.status && last.testedBy === r.testedBy) {
      last.end = r.page;
    } else {
      out.push({
        start: r.page,
        end: r.page,
        status: r.status,
        testedBy: r.testedBy,
        quizPassedCount: 0,
        nextQuizPage: null,
        unquizzedPages: [],
      });
    }
    const cur = out[out.length - 1];
    if (r.quizPassed) cur.quizPassedCount += 1;
    else {
      if (cur.nextQuizPage === null) cur.nextQuizPage = r.page;
      cur.unquizzedPages.push({ page: r.page, lastQuizScore: r.lastQuizScore ?? null });
    }
  }
  return out;
}

function rangeLabel(start: number, end: number) {
  const js = getJuzForPage(start);
  const r = getJuzPageRange(js);
  if (start === r.startPage && end === r.endPage) return `Juz ${js} (Hal. ${start}–${end})`;
  return start === end ? `Hal. ${start} (Juz ${js})` : `Hal. ${start}–${end}`;
}

/** Hafalan sebelum bergabung: diisi sendiri per juz atau rentang halaman */
export function TikrarPriorHafalanForm({ onSaved }: { onSaved?: () => void }) {
  const { toast } = useToast();
  const [rows, setRows] = useState<PriorRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedChips, setExpandedChips] = useState<Record<string, boolean>>({});
  const [mode, setMode] = useState<'juz' | 'pages'>('juz');
  const [juzFrom, setJuzFrom] = useState(30);
  const [juzTo, setJuzTo] = useState(30);
  const [pageFrom, setPageFrom] = useState('');
  const [pageTo, setPageTo] = useState('');
  const [status, setStatus] = useState<PriorStatus>('untested');
  const [testedBy, setTestedBy] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const res = await authFetch('/api/tikrar/prior-hafalan');
        const json = await res.json();
        if (res.ok) {
          const list = json.data || [];
          setRows(list);
          setShowAddForm(list.length === 0);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const ranges = useMemo(() => groupRanges(rows), [rows]);

  const selectedRange = (): { start: number; end: number } | null => {
    if (mode === 'juz') {
      const a = Math.min(juzFrom, juzTo);
      const b = Math.max(juzFrom, juzTo);
      return { start: getJuzPageRange(a).startPage, end: getJuzPageRange(b).endPage };
    }
    const s = Number(pageFrom);
    const e = Number(pageTo || pageFrom);
    if (!s || !e || s < 1 || e > 604 || e < s) return null;
    return { start: s, end: e };
  };

  const send = async (method: 'POST' | 'DELETE', range: { start: number; end: number }) => {
    setSaving(true);
    try {
      const res = await authFetch('/api/tikrar/prior-hafalan', {
        method,
        body: JSON.stringify({
          start_page: range.start,
          end_page: range.end,
          status,
          tested_by: testedBy,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || 'Gagal menyimpan.');
      const nextRows = json.data || [];
      setRows(nextRows);
      if (method === 'POST') setShowAddForm(false);
      toast({
        title: method === 'POST' ? 'Hafalan Lama Tersimpan' : 'Hafalan Lama Dihapus',
        description: rangeLabel(range.start, range.end),
      });
      onSaved?.();
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Gagal', description: e?.message });
    } finally {
      setSaving(false);
    }
  };

  const submit = () => {
    const r = selectedRange();
    if (!r) {
      toast({ variant: 'destructive', title: 'Rentang halaman tidak valid (1–604).' });
      return;
    }
    send('POST', r);
  };

  return (
    <div className="space-y-4 bg-white border-2 border-primary/10 rounded-3xl p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="space-y-0.5 min-w-0">
          <h4 className="text-sm font-black font-headline uppercase text-primary flex items-center gap-2">
            <History className="w-4 h-4 text-[#D4AF37] shrink-0" /> Hafalan Sebelum Bergabung
          </h4>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Catat hafalan sebelum memakai HI AQLI agar tampil di Peta Itqan 30 Juz &amp; masuk jadwal Murajaah.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant={showAddForm ? 'outline' : 'default'}
          onClick={() => setShowAddForm((v) => !v)}
          className={cn(
            'h-9 px-3.5 rounded-xl text-xs font-black shrink-0 whitespace-nowrap',
            showAddForm
              ? 'border-stone-300 text-stone-700'
              : 'bg-primary hover:bg-primary/90 text-white'
          )}
        >
          {showAddForm ? (
            <>
              <ChevronUp className="w-3.5 h-3.5 mr-1.5" /> Tutup Form
            </>
          ) : (
            <>
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Tambah Hafalan Lama
            </>
          )}
        </Button>
      </div>

      {showAddForm && (
        <div className="space-y-3.5 pt-3 border-t border-stone-200/80">
          <p className="text-[11px] text-stone-500 leading-relaxed">
            Hafalan lama tampil dengan warna emas muda (tidak menambah poin/streak). Ujian 60 soal bisa langsung
            diambil per halaman; lulus ujian + lulus Tasmi&apos; = mutqin.
          </p>

          <div className="flex gap-2">
            {(['juz', 'pages'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMode(m)}
                className={cn(
                  'px-3 py-1.5 rounded-full text-xs font-extrabold',
                  mode === m ? 'bg-primary text-white' : 'bg-stone-100 text-stone-600'
                )}
              >
                {m === 'juz' ? 'Per Juz' : 'Per Halaman'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {mode === 'juz' ? (
              <>
                <label className="space-y-1">
                  <span className="text-[11px] font-black uppercase text-stone-600">Dari Juz</span>
                  <select
                    value={juzFrom}
                    onChange={(e) => setJuzFrom(Number(e.target.value))}
                    className="w-full h-11 rounded-xl border border-stone-300 bg-white px-2 text-sm font-bold"
                  >
                    {Array.from({ length: 30 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Juz {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-black uppercase text-stone-600">Sampai Juz</span>
                  <select
                    value={juzTo}
                    onChange={(e) => setJuzTo(Number(e.target.value))}
                    className="w-full h-11 rounded-xl border border-stone-300 bg-white px-2 text-sm font-bold"
                  >
                    {Array.from({ length: 30 }, (_, i) => (
                      <option key={i + 1} value={i + 1}>
                        Juz {i + 1}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label className="space-y-1">
                  <span className="text-[11px] font-black uppercase text-stone-600">Dari Halaman</span>
                  <Input
                    type="number"
                    min={1}
                    max={604}
                    value={pageFrom}
                    onChange={(e) => setPageFrom(e.target.value)}
                    className="h-11"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-black uppercase text-stone-600">Sampai Halaman</span>
                  <Input
                    type="number"
                    min={1}
                    max={604}
                    value={pageTo}
                    onChange={(e) => setPageTo(e.target.value)}
                    className="h-11"
                  />
                </label>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(['untested', 'tested_external'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatus(st)}
                className={cn(
                  'text-left rounded-2xl border-2 p-3 min-h-[56px]',
                  status === st ? 'border-primary bg-primary/5' : 'border-stone-200'
                )}
              >
                <p className="text-sm font-black text-stone-900">{STATUS_LABEL[st]}</p>
                <p className="text-[11px] text-stone-500">
                  {st === 'untested'
                    ? 'Sudah hafal, belum pernah disetorkan/diuji'
                    : 'Pernah lulus diuji di lembaga/guru lain'}
                </p>
              </button>
            ))}
          </div>

          {status === 'tested_external' && (
            <label className="block space-y-1">
              <span className="text-[11px] font-black uppercase text-stone-600">Diuji oleh (opsional)</span>
              <Input
                value={testedBy}
                onChange={(e) => setTestedBy(e.target.value)}
                placeholder="Nama guru / lembaga"
                className="h-11"
              />
            </label>
          )}

          <Button
            type="button"
            onClick={submit}
            disabled={saving}
            className="w-full h-11 rounded-xl bg-primary hover:bg-primary/90 text-white font-black"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Simpan Hafalan Lama'}
          </Button>
        </div>
      )}

      <div className="space-y-2.5">
        <p className="text-[11px] font-black uppercase text-stone-500">
          Tersimpan {ranges.length > 0 ? `(${rows.length} hal.)` : ''}
        </p>
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
        ) : ranges.length === 0 ? (
          <p className="text-xs text-muted-foreground">Belum ada hafalan lama yang diisi.</p>
        ) : (
          ranges.map((r) => {
            const rangeKey = `${r.start}-${r.end}-${r.status}`;
            const isChipsOpen = Boolean(expandedChips[rangeKey]);
            return (
              <div
                key={rangeKey}
                className="p-3.5 rounded-2xl bg-stone-50 border border-stone-200 text-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm font-black text-stone-900 leading-snug">
                        {rangeLabel(r.start, r.end)}
                      </p>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-stone-200/80 text-stone-700 text-[10px] font-black shrink-0">
                        {r.end - r.start + 1} hal.
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-500 leading-relaxed">
                      {STATUS_LABEL[r.status]}
                      {r.testedBy ? ` • ${r.testedBy}` : ''}
                    </p>
                    <p
                      className={cn(
                        'text-[11px] font-bold leading-snug',
                        r.nextQuizPage ? 'text-amber-800' : 'text-emerald-700'
                      )}
                    >
                      Lulus ujian halaman 60 soal: {r.quizPassedCount}/{r.end - r.start + 1} hal.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={saving}
                    onClick={() => send('DELETE', { start: r.start, end: r.end })}
                    className="h-8 w-8 shrink-0 text-stone-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                    title="Hapus"
                    aria-label="Hapus hafalan lama"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {r.nextQuizPage && (
                    <Button
                      asChild
                      size="sm"
                      className="flex-1 sm:flex-initial h-9 px-3.5 bg-primary hover:bg-primary/90 text-white text-xs font-black rounded-xl whitespace-nowrap"
                    >
                      <Link href={`/tikrar/ujian?page=${r.nextQuizPage}`}>
                        <ClipboardCheck className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                        Ujian Hal. {r.nextQuizPage}
                      </Link>
                    </Button>
                  )}
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="flex-1 sm:flex-initial h-9 px-3.5 border-primary/30 text-primary hover:bg-primary/5 text-xs font-black rounded-xl whitespace-nowrap bg-white"
                  >
                    <Link href={`/tikrar?page=${r.start}`}>Setor Tasmi&apos;</Link>
                  </Button>
                  {r.unquizzedPages.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedChips((prev) => ({ ...prev, [rangeKey]: !prev[rangeKey] }))
                      }
                      className="w-full sm:w-auto sm:ml-auto inline-flex items-center justify-center gap-1 h-9 px-3 rounded-xl border border-stone-200 bg-white hover:bg-stone-100 text-[11px] font-bold text-stone-700 transition-colors"
                    >
                      <span>
                        {isChipsOpen
                          ? 'Sembunyikan daftar'
                          : `Pilih halaman (${r.unquizzedPages.length} belum ujian)`}
                      </span>
                      {isChipsOpen ? (
                        <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  )}
                </div>

                {r.unquizzedPages.length > 0 && isChipsOpen && (
                  <div className="pt-2.5 border-t border-stone-200/80 space-y-1.5">
                    <p className="text-[10px] font-black uppercase tracking-wider text-amber-900 leading-relaxed">
                      Klik halaman untuk langsung mengikuti Ujian 60 Soal:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {r.unquizzedPages.map((uq) => (
                        <Link
                          key={uq.page}
                          href={`/tikrar/ujian?page=${uq.page}`}
                          className={cn(
                            'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black border transition-colors',
                            uq.lastQuizScore !== null
                              ? 'bg-rose-50 border-rose-200 text-rose-800 hover:bg-rose-100'
                              : 'bg-white border-primary/25 text-primary hover:bg-primary hover:text-white'
                          )}
                        >
                          Hal. {uq.page}
                          {uq.lastQuizScore !== null ? ` (${uq.lastQuizScore}%)` : ''}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
