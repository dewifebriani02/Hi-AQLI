const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = require('node:fs').readFileSync(filename, 'utf8');
  module._compile(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    filename
  );
};

const dd = require('../src/lib/doa-dzikir/index.ts');
const hafalan = require('../src/lib/doa-dzikir/hafalan.ts');

const clone = (o) => JSON.parse(JSON.stringify(o));
const seed3 = dd.getItem('doa-kebaikan-dunia-akhirat'); // 3 penggalan
const seed1 = {
  ...clone(seed3),
  id: 'uji-satu-penggalan',
  judul: 'Doa Satu Penggalan',
  penggalan: [clone(seed3.penggalan[0])],
};

test('konstanta hafalan sesuai spesifikasi T5 dan HAFALAN_ENABLED menyala', () => {
  assert.equal(dd.HAFALAN_ENABLED, true);
  assert.equal(hafalan.TARGET_PENGGALAN, 20);
  assert.equal(hafalan.TARGET_GABUNG, 10);
  assert.equal(hafalan.TARGET_MURAJAAH, 5);
  assert.equal(hafalan.BLUR_SETELAH, 0.5);
  assert.equal(hafalan.LULUS_PERSEN, 80);
  assert.equal(hafalan.POIN_LULUS_HAFALAN, 10);
});

test('buildSteps: 1 penggalan dan 3 penggalan menghasilkan urutan langkah yang tepat (varian pagi)', () => {
  const s1 = hafalan.buildSteps(seed1);
  assert.deepEqual(
    s1.map((s) => s.key),
    ['pahami', 'p1', 'ujian']
  );
  assert.equal(s1[1].target, 20);
  assert.deepEqual(s1[1].penggalanIndices, [0]);

  const denganPetang = {
    ...clone(seed3),
    penggalanPetang: clone(seed3.penggalan).map((p) => ({ ...p, arab: `${p.arab} مساء` })),
  };
  const s3 = hafalan.buildSteps(denganPetang);
  assert.deepEqual(
    s3.map((s) => s.key),
    ['pahami', 'p1', 'p2', 'g1_2', 'p3', 'g1_3', 'ujian']
  );
  assert.deepEqual(
    s3.map((s) => s.target),
    [1, 20, 20, 10, 20, 10, 1]
  );
  assert.deepEqual(s3[3].penggalanIndices, [0, 1]);
  assert.deepEqual(s3[5].penggalanIndices, [0, 1, 2]);
  assert.equal(hafalan.getLastGabungStepKey(seed3), 'g1_3');
  assert.equal(hafalan.getLastGabungStepKey(seed1), 'p1');
});

test('urutan buka langkah berurutan, validasi batas hitungan, blur 50%, dan ulang tanpa mengurangi hitungan', () => {
  const steps = hafalan.buildSteps(seed3);
  let prog = hafalan.createEmptyHafalanProgress(seed3.id);

  // Awal: hanya `pahami` (indeks 0) yang terbuka
  assert.equal(hafalan.isStepUnlocked(steps, 0, prog), true);
  assert.equal(hafalan.isStepUnlocked(steps, 1, prog), false);
  assert.equal(hafalan.getActiveStep(seed3, prog).key, 'pahami');

  // Menolak melompati `pahami` langsung ke `p1`
  const lompat = hafalan.applyHafalanPatch(seed3, prog, { stepKey: 'p1', count: 1 });
  assert.equal(lompat.ok, false);

  // Menolak stepKey tak dikenal dan count di luar 0..target*3
  assert.equal(hafalan.validateHafalanPatch(seed3, { stepKey: 'p99', count: 1 }).ok, false);
  assert.equal(hafalan.validateHafalanPatch(seed3, { stepKey: 'pahami', count: 1 }).ok, false);
  assert.equal(hafalan.validateHafalanPatch(seed3, { stepKey: 'p1', count: -1 }).ok, false);
  assert.equal(hafalan.validateHafalanPatch(seed3, { stepKey: 'p1', count: 61 }).ok, false);
  assert.equal(hafalan.validateHafalanPatch(seed3, { stepKey: 'p1', count: 60 }).ok, true);
  assert.equal(hafalan.validateHafalanPatch(seed3, { stepKey: 'g1_2', count: 31 }).ok, false);
  assert.equal(hafalan.validateHafalanPatch(seed3, { stepKey: 'g1_2', count: 30 }).ok, true);

  // Blur tepat mulai 0.5 * target
  assert.equal(hafalan.shouldBlurAtCount(9, 20), false);
  assert.equal(hafalan.shouldBlurAtCount(10, 20), true);
  assert.equal(hafalan.shouldBlurAtCount(4, 10), false);
  assert.equal(hafalan.shouldBlurAtCount(5, 10), true);

  // Tandai `pahami` selesai -> `p1` terbuka, `p2` masih terkunci
  let res = hafalan.applyHafalanPatch(seed3, prog, { understood: true });
  assert.equal(res.ok, true);
  prog = res.progress;
  assert.equal(hafalan.isStepUnlocked(steps, 1, prog), true);
  assert.equal(hafalan.isStepUnlocked(steps, 2, prog), false);

  // Selesaikan p1 -> p2 -> g1_2 -> p3 -> g1_3 secara berurutan
  for (const [key, target] of [
    ['p1', 20],
    ['p2', 20],
    ['g1_2', 10],
    ['p3', 20],
    ['g1_3', 10],
  ]) {
    const idx = steps.findIndex((s) => s.key === key);
    assert.equal(hafalan.isStepUnlocked(steps, idx, prog), true, `${key} harus sudah terbuka`);
    assert.equal(hafalan.isStepUnlocked(steps, idx + 1, prog), false, `langkah sesudah ${key} belum boleh terbuka`);
    res = hafalan.applyHafalanPatch(seed3, prog, { stepKey: key, count: target });
    assert.equal(res.ok, true);
    prog = res.progress;
  }

  // Semua langkah pra-ujian selesai -> status otomatis `ujian` (100%)
  assert.equal(hafalan.arePreQuizStepsComplete(seed3, prog), true);
  assert.equal(prog.status, 'ujian');
  assert.equal(hafalan.computePreQuizPercent(seed3, prog), 100);
  assert.equal(hafalan.getActiveStep(seed3, prog).key, 'ujian');

  // Mengulang langkah selesai dengan angka lebih kecil tidak mengurangi hitungan tersimpan
  const ulang = hafalan.applyHafalanPatch(seed3, prog, { stepKey: 'p1', count: 3 });
  assert.equal(ulang.ok, true);
  assert.equal(ulang.progress.stepCounts.p1, 20);
  assert.equal(ulang.progress.status, 'ujian');
});

