import { useWindowDimensions } from 'react-native';

/** Referenz: iPhone 14/15/16 (390 × 844 pt). */
const BASE_W = 390;
const BASE_H = 844;

/**
 * Liefert einen Skalierungsfaktor für das aktuelle Display und eine Hilfsfunktion
 * für Schrift- und Abstandsgrößen. Kleine Handys (iPhone SE) werden kleiner,
 * große leicht größer – aber begrenzt, damit nichts riesig wird.
 */
export function useScale() {
  const { width, height } = useWindowDimensions();
  const scale = Math.min(Math.max(Math.min(width / BASE_W, height / BASE_H), 0.75), 1.15);
  const s = (n: number) => Math.round(n * scale);
  return { scale, s, width, height, compact: height < 700 };
}

/**
 * Schriftgröße, bei der ein Text in die verfügbare Breite passt – unabhängig von
 * `adjustsFontSizeToFit` (das es im Browser nicht gibt).
 * `budget` ≈ verfügbare Breite in pt geteilt durch die mittlere Zeichenbreite (≈ 0.6 em).
 * mode 'line': der ganze Text muss in eine Zeile, 'word': das längste Wort muss passen.
 */
export function fitFont(text: string, max: number, budget: number, mode: 'line' | 'word' = 'line') {
  const len = mode === 'word' ? Math.max(...text.split(/\s+/).map((w) => w.length)) : text.length;
  return Math.min(max, Math.floor(budget / Math.max(len, 1)));
}
