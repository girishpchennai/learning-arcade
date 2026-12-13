import { useState } from 'react';
import { UserProfile } from '../types/arcade';

interface MathHubScreenProps {
  profile: UserProfile;
  onOpenTables: () => void;
  onOpenFactors: () => void;
  onAddTable: (tableNum: number) => boolean;
}

const QUICK_SUGGESTIONS = [4, 5, 8, 9, 12];

export function MathHubScreen({
  profile,
  onOpenTables,
  onOpenFactors,
  onAddTable,
}: MathHubScreenProps) {
  const [tableInput, setTableInput] = useState('');
  const [inputError, setInputError] = useState(false);

  const suggestions = QUICK_SUGGESTIONS.filter((n) => !profile.activeTables.includes(n));

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(tableInput, 10);
    if (isNaN(val) || val < 2 || val > 15) {
      setInputError(true);
      return;
    }
    setInputError(false);
    onAddTable(val);
    setTableInput('');
  };

  return (
    <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-4 flex flex-col justify-center">
      <section className="w-full bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="text-center max-w-xl mx-auto mb-6">
          <p className="text-xs font-bold text-blue-600 tracking-wide mb-1.5">Mathematics</p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2 text-balance">
            Choose a Chapter
          </h1>
          <p className="text-sm sm:text-base font-medium text-slate-500 leading-relaxed">
            Complete any table in Chapter 1 to unlock <strong className="text-slate-700">bigger numbers</strong> (11× to 20×) having that number as a factor in Chapter 2.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <button
            type="button"
            onClick={onOpenTables}
            className="group flex flex-col items-start text-left p-5 rounded-2xl border border-blue-200 bg-gradient-to-b from-blue-50/60 to-white hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <span className="text-xs font-bold text-slate-500 mb-1">Chapter 1</span>
            <h2 className="font-display text-xl font-extrabold text-slate-900 mb-1.5">
              Skip Counting: Fill the Series
            </h2>
            <p className="text-sm font-medium text-slate-600 leading-relaxed mb-5 flex-1">
              Complete all 4 rounds for a table (e.g. 8s) to master it and level up your Factors challenges.
            </p>
            <span className="inline-flex items-center px-4 py-2 rounded-xl bg-blue-600 group-hover:bg-blue-700 text-white text-xs font-bold transition-colors">
              Open Tables →
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenFactors}
            className="group flex flex-col items-start text-left p-5 rounded-2xl border border-purple-200 bg-gradient-to-b from-purple-50/60 to-white hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-purple-600"
          >
            <span className="text-xs font-bold text-slate-500 mb-1">Chapter 2</span>
            <h2 className="font-display text-xl font-extrabold text-slate-900 mb-1.5">
              Factors of a Number
            </h2>
            <p className="text-sm font-medium text-slate-600 leading-relaxed mb-5 flex-1">
              Adapts to your progress! Mastered tables unlock bigger numbers (like 88, 96, 120 for 8).
            </p>
            <span className="inline-flex items-center px-4 py-2 rounded-xl bg-purple-600 group-hover:bg-purple-700 text-white text-xs font-bold transition-colors">
              Open Factors →
            </span>
          </button>
        </div>

        {/* Per-User Table Registry */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="text-sm font-bold text-slate-700">
              <span className="text-slate-900">{profile.name}&apos;s Tables:</span>{' '}
              <span className="font-mono tabular-nums">
                {profile.activeTables.map((num, idx) => {
                  const isMastered = Boolean(profile.completedTables[String(num)]);
                  return (
                    <span key={num}>
                      {idx > 0 && <span className="mx-1.5 text-slate-300">·</span>}
                      <span className={isMastered ? 'text-emerald-700 font-extrabold' : 'text-slate-700'}>
                        {isMastered ? `✓ ${num}s (Up to ${num * 20})` : `${num}s (${num}–${num * 10})`}
                      </span>
                    </span>
                  );
                })}
              </span>
            </div>

            <form onSubmit={handleAddSubmit} className="flex items-center gap-2 shrink-0">
              <input
                type="number"
                min={2}
                max={15}
                value={tableInput}
                onChange={(e) => {
                  setTableInput(e.target.value);
                  if (inputError) setInputError(false);
                }}
                placeholder="2–15"
                aria-label="New table number between 2 and 15"
                className={`w-20 h-9 rounded-xl border bg-white px-2 text-center font-mono text-sm font-bold text-slate-900 focus:outline-none ${
                  inputError ? 'border-red-500' : 'border-slate-300 focus:border-blue-600'
                }`}
              />
              <button
                type="submit"
                className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                + Add Table
              </button>
            </form>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200">
            <div className="flex flex-wrap items-center gap-1.5">
              {suggestions.length > 0 && (
                <>
                  <span className="text-xs font-bold text-slate-500 mr-1">Quick Add:</span>
                  {suggestions.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => onAddTable(num)}
                      className="px-2.5 py-1 rounded-lg bg-white border border-blue-200 hover:border-blue-500 text-blue-700 text-xs font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
                    >
                      + Table {num}
                    </button>
                  ))}
                </>
              )}
            </div>
            <span className="text-xs font-bold text-emerald-700">
              ✓ Green = Completed (Bigger Factors Unlocked)
            </span>
          </div>
        </div>
      </section>
    </main>
  );
}
