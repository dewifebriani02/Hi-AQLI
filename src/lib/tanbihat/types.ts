export interface TanbihatQuiz {
  question: string;
  options: string[];
  correct: string;
  explanation: string;
}

export interface TanbihatSegment {
  id: string;
  number: number;
  section: string;
  source_time: string;
  title: string;
  arabic_highlight?: string;
  arabic_caption?: string;
  materi_html: string;
  key_takeaway: string;
  quiz: TanbihatQuiz;
}

export interface TanbihatUpcomingMeeting {
  meeting_number: number;
  title: string;
  summary: string;
}