test('buildQuiz: deterministik untuk seed yang sama dan jumlah soal mengikuti rumus', () => {
  const qA = hafalan.buildQuiz(seed3, 'seed-42');
  const qB = hafalan.buildQuiz(seed3, 'seed-42');
  const qC = hafalan.buildQuiz(seed3, 'seed-99');

  assert.deepEqual(qA, qB, 'seed yang sama harus menghasilkan soal & urutan opsi identik');
  assert.notDeepEqual(qA, qC, 'seed berbeda menghasilkan variasi soal/urutan berbeda');

  // seed3 punya 10 kata unik -> min(12, max(5, 20)) = 12 soal, dibagi rata 4 jenis (3+3+3+3)
  assert.equal(hafalan.countUniqueWords(seed3), 10);
  assert.equal(qA.length, 12);
  const byKind = qA.reduce((acc, q) => ({ ...acc, [q.kind]: (acc[q.kind] || 0) + 1 }), {});
  assert.deepEqual(byKind, {
    lengkapi_lafaz: 3,
    urutkan_penggalan: 3,
    arti_kata: 3,
    terjemah_penggalan: 3,
  });

  // seed1 (1 penggalan, 5 kata unik -> min(12, max(5, 10)) = 10 soal) tidak boleh memuat `urutkan_penggalan`
  const q1 = hafalan.buildQuiz(seed1, 'seed-1');
  assert.equal(q1.length, 10);
  assert.equal(q1.some((q) => q.kind === 'urutkan_penggalan'), false);

  // Mode murajaah: tepat 3 soal acak
  const qMurajaah = hafalan.buildQuiz(seed3, 'murajaah-1', { count: 3 });
  assert.equal(qMurajaah.length, 3);
});

