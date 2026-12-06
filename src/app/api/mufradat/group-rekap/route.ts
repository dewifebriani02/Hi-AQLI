import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import { ensureMufradatAccessTable } from '@/lib/mufradat-server';
import { addCalendarDays, getDayOfWeekFromKey, toDateKeyWIB } from '@/lib/tikrar-schedule-generator';

/**
 * Rekap & Grup Hi Mufradat: semua anggota grup peserta (sampai batas grup WhatsApp) beserta statistik
 * kuis pekan ini (Senin 00.00 WIB), total, poin pekanan, dan waktu terakhir akses Hi Mufradat.
 * Statistik dihitung di server agar tetap ringan untuk grup besar.
 */
export async function GET(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json({ error: { message: 'Silakan login terlebih dahulu.' } }, { status: 401 });
    }
    await ensureMufradatAccessTable();

    const { rows: meRows } = await pool.query(
      `SELECT u.mufradat_group_id, g.name AS group_name
       FROM public.users u LEFT JOIN public.mufradat_groups g ON g.id = u.mufradat_group_id
       WHERE u.id = $1`,
      [ctx.userId]
    );
    const groupId: string | null = meRows[0]?.mufradat_group_id || null;
    if (!groupId) {
      return NextResponse.json({ data: { groupId: null, groupName: null, weekStart: null, members: [] }, error: null });
    }

    const todayKey = toDateKeyWIB();
    const dow = getDayOfWeekFromKey(todayKey); // 0 = Ahad
    const mondayKey = addCalendarDays(todayKey, dow === 0 ? -6 : 1 - dow);
    const weekStart = `${mondayKey}T00:00:00+07:00`;

    const { rows } = await pool.query(
      `WITH m AS (
         SELECT u.id, u.full_name, u.username, u.metadata->>'avatar_url' AS avatar_url,
                COALESCE(u.mufradat_weekly_points, 0) AS weekly_points,
                ua.last_access_at, u.last_mufradat_quiz_at
         FROM public.users u
         LEFT JOIN public.mufradat_user_access ua ON ua.user_id = u.id
         WHERE u.mufradat_group_id = $1 AND NOT COALESCE(u.is_blacklisted, false)
       ),
       a AS (
         SELECT q.user_id,
                COUNT(*) AS attempts,
                COUNT(DISTINCT (q.surah_id, q.verse_id)) FILTER (WHERE COALESCE(q.quiz_id, '') NOT LIKE 'mufradat_page_%') AS total_verses,
                COUNT(DISTINCT (q.surah_id, q.verse_id)) FILTER (WHERE COALESCE(q.quiz_id, '') NOT LIKE 'mufradat_page_%' AND q.created_at >= $2::timestamptz) AS weekly_verses,
                COUNT(DISTINCT q.page_id) FILTER (WHERE q.quiz_id LIKE 'mufradat_page_%' AND q.page_id IS NOT NULL) AS total_pages,
                COUNT(DISTINCT q.page_id) FILTER (WHERE q.quiz_id LIKE 'mufradat_page_%' AND q.page_id IS NOT NULL AND q.created_at >= $2::timestamptz) AS weekly_pages
         FROM public.quiz_attempts q
         WHERE q.is_passed AND q.user_id IN (SELECT id FROM m)
         GROUP BY q.user_id
       ),
       last_quiz AS (
         SELECT user_id, MAX(created_at) AS at FROM public.quiz_attempts
         WHERE user_id IN (SELECT id FROM m) GROUP BY user_id
       )
       SELECT m.id, COALESCE(NULLIF(m.full_name, ''), m.username, 'Ukhti') AS name, m.avatar_url, m.weekly_points,
              COALESCE(a.attempts, 0)::int AS attempts,
              COALESCE(a.total_verses, 0)::int AS total_verses, COALESCE(a.weekly_verses, 0)::int AS weekly_verses,
              COALESCE(a.total_pages, 0)::int AS total_pages, COALESCE(a.weekly_pages, 0)::int AS weekly_pages,
              m.last_access_at,
              GREATEST(m.last_mufradat_quiz_at, lq.at) AS last_quiz_at
       FROM m
       LEFT JOIN a ON a.user_id = m.id
       LEFT JOIN last_quiz lq ON lq.user_id = m.id`,
      [groupId, weekStart]
    );

    const iso = (v: any) => (v ? new Date(v).toISOString() : null);
    return NextResponse.json({
      data: {
        groupId,
        groupName: meRows[0]?.group_name || null,
        weekStart,
        members: rows.map((r) => ({
          id: r.id,
          name: r.name,
          avatarUrl: r.avatar_url || null,
          weeklyPoints: Number(r.weekly_points) || 0,
          attempts: r.attempts,
          totalVerses: r.total_verses,
          weeklyVerses: r.weekly_verses,
          totalPages: r.total_pages,
          weeklyPages: r.weekly_pages,
          lastAccessAt: iso(r.last_access_at),
          lastQuizAt: iso(r.last_quiz_at),
        })),
      },
      error: null,
    });
  } catch (err: any) {
    console.error('[MUFRADAT_GROUP_REKAP_ERROR]:', err);
    return NextResponse.json({ error: { message: err?.message || 'Gagal memuat rekap grup.' } }, { status: 500 });
  }
}
