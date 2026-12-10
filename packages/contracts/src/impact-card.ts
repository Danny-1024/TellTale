export interface ImpactRow {
  ref: string;
  role: 'lead' | 'partner';
  order: 'first' | 'second' | 'none';
  pre: string;
  post: string;
  delayed: string;
  reason: string;
  followId: string;
  options: { sessionId: string; activityId: string }[];
  due: boolean;
}
export interface ImpactNote {
  size: number;
  mode: 'personal' | 'standard';
  early: boolean;
  issue: string;
  observations: ('yes' | 'no' | 'unknown' | 'declined')[];
  stories: number;
  works: number;
  paper: boolean;
  minutes: number;
}
export interface ImpactCard {
  sessionId: string;
  activityId: string;
  source: 'test' | 'pilot';
  version: number;
  words: { en: string; zh: string }[];
  wordVersion: string;
  rows: ImpactRow[];
  games: number;
  note: ImpactNote | null;
  history: { version: number; reason: string; at: number }[];
}
