import type { PoolClient } from 'pg';
import { pool } from '@/lib/db';

type Db = PoolClient | typeof pool;

let accessTableEnsured = false;

/**
 * Tabel `mufradat_user_access`: waktu terakhir peserta membuka halaman Hi Mufradat.
 * Disimpan di tabel milik aplikasi (bukan kolom di `users`) karena user database aplikasi
 * bukan pemilik tabel `users`, sehingga tidak boleh ALTER TABLE di sana.
 */
export async function ensureMufradatAccessTable(db: Db = pool): Promise<void> {
  if (accessTableEnsured) return;
  await db.query(
    `CREATE TABLE IF NOT EXISTS public.mufradat_user_access (
       user_id UUID PRIMARY KEY,
       last_access_at TIMESTAMPTZ NOT NULL DEFAULT now()
     )`
  );
  accessTableEnsured = true;
}
