import { useState } from 'react';
import { UserProfile } from '../types/arcade';
import { AVATAR_CHOICES } from '../utils/storage';

interface ProfileModalProps {
  isOpen: boolean;
  profiles: UserProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (name: string, avatar: string) => void;
  onDeleteProfile: (id: string) => void;
  onClose: () => void;
}

export function ProfileModal({
  isOpen,
  profiles,
  activeProfileId,
  onSelectProfile,
  onCreateProfile,
  onDeleteProfile,
  onClose,
}: ProfileModalProps) {
  const [newName, setNewName] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState(AVATAR_CHOICES[1]);
  const [nameError, setNameError] = useState(false);

  if (!isOpen) return null;

  const handleCreate = () => {
    const trimmed = newName.trim();
    if (!trimmed) {
      setNameError(true);
      return;
    }
    setNameError(false);
    onCreateProfile(trimmed, selectedAvatar);
    setNewName('');
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-white rounded-3xl p-6 shadow-xl animate-pop-in">
        <p className="text-xs font-bold text-blue-600 tracking-wide mb-1">Learner Profiles</p>
        <h2 id="profile-modal-title" className="font-display text-2xl font-extrabold text-slate-900 mb-4">
          Who is Learning?
        </h2>

        <div className="flex flex-col gap-2 mb-5">
          {profiles.map((p) => {
            const isActive = p.id === activeProfileId;
            const masteredCount = Object.keys(p.completedTables).length;
            return (
              <div
                key={p.id}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl border transition-colors ${
                  isActive
                    ? 'bg-blue-50/70 border-blue-600'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectProfile(p.id)}
                  className="flex items-center gap-3 flex-1 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded-lg"
                >
                  <span className="text-2xl" aria-hidden="true">
                    {p.avatar}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-slate-900 truncate">
                      {p.name} {isActive ? '(Active)' : ''}
                    </div>
                    <div className="text-xs font-semibold text-slate-500 tabular-nums">
                      ★ {p.totalStars} · {p.totalPoints} pts · {masteredCount} tables mastered
                    </div>
                  </div>
                </button>

                {profiles.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteProfile(p.id)}
                    className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 text-xs font-bold shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-red-600"
                  >
                    Remove
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <div className="pt-4 border-t border-slate-200 mb-5">
          <div className="text-xs font-extrabold text-slate-800 mb-2">Create New Learner</div>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {AVATAR_CHOICES.map((av) => (
              <button
                key={av}
                type="button"
                onClick={() => setSelectedAvatar(av)}
                aria-label={`Select avatar ${av}`}
                className={`w-10 h-10 rounded-xl border text-xl flex items-center justify-center transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                  selectedAvatar === av
                    ? 'border-blue-600 bg-blue-50 scale-105'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                {av}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              maxLength={18}
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (nameError) setNameError(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCreate();
                }
              }}
              placeholder="Enter name (e.g. Aarav)"
              className={`flex-1 h-11 rounded-xl border px-3 text-sm font-bold text-slate-900 bg-white focus:outline-none ${
                nameError
                  ? 'border-red-500 ring-2 ring-red-100'
                  : 'border-slate-300 focus:border-blue-600'
              }`}
            />
            <button
              type="button"
              onClick={handleCreate}
              className="h-11 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              + Create
            </button>
          </div>
          {nameError && (
            <p className="text-xs font-semibold text-red-600 mt-1.5">Please enter a learner name.</p>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          Done
        </button>
      </div>
    </div>
  );
}
