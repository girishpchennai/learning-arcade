import { User } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import { ChapterSelectScreen } from './components/ChapterSelectScreen';
import { DriveSyncModal } from './components/DriveSyncModal';
import { EvsStudioScreen } from './components/EvsStudioScreen';
import { Header } from './components/Header';
import { HomeScreen } from './components/HomeScreen';
import { MathGameScreen } from './components/MathGameScreen';
import { MathHubScreen } from './components/MathHubScreen';
import { ProfileModal } from './components/ProfileModal';
import { ResultsModal } from './components/ResultsModal';
import {
  AppData,
  EvsExercise,
  RoundSummaryModalData,
  UserProfile,
  ViewId,
} from './types/arcade';
import {
  DriveFolderInfo,
  loadSavedFolderPref,
  saveFolderPref,
} from './utils/driveSync';
import {
  clearAccessToken,
  googleLogout,
  googleSignIn,
  initGoogleAuth,
} from './utils/googleAuth';
import { FACTOR_ROUNDS, SKIP_ROUNDS } from './utils/mathEngine';
import { sfx } from './utils/sfx';
import { createProfileObject, loadAppData, saveAppData } from './utils/storage';

export default function App() {
  const [appData, setAppData] = useState<AppData>(() => loadAppData());
  const [view, setView] = useState<ViewId>('home');
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Math gameplay state
  const [mathMode, setMathMode] = useState<'tables' | 'factors'>('tables');
  const [step, setStep] = useState(3);
  const [factorBase, setFactorBase] = useState<number | 'mixed'>(3);
  const [roundIndex, setRoundIndex] = useState(0);
  const [sessionScore, setSessionScore] = useState(0);
  const [roundStars, setRoundStars] = useState<number[]>([]);
  const [mathRunId, setMathRunId] = useState(0);

  // EVS gameplay state
  const [evsExercises, setEvsExercises] = useState<EvsExercise[]>([]);
  const [evsStageIdx, setEvsStageIdx] = useState(0);
  const [evsSessionScore, setEvsSessionScore] = useState(0);
  const [evsStars, setEvsStars] = useState<number[]>([]);
  const [evsRunId, setEvsRunId] = useState(0);

  // Shared results modal
  const [resultsModal, setResultsModal] = useState<RoundSummaryModalData | null>(null);

  // Google Drive shared folder sync state (accessToken kept strictly in memory)
  const [driveModalOpen, setDriveModalOpen] = useState(false);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [driveAccessToken, setDriveAccessToken] = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<DriveFolderInfo | null>(() =>
    loadSavedFolderPref()
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  useEffect(() => {
    saveAppData(appData);
  }, [appData]);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (user, token) => {
        setGoogleUser(user);
        setDriveAccessToken(token);
      },
      (user) => {
        setGoogleUser(user);
        setDriveAccessToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const activeProfile: UserProfile =
    appData.profiles.find((p) => p.id === appData.activeProfileId) ?? appData.profiles[0];

  const updateActiveProfile = useCallback(
    (updater: (prof: UserProfile) => UserProfile) => {
      setAppData((prev) => ({
        ...prev,
        profiles: prev.profiles.map((p) =>
          p.id === activeProfile.id ? updater(p) : p
        ),
      }));
    },
    [activeProfile.id]
  );

  const handleSelectProfile = (id: string) => {
    sfx.tap();
    setAppData((prev) => ({ ...prev, activeProfileId: id }));
    setProfileModalOpen(false);
    setView('home');
  };

  const handleCreateProfile = (name: string, avatar: string) => {
    sfx.correct();
    const prof = createProfileObject(name, avatar);
    setAppData((prev) => ({
      activeProfileId: prof.id,
      profiles: [...prev.profiles, prof],
    }));
    setProfileModalOpen(false);
    setView('home');
  };

  const handleDeleteProfile = (id: string) => {
    sfx.tap();
    setAppData((prev) => {
      if (prev.profiles.length <= 1) return prev;
      const remaining = prev.profiles.filter((p) => p.id !== id);
      const nextActive =
        prev.activeProfileId === id ? remaining[0].id : prev.activeProfileId;
      return { activeProfileId: nextActive, profiles: remaining };
    });
    if (view !== 'home') setView('home');
  };

  const handleAddTable = (tableNum: number): boolean => {
    if (isNaN(tableNum) || tableNum < 2 || tableNum > 15) {
      sfx.wrong();
      return false;
    }
    if (!activeProfile.activeTables.includes(tableNum)) {
      sfx.correct();
      updateActiveProfile((prof) => ({
        ...prof,
        activeTables: [...prof.activeTables, tableNum].sort((a, b) => a - b),
      }));
    } else {
      sfx.tap();
    }
    return true;
  };

  const handleStartSkipCounting = (selectedStep: number) => {
    sfx.tap();
    setMathMode('tables');
    setStep(selectedStep);
    setRoundIndex(0);
    setSessionScore(0);
    setRoundStars([]);
    setMathRunId((id) => id + 1);
    setResultsModal(null);
    setView('tables-game');
  };

  const handleStartFactors = (selectedBase: number | 'mixed') => {
    sfx.tap();
    setMathMode('factors');
    setFactorBase(selectedBase);
    setRoundIndex(0);
    setSessionScore(0);
    setRoundStars([]);
    setMathRunId((id) => id + 1);
    setResultsModal(null);
    setView('factors-game');
  };

  const handleMathRoundComplete = (
    stars: number,
    roundScore: number,
    accuracy: number,
    isFinal: boolean
  ): RoundSummaryModalData => {
    const config =
      mathMode === 'tables' ? SKIP_ROUNDS[roundIndex] : FACTOR_ROUNDS[roundIndex];
    const nextStars = [...roundStars];
    nextStars[roundIndex] = stars;
    setRoundStars(nextStars);

    const totalEarnedStars = nextStars.reduce((sum, v) => sum + (v || 0), 0);
    let unlockMessage = '';

    if (isFinal && mathMode === 'tables') {
      const key = String(step);
      const alreadyMastered = Boolean(activeProfile.completedTables[key]);
      unlockMessage = alreadyMastered
        ? `✓ Table of ${step} reinforced! Bigger factors (${step * 11}–${step * 20}) stay unlocked.`
        : `Unlocked! Bigger numbers with factor ${step} (up to ${step * 20}) are now active in Factors!`;
    }

    updateActiveProfile((prof) => {
      const updated: UserProfile = {
        ...prof,
        totalPoints: prof.totalPoints + roundScore,
        totalStars: prof.totalStars + stars,
      };
      if (isFinal && mathMode === 'tables') {
        const key = String(step);
        const prev = prof.completedTables[key] ?? {
          bestStars: 0,
          bestScore: 0,
          completions: 0,
          lastCompletedAt: 0,
        };
        updated.completedTables = {
          ...prof.completedTables,
          [key]: {
            bestStars: Math.max(prev.bestStars, totalEarnedStars),
            bestScore: Math.max(prev.bestScore, sessionScore),
            completions: prev.completions + 1,
            lastCompletedAt: Date.now(),
          },
        };
      } else if (isFinal && mathMode === 'factors') {
        const key = String(factorBase);
        const prev = prof.completedFactors[key] ?? { bestStars: 0, bestScore: 0 };
        updated.completedFactors = {
          ...prof.completedFactors,
          [key]: {
            bestStars: Math.max(prev.bestStars, totalEarnedStars),
            bestScore: Math.max(prev.bestScore, sessionScore),
          },
        };
      }
      return updated;
    });

    return {
      badge: `${config.badge} Complete`,
      title: stars === 3 ? 'Brilliant Work!' : stars === 2 ? 'Great Job!' : 'Round Complete!',
      stars,
      roundScore,
      accuracy,
      isFinal,
      totalScore: sessionScore,
      totalStars: totalEarnedStars,
      maxStars: 12,
      unlockMessage,
      primaryLabel: isFinal ? 'Play Again' : `Start Round ${config.number + 1} →`,
      secondaryLabel: isFinal
        ? mathMode === 'tables'
          ? 'Choose Another Table'
          : 'Choose Another Factor Set'
        : undefined,
    };
  };

  const handleStartEvsGame = (exercises: EvsExercise[], rawText: string) => {
    updateActiveProfile((prof) => ({ ...prof, evsLastText: rawText }));
    setEvsExercises(exercises);
    setEvsStageIdx(0);
    setEvsSessionScore(0);
    setEvsStars([]);
    setEvsRunId((id) => id + 1);
    setResultsModal(null);
    setView('evs-game');
  };

  const handleEvsStageComplete = (
    stars: number,
    roundScore: number,
    accuracy: number,
    isFinal: boolean
  ): RoundSummaryModalData => {
    const nextStars = [...evsStars];
    nextStars[evsStageIdx] = stars;
    setEvsStars(nextStars);
    const totalEarnedStars = nextStars.reduce((sum, v) => sum + (v || 0), 0);

    updateActiveProfile((prof) => ({
      ...prof,
      totalPoints: prof.totalPoints + roundScore,
      totalStars: prof.totalStars + stars,
      evsBestScore: isFinal
        ? Math.max(prof.evsBestScore || 0, evsSessionScore)
        : prof.evsBestScore,
    }));

    return {
      badge: isFinal ? 'Stage 2 Complete' : 'Stage 1 Complete',
      title: isFinal ? 'EVS Mastered!' : 'Multiple Choice Done!',
      stars,
      roundScore,
      accuracy,
      isFinal,
      totalScore: evsSessionScore,
      totalStars: totalEarnedStars,
      maxStars: 6,
      unlockMessage: isFinal ? `Saved to ${activeProfile.name}'s profile.` : '',
      primaryLabel: isFinal
        ? 'Practice Same Text Again'
        : 'Start Stage 2: Fill in Words →',
      secondaryLabel: isFinal ? 'Enter New EVS Text' : undefined,
    };
  };

  const handleModalPrimary = useCallback(() => {
    if (!resultsModal) return;
    sfx.tap();
    const wasFinal = resultsModal.isFinal;
    setResultsModal(null);

    if (view === 'tables-game' || view === 'factors-game') {
      if (!wasFinal) {
        setRoundIndex((prev) => prev + 1);
      } else {
        setRoundIndex(0);
        setSessionScore(0);
        setRoundStars([]);
        setMathRunId((id) => id + 1);
      }
    } else if (view === 'evs-game') {
      if (!wasFinal) {
        setEvsStageIdx(1);
      } else {
        setEvsStageIdx(0);
        setEvsSessionScore(0);
        setEvsStars([]);
        setEvsRunId((id) => id + 1);
      }
    }
  }, [resultsModal, view]);

  const handleModalSecondary = () => {
    sfx.tap();
    setResultsModal(null);
    if (view === 'tables-game') setView('tables-select');
    else if (view === 'factors-game') setView('factors-select');
    else if (view === 'evs-game') setView('evs-setup');
  };

  // Allow Enter / Space to advance ResultsModal
  useEffect(() => {
    if (!resultsModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.code === 'NumpadEnter' || e.key === ' ') {
        e.preventDefault();
        handleModalPrimary();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resultsModal, handleModalPrimary]);

  const handleBack = () => {
    sfx.tap();
    if (view === 'math-hub' || view === 'evs-setup') setView('home');
    else if (view === 'tables-select' || view === 'factors-select') setView('math-hub');
    else if (view === 'tables-game') setView('tables-select');
    else if (view === 'factors-game') setView('factors-select');
    else if (view === 'evs-game') setView('evs-setup');
  };

  const getHeaderMeta = (): { title: string; backLabel?: string } => {
    switch (view) {
      case 'home':
        return { title: 'Learning Arcade' };
      case 'math-hub':
        return { title: 'Mathematics', backLabel: 'Subjects' };
      case 'tables-select':
        return { title: 'Skip Counting', backLabel: 'Chapters' };
      case 'factors-select':
        return { title: 'Factors of a Number', backLabel: 'Chapters' };
      case 'tables-game':
        return { title: `Skip by ${step}s`, backLabel: 'Choose' };
      case 'factors-game':
        return {
          title:
            factorBase === 'mixed'
              ? 'Factors: Mixed'
              : `Factors: Table of ${factorBase}`,
          backLabel: 'Choose',
        };
      case 'evs-setup':
        return { title: 'EVS Exercise Studio', backLabel: 'Subjects' };
      case 'evs-game':
        return { title: 'EVS Practice', backLabel: 'EVS Text' };
    }
  };

  const headerMeta = getHeaderMeta();
  const inGameplay =
    view === 'tables-game' || view === 'factors-game' || view === 'evs-game';

  return (
    <div className="min-h-dvh flex flex-col">
      <Header
        view={view}
        title={headerMeta.title}
        backLabel={headerMeta.backLabel}
        onBack={handleBack}
        profile={activeProfile}
        onOpenProfileModal={() => {
          sfx.tap();
          setProfileModalOpen(true);
        }}
        inGameplay={inGameplay}
        totalRounds={view === 'evs-game' ? 2 : 4}
        activeRoundIdx={view === 'evs-game' ? evsStageIdx : roundIndex}
        roundPrefix={view === 'evs-game' ? 'S' : 'R'}
        sessionScore={view === 'evs-game' ? evsSessionScore : sessionScore}
        soundEnabled={soundEnabled}
        onToggleSound={() => {
          const next = !soundEnabled;
          sfx.enabled = next;
          setSoundEnabled(next);
          if (next) sfx.tap();
        }}
      />

      {view === 'home' && (
        <HomeScreen
          profile={activeProfile}
          onOpenProfileModal={() => {
            sfx.tap();
            setProfileModalOpen(true);
          }}
          onOpenDriveSync={() => {
            sfx.tap();
            setDriveModalOpen(true);
          }}
          driveFolderName={selectedFolder?.name ?? null}
          driveConnected={Boolean(driveAccessToken)}
          onOpenMath={() => {
            sfx.tap();
            setView('math-hub');
          }}
          onOpenEvs={() => {
            sfx.tap();
            setView('evs-setup');
          }}
        />
      )}

      {view === 'math-hub' && (
        <MathHubScreen
          profile={activeProfile}
          onOpenTables={() => {
            sfx.tap();
            setView('tables-select');
          }}
          onOpenFactors={() => {
            sfx.tap();
            setView('factors-select');
          }}
          onAddTable={handleAddTable}
        />
      )}

      {(view === 'tables-select' || view === 'factors-select') && (
        <ChapterSelectScreen
          mode={view === 'tables-select' ? 'tables' : 'factors'}
          profile={activeProfile}
          onSelectTable={handleStartSkipCounting}
          onSelectFactorBase={handleStartFactors}
        />
      )}

      {(view === 'tables-game' || view === 'factors-game') && (
        <MathGameScreen
          key={`${mathMode}-${mathRunId}`}
          mode={mathMode}
          profile={activeProfile}
          step={step}
          factorBase={factorBase}
          roundIndex={roundIndex}
          sessionScore={sessionScore}
          roundStars={roundStars}
          onRoundIndexChange={setRoundIndex}
          onScoreAdd={(pts) => setSessionScore((prev) => prev + pts)}
          onRoundComplete={handleMathRoundComplete}
          onShowModal={setResultsModal}
          modalOpen={Boolean(resultsModal)}
          onResetSession={() => {
            setRoundIndex(0);
            setSessionScore(0);
            setRoundStars([]);
          }}
        />
      )}

      {(view === 'evs-setup' || view === 'evs-game') && (
        <EvsStudioScreen
          key={view === 'evs-game' ? `evs-${evsRunId}` : 'evs-setup'}
          mode={view === 'evs-setup' ? 'setup' : 'game'}
          profile={activeProfile}
          onStartGame={handleStartEvsGame}
          exercises={evsExercises}
          stageIdx={evsStageIdx}
          onScoreAdd={(pts) => setEvsSessionScore((prev) => prev + pts)}
          onStageComplete={handleEvsStageComplete}
          onShowModal={setResultsModal}
          modalOpen={Boolean(resultsModal)}
        />
      )}

      <ProfileModal
        isOpen={profileModalOpen}
        profiles={appData.profiles}
        activeProfileId={activeProfile.id}
        onSelectProfile={handleSelectProfile}
        onCreateProfile={handleCreateProfile}
        onDeleteProfile={handleDeleteProfile}
        onClose={() => {
          sfx.tap();
          setProfileModalOpen(false);
        }}
      />

      <ResultsModal
        data={resultsModal}
        onPrimary={handleModalPrimary}
        onSecondary={handleModalSecondary}
      />

      <DriveSyncModal
        isOpen={driveModalOpen}
        onClose={() => {
          sfx.tap();
          setDriveModalOpen(false);
        }}
        googleUser={googleUser}
        accessToken={driveAccessToken}
        onSignIn={async () => {
          const { user, accessToken } = await googleSignIn();
          setGoogleUser(user);
          setDriveAccessToken(accessToken);
        }}
        onSignOut={async () => {
          await googleLogout();
          setGoogleUser(null);
          setDriveAccessToken(null);
        }}
        onTokenExpired={() => {
          clearAccessToken();
          setDriveAccessToken(null);
        }}
        selectedFolder={selectedFolder}
        onSelectFolder={(folder) => {
          setSelectedFolder(folder);
          saveFolderPref(folder);
        }}
        localProfiles={appData.profiles}
        onMergeProfiles={(mergedProfiles) => {
          setAppData((prev) => ({
            ...prev,
            profiles: mergedProfiles.length > 0 ? mergedProfiles : prev.profiles,
          }));
        }}
        onSyncSuccessTimestamp={(ts) => setLastSyncedAt(ts)}
        lastSyncedAt={lastSyncedAt}
      />
    </div>
  );
}
