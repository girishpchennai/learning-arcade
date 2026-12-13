import { CompletedTableRecord, UserProfile } from '../types/arcade';

const DRIVE_FILES_API = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3/files';
const FOLDER_PREF_KEY = 'learning_arcade_drive_folder_v1';
const PROFILE_FILE_PREFIX = 'learning-arcade-profile-';

export interface DriveFolderInfo {
  id: string;
  name: string;
  shared?: boolean;
  ownerName?: string;
  canEdit?: boolean;
}

export interface DriveProfileFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
}

export interface DriveSavedPayload {
  schemaVersion: 1;
  updatedAt: number;
  updatedByEmail?: string;
  profile: UserProfile;
}

export function loadSavedFolderPref(): DriveFolderInfo | null {
  try {
    const raw = localStorage.getItem(FOLDER_PREF_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DriveFolderInfo;
    if (parsed && parsed.id && parsed.name) return parsed;
  } catch {
    // Ignore malformed preference
  }
  return null;
}

export function saveFolderPref(folder: DriveFolderInfo | null): void {
  try {
    if (!folder) {
      localStorage.removeItem(FOLDER_PREF_KEY);
    } else {
      localStorage.setItem(FOLDER_PREF_KEY, JSON.stringify(folder));
    }
  } catch {
    // Ignore storage errors
  }
}

export function extractFolderId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) return match[1];
  const idMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (idMatch && idMatch[1]) return idMatch[1];
  return trimmed;
}

async function driveFetch(
  url: string,
  accessToken: string,
  init?: RequestInit
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let message = `Google Drive request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) {
        message = errBody.error.message;
      }
    } catch {
      // Ignore parse error
    }
    const err = new Error(message) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return res;
}

export async function listAccessibleFolders(
  accessToken: string,
  searchQuery = ''
): Promise<DriveFolderInfo[]> {
  const escaped = searchQuery.trim().replace(/'/g, "\\'");
  const qParts = [
    "mimeType = 'application/vnd.google-apps.folder'",
    'trashed = false',
  ];
  if (escaped) {
    qParts.push(`name contains '${escaped}'`);
  }

  const params = new URLSearchParams({
    q: qParts.join(' and '),
    fields:
      'files(id,name,shared,owners(displayName,emailAddress),capabilities(canAddChildren))',
    orderBy: 'modifiedTime desc',
    pageSize: '30',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });

  const res = await driveFetch(`${DRIVE_FILES_API}?${params.toString()}`, accessToken);
  const data = (await res.json()) as {
    files?: Array<{
      id: string;
      name: string;
      shared?: boolean;
      owners?: Array<{ displayName?: string; emailAddress?: string }>;
      capabilities?: { canAddChildren?: boolean };
    }>;
  };

  return (data.files ?? []).map((f) => ({
    id: f.id,
    name: f.name,
    shared: Boolean(f.shared),
    ownerName: f.owners?.[0]?.displayName || f.owners?.[0]?.emailAddress,
    canEdit: f.capabilities?.canAddChildren !== false,
  }));
}

export async function verifyDriveFolder(
  accessToken: string,
  folderIdOrUrl: string
): Promise<DriveFolderInfo> {
  const id = extractFolderId(folderIdOrUrl);
  if (!id) {
    throw new Error('Please enter a valid Google Drive folder link or ID.');
  }
  const params = new URLSearchParams({
    fields: 'id,name,mimeType,shared,owners(displayName,emailAddress),capabilities(canAddChildren)',
    supportsAllDrives: 'true',
  });
  const res = await driveFetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(id)}?${params.toString()}`,
    accessToken
  );
  const f = (await res.json()) as {
    id: string;
    name: string;
    mimeType: string;
    shared?: boolean;
    owners?: Array<{ displayName?: string; emailAddress?: string }>;
    capabilities?: { canAddChildren?: boolean };
  };
  if (f.mimeType !== 'application/vnd.google-apps.folder') {
    throw new Error('The selected Google Drive item is not a folder.');
  }
  return {
    id: f.id,
    name: f.name,
    shared: Boolean(f.shared),
    ownerName: f.owners?.[0]?.displayName || f.owners?.[0]?.emailAddress,
    canEdit: f.capabilities?.canAddChildren !== false,
  };
}

export async function createDriveFolder(
  accessToken: string,
  folderName: string
): Promise<DriveFolderInfo> {
  const cleanName = folderName.trim();
  if (!cleanName) {
    throw new Error('Folder name cannot be empty.');
  }
  const res = await driveFetch(
    `${DRIVE_FILES_API}?fields=id,name,shared,capabilities(canAddChildren)&supportsAllDrives=true`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: cleanName,
        mimeType: 'application/vnd.google-apps.folder',
      }),
    }
  );
  const f = (await res.json()) as {
    id: string;
    name: string;
    shared?: boolean;
    capabilities?: { canAddChildren?: boolean };
  };
  return {
    id: f.id,
    name: f.name,
    shared: Boolean(f.shared),
    canEdit: f.capabilities?.canAddChildren !== false,
  };
}

