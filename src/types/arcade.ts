export type ViewId =
  | 'home'
  | 'math-hub'
  | 'tables-select'
  | 'factors-select'
  | 'tables-game'
  | 'factors-game'
  | 'evs-setup'
  | 'evs-game';

export interface CompletedTableRecord {
  bestStars: number;
  bestScore: number;
  completions: number;
  lastCompletedAt: number;
}

export interface CompletedFactorRecord {
  bestStars: number;
  bestScore: number;
}

export interface UserProfile {
  id: string;
  name: string;
  avatar: string;
  activeTables: number[];
  totalPoints: number;
  totalStars: number;
  completedTables: Record<string, CompletedTableRecord>;
  completedFactors: Record<string, CompletedFactorRecord>;
  evsLastText: string;
  evsBestScore: number;
}

export interface AppData {
  activeProfileId: string;
  profiles: UserProfile[];
}

export interface SkipSequenceItem {
  value: number;
  isBlank: boolean;
  solved: boolean;
}

export interface FactorSlot {
  value: number;
  isBlank: boolean;
  solved: boolean;
}

export type FactorQuestion =
  | {
      type: 'pairs';
      target: number;
      isExtended: boolean;
      givenFactor: number;
      answer: number;
    }
  | {
      type: 'spotter';
      target: number;
      isExtended: boolean;
      trueFactors: number[];
      pickedFactors: number[];
      options: number[];
    }
  | {
      type: 'complete' | 'all';
      target: number;
      isExtended: boolean;
      slots: FactorSlot[];
    };

export interface EvsExercise {
  before: string;
  after: string;
  answer: string;
  options: string[];
}

export interface RoundSummaryModalData {
  badge: string;
  title: string;
  stars: number;
  roundScore: number;
  accuracy: number;
  isFinal: boolean;
  totalScore: number;
  totalStars: number;
  maxStars: number;
  unlockMessage: string;
  primaryLabel: string;
  secondaryLabel?: string;
}
