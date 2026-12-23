const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  module._compile(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    filename
  );
};

const {
  IRAB_SURAH_LIST,
  IRAB_AYAT_DATA,
  IRAB_ORDERED_KEYS,
  getIrabFunctionMeaning,
  getIrabVersesBySurah,
  getIrabNavigation,
} = require('../src/lib/irab-data.ts');
const { generateIrabQuestions } = require('../src/lib/irab-quiz.ts');
const { QURAN_CHAPTERS } = require('../src/lib/quran-data.ts');

const ARABIC_RE = /[\u0600-\u06FF]/;
const LATIN_RE = /[A-Za-z]/;

test('QURAN_CHAPTERS name_arabic bebas dari karakter Latin korup di seluruh 114 surat', () => {
  assert.equal(QURAN_CHAPTERS.length, 114);
  for (const ch of QURAN_CHAPTERS) {
    assert.ok(ARABIC_RE.test(ch.name_arabic), `name_arabic kosong pada surat ${ch.id}`);
    assert.ok(!LATIN_RE.test(ch.name_arabic), `name_arabic mengandung huruf Latin pada surat ${ch.id}: ${ch.name_arabic}`);
  }
});

test('IRAB_SURAH_LIST mencakup Al-Fatihah dan QS. 103 s.d. 114 secara lengkap (13 surat, 67 ayat)', () => {
  const expectedIds = ['1', '103', '104', '105', '106', '107', '108', '109', '110', '111', '112', '113', '114'];
  assert.deepEqual(
    IRAB_SURAH_LIST.map((s) => s.id),
    expectedIds
  );

  let expectedTotalVerses = 0;
  for (const surah of IRAB_SURAH_LIST) {
    const ch = QURAN_CHAPTERS.find((c) => String(c.id) === surah.id);
    assert.ok(ch, `Chapter ${surah.id} tidak ditemukan di QURAN_CHAPTERS`);
    assert.equal(surah.totalAyat, ch.verses_count, `totalAyat surat ${surah.id} tidak cocok dengan QURAN_CHAPTERS`);

    const verses = getIrabVersesBySurah(surah.id);
    assert.equal(verses.length, surah.totalAyat, `Jumlah ayat tersedia untuk surat ${surah.id} belum lengkap`);
    verses.forEach((v, idx) => {
      assert.equal(v.ayat, idx + 1, `Urutan ayat tidak berurutan pada ${v.key}`);
      assert.equal(v.key, `${surah.id}:${idx + 1}`);
      assert.equal(v.totalAyatInSurah, surah.totalAyat);
    });
    expectedTotalVerses += surah.totalAyat;
  }

  assert.equal(expectedTotalVerses, 67);
  assert.equal(IRAB_ORDERED_KEYS.length, 67);
  assert.equal(new Set(IRAB_ORDERED_KEYS).size, 67);
  assert.equal(Object.keys(IRAB_AYAT_DATA).length, 67);
});

test('seluruh kata pada 67 ayat memiliki analisis Nahwu-Shorof lengkap dan kamus makna istilah terisi 100%', () => {
  for (const key of IRAB_ORDERED_KEYS) {
    const ayat = IRAB_AYAT_DATA[key];
    assert.ok(ayat, `Data ayat ${key} hilang`);
    assert.ok(ayat.translation.trim().length > 0, `Terjemahan kosong pada ${key}`);
    assert.ok(ayat.words.length >= 2, `Ayat ${key} minimal memiliki 2 segmen kata agar kuis bervariasi`);

    for (const w of ayat.words) {
      assert.ok(ARABIC_RE.test(w.word) && !LATIN_RE.test(w.word), `Kata Arab tidak valid pada ${key}: ${w.word}`);
      assert.ok(ARABIC_RE.test(w.wordArab) && !LATIN_RE.test(w.wordArab), `wordArab tidak valid pada ${key}: ${w.wordArab}`);
      assert.ok(ARABIC_RE.test(w.irabArab) && !LATIN_RE.test(w.irabArab), `irabArab tidak murni Arab pada ${key}: ${w.irabArab}`);

      for (const field of ['trans', 'meaning', 'irab', 'irabIndo', 'irabExplanation', 'shorof', 'function', 'color']) {
        assert.ok(typeof w[field] === 'string' && w[field].trim().length > 0, `Field ${field} kosong pada ${key} (${w.word})`);
      }
      assert.ok(!ARABIC_RE.test(w.irab), `Field irab transliterasi tercampur huruf Arab pada ${key}: ${w.irab}`);

      const shortMeaning = getIrabFunctionMeaning(w.function);
      assert.ok(shortMeaning.length > 0, `Istilah function "${w.function}" pada ${key} belum terdaftar di IRAB_TERM_MEANINGS`);
    }
  }
});

test('navigasi lintas ayat & lintas surat serta generator kuis 3 mode (runut, acak, variasi) valid untuk seluruh 67 ayat', () => {
  for (let i = 0; i < IRAB_ORDERED_KEYS.length; i++) {
    const key = IRAB_ORDERED_KEYS[i];
    const [surahId, ayatStr] = key.split(':');
    const nav = getIrabNavigation(surahId, ayatStr);
    assert.ok(nav.currentData && nav.currentData.key === key);

    if (i === 0) {
      assert.equal(nav.prevGlobal, null);
    } else {
      assert.equal(nav.prevGlobal.key, IRAB_ORDERED_KEYS[i - 1]);
    }
    if (i === IRAB_ORDERED_KEYS.length - 1) {
      assert.equal(nav.nextGlobal, null);
    } else {
      assert.equal(nav.nextGlobal.key, IRAB_ORDERED_KEYS[i + 1]);
    }

    for (const mode of ['runut', 'acak', 'variasi']) {
      const questions = generateIrabQuestions(surahId, ayatStr, mode);
      assert.equal(questions.length, nav.currentData.words.length);
      for (const q of questions) {
        assert.equal(q.options.length, 4, `Jumlah opsi kurang dari 4 pada ${key} (${mode})`);
        assert.equal(new Set(q.options).size, 4, `Opsi duplikat pada ${key} (${mode})`);
        assert.ok(q.options.includes(q.correct), `Jawaban benar tidak ada di opsi pada ${key} (${mode})`);
      }
    }
  }
});
