import AsyncStorage from '@react-native-async-storage/async-storage';
import { Level } from './types';

const KEYS = {
  names: 'fi.names',
  level: 'fi.level',
  used: 'fi.usedIds',
  twoImpostors: 'fi.twoImpostors',
} as const;

/** Wie viele zuletzt gespielte Fußballer gemerkt werden, um Wiederholungen zu vermeiden. */
const USED_LIMIT = 400;

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Speichern ist nur Komfort – Fehler ignorieren.
  }
}

export interface Settings {
  names: string[];
  level: Level;
  twoImpostors: boolean;
}

export async function loadSettings(): Promise<Settings> {
  const [names, level, twoImpostors] = await Promise.all([
    readJson<string[]>(KEYS.names, []),
    readJson<Level>(KEYS.level, 'easy'),
    readJson<boolean>(KEYS.twoImpostors, false),
  ]);
  return { names, level, twoImpostors };
}

export function saveSettings(s: Settings): Promise<void[]> {
  return Promise.all([
    writeJson(KEYS.names, s.names),
    writeJson(KEYS.level, s.level),
    writeJson(KEYS.twoImpostors, s.twoImpostors),
  ]);
}

export async function loadUsedIds(): Promise<Set<string>> {
  return new Set(await readJson<string[]>(KEYS.used, []));
}

export async function markUsed(id: string): Promise<void> {
  const list = (await readJson<string[]>(KEYS.used, [])).filter((x) => x !== id);
  list.push(id);
  await writeJson(KEYS.used, list.slice(-USED_LIMIT));
}
