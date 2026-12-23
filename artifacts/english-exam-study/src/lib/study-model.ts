export type VocabularyItem = {
  id: string;
  term: string;
  meaningZh: string;
  partOfSpeech: string;
  example: string;
  exampleZh: string;
  isCustom: boolean;
  category: 'word' | 'phrase';
  favorite: boolean;
  tags: string[];
  unit: string;
};

export type MistakeCause = 'spelling' | 'meaning' | 'phrase' | 'listening';

export type MistakeRecord = {
  itemId: string;
  wrongCount: number;
  correctStreak: number;
  priority: number;
  nextReviewAt: string;
  lastWrongAt: string;
  causes: Partial<Record<MistakeCause, number>>;
};

export type ReviewState = {
  itemId: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lapseCount: number;
  lastReviewedAt?: string;
  nextReviewAt: string;
  lastQuality: number;
};

export type StudyLog = {
  date: string;
  reviewed: number;
  correct: number;
  seconds: number;
};

export type ExamResult = {
  date: string;
  score: number;
  total: number;
  seconds: number;
};

export type SavedData = {
  vocabulary: VocabularyItem[];
  mistakes: MistakeRecord[];
  reviews: ReviewState[];
  logs: StudyLog[];
  exams: ExamResult[];
  dailyGoal: number;
};

export type PracticeMode = 'textbook' | 'listening' | 'picture' | 'spelling' | 'translation';

export type PracticeChoice = {
  id: string;
  term: string;
  meaningZh: string;
  category: 'word' | 'phrase';
  visualCue: string;
};

export type Exercise = {
  section: string;
  prompt: string;
  answer: string;
  options: string[];
  explanation: string;
  itemId?: string;
  mode?: PracticeMode;
  choices?: PracticeChoice[];
  item?: VocabularyItem;
};

export type UserAnswer = {
  prompt: string;
  selected: string;
  answer: string;
  explanation: string;
};

export type ReviewQueueItem = {
  item: VocabularyItem;
  review: ReviewState;
  mistake?: MistakeRecord;
};

export type RecallPromptMode = 'english' | 'image';
