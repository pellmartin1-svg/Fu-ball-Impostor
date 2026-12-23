import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { LEVELS, Level } from '../game/types';
import { colors, font } from '../theme';
import { PressableScale } from './Buttons';

const ACCENT: Record<Level, string> = { easy: colors.neon, medium: colors.gold, hard: colors.red };

export function LevelTile({ level, selected, onPress }: { level: Level; selected: boolean; onPress: () => void }) {
  const cfg = LEVELS[level];
  const accent = ACCENT[level];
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
    <PressableScale onPress={onPress} style={styles.wrap}>
      <View style={[styles.tile, { borderColor: selected ? accent : colors.cardEdge }]}>
        <Animated.View style={[StyleSheet.absoluteFill, glow]}>
          <LinearGradient colors={[accent + '40', 'transparent']} style={StyleSheet.absoluteFill} />
        </Animated.View>
        <Animated.Text style={[styles.emoji, emoji]}>{cfg.emoji}</Animated.Text>
        <Text style={[styles.label, selected && { color: accent }]}>{cfg.label}</Text>
        <Text style={styles.sub} numberOfLines={3}>
          {cfg.subtitle}
        </Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  tile: {
    borderRadius: 20,
    borderWidth: 2,
    paddingVertical: 16,
    paddingHorizontal: 10,
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
    overflow: 'hidden',
    minHeight: 140,
  },
  emoji: { fontSize: 30, marginBottom: 6 },
  label: { color: colors.text, fontSize: 18, ...font.black },
  sub: { color: colors.textDim, fontSize: 11, textAlign: 'center', marginTop: 4 },
});
