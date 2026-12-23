import type { GradeBand } from './lesson.js';

export interface PilotRecord {
  id: string;
  createdAt: string;
  gradeBand: GradeBand;
  childCount: number;
  storyCount: number;
  preAvg: number | null;
  postAvg: number | null;
  note: string;
}

export interface PilotIteration {
  id: string;
  createdAt: string;
  version: string;
  feedback: string;
  changeSummary: string;
}

export interface PilotImpactSummary {
  totals: {
    children: number;
    classes: number;
    stories: number;
  };
  wordGain: {
    preAvg: number | null;
    postAvg: number | null;
    delta: number | null;
    measuredClasses: number;
  };
  trainedVolunteers: number;
  iterations: {
    count: number;
    items: PilotIteration[];
  };
  records: PilotRecord[];
}

export interface PilotRecordInput {
  code: string;
  gradeBand: GradeBand;
  childCount: number;
  storyCount: number;
  preAvg?: number | null | undefined;
  postAvg?: number | null | undefined;
  note?: string | undefined;
}

export interface PilotMetaInput {
  code: string;
  trainedVolunteers?: number | undefined;
  iteration?:
    | {
        version: string;
        feedback: string;
        changeSummary: string;
      }
    | undefined;
}
