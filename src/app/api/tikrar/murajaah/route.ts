import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import { toDateKeyWIB } from '@/lib/tikrar-schedule-generator';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

let murajaahTableEnsured = false;

async function ensureTikrarMurajaahTable() {
  if (murajaahTableEnsured) return;
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.tikrar_murajaah_progress (
      user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
      page_number INT NOT NULL CHECK (page_number BETWEEN 1 AND 604),
      target_reps INT NOT NULL DEFAULT 5 CHECK (target_reps BETWEEN 1 AND 100),
      current_count INT NOT NULL DEFAULT 0 CHECK (current_count >= 0),
      cycle_count INT NOT NULL DEFAULT 0 CHECK (cycle_count >= 0),
      total_reps INT NOT NULL DEFAULT 0 CHECK (total_reps >= 0),
      block_counts JSONB NOT NULL DEFAULT '{}'::jsonb,
      last_cycle_date DATE,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      PRIMARY KEY (user_id, page_number)
    );
    CREATE INDEX IF NOT EXISTS idx_tikrar_murajaah_user
      ON public.tikrar_murajaah_progress (user_id);
  `);
  murajaahTableEnsured = true;
}

export interface MurajaahPageRecord {
  pageNumber: number;
  targetReps: number;
  currentCount: number;
  cycleCount: number;
  totalReps: number;
  blockCounts: Record<string, number>;
  lastCycleDate: string | null;
  updatedAt: string;
}

function normalizeBlockCounts(raw: any): Record<string, number> {
  const out: Record<string, number> = { '1': 0, '2': 0, '3': 0, '4': 0 };
  if (raw && typeof raw === 'object') {
    for (const k of ['1', '2', '3', '4']) {
      const v = Math.max(0, Math.min(100, Math.floor(Number(raw[k]) || 0)));
      out[k] = v;
    }
  }
  return out;
}

function mapRow(r: any): MurajaahPageRecord {
  return {
    pageNumber: Number(r.page_number),
    targetReps: Math.max(1, Number(r.target_reps) || 5),
    currentCount: Math.max(0, Number(r.current_count) || 0),
    cycleCount: Math.max(0, Number(r.cycle_count) || 0),
    totalReps: Math.max(0, Number(r.total_reps) || 0),
    blockCounts: normalizeBlockCounts(r.block_counts),
    lastCycleDate: r.last_cycle_date || null,
    updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
  };
}

export async function GET(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json(
        { error: { message: 'Silakan login terlebih dahulu.' } },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    await ensureTikrarMurajaahTable();
    const todayKey = toDateKeyWIB();

    const { rows } = await pool.query(
      `SELECT page_number, target_reps, current_count, cycle_count, total_reps, block_counts,
              to_char(last_cycle_date, 'YYYY-MM-DD') AS last_cycle_date, updated_at
       FROM public.tikrar_murajaah_progress
       WHERE user_id = $1
       ORDER BY updated_at DESC, page_number ASC`,
      [ctx.userId]
    );

    const items: Record<number, MurajaahPageRecord> = {};
    let pagesCompletedToday = 0;
    let totalCycles = 0;
    let totalReps = 0;

    for (const r of rows) {
      const mapped = mapRow(r);
      items[mapped.pageNumber] = mapped;
      totalCycles += mapped.cycleCount;
      totalReps += mapped.totalReps;
      if (mapped.lastCycleDate === todayKey) {
        pagesCompletedToday += 1;
      }
    }

    return NextResponse.json(
      {
        data: {
          todayKey,
          items,
          stats: {
            pagesCompletedToday,
            totalCycles,
            totalReps,
          },
        },
        error: null,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    console.error('[TIKRAR_MURAJAAH_GET_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal memuat progres Murajaah.' } },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json(
        { error: { message: 'Silakan login terlebih dahulu.' } },
        { status: 401 }
      );
    }

    await ensureTikrarMurajaahTable();
    const body = await req.json();
    const todayKey = toDateKeyWIB();

    const pageNumber = Math.max(1, Math.min(604, Math.floor(Number(body.page_number) || 582)));
    const targetReps = Math.max(1, Math.min(100, Math.floor(Number(body.target_reps) || 5)));
    const currentCount = Math.max(0, Math.min(100, Math.floor(Number(body.current_count) || 0)));
    const cycleCount = Math.max(0, Math.floor(Number(body.cycle_count) || 0));
    const totalReps = Math.max(0, Math.floor(Number(body.total_reps) || 0));
    const blockCounts = normalizeBlockCounts(body.block_counts);
    const markCycleToday = Boolean(body.mark_cycle_today);

    const { rows } = await pool.query(
      `INSERT INTO public.tikrar_murajaah_progress (
         user_id, page_number, target_reps, current_count, cycle_count,
         total_reps, block_counts, last_cycle_date, updated_at
       )
       VALUES (
         $1, $2, $3, $4, $5,
         $6, $7::jsonb, CASE WHEN $8::boolean THEN $9::date ELSE NULL END, now()
       )
       ON CONFLICT (user_id, page_number)
       DO UPDATE SET
         target_reps = EXCLUDED.target_reps,
         current_count = EXCLUDED.current_count,
         cycle_count = EXCLUDED.cycle_count,
         total_reps = EXCLUDED.total_reps,
         block_counts = EXCLUDED.block_counts,
         last_cycle_date = CASE
           WHEN $8::boolean THEN $9::date
           ELSE public.tikrar_murajaah_progress.last_cycle_date
         END,
         updated_at = now()
       RETURNING page_number, target_reps, current_count, cycle_count, total_reps, block_counts,
                 to_char(last_cycle_date, 'YYYY-MM-DD') AS last_cycle_date, updated_at`,
      [
        ctx.userId,
        pageNumber,
        targetReps,
        currentCount,
        cycleCount,
        totalReps,
        JSON.stringify(blockCounts),
        markCycleToday,
        todayKey,
      ]
    );

    return NextResponse.json({
      data: {
        todayKey,
        record: mapRow(rows[0]),
      },
      error: null,
    });
  } catch (err: any) {
    console.error('[TIKRAR_MURAJAAH_POST_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal menyimpan progres Murajaah.' } },
      { status: 500 }
    );
  }
}
