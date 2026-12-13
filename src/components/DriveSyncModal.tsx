import { User } from 'firebase/auth';
import { Folder, FolderPlus, RefreshCw, Search, Trash2, UploadCloud } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { UserProfile } from '../types/arcade';
import {
  DriveFolderInfo,
  DriveProfileFileMeta,
  createDriveFolder,
  deleteProfileFileFromDrive,
  downloadProfileFile,
  getProfileFileName,
  listAccessibleFolders,
  listProfileFilesInFolder,
  mergeUserProfiles,
  uploadProfileToFolder,
  verifyDriveFolder,
} from '../utils/driveSync';
import { GoogleSignInButton } from './GoogleSignInButton';

interface DriveSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  googleUser: User | null;
  accessToken: string | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onTokenExpired: () => void;
  selectedFolder: DriveFolderInfo | null;
  onSelectFolder: (folder: DriveFolderInfo | null) => void;
  localProfiles: UserProfile[];
  onMergeProfiles: (mergedProfiles: UserProfile[]) => void;
  onSyncSuccessTimestamp: (timestamp: number) => void;
  lastSyncedAt: number | null;
}

type ConfirmAction =
  | {
      type: 'save';
      toCreate: UserProfile[];
      toUpdate: UserProfile[];
    }
  | {
      type: 'delete';
      file: DriveProfileFileMeta;
    };

