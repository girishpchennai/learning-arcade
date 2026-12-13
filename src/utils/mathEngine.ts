import { FactorQuestion, SkipSequenceItem, UserProfile } from '../types/arcade';

export interface SkipRoundConfig {
  number: number;
  title: string;
  badge: string;
  length: number;
  blanks: number;
  allBlanks: boolean;
  getStartMultiple: () => number;
}

export const SKIP_ROUNDS: SkipRoundConfig[] = [
  {
    number: 1,
    title: 'Round 1: Warm-Up',
    badge: 'Round 1 of 4',
    length: 6,
    blanks: 2,
    allBlanks: false,
    getStartMultiple: () => (Math.random() < 0.65 ? 1 : 2),
  },
  {
    number: 2,
    title: 'Round 2: Middle',
    badge: 'Round 2 of 4',
    length: 7,
    blanks: 3,
    allBlanks: false,
    getStartMultiple: () => [1, 2, 3, 4][Math.floor(Math.random() * 4)],
  },
  {
    number: 3,
    title: 'Round 3: Challenge',
    badge: 'Round 3 of 4',
    length: 8,
    blanks: 4,
    allBlanks: false,
    getStartMultiple: () => [1, 2, 3][Math.floor(Math.random() * 3)],
  },
  {
    number: 4,
    title: 'Round 4: Full Series',
    badge: 'Round 4 of 4',
    length: 10,
    blanks: 10,
    allBlanks: true,
    getStartMultiple: () => 1,
  },
];

export interface FactorRoundConfig {
  number: number;
  title: string;
  badge: string;
  type: 'pairs' | 'spotter' | 'complete' | 'all';
}

export const FACTOR_ROUNDS: FactorRoundConfig[] = [
  { number: 1, title: 'Round 1: Factor Pairs', badge: 'Round 1 of 4', type: 'pairs' },
  { number: 2, title: 'Round 2: Factor Spotter', badge: 'Round 2 of 4', type: 'spotter' },
  { number: 3, title: 'Round 3: Complete the Factors', badge: 'Round 3 of 4', type: 'complete' },
  { number: 4, title: 'Round 4: All Factors Builder', badge: 'Round 4 of 4', type: 'all' },
];

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildSkipSequence(step: number, config: SkipRoundConfig): SkipSequenceItem[] {
  let startMult = config.getStartMultiple();
  const maxStart = 10 - (config.length - 1);
  if (startMult > maxStart) startMult = Math.max(1, maxStart);

  const values: number[] = [];
  for (let i = 0; i < config.length; i++) {
    values.push((startMult + i) * step);
  }

  if (config.allBlanks) {
    return values.map((v) => ({ value: v, isBlank: true, solved: false }));
  }

  const candidates: number[] = [];
  for (let i = 1; i < config.length; i++) candidates.push(i);
  const blankIndices = new Set(shuffle(candidates).slice(0, config.blanks));

  return values.map((v, idx) => ({
    value: v,
    isBlank: blankIndices.has(idx),
    solved: !blankIndices.has(idx),
  }));
}

export function getFactors(n: number): number[] {
  const res: number[] = [];
  for (let i = 1; i <= n; i++) {
    if (n % i === 0) res.push(i);
  }
  return res;
}

export interface AdaptiveFactorPool {
  standard: number[];
  extended: number[];
  combined: number[];
  hasExtended: boolean;
}

export function getAdaptiveFactorPool(
  profile: UserProfile,
  base: number | 'mixed'
): AdaptiveFactorPool {
  const bases = base === 'mixed' ? profile.activeTables : [base];
  const standardSet = new Set<number>();
  const extendedSet = new Set<number>();

  bases.forEach((b) => {
    for (let m = 1; m <= 10; m++) {
      standardSet.add(b * m);
    }
    if (profile.completedTables[String(b)]) {
      for (let m = 11; m <= 20; m++) {
        extendedSet.add(b * m);
      }
    }
  });

  const standard = Array.from(standardSet).sort((a, b) => a - b);
  const extended = Array.from(extendedSet).sort((a, b) => a - b);
  return {
    standard,
    extended,
    combined: Array.from(new Set([...standard, ...extended])).sort((a, b) => a - b),
    hasExtended: extended.length > 0,
  };
}

