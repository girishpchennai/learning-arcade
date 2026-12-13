import { AppData, UserProfile } from '../types/arcade';

export const STORAGE_KEY = 'learning_arcade_v3';
export const DEFAULT_TABLES = [3, 6, 7];
export const AVATAR_CHOICES = ['🦊', '🐼', '🦁', '🚀', '🦉', '🐢', '🦄', '🌟'];

export const EVS_SAMPLES = {
  plants:
    'Plants make their own food in green leaves using sunlight, water, and air. The roots absorb water and minerals from the soil. The stem carries food and water to all parts of the plant. Flowers help the plant to produce seeds and fruits.',
  water:
    'Water is essential for all living beings on Earth. The heat of the sun changes water from rivers and oceans into vapour through evaporation. Water vapour cools down in the sky to form clouds. Rainwater fills up ponds, lakes, and underground reservoirs.',
};

export function createProfileObject(name: string, avatar = '🦊'): UserProfile {
  return {
    id: `prof_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    name: name.trim() || 'Player',
    avatar,
    activeTables: [...DEFAULT_TABLES],
    totalPoints: 0,
    totalStars: 0,
    completedTables: {},
    completedFactors: {},
    evsLastText: '',
    evsBestScore: 0,
  };
}

export function loadAppData(): AppData {
  try {
    const rawStr = localStorage.getItem(STORAGE_KEY);
    if (rawStr) {
      const parsed = JSON.parse(rawStr) as AppData;
      if (parsed && Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to default profile when storage is empty or malformed
  }
  const defaultProf = createProfileObject('Player 1', '🦊');
  return {
    activeProfileId: defaultProf.id,
    profiles: [defaultProf],
  };
}

export function saveAppData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}