test('setiap soal punya tepat satu jawaban benar dan seluruh opsi unik pada semua butir seed', () => {
  const testItems = [...dd.DZIKIR_ITEMS, seed1];
  for (const item of testItems) {
    for (const seed of ['alpha', 'beta', '20261221']) {
      const questions = hafalan.buildQuiz(item, seed);
      assert.ok(questions.length >= 5 && questions.length <= 12);

      questions.forEach((q, idx) => {
        // 1. Opsi selalu unik
        const normOpts = q.options.map((o) => o.trim());
        assert.equal(
          new Set(normOpts).size,
          q.options.length,
          `Opsi duplikat pada ${item.id} (${seed}) soal #${idx + 1} (${q.kind})`
        );

        if (q.kind === 'urutkan_penggalan') {
          assert.ok(item.penggalan.length >= 3);
          assert.ok(Array.isArray(q.correct));
          assert.equal(q.correct.length, q.options.length);
          assert.equal(new Set(q.correct).size, q.options.length);
          // Tidak boleh sudah terurut [0, 1, 2, ...]
          assert.equal(
            q.correct.every((v, i) => v === i),
            false,
            'urutkan_penggalan harus teracak'
          );

          // Hanya permutasi `q.correct` yang dinilai benar
          const rightGrade = hafalan.gradeQuiz([q], [q.correct]);
          assert.equal(rightGrade.correctCount, 1);

          const swapped = [...q.correct];
          [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
          const wrongGrade = hafalan.gradeQuiz([q], [swapped]);
          assert.equal(wrongGrade.correctCount, 0);
        } else {
          // Pilihan ganda: tepat 4 opsi, tepat 1 indeks jawaban benar
          assert.equal(q.options.length, 4);
          assert.equal(typeof q.correct, 'number');
          assert.ok(q.correct >= 0 && q.correct < 4);

          const matchingOptions = [0, 1, 2, 3].filter(
            (optIdx) => hafalan.gradeQuiz([q], [optIdx]).correctCount === 1
          );
          assert.deepEqual(matchingOptions, [q.correct]);

          // Menjawab dengan teks opsi yang benar juga diterima
          assert.equal(hafalan.gradeQuiz([q], { [q.id]: q.options[q.correct] }).correctCount, 1);
        }
      });

      // Menjawab semua soal dengan kunci `q.correct` menghasilkan skor 100% dan lulus
      const allRight = questions.map((q) => q.correct);
      const fullGrade = hafalan.gradeQuiz(questions, allRight);
      assert.equal(fullGrade.score, 100);
      assert.equal(fullGrade.passed, true);
      assert.equal(fullGrade.wrongResults.length, 0);
    }
  }
});

test('penilaian 80% tepat di batas dan pengelompokan Hafalanku mengurutkan murajaah terlama', () => {
  // Uji batas presisi 80% pada evaluateScorePercent
  assert.deepEqual(hafalan.evaluateScorePercent(4, 5), { score: 80, passed: true });
  assert.deepEqual(hafalan.evaluateScorePercent(3, 5), { score: 60, passed: false });
  assert.deepEqual(hafalan.evaluateScorePercent(8, 10), { score: 80, passed: true });
  assert.deepEqual(hafalan.evaluateScorePercent(7, 10), { score: 70, passed: false });
  // 159/200 = 79.5% -> walaupun Math.round(79.5) = 80, tidak boleh lulus karena < 80%
  assert.equal(hafalan.evaluateScorePercent(159, 200).passed, false);
  assert.equal(hafalan.evaluateScorePercent(160, 200).passed, true);

  // Uji batas presisi 80% langsung pada gradeQuiz dengan 10 soal
  const q10 = hafalan.buildQuiz(seed1, 'batas-80');
  assert.equal(q10.length, 10);
  const ans8 = q10.map((q, i) => (i < 8 ? q.correct : -1));
  const g8 = hafalan.gradeQuiz(q10, ans8);
  assert.equal(g8.correctCount, 8);
  assert.equal(g8.score, 80);
  assert.equal(g8.passed, true);
  assert.equal(g8.wrongResults.length, 2);

  const ans7 = q10.map((q, i) => (i < 7 ? q.correct : -1));
  const g7 = hafalan.gradeQuiz(q10, ans7);
  assert.equal(g7.correctCount, 7);
  assert.equal(g7.score, 70);
  assert.equal(g7.passed, false);
  assert.equal(g7.wrongResults.length, 3);

  // Uji groupHafalanEntries: `sudahHafal` urut dari `lastMurajaahAt` paling lama (null paling atas)
  const [itA, itB, itC, itD, itE] = dd.DZIKIR_ITEMS;
  const grouped = hafalan.groupHafalanEntries(dd.DZIKIR_ITEMS, {
    [itA.id]: {
      ...hafalan.createEmptyHafalanProgress(itA.id),
      understood: true,
      stepCounts: { p1: 10 },
      status: 'belajar',
    },
    [itB.id]: {
      ...hafalan.createEmptyHafalanProgress(itB.id),
      understood: true,
      stepCounts: Object.fromEntries(
        hafalan
          .buildSteps(itB)
          .filter((s) => s.kind === 'penggalan' || s.kind === 'gabung')
          .map((s) => [s.key, s.target])
      ),
      status: 'belajar',
    },
    [itC.id]: {
      ...hafalan.createEmptyHafalanProgress(itC.id),
      understood: true,
      status: 'hafal',
      hafalAt: '2026-12-10T00:00:00Z',
      lastMurajaahAt: '2026-12-19T00:00:00Z',
    },
    [itD.id]: {
      ...hafalan.createEmptyHafalanProgress(itD.id),
      understood: true,
      status: 'hafal',
      hafalAt: '2026-12-12T00:00:00Z',
      lastMurajaahAt: null,
    },
    [itE.id]: {
      ...hafalan.createEmptyHafalanProgress(itE.id),
      understood: true,
      status: 'hafal',
      hafalAt: '2026-12-11T00:00:00Z',
      lastMurajaahAt: '2026-12-15T00:00:00Z',
    },
  });

  assert.deepEqual(
    grouped.sedangDihafal.map((e) => e.item.id),
    [itA.id]
  );
  assert.ok(grouped.sedangDihafal[0].percent > 0 && grouped.sedangDihafal[0].percent < 100);
  assert.deepEqual(
    grouped.siapUjian.map((e) => e.item.id),
    [itB.id]
  );
  assert.deepEqual(
    grouped.sudahHafal.map((e) => e.item.id),
    [itD.id, itE.id, itC.id]
  );
});
