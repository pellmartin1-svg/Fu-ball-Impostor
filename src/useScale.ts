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
