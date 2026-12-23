import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '../theme';

type Tint = 'green' | 'red';

/** Stadion-Hintergrund: Rasen-Gradient, Spielfeldlinien, Flutlicht und treibende Bälle. */
export function Background({ tint = 'green' }: { tint?: Tint }) {
  const { width, height } = useWindowDimensions();
  const circle = width * 0.55;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient
        colors={tint === 'red' ? ['#2a060c', '#12030a', colors.bgDeep] : [colors.pitchLight, colors.bg, colors.bgDeep]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
      {/* Rasenstreifen */}
      {Array.from({ length: 8 }).map((_, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            top: (height / 8) * i,
            height: height / 8,
            left: 0,
            right: 0,
            backgroundColor: i % 2 ? 'rgba(255,255,255,0.018)' : 'transparent',
          }}
        />
      ))}
      {/* Mittellinie + Mittelkreis */}
      <View style={[styles.halfway, { top: height / 2 }]} />
      <View
        style={[
          styles.circle,
          { width: circle, height: circle, borderRadius: circle / 2, top: height / 2 - circle / 2, left: (width - circle) / 2 },
        ]}
      />
      <Floodlight tint={tint} />
      <FloatingBall x={width * 0.12} size={22} duration={14000} delay={0} height={height} />
      <FloatingBall x={width * 0.78} size={16} duration={18000} delay={4000} height={height} />
      <FloatingBall x={width * 0.5} size={12} duration={22000} delay={9000} height={height} />
    </View>
  );
}

function Floodlight({ tint }: { tint: Tint }) {
  const o = useSharedValue(0.5);
  useEffect(() => {
    o.value = withRepeat(withTiming(0.85, { duration: 3200, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]}>
      <LinearGradient
        colors={tint === 'red' ? ['rgba(255,59,79,0.28)', 'transparent'] : ['rgba(61,255,154,0.16)', 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.6 }}
        style={StyleSheet.absoluteFill}
      />
    </Animated.View>
  );
}

function FloatingBall({
  x,
  size,
  duration,
  delay,
  height,
}: {
  x: number;
  size: number;
  duration: number;
  delay: number;
  height: number;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.linear }), -1, false));
  }, [t, delay, duration]);
  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: height + 40 - t.value * (height + 80) },
      { translateX: Math.sin(t.value * Math.PI * 4) * 18 },
      { rotate: `${t.value * 720}deg` },
    ],
    opacity: t.value === 0 ? 0 : 0.14,
  }));
  return (
    <Animated.Text style={[{ position: 'absolute', left: x, top: 0, fontSize: size }, style]}>⚽</Animated.Text>
  );
}

const styles = StyleSheet.create({
  halfway: { position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: colors.line },
  circle: { position: 'absolute', borderWidth: 2, borderColor: colors.line },
});
