import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import {
  applyHafalanPatch,
  canPreviewDoaDzikirDraft,
  getItem,
  isVisible,
  validateHafalanPatch,
  type HafalanProgress,
} from '@/lib/doa-dzikir';
import { ensureDoaHafalanTable, mapDoaHafalanRow } from '@/lib/doa-dzikir/hafalan-server';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

export async function GET(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json(
        { error: { message: 'Silakan login terlebih dahulu.' } },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    await ensureDoaHafalanTable();
    const canSeeDraft = canPreviewDoaDzikirDraft(ctx);
    const itemId = req.nextUrl.searchParams.get('itemId')?.trim() || '';

    if (itemId) {
      const item = getItem(itemId);
      if (!item || !isVisible(item, canSeeDraft)) {
        return NextResponse.json(
          { error: { message: 'Butir doa/dzikir tidak ditemukan.' } },
          { status: 404, headers: NO_STORE_HEADERS }
        );
      }

      const { rows } = await pool.query(
        `SELECT item_id, understood, step_counts, status, quiz_best, hafal_at,
                last_murajaah_at, murajaah_count, updated_at
         FROM public.doa_hafalan_progress
         WHERE user_id = $1 AND item_id = $2`,
        [ctx.userId, itemId]
      );

      return NextResponse.json(
        {
          data: {
            progress: mapDoaHafalanRow(item, rows[0]),
          },
          error: null,
        },
        { headers: NO_STORE_HEADERS }
      );
    }

    const { rows } = await pool.query(
      `SELECT item_id, understood, step_counts, status, quiz_best, hafal_at,
              last_murajaah_at, murajaah_count, updated_at
       FROM public.doa_hafalan_progress
       WHERE user_id = $1
       ORDER BY updated_at DESC`,
      [ctx.userId]
    );

    const items: Record<string, HafalanProgress> = {};
    for (const row of rows) {
      const item = getItem(String(row.item_id || ''));
      if (!item || !isVisible(item, canSeeDraft)) continue;
      items[item.id] = mapDoaHafalanRow(item, row);
    }

    return NextResponse.json(
      {
        data: { items },
        error: null,
      },
      { headers: NO_STORE_HEADERS }
    );
  } catch (err: any) {
    console.error('[DOA_HAFALAN_GET_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal memuat progres hafalan doa & dzikir.' } },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  const client = await pool.connect();
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json(
        { error: { message: 'Silakan login terlebih dahulu.' } },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { error: { message: 'Payload progres tidak valid.' } },
        { status: 400 }
      );
    }

    const itemId = typeof body.itemId === 'string' ? body.itemId.trim() : '';
    const item = itemId ? getItem(itemId) : undefined;
    if (!item) {
      return NextResponse.json(
        { error: { message: 'Butir doa/dzikir tidak ditemukan di dataset.' } },
        { status: 400 }
      );
    }

    const canSeeDraft = canPreviewDoaDzikirDraft(ctx);
    if (!isVisible(item, canSeeDraft)) {
      return NextResponse.json(
        { error: { message: 'Butir doa/dzikir ini belum tersedia.' } },
        { status: 403 }
      );
    }

    const patchInput = {
      understood: body.understood,
      stepKey: body.stepKey,
      count: body.count,
      stepCounts: body.stepCounts,
    };

    const precheck = validateHafalanPatch(item, patchInput);
    if (!precheck.ok) {
      return NextResponse.json({ error: { message: precheck.error } }, { status: 400 });
    }

    await ensureDoaHafalanTable();
    await client.query('BEGIN');

    const { rows: existingRows } = await client.query(
      `SELECT item_id, understood, step_counts, status, quiz_best, hafal_at,
              last_murajaah_at, murajaah_count, updated_at
       FROM public.doa_hafalan_progress
       WHERE user_id = $1 AND item_id = $2
       FOR UPDATE`,
      [ctx.userId, item.id]
    );

    const prev = existingRows[0] ? mapDoaHafalanRow(item, existingRows[0]) : null;
    const applied = applyHafalanPatch(item, prev, patchInput);
    if (!applied.ok) {
      await client.query('ROLLBACK');
      return NextResponse.json({ error: { message: applied.error } }, { status: 400 });
    }

    const next = applied.progress;
    const { rows: upserted } = await client.query(
      `INSERT INTO public.doa_hafalan_progress (
         user_id, item_id, understood, step_counts, status,
         quiz_best, hafal_at, last_murajaah_at, murajaah_count, updated_at
       )
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, now())
       ON CONFLICT (user_id, item_id)
       DO UPDATE SET
         understood = EXCLUDED.understood,
         step_counts = EXCLUDED.step_counts,
         status = EXCLUDED.status,
         updated_at = now()
       RETURNING item_id, understood, step_counts, status, quiz_best, hafal_at,
                 last_murajaah_at, murajaah_count, updated_at`,
      [
        ctx.userId,
        item.id,
        next.understood,
        JSON.stringify(next.stepCounts),
        next.status,
        next.quizBest,
        next.hafalAt,
        next.lastMurajaahAt,
        next.murajaahCount,
      ]
    );

    await client.query('COMMIT');

    return NextResponse.json({
      data: {
        progress: mapDoaHafalanRow(item, upserted[0]),
      },
      error: null,
    });
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[DOA_HAFALAN_POST_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal menyimpan progres hafalan.' } },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
