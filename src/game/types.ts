export type Level = 'easy' | 'medium' | 'hard';

/** 1 = kennt jeder, 2 = Fußballfan, 3 = Ball Knowledge / Nische */
export type Tier = 1 | 2 | 3;

export interface Footballer {
  id: string;
  name: string;
  tier: Tier;
  /** Drei Hinweise von konkret (Index 0) bis abstrakt (Index 2). */
  hints: [string, string, string];
}

export interface Round {
  players: string[];
  footballer: Footballer;
  hint: string;
  impostorIndices: number[];
  /** Wer die Diskussion beginnt (nie der Impostor, damit es fair bleibt). */
  startIndex: number;
  level: Level;
}

export const LEVELS: Record<
  Level,
  { label: string; subtitle: string; emoji: string; hintIndex: 0 | 1 | 2; tierWeights: Record<Tier, number> }
> = {
  easy: {
    label: 'Leicht',
    subtitle: 'Nur Weltstars, klare Hinweise',
    emoji: '⚽',
    hintIndex: 0,
    tierWeights: { 1: 1, 2: 0, 3: 0 },
  },
  medium: {
    label: 'Mittel',
    subtitle: 'Für echte Fans',
    emoji: '🔥',
    hintIndex: 1,
    tierWeights: { 1: 0.45, 2: 0.55, 3: 0 },
  },
  hard: {
    label: 'Hoch',
    subtitle: 'Ball Knowledge only – abstrakte Hinweise',
    emoji: '🧠',
    hintIndex: 2,
    tierWeights: { 1: 0.1, 2: 0.4, 3: 0.5 },
  },
};

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 20;
