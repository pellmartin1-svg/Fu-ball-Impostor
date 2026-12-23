/// <reference types="node" />
/**
 * Prüft alle Rohdateien in src/data/raw/*.json und schreibt sie zusammengeführt
 * nach src/data/players.json.
 *
 * Rohformat: Array von { "name": string, "tier": 1|2|3, "hints": [leicht, mittel, schwer] }
 * Die id wird aus dem Namen erzeugt.
 *
 * Aufruf: npm run validate-players   (--check = nur prüfen, nichts schreiben)
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

type Raw = { name: string; tier: number; hints: string[]; id?: string };

const ROOT = join(__dirname, '..');
const RAW_DIR = join(ROOT, 'src/data/raw');
const OUT = join(ROOT, 'src/data/players.json');
const checkOnly = process.argv.includes('--check');

const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'ae')
    .replace(/ł/g, 'l')
    .replace(/ı/g, 'i')
    .toLowerCase();

const slug = (s: string) =>
  normalize(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Namensbestandteile, die im Hinweis nicht vorkommen dürfen. */
const STOP = new Set(['van', 'von', 'der', 'den', 'dos', 'das', 'del', 'les', 'junior', 'jr']);
const nameTokens = (name: string) =>
  normalize(name)
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4 && !STOP.has(t));

const errors: string[] = [];
const warnings: string[] = [];
const seen = new Map<string, string>();
const out: { id: string; name: string; tier: 1 | 2 | 3; hints: [string, string, string] }[] = [];
const perFile: Record<string, number> = {};

const files = readdirSync(RAW_DIR)
  .filter((f) => f.endsWith('.json'))
  .sort();

for (const file of files) {
  let data: Raw[];
  try {
    data = JSON.parse(readFileSync(join(RAW_DIR, file), 'utf8'));
  } catch (e) {
    errors.push(`${file}: kein gültiges JSON (${(e as Error).message})`);
    continue;
  }
  if (!Array.isArray(data)) {
    errors.push(`${file}: muss ein Array sein`);
    continue;
  }
  perFile[file] = data.length;

  data.forEach((p, i) => {
    const where = `${file}#${i} (${p?.name ?? '?'})`;
    if (typeof p?.name !== 'string' || p.name.trim() === '') return errors.push(`${where}: name fehlt`);
    if (![1, 2, 3].includes(p.tier)) errors.push(`${where}: tier muss 1, 2 oder 3 sein`);
    if (!Array.isArray(p.hints) || p.hints.length !== 3) return errors.push(`${where}: genau 3 Hinweise nötig`);

    p.hints.forEach((h, hi) => {
      if (typeof h !== 'string' || h.trim() === '') errors.push(`${where}: Hinweis ${hi} leer`);
      else if (h.length > 40) warnings.push(`${where}: Hinweis ${hi} sehr lang ("${h}")`);
    });

    const tokens = nameTokens(p.name);
    p.hints.forEach((h, hi) => {
      const nh = normalize(String(h));
      for (const t of tokens) {
        if (nh.includes(t)) errors.push(`${where}: Hinweis ${hi} "${h}" verrät Namensteil "${t}"`);
      }
    });
    if (new Set(p.hints.map((h) => normalize(String(h)))).size < 3) warnings.push(`${where}: doppelte Hinweise`);

    const id = p.id ?? slug(p.name);
    if (seen.has(id)) return errors.push(`${where}: doppelt (schon in ${seen.get(id)})`);
    seen.set(id, where);
    out.push({ id, name: p.name.trim(), tier: p.tier as 1 | 2 | 3, hints: p.hints.map((h) => h.trim()) as [string, string, string] });
  });
}

const tiers = [1, 2, 3].map((t) => out.filter((p) => p.tier === t).length);
console.log(`Dateien: ${files.length}`);
for (const [f, n] of Object.entries(perFile)) console.log(`  ${f.padEnd(32)} ${n}`);
console.log(`\nFußballer gesamt: ${out.length}`);
console.log(
  `Tier 1: ${tiers[0]} (${pct(tiers[0])})  Tier 2: ${tiers[1]} (${pct(tiers[1])})  Tier 3: ${tiers[2]} (${pct(tiers[2])})`,
);
console.log(`Pools  Leicht: ${tiers[0]}  Mittel: ${tiers[0] + tiers[1]}  Hoch: ${out.length}`);

function pct(n: number) {
  return out.length ? `${Math.round((n / out.length) * 100)} %` : '0 %';
}

if (warnings.length) {
  console.log(`\n${warnings.length} Warnung(en):`);
  warnings.forEach((w) => console.log('  ⚠ ' + w));
}
if (errors.length) {
  console.error(`\n${errors.length} Fehler:`);
  errors.forEach((e) => console.error('  ✖ ' + e));
  process.exit(1);
}

if (!checkOnly) {
  out.sort((a, b) => a.name.localeCompare(b.name, 'de'));
  writeFileSync(OUT, JSON.stringify(out, null, 0).replace(/},{/g, '},\n{') + '\n');
  console.log(`\n✔ ${OUT} geschrieben`);
} else {
  console.log('\n✔ Alles gültig');
}
