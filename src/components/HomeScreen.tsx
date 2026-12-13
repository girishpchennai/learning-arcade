import { UserProfile } from '../types/arcade';

interface HomeScreenProps {
  profile: UserProfile;
  onOpenProfileModal: () => void;
  onOpenDriveSync: () => void;
  driveFolderName?: string | null;
  driveConnected?: boolean;
  onOpenMath: () => void;
  onOpenEvs: () => void;
}

export function HomeScreen({
  profile,
  onOpenProfileModal,
  onOpenDriveSync,
  driveFolderName,
  driveConnected,
  onOpenMath,
  onOpenEvs,
}: HomeScreenProps) {
  const masteredList = Object.keys(profile.completedTables)
    .map(Number)
    .sort((a, b) => a - b);

  return (
    <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-4 flex flex-col justify-center gap-4">
      {/* Active Learner Banner */}
      <section
        aria-label="Active Learner"
        className="w-full bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-xs flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-2xl shrink-0">
            {profile.avatar}
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-extrabold text-slate-900 truncate">
              {profile.name}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-slate-500">
              {masteredList.length > 0
                ? `Tables mastered: ${masteredList.join(', ')} · Bigger factors unlocked`
                : 'No tables completed yet · Finish Round 4 of any table to unlock bigger factors'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="text-sm font-bold text-slate-700 tabular-nums mr-1">
            <span className="text-amber-600">★ {profile.totalStars} Stars</span>
            <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
            <span>{profile.totalPoints} Pts</span>
          </div>
          <button
            type="button"
            onClick={onOpenDriveSync}
            className={`px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
              driveConnected && driveFolderName
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
            }`}
          >
            {driveConnected && driveFolderName
              ? `Drive: ${driveFolderName}`
              : 'Family Drive Sync'}
          </button>
          <button
            type="button"
            onClick={onOpenProfileModal}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            Switch / Add User
          </button>
        </div>
      </section>

      {/* Subjects Hub */}
      <section className="w-full bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs">
        <div className="text-center max-w-xl mx-auto mb-7">
          <p className="text-xs font-bold text-blue-600 tracking-wide mb-1.5">
            Interactive Learning Hub
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2 text-balance">
            Choose a Subject
          </h1>
          <p className="text-sm sm:text-base font-medium text-slate-500 leading-relaxed">
            Every learner&apos;s progress is saved separately. Mastering multiplication tables unlocks bigger factor challenges automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={onOpenMath}
            className="group flex flex-col items-start text-left p-5 rounded-2xl border border-blue-200 bg-gradient-to-b from-blue-50/60 to-white hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <span className="text-3xl mb-3" aria-hidden="true">🧮</span>
            <span className="text-xs font-bold text-blue-700 mb-1">2 Chapters Ready</span>
            <h2 className="font-display text-xl font-extrabold text-slate-900 mb-1.5">
              Mathematics
            </h2>
            <p className="text-sm font-medium text-slate-600 leading-relaxed mb-5 flex-1">
              Skip Counting (Tables) &amp; Adaptive Factors of a Number tailored to your completed tables.
            </p>
            <span className="inline-flex items-center px-4 py-2 rounded-xl bg-blue-600 group-hover:bg-blue-700 text-white text-xs font-bold transition-colors">
              Open Mathematics →
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenEvs}
            className="group flex flex-col items-start text-left p-5 rounded-2xl border border-teal-200 bg-gradient-to-b from-teal-50/60 to-white hover:-translate-y-0.5 hover:shadow-md active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-teal-600"
          >
            <span className="text-3xl mb-3" aria-hidden="true">🌱</span>
            <span className="text-xs font-bold text-teal-700 mb-1">Text Input Studio</span>
            <h2 className="font-display text-xl font-extrabold text-slate-900 mb-1.5">
              EVS
            </h2>
            <p className="text-sm font-medium text-slate-600 leading-relaxed mb-5 flex-1">
              Paste your EVS text to practice: Multiple Choice blanks first, then Word-Fill challenges.
            </p>
            <span className="inline-flex items-center px-4 py-2 rounded-xl bg-teal-600 group-hover:bg-teal-700 text-white text-xs font-bold transition-colors">
              Open EVS Studio →
            </span>
          </button>

          <div
            aria-disabled="true"
            className="flex flex-col items-start text-left p-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 opacity-80"
          >
            <span className="text-3xl mb-3" aria-hidden="true">📚</span>
            <span className="text-xs font-bold text-slate-500 mb-1">Coming Soon</span>
            <h2 className="font-display text-xl font-extrabold text-slate-800 mb-1.5">
              More Subjects
            </h2>
            <p className="text-sm font-medium text-slate-500 leading-relaxed flex-1">
              Reserved for upcoming subjects like English Grammar, Social Studies, and Science.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
