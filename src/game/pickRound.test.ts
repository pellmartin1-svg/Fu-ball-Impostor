/// <reference types="node" />
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickFootballer, pickRound, poolForLevel, shuffle } from './pickRound';
import { Footballer } from './types';

const f = (id: string, tier: 1 | 2 | 3): Footballer => ({
  id,
  name: id.toUpperCase(),
  tier,
  hints: [`${id}-leicht`, `${id}-mittel`, `${id}-schwer`],
});

const DB: Footballer[] = [f('a', 1), f('b', 1), f('c', 2), f('d', 2), f('e', 3), f('g', 3)];
const PLAYERS = ['Anna', 'Ben', 'Cem', 'Dana', 'Eli'];

test('Level-Pools filtern nach Tier', () => {
  assert.deepEqual(poolForLevel(DB, 'easy').map((x) => x.id), ['a', 'b']);
  assert.deepEqual(poolForLevel(DB, 'medium').map((x) => x.id), ['a', 'b', 'c', 'd']);
  assert.equal(poolForLevel(DB, 'hard').length, 6);
});

test('Leicht wählt nie Tier 2/3, Hinweis ist Index 0', () => {
  for (let i = 0; i < 300; i++) {
    const r = pickRound(PLAYERS, 'easy', DB);
    assert.equal(r.footballer.tier, 1);
    assert.equal(r.hint, r.footballer.hints[0]);
  }
});

test('Mittel nutzt Hinweis 1, Hoch Hinweis 2', () => {
  const m = pickRound(PLAYERS, 'medium', DB);
  assert.equal(m.hint, m.footballer.hints[1]);
  const h = pickRound(PLAYERS, 'hard', DB);
  assert.equal(h.hint, h.footballer.hints[2]);
});

test('genau ein Impostor, Startspieler ist nie Impostor', () => {
  for (let i = 0; i < 500; i++) {
    const r = pickRound(PLAYERS, 'hard', DB);
    assert.equal(r.impostorIndices.length, 1);
    assert.ok(r.impostorIndices[0] >= 0 && r.impostorIndices[0] < PLAYERS.length);
    assert.ok(!r.impostorIndices.includes(r.startIndex));
  }
});

test('Impostor ist ungefähr gleichverteilt', () => {
  const counts = new Array(PLAYERS.length).fill(0);
  const n = 5000;
  for (let i = 0; i < n; i++) counts[pickRound(PLAYERS, 'easy', DB).impostorIndices[0]]++;
  for (const c of counts) assert.ok(Math.abs(c / n - 0.2) < 0.03, `Verteilung schief: ${counts}`);
});

test('zwei Impostoren möglich, aber nie mehr als Spieler - 2', () => {
  const r = pickRound(PLAYERS, 'easy', DB, { impostorCount: 2 });
  assert.equal(new Set(r.impostorIndices).size, 2);
  const small = pickRound(['A', 'B', 'C'], 'easy', DB, { impostorCount: 2 });
  assert.equal(small.impostorIndices.length, 1);
});

test('bereits gespielte Fußballer werden übersprungen', () => {
  for (let i = 0; i < 100; i++) {
    assert.equal(pickFootballer(DB, 'easy', new Set(['a'])).id, 'b');
  }
});

test('sind alle gespielt, geht es trotzdem weiter', () => {
  const r = pickFootballer(DB, 'easy', new Set(['a', 'b']));
  assert.ok(['a', 'b'].includes(r.id));
});

test('weniger als 3 Spieler wirft Fehler', () => {
  assert.throws(() => pickRound(['A', 'B'], 'easy', DB));
});

test('shuffle behält alle Elemente', () => {
  assert.deepEqual(shuffle([1, 2, 3, 4, 5]).sort(), [1, 2, 3, 4, 5]);
});
