import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useEffect } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, font } from '../theme';

/** Pressable, das beim Drücken federnd schrumpft. */
export function PressableScale({
  onPress,
  disabled,
  style,
  containerStyle,
  children,
  haptic = true,
}: {
  onPress?: () => void;
  disabled?: boolean;
  /** Aussehen des (federnden) Inhalts. */
  style?: StyleProp<ViewStyle>;
  /** Layout im Eltern-Container, z. B. flex: 1 in einer Reihe. */
  containerStyle?: StyleProp<ViewStyle>;
  children: ReactNode;
  haptic?: boolean;
}) {
  const s = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      style={containerStyle}
      disabled={disabled}
      onPressIn={() => s.set(withSpring(0.94, { damping: 15, stiffness: 400 }))}
      onPressOut={() => s.set(withSpring(1, { damping: 10, stiffness: 300 }))}
      onPress={() => {
        if (haptic) Haptics.selectionAsync();
        onPress?.();
      }}
    >
      <Animated.View style={[style, animated]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Goldener Haupt-Button mit Glanz-Effekt, der regelmäßig drüberläuft. */
export function PrimaryButton({
  title,
  onPress,
  disabled,
  variant = 'gold',
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  variant?: 'gold' | 'red' | 'ghost';
}) {
  const shine = useSharedValue(-1);
  useEffect(() => {
    shine.value = withRepeat(
      withSequence(withTiming(-1, { duration: 0 }), withDelay(1800, withTiming(1.5, { duration: 900, easing: Easing.out(Easing.quad) }))),
      -1,
    );
  }, [shine]);
  const shineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shine.value * 260 }, { rotate: '20deg' }] }));

  const gradient: [string, string] =
    variant === 'red' ? [colors.red, colors.redDeep] : variant === 'ghost' ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.04)'] : [colors.gold, colors.goldDeep];

  return (
    <PressableScale onPress={onPress} disabled={disabled} style={[styles.btnWrap, disabled && { opacity: 0.35 }]}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.btn}>
        {variant !== 'ghost' && !disabled && (
          <Animated.View style={[styles.shine, shineStyle]} pointerEvents="none" />
        )}
        <Text style={[styles.btnText, variant === 'gold' ? { color: '#1d1300' } : { color: colors.text }]}>{title}</Text>
      </LinearGradient>
    </PressableScale>
  );
}

export function IconButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} style={styles.icon}>
      <View>
        <Text style={styles.iconText}>{label}</Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  btnWrap: { borderRadius: 18, overflow: 'hidden' },
  btn: { paddingVertical: 18, alignItems: 'center', justifyContent: 'center', borderRadius: 18, overflow: 'hidden' },
  btnText: { fontSize: 18, ...font.black, textTransform: 'uppercase', letterSpacing: 1.5 },
  shine: { position: 'absolute', top: -40, bottom: -40, width: 40, backgroundColor: 'rgba(255,255,255,0.45)' },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: { color: colors.text, fontSize: 20, ...font.bold },
});
