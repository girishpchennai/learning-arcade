import { UserProfile } from '../types/arcade';

interface ChapterSelectScreenProps {
  mode: 'tables' | 'factors';
  profile: UserProfile;
  onSelectTable: (step: number) => void;
  onSelectFactorBase: (base: number | 'mixed') => void;
}

const CARD_THEMES = [
  'from-blue-500 to-blue-600',
  'from-emerald-500 to-emerald-600',
  'from-violet-500 to-purple-600',
  'from-amber-500 to-amber-600',
  'from-teal-500 to-teal-600',
  'from-slate-600 to-slate-700',
];

export function ChapterSelectScreen({
  mode,
  profile,
  onSelectTable,
  onSelectFactorBase,
}: ChapterSelectScreenProps) {
  const masteredTables = profile.activeTables.filter((t) =>
    Boolean(profile.completedTables[String(t)])
  );

  return (
    <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-4 flex flex-col justify-center">
      <section className="w-full bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs text-center">
        <p
          className={`text-xs font-bold tracking-wide mb-1.5 ${
            mode === 'tables' ? 'text-blue-600' : 'text-purple-600'
          }`}
        >
          4 Progressive Rounds
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2 text-balance">
          {mode === 'tables' ? 'Skip Counting: Fill the Series' : 'Factors of a Number'}
        </h1>
        <p className="text-sm sm:text-base font-medium text-slate-500 max-w-xl mx-auto mb-7 leading-relaxed">
          {mode === 'tables'
            ? 'Choose a table below. Finishing all 4 rounds marks it Completed and unlocks bigger numbers in Factors!'
            : 'Challenges adapt to your progress. Complete a multiplication table in Chapter 1 to unlock bigger numbers here!'}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 max-w-2xl mx-auto">
          {profile.activeTables.map((num, idx) => {
            const gradient = CARD_THEMES[idx % CARD_THEMES.length];
            const doneInfo = profile.completedTables[String(num)];

            if (mode === 'tables') {
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => onSelectTable(num)}
                  className={`relative flex flex-col items-center justify-center min-h-[156px] p-4 rounded-2xl bg-gradient-to-b ${gradient} text-white shadow-sm hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600`}
                >
                  <span className="text-[11px] font-bold opacity-90 mb-1">
                    {doneInfo ? `✓ Best ★ ${doneInfo.bestStars}/12` : 'Not Completed'}
                  </span>
                  <span className="font-display font-mono tabular-nums text-4xl sm:text-5xl font-extrabold leading-none mb-2">
                    {num}
                  </span>
                  <span className="text-sm sm:text-base font-extrabold">Skip by {num}s</span>
                  <span className="text-xs font-semibold opacity-90 mt-1 tabular-nums">
                    {num} to {num * 10}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={num}
                type="button"
                onClick={() => onSelectFactorBase(num)}
                className={`relative flex flex-col items-center justify-center min-h-[156px] p-4 rounded-2xl bg-gradient-to-b ${gradient} text-white shadow-sm hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600`}
              >
                <span
                  className={`text-[11px] font-extrabold mb-1 ${
                    doneInfo ? 'text-amber-200' : 'opacity-85'
                  }`}
                >
                  {doneInfo ? `Unlocked · Up to ${num * 20}` : 'Standard Range'}
                </span>
                <span className="font-display font-mono tabular-nums text-4xl sm:text-5xl font-extrabold leading-none mb-2">
                  {num}
                </span>
                <span className="text-sm sm:text-base font-extrabold">Table of {num}</span>
                <span className="text-xs font-semibold opacity-90 mt-1 tabular-nums">
                  {doneInfo ? `Bigger (${num}–${num * 20})` : `Standard (${num}–${num * 10})`}
                </span>
              </button>
            );
          })}

          {mode === 'factors' && (
            <button
              type="button"
              onClick={() => onSelectFactorBase('mixed')}
              className="relative flex flex-col items-center justify-center min-h-[156px] p-4 rounded-2xl bg-gradient-to-b from-slate-700 to-slate-800 text-white shadow-sm hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
            >
              <span
                className={`text-[11px] font-extrabold mb-1 ${
                  masteredTables.length > 0 ? 'text-amber-200' : 'opacity-85'
                }`}
              >
                {masteredTables.length > 0 ? 'Adaptive Mix Active' : 'All Tables'}
              </span>
              <span className="font-display text-4xl sm:text-5xl font-extrabold leading-none mb-2">
                ★
              </span>
              <span className="text-sm sm:text-base font-extrabold">Mixed Challenge</span>
              <span className="text-xs font-semibold opacity-90 mt-1 tabular-nums">
                Tables: {profile.activeTables.join(', ')}
              </span>
            </button>
          )}
        </div>

        {mode === 'factors' && (
          <div className="mt-6 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-bold max-w-2xl mx-auto">
            {masteredTables.length > 0
              ? `${profile.name} has mastered table(s) ${masteredTables.join(', ')} — bigger multiples (11×–20×) are unlocked in Factors.`
              : 'Tip: Complete Round 4 of any table (like 8) in Chapter 1 to unlock bigger factor numbers (88, 96, 104, 120...).'}
          </div>
        )}
      </section>
    </main>
  );
}
