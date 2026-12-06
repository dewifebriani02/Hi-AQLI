import type { PoolClient } from 'pg';
import { pool } from '@/lib/db';

type Db = PoolClient | typeof pool;

let accessColumnEnsured = false;

/** Kolom `users.mufradat_last_access_at`: waktu terakhir peserta membuka halaman Hi Mufradat */
export async function ensureMufradatAccessColumn(db: Db = pool): Promise<void> {
  if (accessColumnEnsured) return;
  await db.query(`ALTER TABLE public.users ADD COLUMN IF NOT EXISTS mufradat_last_access_at TIMESTAMPTZ`);
  accessColumnEnsured = true;
}
