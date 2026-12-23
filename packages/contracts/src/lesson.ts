export type GradeBand = '1-2' | '3-4' | '5-6';
export type LessonDifficulty = 'L' | 'M' | 'H';
export type PlanDuration = 20 | 25 | 30;

export const GRADE_BAND_DIFFICULTY: Record<GradeBand, LessonDifficulty> = {
  '1-2': 'L',
  '3-4': 'M',
  '5-6': 'H',
};

export const GRADE_BAND_OPTIONS: readonly { value: GradeBand; label: string; hint: string }[] = [
  { value: '1-2', label: '低年级（1–2 年级）', hint: '短句起步，每句最多 8 词' },
  { value: '3-4', label: '中年级（3–4 年级）', hint: '进阶短句，每句最多 12 词' },
  { value: '5-6', label: '高年级（5–6 年级）', hint: '完整表达，每句最多 16 词' },
];

export interface CapabilitiesResponse {
  generation: boolean;
  speech: boolean;
  aiImage: boolean;
  recordProtected: boolean;
  version: string;
}

export interface LessonGenerateRequest {
  story: string;
  gradeBand: GradeBand;
  sampleId?: string | undefined;
}

export interface LessonSentence {
  en: string;
  zh: string;
  illustration?: string | undefined;
  audioUrl?: string | undefined;
}

export interface LessonWord {
  word: string;
  meaning: string;
  sentenceIndex: number;
  illustration?: string | undefined;
  audioUrl?: string | undefined;
}

export interface LessonChoiceQuiz {
  prompt: string;
  options: string[];
  correct: number;
  wordIndex: number;
  hint: string;
}

export interface LessonMatchQuiz {
  wordIndices: number[];
  hint: string;
}

export interface LessonClozeQuiz {
  sentenceIndex: number;
  wordIndex: number;
  sentence: string;
  options: string[];
  correct: number;
  hint: string;
}

export interface LessonData {
  title: string;
  titleEn: string;
  gradeBand: GradeBand;
  difficulty: LessonDifficulty;
  source: 'sample' | 'custom';
  sampleId?: string | undefined;
  sentences: LessonSentence[];
  words: LessonWord[];
  choice: LessonChoiceQuiz;
  match: LessonMatchQuiz;
  cloze: LessonClozeQuiz;
  coverIllustration: string;
}

export interface LessonPlanStep {
  title: string;
  minutes: number;
  action: string;
  prompt: string;
  backup: string;
}

export interface LessonPlanRequest {
  theme: string;
  gradeBand: GradeBand;
  groupSize: number;
  minutes: PlanDuration;
  useAI: boolean;
}

export interface LessonPlanResponse {
  theme: string;
  gradeBand: GradeBand;
  groupSize: number;
  minutes: PlanDuration;
  source: 'ai' | 'template';
  steps: LessonPlanStep[];
}

export interface LessonImageRequest {
  titleEn: string;
  storyHint: string;
}

export interface LessonImageResponse {
  imageDataUrl: string;
}

export interface TtsRequest {
  text: string;
  slow?: boolean | undefined;
}

export interface AsrResponse {
  text: string;
}