export function getProfileFileName(profileId: string): string {
  const safeId = profileId.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${PROFILE_FILE_PREFIX}${safeId}.json`;
}

export async function listProfileFilesInFolder(
  accessToken: string,
  folderId: string
): Promise<DriveProfileFileMeta[]> {
  const safeFolderId = folderId.replace(/'/g, "\\'");
  const q = `'${safeFolderId}' in parents and trashed = false and name contains '${PROFILE_FILE_PREFIX}'`;
  const params = new URLSearchParams({
    q,
    fields: 'files(id,name,modifiedTime)',
    pageSize: '100',
    supportsAllDrives: 'true',
    includeItemsFromAllDrives: 'true',
  });
  const res = await driveFetch(`${DRIVE_FILES_API}?${params.toString()}`, accessToken);
  const data = (await res.json()) as { files?: DriveProfileFileMeta[] };
  return data.files ?? [];
}

export async function downloadProfileFile(
  accessToken: string,
  fileId: string
): Promise<UserProfile | null> {
  const res = await driveFetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    accessToken
  );
  const raw = (await res.json()) as Partial<DriveSavedPayload> & Partial<UserProfile>;
  if (raw && raw.profile && raw.profile.id) {
    return raw.profile;
  }
  if (raw && raw.id && Array.isArray(raw.activeTables)) {
    return raw as UserProfile;
  }
  return null;
}

export async function uploadProfileToFolder(
  accessToken: string,
  folderId: string,
  profile: UserProfile,
  existingFiles: DriveProfileFileMeta[],
  updatedByEmail?: string
): Promise<'created' | 'updated'> {
  const fileName = getProfileFileName(profile.id);
  const existing = existingFiles.find((f) => f.name === fileName);

  const payload: DriveSavedPayload = {
    schemaVersion: 1,
    updatedAt: Date.now(),
    updatedByEmail,
    profile,
  };

  const boundary = `arcade_sync_${Date.now()}`;
  const metadata = existing
    ? { name: fileName }
    : { name: fileName, parents: [folderId], mimeType: 'application/json' };

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(payload, null, 2)}\r\n` +
    `--${boundary}--`;

  if (existing) {
    await driveFetch(
      `${DRIVE_UPLOAD_API}/${encodeURIComponent(existing.id)}?uploadType=multipart&supportsAllDrives=true`,
      accessToken,
      {
        method: 'PATCH',
        headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
        body,
      }
    );
    return 'updated';
  }

  await driveFetch(
    `${DRIVE_UPLOAD_API}?uploadType=multipart&supportsAllDrives=true`,
    accessToken,
    {
      method: 'POST',
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    }
  );
  return 'created';
}

export async function deleteProfileFileFromDrive(
  accessToken: string,
  fileId: string
): Promise<void> {
  await driveFetch(
    `${DRIVE_FILES_API}/${encodeURIComponent(fileId)}?supportsAllDrives=true`,
    accessToken,
    { method: 'DELETE' }
  );
}

/**
 * Merges a local profile and a remote Drive profile without losing progress
 * when multiple family phones update the same learner.
 */
export function mergeUserProfiles(
  local: UserProfile | undefined,
  remote: UserProfile
): UserProfile {
  if (!local) return remote;

  const activeTables = Array.from(
    new Set([...local.activeTables, ...remote.activeTables])
  ).sort((a, b) => a - b);

  const completedTables: Record<string, CompletedTableRecord> = {
    ...local.completedTables,
  };
  for (const [key, rec] of Object.entries(remote.completedTables)) {
    const prev = completedTables[key];
    if (!prev) {
      completedTables[key] = rec;
    } else {
      completedTables[key] = {
        bestStars: Math.max(prev.bestStars, rec.bestStars),
        bestScore: Math.max(prev.bestScore, rec.bestScore),
        completions: Math.max(prev.completions, rec.completions),
        lastCompletedAt: Math.max(prev.lastCompletedAt || 0, rec.lastCompletedAt || 0),
      };
    }
  }

  const completedFactors = { ...local.completedFactors };
  for (const [key, rec] of Object.entries(remote.completedFactors)) {
    const prev = completedFactors[key];
    if (!prev) {
      completedFactors[key] = rec;
    } else {
      completedFactors[key] = {
        bestStars: Math.max(prev.bestStars, rec.bestStars),
        bestScore: Math.max(prev.bestScore, rec.bestScore),
      };
    }
  }

  return {
    id: local.id,
    name: remote.name || local.name,
    avatar: remote.avatar || local.avatar,
    activeTables,
    totalPoints: Math.max(local.totalPoints, remote.totalPoints),
    totalStars: Math.max(local.totalStars, remote.totalStars),
    completedTables,
    completedFactors,
    evsLastText: remote.evsLastText || local.evsLastText,
    evsBestScore: Math.max(local.evsBestScore || 0, remote.evsBestScore || 0),
  };
}
