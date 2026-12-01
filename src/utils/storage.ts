import { MemoryExhibit, MuseumBackupPayload, MuseumSettings } from '../types/museum';

const DB_NAME = 'our-virtual-museum-db';
const DB_VERSION = 1;
const STORE_KV = 'kv';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(key: string): Promise<T | undefined> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const store = tx.objectStore(STORE_KV);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return undefined;
  }
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KV, 'readwrite');
    const store = tx.objectStore(STORE_KV);
    const req = store.put(value, key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KV, 'readwrite');
    const store = tx.objectStore(STORE_KV);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export type StoredMemoryPatch = {
  title?: string;
  date?: string;
  location?: string;
  description?: string;
  audioScript?: string;
  customPhotoUrl?: string;
};

const SETTINGS_KEY = 'museum_settings_v1';
const MEMORIES_KEY = 'museum_memories_v1';
const SONG_KEY = 'museum_custom_song_v1';
const MARIAM_GLB_KEY = 'museum_mariam_glb_v1';
const ANASS_GLB_KEY = 'museum_anass_glb_v1';

export async function loadSavedSettings(): Promise<Partial<MuseumSettings> | undefined> {
  return idbGet<Partial<MuseumSettings>>(SETTINGS_KEY);
}

export async function saveSettings(settings: MuseumSettings): Promise<void> {
  await idbSet(SETTINGS_KEY, settings);
}

export async function loadSavedMemories(): Promise<Record<string, StoredMemoryPatch>> {
  return (await idbGet<Record<string, StoredMemoryPatch>>(MEMORIES_KEY)) ?? {};
}

export async function saveMemoriesMap(map: Record<string, StoredMemoryPatch>): Promise<void> {
  await idbSet(MEMORIES_KEY, map);
}

export async function saveCustomSong(blob: Blob, name: string): Promise<void> {
  await idbSet(SONG_KEY, { blob, name });
}

export async function loadCustomSong(): Promise<{ blob: Blob; name: string } | undefined> {
  return idbGet<{ blob: Blob; name: string }>(SONG_KEY);
}

export async function clearCustomSong(): Promise<void> {
  await idbDelete(SONG_KEY);
}

export async function saveCharacterGlb(
  who: 'mariam' | 'anass',
  blob: Blob,
  name: string
): Promise<void> {
  await idbSet(who === 'mariam' ? MARIAM_GLB_KEY : ANASS_GLB_KEY, { blob, name });
}

export async function loadCharacterGlb(
  who: 'mariam' | 'anass'
): Promise<{ blob: Blob; name: string } | undefined> {
  return idbGet<{ blob: Blob; name: string }>(who === 'mariam' ? MARIAM_GLB_KEY : ANASS_GLB_KEY);
}

export async function clearCharacterGlb(who: 'mariam' | 'anass'): Promise<void> {
  await idbDelete(who === 'mariam' ? MARIAM_GLB_KEY : ANASS_GLB_KEY);
}

export async function clearAllSavedMuseumData(): Promise<void> {
  await idbDelete(SETTINGS_KEY);
  await idbDelete(MEMORIES_KEY);
  await idbDelete(SONG_KEY);
  await idbDelete(MARIAM_GLB_KEY);
  await idbDelete(ANASS_GLB_KEY);
}

/**
 * Downscales large phone camera photos smoothly to a crisp gallery resolution
 * (max 1600px on the longest edge) so 20+ personal photos load instantaneously
 * and keep WebGL textures sharp at 60 FPS.
 */
export function processImageFileToDataUrl(file: File, maxDimension = 1600): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function buildBackupJson(settings: MuseumSettings, memories: MemoryExhibit[]): string {
  const payload: MuseumBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    settings,
    memories: {},
  };
  for (const m of memories) {
    payload.memories[m.id] = {
      title: m.title,
      date: m.date,
      location: m.location,
      description: m.description,
      audioScript: m.audioScript,
      customPhotoUrl: m.customPhotoUrl,
    };
  }
  return JSON.stringify(payload, null, 2);
}

export function parseBackupJson(raw: string): MuseumBackupPayload {
  const parsed = JSON.parse(raw) as MuseumBackupPayload;
  if (!parsed || typeof parsed !== 'object' || !parsed.settings || !parsed.memories) {
    throw new Error('Invalid museum backup file format');
  }
  return parsed;
}