function pickAdaptiveTargets(
  poolObj: AdaptiveFactorPool,
  count: number,
  filterFn: ((n: number) => boolean) | null = null
): Array<{ value: number; isExtended: boolean }> {
  const std = filterFn ? poolObj.standard.filter(filterFn) : poolObj.standard;
  const ext = filterFn ? poolObj.extended.filter(filterFn) : poolObj.extended;

  if (ext.length > 0) {
    const extCount = Math.min(ext.length, Math.ceil(count * 0.6));
    const chosenExt = shuffle(ext).slice(0, extCount);
    const remainingNeed = count - chosenExt.length;
    const restPool = shuffle([...std, ...ext.filter((n) => !chosenExt.includes(n))]);
    return shuffle([...chosenExt, ...restPool.slice(0, remainingNeed)]).map((val) => ({
      value: val,
      isExtended: poolObj.extended.includes(val),
    }));
  }

  const chosenStd = shuffle(std.length > 0 ? std : poolObj.combined).slice(0, count);
  return chosenStd.map((val) => ({ value: val, isExtended: false }));
}

export function buildFactorRoundQuestions(
  profile: UserProfile,
  factorBase: number | 'mixed',
  roundIdx: number
): FactorQuestion[] {
  const poolObj = getAdaptiveFactorPool(profile, factorBase);
  const type = FACTOR_ROUNDS[roundIdx].type;

  if (type === 'pairs') {
    const picked = pickAdaptiveTargets(poolObj, 4);
    return picked.map(({ value: target, isExtended }) => {
      const factors = getFactors(target);
      const nonTrivial = factors.filter((f) => f !== 1 && f !== target);
      let givenFactor: number;
      if (typeof factorBase === 'number' && target % factorBase === 0 && Math.random() < 0.65) {
        givenFactor = factorBase;
      } else if (nonTrivial.length > 0) {
        givenFactor = nonTrivial[Math.floor(Math.random() * nonTrivial.length)];
      } else {
        givenFactor = Math.random() < 0.5 ? 1 : target;
      }
      return {
        type: 'pairs',
        target,
        isExtended,
        givenFactor,
        answer: target / givenFactor,
      };
    });
  }

  if (type === 'spotter') {
    const picked = pickAdaptiveTargets(poolObj, 3, (n) => {
      const c = getFactors(n).length;
      return c >= 3 && c <= 10;
    });
    return picked.map(({ value: target, isExtended }) => {
      const trueFactors = getFactors(target);
      const factorSet = new Set(trueFactors);
      const distractors = new Set<number>();

      let tries = 0;
      while (distractors.size < Math.max(4, 10 - trueFactors.length) && tries < 100) {
        tries++;
        const candidate = Math.floor(Math.random() * Math.min(Math.max(target - 1, 10), 35)) + 2;
        if (!factorSet.has(candidate)) distractors.add(candidate);
      }
      let extra = 2;
      while (distractors.size < 4) {
        if (!factorSet.has(extra)) distractors.add(extra);
        extra++;
      }

      const options = Array.from(new Set([...trueFactors, ...distractors])).sort((a, b) => a - b);
      return {
        type: 'spotter',
        target,
        isExtended,
        trueFactors,
        pickedFactors: [],
        options,
      };
    });
  }

  if (type === 'complete') {
    const picked = pickAdaptiveTargets(poolObj, 3, (n) => {
      const c = getFactors(n).length;
      return c >= 4 && c <= 10;
    });
    return picked.map(({ value: target, isExtended }) => {
      const factors = getFactors(target);
      const blankCount = Math.max(2, Math.floor(factors.length / 2));
      const indices = shuffle(factors.map((_, i) => i)).slice(0, blankCount);
      const blankSet = new Set(indices);
      return {
        type: 'complete',
        target,
        isExtended,
        slots: factors.map((val, i) => ({
          value: val,
          isBlank: blankSet.has(i),
          solved: !blankSet.has(i),
        })),
      };
    });
  }

  // Round 4: All factors blank
  const picked = pickAdaptiveTargets(poolObj, 2, (n) => {
    const c = getFactors(n).length;
    return c >= 3 && c <= 8;
  });
  return picked.map(({ value: target, isExtended }) => {
    const factors = getFactors(target);
    return {
      type: 'all',
      target,
      isExtended,
      slots: factors.map((val) => ({
        value: val,
        isBlank: true,
        solved: false,
      })),
    };
  });
}
