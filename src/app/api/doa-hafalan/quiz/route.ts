import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import {
  DZIKIR_ITEMS,
  POIN_LULUS_HAFALAN,
  arePreQuizStepsComplete,
  buildQuiz,
  canPreviewDoaDzikirDraft,
  deriveHafalanStatus,
  ensureItemWords,
  getItem,
  gradeQuiz,
  isVisible,
} from '@/lib/doa-dzikir';
import { ensureDoaHafalanTable, mapDoaHafalanRow } from '@/lib/doa-dzikir/hafalan-server';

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
        { error: { message: 'Payload jawaban ujian tidak valid.' } },
        { status: 400 }
      );
    }

    const itemId = typeof body.itemId === 'string' ? body.itemId.trim() : '';
    const rawItem = itemId ? getItem(itemId) : undefined;
    if (!rawItem) {
      return NextResponse.json(
        { error: { message: 'Butir doa/dzikir tidak ditemukan di dataset.' } },
        { status: 400 }
      );
    }

    const canSeeDraft = canPreviewDoaDzikirDraft(ctx);
    if (!isVisible(rawItem, canSeeDraft)) {
      return NextResponse.json(
        { error: { message: 'Butir doa/dzikir ini belum tersedia.' } },
        { status: 403 }
      );
    }

    const seedValid =
      (typeof body.seed === 'string' && body.seed.trim().length > 0) ||
      (typeof body.seed === 'number' && Number.isFinite(body.seed));
    if (!seedValid) {
      return NextResponse.json(
        { error: { message: 'Seed soal ujian tidak valid.' } },
        { status: 400 }
      );
    }

    if (!body.answers || typeof body.answers !== 'object') {
      return NextResponse.json(
        { error: { message: 'Jawaban ujian harus disertakan.' } },
        { status: 400 }
      );
    }

    const isMurajaah = body.mode === 'murajaah';
    const enrichedItem = await ensureItemWords(rawItem);

    await ensureDoaHafalanTable();
    await client.query('BEGIN');

    const { rows: existingRows } = await client.query(
      `SELECT item_id, understood, step_counts, status, quiz_best, hafal_at,
              last_murajaah_at, murajaah_count, updated_at
       FROM public.doa_hafalan_progress
       WHERE user_id = $1 AND item_id = $2
       FOR UPDATE`,
      [ctx.userId, rawItem.id]
    );

    const current = mapDoaHafalanRow(rawItem, existingRows[0]);
    const alreadyHafal = current.status === 'hafal' || Boolean(current.hafalAt);

    if (isMurajaah) {
      if (!alreadyHafal) {
        await client.query('ROLLBACK');
        return NextResponse.json(
          {
            error: {
              message: 'Murajaah hanya tersedia untuk doa/dzikir yang sudah lulus ujian hafalan.',
              code: 'NOT_MEMORIZED_YET',
            },
          },
          { status: 403 }
        );
      }

      const questions = buildQuiz(enrichedItem, body.seed, {
        count: 3,
        poolItems: DZIKIR_ITEMS,
      });
      const grade = gradeQuiz(questions, body.answers);

      const { rows: updatedRows } = await client.query(
        `UPDATE public.doa_hafalan_progress
         SET last_murajaah_at = now(),
             murajaah_count = COALESCE(murajaah_count, 0) + 1,
             updated_at = now()
         WHERE user_id = $1 AND item_id = $2
         RETURNING item_id, understood, step_counts, status, quiz_best, hafal_at,
                   last_murajaah_at, murajaah_count, updated_at`,
        [ctx.userId, rawItem.id]
      );

      await client.query('COMMIT');

      return NextResponse.json({
        data: {
          mode: 'murajaah',
          grade,
          firstPass: false,
          pointsAwarded: 0,
          progress: mapDoaHafalanRow(rawItem, updatedRows[0]),
        },
        error: null,
      });
    }

    if (!alreadyHafal && !arePreQuizStepsComplete(rawItem, current)) {
      await client.query('ROLLBACK');
      return NextResponse.json(
        {
          error: {
            message: 'Selesaikan semua langkah Tikrar sebelum mengikuti ujian hafalan.',
            code: 'STEPS_INCOMPLETE',
          },
        },
        { status: 403 }
      );
    }

    const questions = buildQuiz(enrichedItem, body.seed, { poolItems: DZIKIR_ITEMS });
    const grade = gradeQuiz(questions, body.answers);
    const firstPass = grade.passed && !alreadyHafal;
    const nextStatus = alreadyHafal || grade.passed ? 'hafal' : deriveHafalanStatus(rawItem, current);
    const nextQuizBest =
      current.quizBest === null ? grade.score : Math.max(current.quizBest, grade.score);

    const { rows: updatedRows } = await client.query(
      `UPDATE public.doa_hafalan_progress
       SET quiz_best = $3,
           status = $4,
           hafal_at = CASE
             WHEN hafal_at IS NOT NULL THEN hafal_at
             WHEN $5::boolean THEN now()
             ELSE NULL
           END,
           updated_at = now()
       WHERE user_id = $1 AND item_id = $2
       RETURNING item_id, understood, step_counts, status, quiz_best, hafal_at,
                 last_murajaah_at, murajaah_count, updated_at`,
      [ctx.userId, rawItem.id, nextQuizBest, nextStatus, grade.passed]
    );

    let pointsAwarded = 0;
    if (firstPass) {
      await client.query(
        `UPDATE public.users
         SET points = COALESCE(points, 0) + $1,
             updated_at = now()
         WHERE id = $2`,
        [POIN_LULUS_HAFALAN, ctx.userId]
      );
      pointsAwarded = POIN_LULUS_HAFALAN;
    }

    await client.query('COMMIT');

    return NextResponse.json({
      data: {
        mode: 'ujian',
        grade,
        firstPass,
        pointsAwarded,
        progress: mapDoaHafalanRow(rawItem, updatedRows[0]),
      },
      error: null,
    });
  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[DOA_HAFALAN_QUIZ_POST_ERROR]:', err);
    return NextResponse.json(
      { error: { message: err?.message || 'Gagal menilai ujian hafalan.' } },
      { status: 500 }
    );
  } finally {
    client.release();
  }
}
