const test = require('node:test');
const assert = require('node:assert/strict');
const ts = require('typescript');
// Use the project's installed TypeScript compiler; no additional test dependency.
require.extensions['.ts'] = (module, filename) => {
  const source = require('node:fs').readFileSync(filename, 'utf8');
  module._compile(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText, filename);
};
const { TANBIHAT_MEETINGS } = require('../src/lib/tanbihat/data.ts');
const { initialProgress, transition, present } = require('../src/lib/tanbihat/progress.ts');
const segments = TANBIHAT_MEETINGS[0].segments;
test('meeting contains exactly 60 unique, sourced material-question pairs', () => {
  assert.equal(segments.length, 60);
  assert.equal(new Set(segments.map(s => s.id)).size, 60);
  assert.equal(new Set(segments.map(s => s.quiz.question)).size, 60);
  segments.forEach((s, i) => {
    assert.equal(s.number, i + 1); assert.ok(s.source_time); assert.ok(s.materi_html);
    assert.equal(s.quiz.options.length, 4); assert.equal(new Set(s.quiz.options).size, 4);
    assert.ok(s.quiz.options.includes(s.quiz.correct));
  });
});
test('quiz payload contains neither study content nor answer key, including after reload', () => {
  const state = transition(initialProgress(), 'start', undefined, segments);
  const restored = JSON.parse(JSON.stringify(state));
  assert.deepEqual(Object.keys(present(restored, segments)).sort(), ['phase','index','revision','total','answered','question','options'].sort());
});
test('cannot skip materials, submit an invalid option, skip unanswered questions, or restart during quiz', () => {
  const initial = initialProgress();
  assert.throws(() => transition(initial, 'answer', segments[0].quiz.correct, segments));
  const quiz = transition(initial, 'start', null, segments);
  for (const action of ['next','restart','start']) assert.throws(() => transition(quiz, action, null, segments));
  assert.throws(() => transition(quiz, 'answer', 'invalid', segments));
});
test('complete 60 cycles, score first answers, reject duplicate submission, and restart', () => {
  let state = initialProgress();
  segments.forEach((segment, i) => {
    assert.equal(state.phase, 'material'); assert.equal(state.index, i);
    state = transition(state, 'start', null, segments);
    const answer = i % 2 ? segment.quiz.correct : segment.quiz.options.find(a => a !== segment.quiz.correct);
    state = transition(state, 'answer', answer, segments);
    assert.equal(present(state, segments).correct, Boolean(i % 2));
    assert.throws(() => transition(state, 'answer', answer, segments));
    state = transition(state, 'next', null, segments);
  });
  assert.equal(state.phase, 'complete'); assert.equal(present(state, segments).score, 30);
  assert.equal(state.revision, 180);
  state = transition(state, 'restart', null, segments);
  assert.deepEqual(state, { ...initialProgress(), revision: 181 });
});
