import { EvsExercise } from '../types/arcade';
import { shuffle } from './mathEngine';

const EVS_STOP_WORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'am', 'be', 'been', 'being',
  'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or', 'but', 'a', 'an',
  'it', 'its', 'they', 'them', 'their', 'we', 'our', 'you', 'your',
  'this', 'that', 'these', 'those', 'with', 'from', 'by', 'as',
  'have', 'has', 'had', 'can', 'will', 'would', 'could', 'into',
  'through', 'all', 'own', 'up', 'down', 'also', 'very',
]);

const EVS_FALLBACK_BANK = [
  'sunlight', 'water', 'oxygen', 'leaves', 'roots', 'soil', 'minerals',
  'clouds', 'rainfall', 'evaporation', 'energy', 'shelter', 'habitat',
  'seeds', 'stem', 'flowers', 'forest', 'rivers', 'vapour', 'plants',
];

export function buildEvsExercisesFromText(rawText: string): EvsExercise[] {
  const sentences = rawText
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.split(/\s+/).length >= 4);

  if (sentences.length === 0) return [];

  const extracted: Array<{ before: string; after: string; answer: string; options: string[] }> = [];
  const allKeyWords: string[] = [];

  sentences.slice(0, 6).forEach((sentence) => {
    const tokenMatches = [...sentence.matchAll(/\b([A-Za-z]{3,})\b/g)];
    const candidates = tokenMatches
      .map((m) => ({ word: m[1], index: m.index ?? 0 }))
      .filter((item) => !EVS_STOP_WORDS.has(item.word.toLowerCase()));

    const pool =
      candidates.length > 0
        ? candidates
        : tokenMatches.map((m) => ({ word: m[1], index: m.index ?? 0 }));
    if (pool.length === 0) return;

    const sorted = [...pool].sort((a, b) => b.word.length - a.word.length);
    const topSlice = sorted.slice(0, Math.min(3, sorted.length));
    const chosen = topSlice[Math.floor(Math.random() * topSlice.length)];

    allKeyWords.push(chosen.word.toLowerCase());
    extracted.push({
      before: sentence.slice(0, chosen.index),
      after: sentence.slice(chosen.index + chosen.word.length),
      answer: chosen.word,
      options: [],
    });
  });

  extracted.forEach((item) => {
    const ansLower = item.answer.toLowerCase();
    const distractors = new Set<string>();

    for (const w of shuffle(allKeyWords.filter((w) => w !== ansLower))) {
      if (distractors.size >= 3) break;
      distractors.add(w);
    }

    for (const w of shuffle(EVS_FALLBACK_BANK)) {
      if (distractors.size >= 3) break;
      if (w !== ansLower) distractors.add(w);
    }

    const formatOption = (word: string) =>
      item.answer[0] === item.answer[0].toUpperCase()
        ? word.charAt(0).toUpperCase() + word.slice(1)
        : word;

    item.options = shuffle([
      item.answer,
      ...Array.from(distractors).map(formatOption),
    ]);
  });

  return extracted;
}
