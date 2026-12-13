import { useCallback, useEffect, useState } from 'react';
import {
  FactorQuestion,
  RoundSummaryModalData,
  SkipSequenceItem,
  UserProfile,
} from '../types/arcade';
import {
  FACTOR_ROUNDS,
  SKIP_ROUNDS,
  buildFactorRoundQuestions,
  buildSkipSequence,
} from '../utils/mathEngine';
import { sfx } from '../utils/sfx';
import { NumericKeypad } from './NumericKeypad';

interface MathGameScreenProps {
  mode: 'tables' | 'factors';
  profile: UserProfile;
  step: number;
  factorBase: number | 'mixed';
  roundIndex: number;
  sessionScore: number;
  roundStars: number[];
  onRoundIndexChange: (nextRound: number) => void;
  onScoreAdd: (points: number) => void;
  onRoundComplete: (
    stars: number,
    roundScore: number,
    accuracy: number,
    isFinal: boolean
  ) => RoundSummaryModalData;
  onShowModal: (data: RoundSummaryModalData) => void;
  modalOpen: boolean;
  onResetSession: () => void;
}

export function MathGameScreen({
  mode,
  profile,
  step,
  factorBase,
  roundIndex,
  onScoreAdd,
  onRoundComplete,
  onShowModal,
  modalOpen,
}: MathGameScreenProps) {
  const [currentInput, setCurrentInput] = useState('');
  const [locked, setLocked] = useState(false);
  const [roundScore, setRoundScore] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<{
    text: string;
    tone: 'neutral' | 'correct' | 'wrong';
  }>({ text: 'Enter the highlighted missing number', tone: 'neutral' });

  // Skip Counting state
  const [sequence, setSequence] = useState<SkipSequenceItem[]>([]);

  // Factors state
  const [factorQuestions, setFactorQuestions] = useState<FactorQuestion[]>([]);
  const [factorQuestionIdx, setFactorQuestionIdx] = useState(0);
  const [wrongSpotterNum, setWrongSpotterNum] = useState<number | null>(null);

  // Initialize round whenever mode, step/factorBase, or roundIndex changes
  useEffect(() => {
    setCurrentInput('');
    setLocked(false);
    setRoundScore(0);
    setAttempts(0);
    setCorrectCount(0);
    setWrongSpotterNum(null);

    if (mode === 'tables') {
      const cfg = SKIP_ROUNDS[roundIndex] ?? SKIP_ROUNDS[0];
      setSequence(buildSkipSequence(step, cfg));
      setFeedback({ text: 'Enter the highlighted missing number', tone: 'neutral' });
    } else {
      const qs = buildFactorRoundQuestions(profile, factorBase, roundIndex);
      setFactorQuestions(qs);
      setFactorQuestionIdx(0);
      const firstType = qs[0]?.type;
      if (firstType === 'pairs') {
        setFeedback({ text: 'Enter the missing factor using the keypad', tone: 'neutral' });
      } else if (firstType === 'spotter') {
        setFeedback({
          text: `Tap every number that divides ${qs[0].target} evenly`,
          tone: 'neutral',
        });
      } else {
        setFeedback({ text: 'Enter the highlighted factor', tone: 'neutral' });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, step, factorBase, roundIndex]);

  const finishRound = useCallback(
    (finalRoundScore: number, finalAttempts: number, finalCorrect: number) => {
      sfx.fanfare();
      const accuracy =
        finalAttempts > 0 ? Math.round((finalCorrect / finalAttempts) * 100) : 100;
      const stars = accuracy >= 90 ? 3 : accuracy >= 70 ? 2 : 1;
      const isFinal = roundIndex === 3;
      const summary = onRoundComplete(stars, finalRoundScore, accuracy, isFinal);
      onShowModal(summary);
    },
    [onRoundComplete, onShowModal, roundIndex]
  );

  const activeFactorQ = mode === 'factors' ? factorQuestions[factorQuestionIdx] : undefined;
  const showKeypad = mode === 'tables' || activeFactorQ?.type !== 'spotter';

  const handleDigit = useCallback(
    (digit: string) => {
      if (locked || modalOpen || !showKeypad) return;
      if (currentInput.length >= 3) return;
      sfx.tap();
      setCurrentInput((prev) => (prev === '0' ? digit : prev + digit));
    },
    [currentInput.length, locked, modalOpen, showKeypad]
  );

  const handleBackspace = useCallback(() => {
    if (locked || modalOpen || !showKeypad || currentInput.length === 0) return;
    sfx.tap();
    setCurrentInput((prev) => prev.slice(0, -1));
  }, [currentInput.length, locked, modalOpen, showKeypad]);

  const handleClear = useCallback(() => {
    if (locked || modalOpen || !showKeypad || currentInput.length === 0) return;
    sfx.tap();
    setCurrentInput('');
  }, [currentInput.length, locked, modalOpen, showKeypad]);

  const advanceFactorQuestion = useCallback(
    (nextQuestions: FactorQuestion[], nextRoundScore: number, nextAttempts: number, nextCorrect: number) => {
      setLocked(false);
      setWrongSpotterNum(null);
      if (factorQuestionIdx < nextQuestions.length - 1) {
        const nextIdx = factorQuestionIdx + 1;
        setFactorQuestionIdx(nextIdx);
        const nextQ = nextQuestions[nextIdx];
        if (nextQ.type === 'pairs') {
          setFeedback({ text: 'Enter the missing factor using the keypad', tone: 'neutral' });
        } else if (nextQ.type === 'spotter') {
          setFeedback({
            text: `Tap every number that divides ${nextQ.target} evenly`,
            tone: 'neutral',
          });
        } else {
          setFeedback({ text: 'Enter the highlighted factor', tone: 'neutral' });
        }
      } else {
        finishRound(nextRoundScore, nextAttempts, nextCorrect);
      }
    },
    [factorQuestionIdx, finishRound]
  );

  const handleSubmit = useCallback(() => {
    if (locked || modalOpen || !showKeypad) return;

    if (currentInput.length === 0) {
      sfx.wrong();
      setFeedback({ text: 'Tap numbers on the keypad first', tone: 'wrong' });
      return;
    }

    const guess = parseInt(currentInput, 10);
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (mode === 'tables') {
      const activeIdx = sequence.findIndex((item) => item.isBlank && !item.solved);
      if (activeIdx === -1) return;
      const expected = sequence[activeIdx].value;

      if (guess === expected) {
        sfx.correct();
        const updated = sequence.map((item, idx) =>
          idx === activeIdx ? { ...item, solved: true } : item
        );
        const nextRoundScore = roundScore + 10;
        const nextCorrect = correctCount + 1;

        setSequence(updated);
        setCurrentInput('');
        setRoundScore(nextRoundScore);
        setCorrectCount(nextCorrect);
        onScoreAdd(10);

        const hasMore = updated.some((item) => item.isBlank && !item.solved);
        if (!hasMore) {
          setLocked(true);
          setFeedback({
            text: `Awesome! ${expected} completes the series!`,
            tone: 'correct',
          });
          setTimeout(() => finishRound(nextRoundScore, nextAttempts, nextCorrect), 550);
        } else {
          setFeedback({
            text: `Correct! ${expected} is right. Keep going!`,
            tone: 'correct',
          });
        }
      } else {
        sfx.wrong();
        setCurrentInput('');
        setFeedback({ text: `Not quite (${guess}). Try again!`, tone: 'wrong' });
      }
      return;
    }

    // Factors submit
    if (!activeFactorQ) return;
    if (activeFactorQ.type === 'pairs') {
      if (guess === activeFactorQ.answer) {
        sfx.correct();
        const nextRoundScore = roundScore + 10;
        const nextCorrect = correctCount + 1;
        setCurrentInput('');
        setRoundScore(nextRoundScore);
        setCorrectCount(nextCorrect);
        onScoreAdd(10);
        setLocked(true);
        setFeedback({
          text: `Correct! ${activeFactorQ.givenFactor} × ${guess} = ${activeFactorQ.target}!`,
          tone: 'correct',
        });
        setTimeout(
          () => advanceFactorQuestion(factorQuestions, nextRoundScore, nextAttempts, nextCorrect),
          600
        );
      } else {
        sfx.wrong();
        setCurrentInput('');
        setFeedback({
          text: `Not quite (${activeFactorQ.givenFactor} × ${guess} ≠ ${activeFactorQ.target}). Try again!`,
          tone: 'wrong',
        });
      }
      return;
    }

    if (activeFactorQ.type === 'complete' || activeFactorQ.type === 'all') {
      const activeIdx = activeFactorQ.slots.findIndex((s) => s.isBlank && !s.solved);
      if (activeIdx === -1) return;
      const expected = activeFactorQ.slots[activeIdx].value;

      if (guess === expected) {
        sfx.correct();
        const updatedSlots = activeFactorQ.slots.map((s, idx) =>
          idx === activeIdx ? { ...s, solved: true } : s
        );
        const updatedQuestions = factorQuestions.map((q, idx) =>
          idx === factorQuestionIdx && (q.type === 'complete' || q.type === 'all')
            ? { ...q, slots: updatedSlots }
            : q
        );
        const nextRoundScore = roundScore + 10;
        const nextCorrect = correctCount + 1;

        setFactorQuestions(updatedQuestions);
        setCurrentInput('');
        setRoundScore(nextRoundScore);
        setCorrectCount(nextCorrect);
        onScoreAdd(10);

        const hasMore = updatedSlots.some((s) => s.isBlank && !s.solved);
        if (!hasMore) {
          setLocked(true);
          setFeedback({
            text: `Awesome! You completed all factors of ${activeFactorQ.target}!`,
            tone: 'correct',
          });
          setTimeout(
            () => advanceFactorQuestion(updatedQuestions, nextRoundScore, nextAttempts, nextCorrect),
            650
          );
        } else {
          setFeedback({
            text: `Correct! ${expected} is right. Keep going!`,
            tone: 'correct',
          });
        }
      } else {
        sfx.wrong();
        setCurrentInput('');
        setFeedback({
          text: `Not quite (${guess}). Check the ascending order!`,
          tone: 'wrong',
        });
      }
    }
  }, [
    activeFactorQ,
    advanceFactorQuestion,
    attempts,
    correctCount,
    currentInput,
    factorQuestionIdx,
    factorQuestions,
    finishRound,
    locked,
    modalOpen,
    mode,
    onScoreAdd,
    roundScore,
    sequence,
    showKeypad,
  ]);

  const handleSpotterTap = (num: number) => {
    if (locked || modalOpen || !activeFactorQ || activeFactorQ.type !== 'spotter') return;
    if (activeFactorQ.pickedFactors.includes(num)) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (activeFactorQ.trueFactors.includes(num)) {
      sfx.correct();
      const updatedPicked = [...activeFactorQ.pickedFactors, num];
      const updatedQuestions = factorQuestions.map((q, idx) =>
        idx === factorQuestionIdx && q.type === 'spotter'
          ? { ...q, pickedFactors: updatedPicked }
          : q
      );
      const nextRoundScore = roundScore + 10;
      const nextCorrect = correctCount + 1;

      setFactorQuestions(updatedQuestions);
      setRoundScore(nextRoundScore);
      setCorrectCount(nextCorrect);
      onScoreAdd(10);

      if (updatedPicked.length === activeFactorQ.trueFactors.length) {
        setLocked(true);
        setFeedback({
          text: `Great! You found all ${activeFactorQ.trueFactors.length} factors of ${activeFactorQ.target}!`,
          tone: 'correct',
        });
        setTimeout(
          () => advanceFactorQuestion(updatedQuestions, nextRoundScore, nextAttempts, nextCorrect),
          650
        );
      } else {
        setFeedback({
          text: `Yes! ${num} is a factor of ${activeFactorQ.target}.`,
          tone: 'correct',
        });
      }
    } else {
      sfx.wrong();
      setWrongSpotterNum(num);
      setTimeout(() => setWrongSpotterNum(null), 360);
      setFeedback({
        text: `${num} does not divide ${activeFactorQ.target} evenly. Try again!`,
        tone: 'wrong',
      });
    }
  };

  // Global keyboard bindings during math gameplay
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || modalOpen) return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (
        e.code &&
        e.code.startsWith('Numpad') &&
        e.code.length === 7 &&
        e.code[6] >= '0' &&
        e.code[6] <= '9'
      ) {
        e.preventDefault();
        handleDigit(e.code[6]);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape' || e.key === 'Delete' || e.code === 'NumpadDecimal') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        handleSubmit();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleClear, handleDigit, handleSubmit, modalOpen]);

  const roundCfg =
    mode === 'tables'
      ? SKIP_ROUNDS[roundIndex] ?? SKIP_ROUNDS[0]
      : FACTOR_ROUNDS[roundIndex] ?? FACTOR_ROUNDS[0];

  const activeSkipIdx = sequence.findIndex((item) => item.isBlank && !item.solved);

  return (
    <main className="flex-1 w-full max-w-3xl mx-auto px-4 pt-2 pb-5 flex flex-col items-center justify-evenly gap-3">
      <section
        aria-label="Math Worksheet"
        className="w-full bg-white border border-slate-200 rounded-3xl p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span
              className={`text-xs font-extrabold ${
                mode === 'tables' ? 'text-blue-600' : 'text-purple-600'
              }`}
            >
              {roundCfg.badge}
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              {roundCfg.title}
            </h2>
          </div>
          <span className="text-xs font-bold text-slate-500 tabular-nums">
            {mode === 'tables'
              ? `Up to ${step * 10}`
              : `Question ${factorQuestionIdx + 1} of ${factorQuestions.length}`}
          </span>
        </div>

        {/* Skip Counting Worksheet */}
        {mode === 'tables' && (
          <div className="grid grid-cols-5 gap-x-1.5 gap-y-2.5 max-w-xl mx-auto py-1">
            {sequence.map((item, idx) => {
              const isCurrent = idx === activeSkipIdx;
              return (
                <div key={idx} className="flex items-center justify-center gap-1.5 min-w-0">
                  <div
                    className={`w-full min-w-[44px] max-w-[74px] h-12 sm:h-13 rounded-xl flex items-center justify-center font-mono tabular-nums text-lg sm:text-xl font-extrabold transition-all ${
                      !item.isBlank
                        ? 'bg-slate-50 border-2 border-slate-200 text-slate-900'
                        : item.solved
                          ? 'bg-emerald-50 border-2 border-emerald-300 text-emerald-700 animate-pop-in'
                          : isCurrent
                            ? 'bg-blue-50 border-2 border-blue-600 text-blue-700 ring-4 ring-blue-100'
                            : 'bg-white border-2 border-dashed border-slate-300 text-slate-400'
                    }`}
                  >
                    {!item.isBlank || item.solved ? (
                      item.value
                    ) : isCurrent && currentInput.length > 0 ? (
                      currentInput
                    ) : (
                      <span className="inline-block w-5 h-[3px] rounded bg-current mt-2" />
                    )}
                  </div>
                  <span
                    className={`text-lg font-extrabold text-slate-400 ${
                      idx === sequence.length - 1 ? 'invisible' : ''
                    }`}
                    aria-hidden="true"
                  >
                    ,
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Adaptive Factors Worksheet */}
        {mode === 'factors' && activeFactorQ && (
          <div>
            <div className="text-center mb-4">
              {activeFactorQ.isExtended && (
                <div className="text-xs font-extrabold text-amber-700 mb-1.5">
                  Bigger Number Unlocked from Mastered Table
                </div>
              )}
              <div className="inline-flex items-center justify-center px-5 py-2 rounded-2xl bg-purple-50 border border-purple-200 text-purple-800 font-display text-xl font-extrabold tabular-nums mb-1.5">
                {activeFactorQ.type === 'spotter'
                  ? `Find ALL factors of ${activeFactorQ.target}`
                  : activeFactorQ.type === 'pairs'
                    ? `Target Number: ${activeFactorQ.target}`
                    : `Factors of ${activeFactorQ.target}`}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-slate-500">
                {activeFactorQ.type === 'pairs' && 'Find the missing partner factor'}
                {activeFactorQ.type === 'spotter' && (
                  <>
                    Found <strong className="text-slate-900 tabular-nums">{activeFactorQ.pickedFactors.length}</strong> of{' '}
                    <strong className="text-slate-900 tabular-nums">{activeFactorQ.trueFactors.length}</strong> factors
                  </>
                )}
                {activeFactorQ.type === 'complete' &&
                  'Fill in the missing factors in ascending order'}
                {activeFactorQ.type === 'all' &&
                  'Enter ALL factors in ascending order (smallest to largest)'}
              </div>
            </div>

            {activeFactorQ.type === 'pairs' && (
              <div className="flex items-center justify-center flex-wrap gap-3 py-3 text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
                <span className="min-w-[66px] h-14 px-3.5 rounded-2xl bg-slate-50 border-2 border-slate-200 inline-flex items-center justify-center">
                  {activeFactorQ.target}
                </span>
                <span>=</span>
                <span className="min-w-[66px] h-14 px-3.5 rounded-2xl bg-slate-50 border-2 border-slate-200 inline-flex items-center justify-center">
                  {activeFactorQ.givenFactor}
                </span>
                <span>×</span>
                <span
                  className={`min-w-[66px] h-14 px-3.5 rounded-2xl inline-flex items-center justify-center ${
                    locked
                      ? 'bg-emerald-50 border-2 border-emerald-300 text-emerald-700 animate-pop-in'
                      : 'bg-blue-50 border-2 border-blue-600 text-blue-700 ring-4 ring-blue-100'
                  }`}
                >
                  {locked ? (
                    activeFactorQ.answer
                  ) : currentInput.length > 0 ? (
                    currentInput
                  ) : (
                    <span className="inline-block w-5 h-[3px] rounded bg-current mt-2" />
                  )}
                </span>
              </div>
            )}

            {activeFactorQ.type === 'spotter' && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 max-w-md mx-auto my-2">
                {activeFactorQ.options.map((num) => {
                  const isPicked = activeFactorQ.pickedFactors.includes(num);
                  const isWrong = wrongSpotterNum === num;
                  return (
                    <button
                      key={num}
                      type="button"
                      disabled={isPicked}
                      onClick={() => handleSpotterTap(num)}
                      className={`h-13 rounded-2xl border-2 border-b-4 font-mono tabular-nums text-xl font-extrabold transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-purple-600 ${
                        isPicked
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-700 cursor-default animate-pop-in'
                          : isWrong
                            ? 'bg-red-50 border-red-300 text-red-700 animate-shake'
                            : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100 active:translate-y-[2px] active:border-b-2'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>
            )}

            {(activeFactorQ.type === 'complete' || activeFactorQ.type === 'all') && (
              <div className="flex flex-wrap justify-center gap-x-1.5 gap-y-2.5 max-w-xl mx-auto py-1">
                {activeFactorQ.slots.map((slot, idx) => {
                  const activeSlotIdx = activeFactorQ.slots.findIndex(
                    (s) => s.isBlank && !s.solved
                  );
                  const isCurrent = idx === activeSlotIdx;
                  return (
                    <div key={idx} className="flex items-center justify-center gap-1.5">
                      <div
                        className={`min-w-[50px] sm:min-w-[60px] h-12 rounded-xl px-2 flex items-center justify-center font-mono tabular-nums text-lg sm:text-xl font-extrabold ${
                          !slot.isBlank
                            ? 'bg-slate-50 border-2 border-slate-200 text-slate-900'
                            : slot.solved
                              ? 'bg-emerald-50 border-2 border-emerald-300 text-emerald-700 animate-pop-in'
                              : isCurrent
                                ? 'bg-blue-50 border-2 border-blue-600 text-blue-700 ring-4 ring-blue-100'
                                : 'bg-white border-2 border-dashed border-slate-300 text-slate-400'
                        }`}
                      >
                        {!slot.isBlank || slot.solved ? (
                          slot.value
                        ) : isCurrent && currentInput.length > 0 ? (
                          currentInput
                        ) : (
                          <span className="inline-block w-5 h-[3px] rounded bg-current mt-2" />
                        )}
                      </div>
                      <span
                        className={`text-lg font-extrabold text-slate-400 ${
                          idx === activeFactorQ.slots.length - 1 ? 'invisible' : ''
                        }`}
                        aria-hidden="true"
                      >
                        ,
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Dual-coded feedback banner */}
        <div
          role="status"
          aria-live="polite"
          className={`mt-4 px-3 py-2 rounded-xl border text-center text-sm font-bold transition-colors ${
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

      {showKeypad && (
        <NumericKeypad
          currentInput={currentInput}
          onDigit={handleDigit}
          onBackspace={handleBackspace}
          onClear={handleClear}
          onSubmit={handleSubmit}
          onReadoutTap={() => sfx.tap()}
        />
      )}
    </main>
  );
}
