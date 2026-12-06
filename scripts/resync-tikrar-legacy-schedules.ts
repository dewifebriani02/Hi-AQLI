/**
 * Selaraskan tanggal pengingat blok (tikrar_user_schedules) untuk thalibah dengan akad lama
 * (tikrar_targets aktif dengan pace_code NULL) agar sama dengan jadwal hasil pemetaan ke pilihan
 * akad per halaman (lihat mapLegacyDurationToPaceCode).
 *
 * Pemakaian:
 *   npx tsx scripts/resync-tikrar-legacy-schedules.ts            # dry-run: hanya laporan
 *   npx tsx scripts/resync-tikrar-legacy-schedules.ts --apply    # tulis perubahan
 *
 * DATABASE_URL diambil dari environment, atau dari .env.local bila belum ada.
 * Baris yang sudah `completed` tidak diubah. Tiap thalibah diproses dalam satu transaksi.
 */
import dotenv from 'dotenv';

if (!process.env.DATABASE_URL) dotenv.config({ path: '.env.local' });

const APPLY = process.argv.includes('--apply');

type PendingRow = { page_number: number; block_number: number; scheduled_date: string };

async function main() {
  const { pool } = await import('../src/lib/db');
  const { generateTikrarStepSchedule, TIKRAR_STEPS } = await import('../src/lib/tikrar-steps');
  const { replacePendingBlockSchedules, ensureTikrarPaceColumn } = await import('../src/lib/tikrar-server');
  const { getTikrarPaceOption } = await import('../src/lib/tikrar-schedule-generator');

  await ensureTikrarPaceColumn(pool);
  const { rows: targets } = await pool.query(
    `SELECT user_id, halaqah_id, juz, start_page, end_page, to_char(start_date, 'YYYY-MM-DD') AS start_date,
            duration_months, active_days_per_week
     FROM public.tikrar_targets
     WHERE is_active AND pace_code IS NULL
     ORDER BY created_at`
  );

  console.log(`${APPLY ? 'APPLY' : 'DRY-RUN'} • akad lama aktif: ${targets.length}`);
  const byPace: Record<string, number> = {};
  let usersChanged = 0;
  let rowsChanged = 0;

  for (const t of targets) {
    const schedule = generateTikrarStepSchedule({
      juz: Number(t.juz),
      startPage: Number(t.start_page),
      endPage: Number(t.end_page),
      startDate: t.start_date,
      durationMonths: Number(t.duration_months),
      activeDaysPerWeek: Number(t.active_days_per_week),
    });
    const pace = getTikrarPaceOption(schedule.paceCode);
    byPace[`${t.duration_months} bln → ${pace.label}`] = (byPace[`${t.duration_months} bln → ${pace.label}`] || 0) + 1;

    // Tanggal blok baru (hari langkah "Gabung TM n")
    const next = new Map<string, string>();
    for (const day of schedule.days) {
      for (const item of day.items) {
        const block = TIKRAR_STEPS[item.stepIndex].completesBlock;
        if (block) next.set(`${item.page}-${block}`, day.date);
      }
    }

    const { rows: pending } = await pool.query<PendingRow>(
      `SELECT page_number, block_number, to_char(scheduled_date, 'YYYY-MM-DD') AS scheduled_date
       FROM public.tikrar_user_schedules
       WHERE user_id = $1 AND status <> 'completed'`,
      [t.user_id]
    );
    const { rows: completed } = await pool.query<{ k: string }>(
      `SELECT page_number || '-' || block_number AS k FROM public.tikrar_user_schedules
       WHERE user_id = $1 AND juz = $2 AND status = 'completed'`,
      [t.user_id, Number(t.juz)]
    );
    const completedKeys = new Set(completed.map((r) => r.k));
    const old = new Map(pending.map((r) => [`${r.page_number}-${r.block_number}`, r.scheduled_date]));
    const expected = [...next.entries()].filter(([k]) => !completedKeys.has(k));
    const changed =
      expected.filter(([k, d]) => old.get(k) !== d).length + [...old.keys()].filter((k) => !next.has(k)).length;

    const firstOld = [...old.values()].sort()[0] || '-';
    const firstNew = expected.map(([, d]) => d).sort()[0] || '-';
    console.log(
      `  ${String(t.user_id).slice(0, 8)} juz ${t.juz} hal ${t.start_page}–${t.end_page} • ${pace.label} • ` +
        `baris berubah ${changed}/${expected.length} • blok pending pertama ${firstOld} → ${firstNew}`
    );
    if (changed === 0) continue;
    usersChanged += 1;
    rowsChanged += changed;

    if (APPLY) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await replacePendingBlockSchedules(client, t.user_id, t.halaqah_id || null, Number(t.juz), schedule);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        console.error(`  ! gagal untuk ${String(t.user_id).slice(0, 8)}:`, (err as Error).message);
      } finally {
        client.release();
      }
    }
  }

  console.log('Pemetaan:', byPace);
  console.log(`${APPLY ? 'Ditulis' : 'Akan ditulis'}: ${usersChanged} thalibah, ${rowsChanged} baris blok berubah.`);
  await pool.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
