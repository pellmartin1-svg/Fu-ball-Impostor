import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { LEVELS, Level } from '../game/types';
import { colors, font } from '../theme';
import { useScale } from '../useScale';
import { PressableScale } from './Buttons';

const ACCENT: Record<Level, string> = { easy: colors.neon, medium: colors.gold, hard: colors.red };

export function LevelTile({ level, selected, onPress }: { level: Level; selected: boolean; onPress: () => void }) {
  const cfg = LEVELS[level];
  const accent = ACCENT[level];
  const { s } = useScale();
  const sel = useSharedValue(selected ? 1 : 0);

  useEffect(() => {
    sel.value = withTiming(selected ? 1 : 0, { duration: 220 });
  }, [selected, sel]);

  const glow = useAnimatedStyle(() => ({
    opacity: sel.value,
    transform: [{ scale: 0.9 + sel.value * 0.1 }],
  }));
  const emoji = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(selected ? 1.25 : 1, { damping: 8 }) }, { rotate: withSpring(selected ? '-10deg' : '0deg') }],
  }));

  return (
    // Der äußere Pressable bekommt flex: 1, damit alle drei Kacheln gleich breit sind
    // und sich die Bildschirmbreite teilen – egal wie lang der Text ist.
    <PressableScale onPress={onPress} containerStyle={styles.wrap} style={styles.fill}>
      <View style={[styles.tile, { borderColor: selected ? accent : colors.cardEdge, minHeight: s(124) }]}>
        <Animated.View style={[StyleSheet.absoluteFill, glow]}>
          <LinearGradient colors={[accent + '40', 'transparent']} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.Text style={[{ fontSize: s(28), marginBottom: s(6) }, emoji]}>{cfg.emoji}</Animated.Text>
        <Text style={[styles.label, { fontSize: s(18) }, selected && { color: accent }]} numberOfLines={1} adjustsFontSizeToFit>
          {cfg.label}
        </Text>
        <Text style={[styles.sub, { fontSize: s(11) }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.8}>
          {cfg.subtitle}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minWidth: 0 },
  fill: { flex: 1 },
  tile: {
    flex: 1,
    borderRadius: 20,
    borderWidth: 2,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
    overflow: 'hidden',
  },
  label: { color: colors.text, ...font.black },
  sub: { color: colors.textDim, textAlign: 'center', marginTop: 4 },
});
