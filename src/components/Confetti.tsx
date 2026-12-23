import { useEffect, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors } from '../theme';

const PALETTE = [colors.gold, colors.neon, colors.red, '#ffffff', '#5ab8ff'];

/** Deterministischer Pseudo-Zufall (0..1) – hält das Rendern rein. */
const rand = (i: number, k: number) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function Confetti({ count = 60 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: rand(i, 1) * width,
        drift: (rand(i, 2) - 0.5) * 160,
        delay: rand(i, 3) * 400,
        duration: 1800 + rand(i, 4) * 1400,
        size: 6 + rand(i, 5) * 8,
        spin: (rand(i, 6) - 0.5) * 1080,
        color: PALETTE[i % PALETTE.length],
        round: rand(i, 7) > 0.6,
      })),
    [count, width],
  );
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {pieces.map((p, i) => (
        <Piece key={i} {...p} height={height} />
      ))}
    </View>
  );
}

function Piece({
  x,
  drift,
  delay,
  duration,
  size,
  spin,
  color,
  round,
  height,
}: {
  x: number;
  drift: number;
  delay: number;
  duration: number;
  size: number;
  spin: number;
  color: string;
  round: boolean;
  height: number;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withTiming(1, { duration, easing: Easing.out(Easing.quad) }));
  }, [t, delay, duration]);
  const style = useAnimatedStyle(() => ({
    opacity: t.value === 0 ? 0 : 1 - Math.max(0, t.value - 0.8) * 5,
    transform: [
      { translateY: -40 + t.value * (height + 80) },
      { translateX: drift * t.value },
      { rotate: `${spin * t.value}deg` },
      { rotateX: `${t.value * 720}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        { position: 'absolute', left: x, top: 0, width: size, height: round ? size : size * 0.45, backgroundColor: color, borderRadius: round ? size : 2 },
        style,
      ]}
    />
  );
}
