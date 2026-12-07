import { NextRequest, NextResponse } from 'next/server';
import { getAuthContext } from '@/lib/auth-server';
import { pool, query } from '@/lib/db';
import { TANBIHAT_MEETINGS } from '@/lib/tanbihat/data';
import { initialProgress, present, transition, type Progress } from '@/lib/tanbihat/progress';
export const dynamic = 'force-dynamic';
let schema: Promise<unknown> | undefined;
function ensureSchema() {
  return schema ??= query(`CREATE TABLE IF NOT EXISTS public.tanbihat_user_progress (
    user_id text NOT NULL, meeting integer NOT NULL, state jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY (user_id, meeting)
  )`).catch(error => { schema = undefined; throw error; });
}
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } });
type Context = { params: Promise<{ meeting: string }> };
async function handle(request: NextRequest, context: Context, write: boolean) {
  try {
    const auth = await getAuthContext(request);
    if (!auth.userId) return json({ error: 'Silakan masuk untuk menyimpan progres belajar.' }, 401);
    const { meeting: id } = await context.params;
    const meeting = TANBIHAT_MEETINGS.find(m => String(m.number) === id);
    if (!meeting) return json({ error: 'Pertemuan belum tersedia.' }, 404);
    let body: any;
    if (write) {
      try { body = await request.json(); } catch { return json({ error: 'Permintaan tidak valid.' }, 400); }
      if (!body || !Number.isInteger(body.revision)) return json({ error: 'Versi progres tidak valid.' }, 400);
    }
    await ensureSchema();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('INSERT INTO public.tanbihat_user_progress (user_id, meeting, state) VALUES ($1, $2, $3::jsonb) ON CONFLICT DO NOTHING', [auth.userId, meeting.number, JSON.stringify(initialProgress())]);
      const { rows } = await client.query('SELECT state FROM public.tanbihat_user_progress WHERE user_id = $1 AND meeting = $2 FOR UPDATE', [auth.userId, meeting.number]);
      let state = rows[0].state as Progress;
      if (write) {
        if (body.revision !== state.revision) {
          await client.query('ROLLBACK');
          return json({ error: 'Progres berubah di tab lain. Progres terbaru telah dimuat.', progress: present(state, meeting.segments) }, 409);
        }
        try { state = transition(state, body.action, body.answer, meeting.segments); }
        catch (error) { await client.query('ROLLBACK'); return json({ error: (error as Error).message }, 400); }
        await client.query('UPDATE public.tanbihat_user_progress SET state = $3::jsonb, updated_at = now() WHERE user_id = $1 AND meeting = $2', [auth.userId, meeting.number, JSON.stringify(state)]);
      }
      await client.query('COMMIT');
      return json(present(state, meeting.segments));
    } catch (error) { await client.query('ROLLBACK'); throw error; }
    finally { client.release(); }
  } catch (error) {
    console.error('Tanbihat progress failed', error);
    return json({ error: 'Progres belum dapat disimpan. Silakan coba lagi.' }, 500);
  }
}
export const GET = (request: NextRequest, context: Context) => handle(request, context, false);
export const POST = (request: NextRequest, context: Context) => handle(request, context, true);
