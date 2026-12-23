import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import playersData from '../data/players.json';
import { pickRound } from './pickRound';
import { loadSettings, loadUsedIds, markUsed, saveSettings, Settings } from './storage';
import { Footballer, Round } from './types';

const FOOTBALLERS = playersData as Footballer[];

interface GameState {
  ready: boolean;
  settings: Settings;
  setSettings: (s: Settings) => void;
  round: Round | null;
  /** Startet eine neue Runde mit den aktuellen Einstellungen. */
  startRound: () => Promise<Round>;
  footballerCount: number;
}

const GameContext = createContext<GameState | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettingsState] = useState<Settings>({ names: [], level: 'easy', twoImpostors: false });
  const [round, setRound] = useState<Round | null>(null);

  useEffect(() => {
    loadSettings().then((s) => {
      setSettingsState(s);
      setReady(true);
    });
  }, []);

  const setSettings = useCallback((s: Settings) => {
    setSettingsState(s);
    saveSettings(s);
  }, []);

  const startRound = useCallback(async () => {
    const used = await loadUsedIds();
    const r = pickRound(settings.names, settings.level, FOOTBALLERS, {
      usedIds: used,
      impostorCount: settings.twoImpostors && settings.names.length >= 7 ? 2 : 1,
    });
    await markUsed(r.footballer.id);
    setRound(r);
    return r;
  }, [settings]);

  const value = useMemo(
    () => ({ ready, settings, setSettings, round, startRound, footballerCount: FOOTBALLERS.length }),
    [ready, settings, setSettings, round, startRound],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame muss innerhalb von GameProvider verwendet werden');
  return ctx;
}
