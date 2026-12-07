import type { TanbihatSegment } from './types';

export type Progress = {
  phase: 'material' | 'quiz' | 'feedback' | 'complete';
  index: number;
  answers: string[];
  revision: number;
};

export const initialProgress = (): Progress => ({
  phase: 'material',
  index: 0,
  answers: [],
  revision: 0,
});

export function transition(
  state: Progress,
  action: string,
  answer: unknown,
  segments: TanbihatSegment[]
): Progress {
  const next = { ...state, revision: state.revision + 1 };
  if (action === 'start' && state.phase === 'material') {
    return { ...next, phase: 'quiz' };
  }
  if (
    action === 'answer' &&
    state.phase === 'quiz' &&
    typeof answer === 'string' &&
    segments[state.index]?.quiz.options.includes(answer)
  ) {
    return { ...next, answers: [...state.answers, answer], phase: 'feedback' };
  }
  if (action === 'next' && state.phase === 'feedback') {
    return state.index + 1 >= segments.length
      ? { ...next, phase: 'complete' }
      : { ...next, index: state.index + 1, phase: 'material' };
  }
  if (action === 'restart' && state.phase === 'complete') {
    return { ...initialProgress(), revision: next.revision };
  }
  throw new Error('Langkah tidak valid. Muat ulang progres terbaru.');
}

export function present(state: Progress, segments: TanbihatSegment[]) {
  const safeIndex = Math.min(Math.max(0, state.index || 0), Math.max(0, segments.length - 1));
  const segment = segments[safeIndex];
  const common = {
    phase: state.phase,
    index: safeIndex,
    revision: state.revision,
    total: segments.length,
    answered: state.answers.length,
  };

  // Do not send study text, Arabic showcase, takeaway, or answer keys while the user is answering.
  if (state.phase === 'quiz') {
    return {
      ...common,
      phase: 'quiz' as const,
      question: segment.quiz.question,
      options: segment.quiz.options,
    };
  }

  if (state.phase === 'material') {
    return {
      ...common,
      phase: 'material' as const,
      title: segment.title,
      section: segment.section,
      arabicHighlight: segment.arabic_highlight,
      arabicCaption: segment.arabic_caption,
      material: segment.materi_html,
      keyTakeaway: segment.key_takeaway,
    };
  }

  if (state.phase === 'feedback') {
    const selectedAnswer = state.answers[safeIndex] ?? '';
    return {
      ...common,
      phase: 'feedback' as const,
      correct: selectedAnswer === segment.quiz.correct,
      selectedAnswer,
      answer: segment.quiz.correct,
      explanation: segment.quiz.explanation,
      title: segment.title,
      section: segment.section,
      arabicHighlight: segment.arabic_highlight,
      arabicCaption: segment.arabic_caption,
    };
  }

  return {
    ...common,
    phase: 'complete' as const,
    score: state.answers.filter((answer, i) => answer === segments[i]?.quiz.correct).length,
  };
}
