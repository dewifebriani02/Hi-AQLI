import { NextRequest, NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { getAuthContext } from '@/lib/auth-server';
import { ensureMufradatAccessColumn } from '@/lib/mufradat-server';

/** Catat waktu peserta membuka Hi Mufradat (paling sering 1x per 5 menit per peserta) */
export async function POST(req: NextRequest) {
  try {
    const ctx = await getAuthContext(req);
    if (!ctx.userId) {
      return NextResponse.json({ error: { message: 'Silakan login terlebih dahulu.' } }, { status: 401 });
    }
    await ensureMufradatAccessColumn();
    await pool.query(
      `UPDATE public.users SET mufradat_last_access_at = now()
       WHERE id = $1
         AND (mufradat_last_access_at IS NULL OR mufradat_last_access_at < now() - INTERVAL '5 minutes')`,
      [ctx.userId]
    );
    return NextResponse.json({ data: { ok: true }, error: null });
  } catch (err: any) {
    console.error('[MUFRADAT_ACCESS_ERROR]:', err);
    return NextResponse.json({ error: { message: err?.message || 'Gagal mencatat akses.' } }, { status: 500 });
  }
}
