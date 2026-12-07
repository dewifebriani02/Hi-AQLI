const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');

// Use the project's installed TypeScript compiler; no additional test dependency.
require.extensions['.ts'] = (module, filename) => {
  const source = require('node:fs').readFileSync(filename, 'utf8');
  module._compile(
    ts.transpileModule(source, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText,
    filename
  );
};

const { TANBIHAT_MEETINGS } = require('../src/lib/tanbihat/data.ts');
const { initialProgress, transition, present } = require('../src/lib/tanbihat/progress.ts');
const segments = TANBIHAT_MEETINGS[0].segments;

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;
const FORBIDDEN_LECTURE_RE = /\b(pemateri|ustadz|miftah|transkrip|rekaman|daurah|peserta)\b/i;

test('module contains 60 book-style material-question pairs with Arabic script and zero lecture voice', () => {
  assert.equal(segments.length, 60);
  assert.equal(new Set(segments.map((s) => s.id)).size, 60);
  assert.equal(new Set(segments.map((s) => s.quiz.question)).size, 60);
  segments.forEach((s, i) => {
    assert.equal(s.number, i + 1);
    assert.ok(s.section && s.title);
    assert.ok(ARABIC_CHAR_RE.test(s.arabic_highlight), `Missing Arabic highlight in ${s.id}`);
    assert.ok(s.arabic_caption && s.arabic_caption.length > 5);
    assert.ok(ARABIC_CHAR_RE.test(s.materi_html), `Missing inline Arabic in ${s.id}`);
    assert.ok(s.key_takeaway && s.key_takeaway.length > 10);
    assert.equal(s.quiz.options.length, 4);
    assert.equal(new Set(s.quiz.options).size, 4);
    assert.ok(s.quiz.options.includes(s.quiz.correct));
    assert.ok(s.quiz.explanation && s.quiz.explanation.length > 10);
    assert.equal(
      FORBIDDEN_LECTURE_RE.test(JSON.stringify(s)),
      false,
      `Forbidden lecture-style word found in ${s.id}`
    );
  });
});

test('quiz payload withholds all study content, Arabic showcase, takeaway, and answer key', () => {
  const matView = present(initialProgress(), segments);
  assert.ok(matView.material && matView.arabicHighlight && matView.keyTakeaway);

  const state = transition(initialProgress(), 'start', undefined, segments);
  const restored = JSON.parse(JSON.stringify(state));
  const quizView = present(restored, segments);
  assert.deepEqual(
    Object.keys(quizView).sort(),
    ['phase', 'index', 'revision', 'total', 'answered', 'question', 'options'].sort()
  );
});

test('cannot skip materials, submit an invalid option, skip unanswered questions, or restart during quiz', () => {
  const initial = initialProgress();
  assert.throws(() => transition(initial, 'answer', segments[0].quiz.correct, segments));
  const quiz = transition(initial, 'start', null, segments);
  for (const action of ['next', 'restart', 'start']) {
    assert.throws(() => transition(quiz, action, null, segments));
  }
  assert.throws(() => transition(quiz, 'answer', 'invalid', segments));
});

test('complete 60 cycles, score first answers, reject duplicate submission, and restart', () => {
  let state = initialProgress();
  segments.forEach((segment, i) => {
    assert.equal(state.phase, 'material');
    assert.equal(state.index, i);
    state = transition(state, 'start', null, segments);
    const answer = i % 2 ? segment.quiz.correct : segment.quiz.options.find((a) => a !== segment.quiz.correct);
    state = transition(state, 'answer', answer, segments);
    assert.equal(present(state, segments).correct, Boolean(i % 2));
    assert.throws(() => transition(state, 'answer', answer, segments));
    state = transition(state, 'next', null, segments);
  });
  assert.equal(state.phase, 'complete');
  assert.equal(present(state, segments).score, 30);
  assert.equal(state.revision, 180);
  state = transition(state, 'restart', null, segments);
  assert.deepEqual(state, { ...initialProgress(), revision: 181 });
});
