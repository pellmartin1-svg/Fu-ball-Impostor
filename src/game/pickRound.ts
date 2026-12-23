import { Footballer, LEVELS, Level, Round, Tier } from './types';

export type Rng = () => number;

export function randomInt(max: number, rng: Rng = Math.random): number {
  return Math.floor(rng() * max);
}

export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Alle Fußballer, die in diesem Level vorkommen können. */
export function poolForLevel(all: readonly Footballer[], level: Level): Footballer[] {
  const weights = LEVELS[level].tierWeights;
  return all.filter((f) => weights[f.tier] > 0);
}

/**
 * Wählt einen Fußballer: erst wird ein Tier nach Gewichtung gezogen, dann ein
 * zufälliger, noch nicht gespielter Fußballer aus diesem Tier. Sind alle eines
 * Levels gespielt, wird die Liste der gespielten ignoriert.
 */
export function pickFootballer(
  all: readonly Footballer[],
  level: Level,
  usedIds: ReadonlySet<string> = new Set(),
  rng: Rng = Math.random,
): Footballer {
  const pool = poolForLevel(all, level);
  if (pool.length === 0) throw new Error(`Keine Fußballer für Level ${level}`);

  let fresh = pool.filter((f) => !usedIds.has(f.id));
  if (fresh.length === 0) fresh = pool;

  const byTier = new Map<Tier, Footballer[]>();
  for (const f of fresh) {
    const list = byTier.get(f.tier) ?? [];
    list.push(f);
    byTier.set(f.tier, list);
  }

  const weights = LEVELS[level].tierWeights;
  const tiers = [...byTier.keys()];
  const total = tiers.reduce((s, t) => s + weights[t], 0);
  let r = rng() * total;
  let chosen = tiers[tiers.length - 1];
  for (const t of tiers) {
    r -= weights[t];
    if (r < 0) {
      chosen = t;
      break;
    }
  }
  const list = byTier.get(chosen)!;
  return list[randomInt(list.length, rng)];
}

export function pickRound(
  players: readonly string[],
  level: Level,
  all: readonly Footballer[],
  options: { usedIds?: ReadonlySet<string>; impostorCount?: number; rng?: Rng } = {},
): Round {
  const { usedIds = new Set(), impostorCount = 1, rng = Math.random } = options;
  if (players.length < 3) throw new Error('Mindestens 3 Spieler');
  const count = Math.max(1, Math.min(impostorCount, players.length - 2));

  const footballer = pickFootballer(all, level, usedIds, rng);
  const indices = shuffle(
    players.map((_, i) => i),
    rng,
  );
  const impostorIndices = indices.slice(0, count).sort((a, b) => a - b);
  const crew = indices.slice(count);
  const startIndex = crew[randomInt(crew.length, rng)];

  return {
    players: [...players],
    footballer,
    hint: footballer.hints[LEVELS[level].hintIndex],
    impostorIndices,
    startIndex,
    level,
  };
}