export function DriveSyncModal({
  isOpen,
  onClose,
  googleUser,
  accessToken,
  onSignIn,
  onSignOut,
  onTokenExpired,
  selectedFolder,
  onSelectFolder,
  localProfiles,
  onMergeProfiles,
  onSyncSuccessTimestamp,
  lastSyncedAt,
}: DriveSyncModalProps) {
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    text: string;
    tone: 'neutral' | 'success' | 'error';
  } | null>(null);

  const [pickingFolder, setPickingFolder] = useState(false);
  const [folders, setFolders] = useState<DriveFolderInfo[]>([]);
  const [folderSearch, setFolderSearch] = useState('');
  const [folderLinkInput, setFolderLinkInput] = useState('');
  const [newFolderName, setNewFolderName] = useState('');

  const [remoteFiles, setRemoteFiles] = useState<DriveProfileFileMeta[]>([]);
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  const handleDriveError = useCallback(
    (err: unknown) => {
      const errorObj = err as Error & { status?: number };
      if (errorObj?.status === 401) {
        onTokenExpired();
        setStatusMessage({
          text: 'Your Google Drive session expired. Please sign in again to continue.',
          tone: 'error',
        });
      } else {
        setStatusMessage({
          text: errorObj?.message || 'Google Drive sync encountered an error.',
          tone: 'error',
        });
      }
    },
    [onTokenExpired]
  );

  const fetchFolders = useCallback(
    async (query = '') => {
      if (!accessToken) return;
      setBusy(true);
      try {
        const list = await listAccessibleFolders(accessToken, query);
        setFolders(list);
      } catch (err) {
        handleDriveError(err);
      } finally {
        setBusy(false);
      }
    },
    [accessToken, handleDriveError]
  );

  const refreshRemoteFiles = useCallback(async () => {
    if (!accessToken || !selectedFolder) return;
    setBusy(true);
    try {
      const files = await listProfileFilesInFolder(accessToken, selectedFolder.id);
      setRemoteFiles(files);
    } catch (err) {
      handleDriveError(err);
    } finally {
      setBusy(false);
    }
  }, [accessToken, selectedFolder, handleDriveError]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmAction(null);
      setStatusMessage(null);
      return;
    }
    if (accessToken && selectedFolder && !pickingFolder) {
      refreshRemoteFiles();
    } else if (accessToken && (!selectedFolder || pickingFolder)) {
      fetchFolders(folderSearch);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, accessToken, selectedFolder?.id, pickingFolder]);

  if (!isOpen) return null;

  const handleLoginClick = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      await onSignIn();
      setStatusMessage({
        text: 'Connected to Google Drive.',
        tone: 'success',
      });
    } catch (err) {
      handleDriveError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleLinkFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !folderLinkInput.trim()) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const folder = await verifyDriveFolder(accessToken, folderLinkInput);
      onSelectFolder(folder);
      setPickingFolder(false);
      setFolderLinkInput('');
      setStatusMessage({
        text: `Linked folder "${folder.name}".`,
        tone: 'success',
      });
    } catch (err) {
      handleDriveError(err);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !newFolderName.trim()) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const created = await createDriveFolder(accessToken, newFolderName);
      onSelectFolder(created);
      setPickingFolder(false);
      setNewFolderName('');
      setStatusMessage({
        text: `Created "${created.name}" in Google Drive. Share this folder with family members (Editor access) so everyone can sync.`,
        tone: 'success',
      });
    } catch (err) {
      handleDriveError(err);
    } finally {
      setBusy(false);
    }
  };

  const handlePullFromDrive = async () => {
    if (!accessToken || !selectedFolder) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const files = await listProfileFilesInFolder(accessToken, selectedFolder.id);
      setRemoteFiles(files);

      if (files.length === 0) {
        setStatusMessage({
          text: `No learner progress files found yet in "${selectedFolder.name}". Save your profiles to start sharing!`,
          tone: 'neutral',
        });
        return;
      }

      const downloaded: UserProfile[] = [];
      for (const f of files) {
        const prof = await downloadProfileFile(accessToken, f.id);
        if (prof) downloaded.push(prof);
      }

      const mergedMap = new Map<string, UserProfile>();
      localProfiles.forEach((p) => mergedMap.set(p.id, p));
      downloaded.forEach((remoteProf) => {
        const existingLocal = mergedMap.get(remoteProf.id);
        mergedMap.set(remoteProf.id, mergeUserProfiles(existingLocal, remoteProf));
      });

      onMergeProfiles(Array.from(mergedMap.values()));
      onSyncSuccessTimestamp(Date.now());
      setStatusMessage({
        text: `Loaded and merged ${downloaded.length} learner profile(s) from "${selectedFolder.name}".`,
        tone: 'success',
      });
    } catch (err) {
      handleDriveError(err);
    } finally {
      setBusy(false);
    }
  };

  const prepareSaveConfirmation = async () => {
    if (!accessToken || !selectedFolder) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      const files = await listProfileFilesInFolder(accessToken, selectedFolder.id);
      setRemoteFiles(files);
      const existingNames = new Set(files.map((f) => f.name));
      const toUpdate: UserProfile[] = [];
      const toCreate: UserProfile[] = [];
      localProfiles.forEach((p) => {
        if (existingNames.has(getProfileFileName(p.id))) {
          toUpdate.push(p);
        } else {
          toCreate.push(p);
        }
      });
      setConfirmAction({ type: 'save', toCreate, toUpdate });
    } catch (err) {
      handleDriveError(err);
    } finally {
      setBusy(false);
    }
  };

  const executeConfirmedAction = async () => {
    if (!accessToken || !selectedFolder || !confirmAction) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      if (confirmAction.type === 'save') {
        const currentFiles = await listProfileFilesInFolder(
          accessToken,
          selectedFolder.id
        );
        let createdCount = 0;
        let updatedCount = 0;
        for (const p of [...confirmAction.toUpdate, ...confirmAction.toCreate]) {
          const res = await uploadProfileToFolder(
            accessToken,
            selectedFolder.id,
            p,
            currentFiles,
            googleUser?.email || undefined
          );
          if (res === 'created') createdCount += 1;
          else updatedCount += 1;
        }
        const refreshed = await listProfileFilesInFolder(
          accessToken,
          selectedFolder.id
        );
        setRemoteFiles(refreshed);
        onSyncSuccessTimestamp(Date.now());
        setStatusMessage({
          text: `Saved to "${selectedFolder.name}": ${updatedCount} updated, ${createdCount} created.`,
          tone: 'success',
        });
      } else if (confirmAction.type === 'delete') {
        await deleteProfileFileFromDrive(accessToken, confirmAction.file.id);
        const refreshed = await listProfileFilesInFolder(
          accessToken,
          selectedFolder.id
        );
        setRemoteFiles(refreshed);
        setStatusMessage({
          text: `Removed "${confirmAction.file.name}" from Google Drive.`,
          tone: 'success',
        });
      }
    } catch (err) {
      handleDriveError(err);
    } finally {
      setConfirmAction(null);
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-sync-title"
    >
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white rounded-3xl p-6 shadow-xl animate-pop-in">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-xs font-bold text-blue-600 tracking-wide mb-0.5">
              Shared Family Sync
            </p>
            <h2
              id="drive-sync-title"
              className="font-display text-2xl font-extrabold text-slate-900"
            >
              Google Drive Folder
            </h2>
          </div>
          {googleUser && accessToken && (
            <button
              type="button"
              onClick={onSignOut}
              className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold shrink-0 cursor-pointer"
            >
              Sign out
            </button>
          )}
        </div>

        {/* Status feedback */}
        {statusMessage && (
          <div
            role="status"
            className={`mb-4 px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold ${
              statusMessage.tone === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : statusMessage.tone === 'error'
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        {/* Explicit Confirmation Overlay Step for Mutating / Destructive Drive Actions */}
        {confirmAction ? (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4">
            <h3 className="font-display text-lg font-extrabold text-amber-950 mb-1.5">
              {confirmAction.type === 'save'
                ? `Save Progress to "${selectedFolder?.name}"?`
                : 'Delete File from Google Drive?'}
            </h3>
            {confirmAction.type === 'save' ? (
              <div className="text-sm font-medium text-amber-900 space-y-2 mb-4">
                <p>
                  This will update or create one JSON file per learner inside your shared Google Drive folder:
                </p>
                {confirmAction.toUpdate.length > 0 && (
                  <p className="font-bold">
                    Overwrite existing file(s) for:{' '}
                    {confirmAction.toUpdate.map((p) => p.name).join(', ')}
                  </p>
                )}
                {confirmAction.toCreate.length > 0 && (
                  <p className="font-bold">
                    Create new file(s) for:{' '}
                    {confirmAction.toCreate.map((p) => p.name).join(', ')}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-sm font-medium text-amber-900 mb-4">
                Are you sure you want to permanently delete{' '}
                <strong className="font-mono text-xs">{confirmAction.file.name}</strong> from
                Google Drive? Other family members will no longer see this file.
              </p>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmAction(null)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-bold hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={executeConfirmedAction}
                className={`flex-1 py-2.5 px-4 rounded-xl text-white text-sm font-bold cursor-pointer ${
                  confirmAction.type === 'delete'
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {busy
                  ? 'Working...'
                  : confirmAction.type === 'delete'
                    ? 'Confirm Delete'
                    : 'Confirm Save'}
              </button>
            </div>
          </div>
        ) : !accessToken ? (
          /* Step 1: Sign in with Google */
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 text-center mb-4">
            <p className="text-sm font-semibold text-slate-600 mb-4 leading-relaxed">
              Sign in with Google to connect a shared family folder. Each learner&apos;s progress is stored as a separate file inside that folder so multiple devices stay in sync.
            </p>
            <GoogleSignInButton
              onClick={handleLoginClick}
              disabled={busy}
              label={busy ? 'Connecting...' : 'Sign in with Google'}
            />
          </div>
        ) : !selectedFolder || pickingFolder ? (
          /* Step 2: Select or Create Shared Drive Folder */
          <div className="space-y-4 mb-4">
            <div className="text-xs font-bold text-slate-500">
              Signed in as <span className="text-slate-800">{googleUser?.email}</span>
            </div>

            {/* Search existing folders */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-extrabold text-slate-800">
                  Choose a Folder (My Drive or Shared with Me)
                </span>
                {selectedFolder && (
                  <button
                    type="button"
                    onClick={() => setPickingFolder(false)}
                    className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <div className="flex gap-2 mb-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={folderSearch}
                    onChange={(e) => setFolderSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        fetchFolders(folderSearch);
                      }
                    }}
                    placeholder="Filter folders by name..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl border border-slate-300 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => fetchFolders(folderSearch)}
                  className="h-10 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold shrink-0 cursor-pointer"
                >
                  Search
                </button>
              </div>

              <div className="max-h-44 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100">
                {busy && folders.length === 0 ? (
                  <div className="p-4 text-center text-xs font-semibold text-slate-500">
                    Loading Google Drive folders...
                  </div>
                ) : folders.length === 0 ? (
                  <div className="p-4 text-center text-xs font-semibold text-slate-500">
                    No folders found. Paste a shared folder link or create a new folder below.
                  </div>
                ) : (
                  folders.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        onSelectFolder(f);
                        setPickingFolder(false);
                        setStatusMessage({
                          text: `Selected folder "${f.name}".`,
                          tone: 'success',
                        });
                      }}
                      className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-blue-50/60 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Folder className="w-4 h-4 text-blue-600 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 truncate">
                            {f.name}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-500 truncate">
                            {f.shared ? 'Shared folder' : 'My Drive'}
                            {f.ownerName ? ` · ${f.ownerName}` : ''}
                            {f.canEdit === false ? ' · View only' : ''}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-blue-600 shrink-0">Select</span>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Paste shared folder link */}
            <form onSubmit={handleLinkFolder} className="pt-3 border-t border-slate-200">
              <label
                htmlFor="drive-folder-link"
                className="block text-xs font-extrabold text-slate-800 mb-1.5"
              >
                Or Paste Shared Folder Link / ID
              </label>
              <div className="flex gap-2">
                <input
                  id="drive-folder-link"
                  type="text"
                  value={folderLinkInput}
                  onChange={(e) => setFolderLinkInput(e.target.value)}
                  placeholder="https://drive.google.com/drive/folders/..."
                  className="flex-1 h-10 px-3 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !folderLinkInput.trim()}
                  className="h-10 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  Link
                </button>
              </div>
            </form>

            {/* Create new folder */}
            <form onSubmit={handleCreateFolder} className="pt-3 border-t border-slate-200">
              <label
                htmlFor="new-drive-folder"
                className="block text-xs font-extrabold text-slate-800 mb-1.5"
              >
                Or Create a New Family Folder
              </label>
              <div className="flex gap-2">
                <input
                  id="new-drive-folder"
                  type="text"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="e.g. Family Learning Arcade"
                  className="flex-1 h-10 px-3 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={busy || !newFolderName.trim()}
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  <FolderPlus className="w-4 h-4" />
                  Create
                </button>
              </div>
            </form>
          </div>
        ) : (
          /* Step 3: Active Folder Sync Controls */
          <div className="space-y-4 mb-4">
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <Folder className="w-5 h-5 text-blue-600 shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-slate-900 truncate">
                    {selectedFolder.name}
                  </div>
                  <div className="text-xs font-semibold text-slate-500">
                    {googleUser?.email}
                    {lastSyncedAt
                      ? ` · Synced ${new Date(lastSyncedAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : ''}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPickingFolder(true)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold shrink-0 cursor-pointer"
              >
                Change
              </button>
            </div>

            {selectedFolder.canEdit === false && (
              <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                You appear to have View-Only access to this folder. Ask the folder owner for Editor access to save progress back.
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handlePullFromDrive}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${busy ? 'animate-spin' : ''}`} />
                Load Family Progress
              </button>
              <button
                type="button"
                disabled={busy || selectedFolder.canEdit === false}
                onClick={prepareSaveConfirmation}
                className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-bold cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" />
                Save Progress to Drive
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-extrabold text-slate-700">
                  Learner Files in This Folder ({remoteFiles.length})
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={refreshRemoteFiles}
                  className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
                >
                  Refresh
                </button>
              </div>

              {remoteFiles.length === 0 ? (
                <div className="p-3.5 rounded-2xl border border-dashed border-slate-300 text-center text-xs font-semibold text-slate-500">
                  No saved learner files in this folder yet.
                </div>
              ) : (
                <div className="max-h-40 overflow-y-auto border border-slate-200 rounded-2xl divide-y divide-slate-100">
                  {remoteFiles.map((file) => (
                    <div
                      key={file.id}
                      className="px-3.5 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-slate-800 truncate">
                          {file.name}
                        </div>
                        {file.modifiedTime && (
                          <div className="text-[11px] font-medium text-slate-500">
                            Updated {new Date(file.modifiedTime).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmAction({ type: 'delete', file })}
                        aria-label={`Delete ${file.name} from Google Drive`}
                        className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
        >
          Close
        </button>
      </div>
    </div>
  );
}
