import { useEffect, useRef, useState } from 'react';
import { EvsExercise, RoundSummaryModalData, UserProfile } from '../types/arcade';
import { buildEvsExercisesFromText } from '../utils/evsEngine';
import { sfx } from '../utils/sfx';
import { EVS_SAMPLES } from '../utils/storage';

interface EvsStudioScreenProps {
  mode: 'setup' | 'game';
  profile: UserProfile;
  onStartGame: (exercises: EvsExercise[], rawText: string) => void;
  exercises: EvsExercise[];
  stageIdx: number;
  onScoreAdd: (points: number) => void;
  onStageComplete: (
    stars: number,
    roundScore: number,
    accuracy: number,
    isFinal: boolean
  ) => RoundSummaryModalData;
  onShowModal: (data: RoundSummaryModalData) => void;
  modalOpen: boolean;
}

export function EvsStudioScreen({
  mode,
  profile,
  onStartGame,
  exercises,
  stageIdx,
  onScoreAdd,
  onStageComplete,
  onShowModal,
  modalOpen,
}: EvsStudioScreenProps) {
  const [inputText, setInputText] = useState(profile.evsLastText || '');
  const [setupError, setSetupError] = useState('');

  // Gameplay state
  const [questionIdx, setQuestionIdx] = useState(0);
  const [roundScore, setRoundScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [wordGuess, setWordGuess] = useState('');
  const [hintUsed, setHintUsed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [disabledMcqOptions, setDisabledMcqOptions] = useState<string[]>([]);
  const [wrongMcqOption, setWrongMcqOption] = useState<string | null>(null);
  const [filledWord, setFilledWord] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'neutral' | 'correct' | 'wrong';
  }>({ text: 'Choose the right word from the options below', tone: 'neutral' });

  const wordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputText(profile.evsLastText || '');
  }, [profile.id, profile.evsLastText]);

  useEffect(() => {
    if (mode !== 'game') return;
    setQuestionIdx(0);
    setRoundScore(0);
    setAttempts(0);
    setCorrectCount(0);
    setWordGuess('');
    setHintUsed(false);
    setLocked(false);
    setDisabledMcqOptions([]);
    setWrongMcqOption(null);
    setFilledWord(null);

    const first = exercises[0];
    if (stageIdx === 0) {
      setFeedback({ text: 'Choose the right word from the options below', tone: 'neutral' });
    } else if (first) {
      setFeedback({
        text: `Type the missing word (${first.answer.length} letters)`,
        tone: 'neutral',
      });
      setTimeout(() => wordInputRef.current?.focus(), 60);
    }
  }, [mode, stageIdx, exercises]);

  const handleBuildStart = () => {
    const trimmed = inputText.trim();
    const built = buildEvsExercisesFromText(trimmed);
    if (built.length === 0) {
      sfx.wrong();
      setSetupError(
        'Please enter at least one full sentence (4+ words) or load a sample EVS text.'
      );
      return;
    }
    setSetupError('');
    sfx.tap();
    onStartGame(built, trimmed);
  };

  const advanceQuestion = (
    nextRoundScore: number,
    nextAttempts: number,
    nextCorrect: number
  ) => {
    setLocked(false);
    setDisabledMcqOptions([]);
    setWrongMcqOption(null);
    setFilledWord(null);
    setWordGuess('');
    setHintUsed(false);

    if (questionIdx < exercises.length - 1) {
      const nextIdx = questionIdx + 1;
      setQuestionIdx(nextIdx);
      const nextItem = exercises[nextIdx];
      if (stageIdx === 0) {
        setFeedback({ text: 'Choose the right word from the options below', tone: 'neutral' });
      } else {
        setFeedback({
          text: `Type the missing word (${nextItem.answer.length} letters)`,
          tone: 'neutral',
        });
        setTimeout(() => wordInputRef.current?.focus(), 60);
      }
    } else {
      sfx.fanfare();
      const accuracy =
        nextAttempts > 0 ? Math.round((nextCorrect / nextAttempts) * 100) : 100;
      const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
      const isFinal = stageIdx === 1;
      const summary = onStageComplete(stars, nextRoundScore, accuracy, isFinal);
      onShowModal(summary);
    }
  };

  const currentItem = exercises[questionIdx];

  const handleMcqTap = (choice: string) => {
    if (locked || modalOpen || !currentItem) return;
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (choice.toLowerCase() === currentItem.answer.toLowerCase()) {
      sfx.correct();
      const nextCorrect = correctCount + 1;
      const nextRoundScore = roundScore + 10;
      setCorrectCount(nextCorrect);
      setRoundScore(nextRoundScore);
      onScoreAdd(10);
      setFilledWord(currentItem.answer);
      setLocked(true);
      setFeedback({
        text: `Correct! "${currentItem.answer}" completes the sentence.`,
        tone: 'correct',
      });
      setTimeout(() => advanceQuestion(nextRoundScore, nextAttempts, nextCorrect), 650);
    } else {
      sfx.wrong();
      setWrongMcqOption(choice);
      setDisabledMcqOptions((prev) => [...prev, choice]);
      setTimeout(() => setWrongMcqOption(null), 360);
      setFeedback({
        text: `Not quite "${choice}". Try another option!`,
        tone: 'wrong',
      });
    }
  };

  const handleWordSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (locked || modalOpen || stageIdx !== 1 || !currentItem) return;
    const guess = wordGuess.trim();
    if (!guess) {
      sfx.wrong();
      setFeedback({ text: 'Please type the missing word first', tone: 'wrong' });
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (guess.toLowerCase() === currentItem.answer.toLowerCase()) {
      sfx.correct();
      const pts = hintUsed ? 5 : 10;
      const nextCorrect = correctCount + 1;
      const nextRoundScore = roundScore + pts;
      setCorrectCount(nextCorrect);
      setRoundScore(nextRoundScore);
      onScoreAdd(pts);
      setFilledWord(currentItem.answer);
      setLocked(true);
      setFeedback({
        text: `Well done! "${currentItem.answer}" is correct!`,
        tone: 'correct',
      });
      setTimeout(() => advanceQuestion(nextRoundScore, nextAttempts, nextCorrect), 650);
    } else {
      sfx.wrong();
      setFeedback({
        text: `Not quite "${guess}". Check spelling or use a hint!`,
        tone: 'wrong',
      });
      wordInputRef.current?.focus();
    }
  };

  const handleHint = () => {
    if (!currentItem || locked) return;
    sfx.tap();
    setHintUsed(true);
    setFeedback({
      text: `Hint: Starts with "${currentItem.answer[0].toUpperCase()}" (${currentItem.answer.length} letters)`,
      tone: 'neutral',
    });
    wordInputRef.current?.focus();
  };

  if (mode === 'setup') {
    return (
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-4 flex flex-col justify-center">
        <section className="w-full bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs">
          <div className="text-center max-w-xl mx-auto mb-6">
            <p className="text-xs font-bold text-teal-700 tracking-wide mb-1.5">
              EVS Subject Studio
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2 text-balance">
              Create EVS Exercises from Text
            </h1>
            <p className="text-sm sm:text-base font-medium text-slate-500 leading-relaxed">
              Paste or type EVS study notes below. First solve <strong className="text-slate-700">Multiple Choice</strong> blanks, then advance to <strong className="text-slate-700">Word-Fill</strong> practice.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <label htmlFor="evs-input-textarea" className="text-sm font-bold text-slate-700">
              Content Text Input
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  sfx.tap();
                  setInputText(EVS_SAMPLES.plants);
                  setSetupError('');
                }}
                className="px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 hover:bg-teal-100 text-teal-800 text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600"
              >
                Load Sample: Plants
              </button>
              <button
                type="button"
                onClick={() => {
                  sfx.tap();
                  setInputText(EVS_SAMPLES.water);
                  setSetupError('');
                }}
                className="px-3 py-1.5 rounded-xl bg-teal-50 border border-teal-200 hover:bg-teal-100 text-teal-800 text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600"
              >
                Load Sample: Water
              </button>
            </div>
          </div>

          <textarea
            id="evs-input-textarea"
            value={inputText}
            onChange={(e) => {
              setInputText(e.target.value);
              if (setupError) setSetupError('');
            }}
            placeholder="Paste your EVS sentences here...&#10;Example: Plants prepare their food in leaves using sunlight and water. Roots absorb minerals from the soil."
            className="w-full min-h-[155px] p-4 rounded-2xl border-2 border-slate-300 bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none text-sm sm:text-base leading-relaxed text-slate-900 mb-3 resize-y"
          />

          {setupError && (
            <div
              role="alert"
              className="mb-3 px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-bold text-center"
            >
              ✕ {setupError}
            </div>
          )}

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={handleBuildStart}
              className="px-6 py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-base shadow-sm active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600"
            >
              Build &amp; Start Exercises →
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (!currentItem) return null;

  return (
    <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-4 flex flex-col justify-center">
      <section
        aria-label="EVS Exercise Worksheet"
        className="w-full bg-white border border-slate-200 rounded-3xl p-5 sm:p-7 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-extrabold text-teal-700">
              {stageIdx === 0 ? 'Stage 1 of 2' : 'Stage 2 of 2'}
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              {stageIdx === 0 ? 'Choose from Multiple Choice' : 'Fill in the Missing Word'}
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-500 tabular-nums">
            Question {questionIdx + 1} of {exercises.length}
          </span>
        </div>

        <div className="bg-slate-50 border border-slate-200 rounded-2xl px-5 py-6 text-lg sm:text-xl font-bold leading-relaxed text-slate-900 text-center mb-5">
          <span>{currentItem.before}</span>
          <span
            className={`inline-block min-w-[96px] px-3 py-0.5 mx-1 rounded-xl font-extrabold transition-colors ${
              filledWord
                ? 'bg-emerald-50 border-2 border-emerald-300 text-emerald-700 animate-pop-in'
                : 'bg-teal-50 border-2 border-dashed border-teal-600 text-teal-700'
            }`}
          >
            {filledWord ?? '______'}
          </span>
          <span>{currentItem.after}</span>
        </div>

        {stageIdx === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            {currentItem.options.map((opt) => {
              const isSolvedChoice =
                filledWord && opt.toLowerCase() === currentItem.answer.toLowerCase();
              const isDisabled = disabledMcqOptions.includes(opt) || locked;
              const isWrong = wrongMcqOption === opt;
              return (
                <button
                  key={opt}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => handleMcqTap(opt)}
                  className={`min-h-[54px] px-4 py-3 rounded-2xl border-2 border-b-4 text-base font-extrabold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600 ${
                    isSolvedChoice
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                      : isWrong
                        ? 'bg-red-50 border-red-300 text-red-700 animate-shake'
                        : disabledMcqOptions.includes(opt)
                          ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100 active:translate-y-[2px] active:border-b-2'
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
        ) : (
          <form onSubmit={handleWordSubmit} className="max-w-md mx-auto flex flex-col gap-3 mb-4">
            <input
              ref={wordInputRef}
              type="text"
              value={wordGuess}
              disabled={locked}
              onChange={(e) => setWordGuess(e.target.value)}
              placeholder="Type the missing word..."
              autoComplete="off"
              spellCheck={false}
              className="w-full h-14 rounded-2xl border-2 border-slate-300 bg-slate-50 focus:bg-white focus:border-teal-600 focus:outline-none px-4 text-center text-xl font-extrabold text-slate-900"
            />
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleHint}
                className="px-5 h-12 rounded-xl bg-amber-50 border border-amber-200 hover:bg-amber-100 text-amber-800 font-bold text-sm shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-600"
              >
                Hint
              </button>
              <button
                type="submit"
                className="flex-1 h-12 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-base active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600"
              >
                Check Word
              </button>
            </div>
          </form>
        )}

        <div
          role="status"
          aria-live="polite"
          className={`px-3 py-2 rounded-xl border text-center text-sm font-bold transition-colors ${
            feedback.tone === 'correct'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : feedback.tone === 'wrong'
                ? 'bg-red-50 border-red-200 text-red-700 animate-shake'
                : 'bg-slate-50 border-slate-200 text-slate-600'
          }`}
        >
          {feedback.tone === 'correct' && '✓ '}
          {feedback.tone === 'wrong' && '✕ '}
          {feedback.text}
        </div>
      </section>
    </main>
  );
}
