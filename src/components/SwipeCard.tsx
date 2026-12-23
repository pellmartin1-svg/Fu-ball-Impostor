import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { colors, font } from '../theme';
import { fitFont } from '../useScale';

interface Props {
  width: number;
  height: number;
  playerName: string;
  isImpostor: boolean;
  footballerName: string;
  hint: string;
  coImpostor?: string | null;
  onRevealed: () => void;
}

/**
 * Karte mit Abdeckung: Die Abdeckung wird mit dem Finger hochgezogen und gibt
 * darunter das Geheimnis frei. Beim Loslassen federt sie zurück.
 */
export function SwipeCard({ width, height, playerName, isImpostor, footballerName, hint, coImpostor, onRevealed }: Props) {
  // Schriftgrößen an die Kartenbreite koppeln (Referenz 340 pt).
  const k = Math.min(Math.max(width / 340, 0.72), 1.15);
  const fs = (n: number) => Math.round(n * k);
  const lift = useSharedValue(0); // <= 0, Abdeckung nach oben
  const revealed = useSharedValue(0);
  const shake = useSharedValue(0);
  const flash = useSharedValue(0);
  /** Ab dieser Zughöhe gilt die Karte als aufgedeckt. */
  const fullLift = height * 0.55;
  /** Bis hierhin folgt die Abdeckung dem Finger 1:1, danach gummiartig. */
  const linear = height * 0.75;

  const fireReveal = () => {
    if (isImpostor) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    onRevealed();
  };

  const pan = usePanGesture({
    minDistance: 2,
    onUpdate: (e) => {
      'worklet';
      // Nach oben 1:1, darüber hinaus gummiartig; nach unten kaum.
      const t = e.translationY;
      if (t >= 0) lift.value = t * 0.08;
      else if (-t <= linear) lift.value = t;
      else lift.value = -(linear + (-t - linear) * 0.25);
      if (revealed.value === 0 && -lift.value >= fullLift) {
        revealed.value = 1;
        flash.value = withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 500 }));
        if (isImpostor) {
          shake.value = withSequence(
            withTiming(-14, { duration: 45 }),
            withRepeat(withTiming(14, { duration: 70 }), 5, true),
            withSpring(0, { damping: 6 }),
          );
        }
        scheduleOnRN(fireReveal);
      }
    },
    onFinalize: () => {
      'worklet';
      lift.value = withSpring(0, { damping: 16, stiffness: 160, mass: 0.9 });
    },
  });

  const p = (v: number) => {
    'worklet';
    return interpolate(-v, [0, fullLift], [0, 1], Extrapolation.CLAMP);
  };

  const coverStyle = useAnimatedStyle(() => ({
    transform: [
      { perspective: 900 },
      { translateY: lift.value },
      { rotateX: `${interpolate(p(lift.value), [0, 1], [0, 10])}deg` },
      { scale: interpolate(p(lift.value), [0, 1], [1, 0.97]) },
    ],
  }));

  const secretStyle = useAnimatedStyle(() => {
    const prog = p(lift.value);
    return {
      opacity: interpolate(prog, [0.15, 0.7], [0, 1], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(prog, [0, 1], [0.75, 1]) }, { translateX: shake.value }],
    };
  });

  const hintStyle = useAnimatedStyle(() => ({
    opacity: interpolate(p(lift.value), [0.75, 1], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(p(lift.value), [0.75, 1], [12, 0], Extrapolation.CLAMP) }],
  }));

  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value * 0.55 }));

  return (
    <View style={[styles.card, { width, height }]}>
      {/* Geheimnis – neutraler Hintergrund, damit ein kurzes Anheben nichts verrät */}
      <View style={[StyleSheet.absoluteFill, styles.secretBg]}>
        <Animated.View style={[styles.secret, secretStyle]}>
          {isImpostor ? (
            <ImpostorFace hint={hint} hintStyle={hintStyle} coImpostor={coImpostor} fs={fs} />
          ) : (
            <CrewFace name={footballerName} fs={fs} />
          )}
        </Animated.View>
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { backgroundColor: isImpostor ? colors.red : colors.gold }, flashStyle]}
        />
      </View>

      {/* Abdeckung */}
      {/* touchAction: im Browser soll das Ziehen die Karte bewegen, nicht die Seite scrollen */}
      <GestureDetector gesture={pan} touchAction="none">
        <Animated.View style={[StyleSheet.absoluteFill, coverStyle]}>
          <Cover playerName={playerName} fs={fs} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

type Fs = (n: number) => number;

function Cover({ playerName, fs }: { playerName: string; fs: Fs }) {
  const chev = useSharedValue(0);
  useEffect(() => {
    chev.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [chev]);
  const chevStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -chev.value * 10 }],
    opacity: 0.5 + chev.value * 0.5,
  }));

  return (
    <LinearGradient colors={['#1b4a31', '#0f2a1c', '#0a1d13']} style={styles.cover}>
      {/* Spielfeld-Deko */}
      <View style={styles.coverCircle} />
      <View style={styles.coverLine} />
      <View style={styles.coverBoxTop} />
      <View style={styles.coverBoxBottom} />

      <View style={styles.coverTop}>
        <Text style={[styles.coverLabel, { fontSize: fs(14) }]}>Gib das Handy an</Text>
        <Text style={[styles.coverName, { fontSize: fs(fitFont(playerName, 40, 440)) }]} numberOfLines={1} adjustsFontSizeToFit>
          {playerName}
        </Text>
      </View>

      <View style={styles.coverMid}>
        <Text style={{ fontSize: fs(56) }}>🃏</Text>
      </View>

      <View style={styles.coverBottom}>
        <Animated.View style={[{ alignItems: 'center' }, chevStyle]}>
          <Text style={styles.chev}>︿</Text>
          <Text style={[styles.chev, { marginTop: -18, opacity: 0.6 }]}>︿</Text>
        </Animated.View>
        <Text style={[styles.coverHint, { fontSize: fs(15) }]}>Hochziehen zum Aufdecken</Text>
        <View style={styles.grip} />
      </View>
    </LinearGradient>
  );
}

function CrewFace({ name, fs }: { name: string; fs: Fs }) {
  return (
    <View style={styles.face}>
      <LinearGradient colors={['rgba(255,209,102,0.22)', 'rgba(255,209,102,0.04)']} style={[StyleSheet.absoluteFill, styles.faceBg]} />
      <Text style={[styles.crewLabel, { fontSize: fs(13) }]}>Dein Spieler</Text>
      <Text style={[styles.crewName, { fontSize: fs(fitFont(name, 44, 420, 'word')) }]} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.5}>
        {name}
      </Text>
      <Text style={[styles.crewFoot, { fontSize: fs(13) }]}>Finde den Impostor!</Text>
    </View>
  );
}

function ImpostorFace({
  hint,
  hintStyle,
  coImpostor,
  fs,
}: {
  hint: string;
  hintStyle: ReturnType<typeof useAnimatedStyle>;
  coImpostor?: string | null;
  fs: Fs;
}) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withDelay(200, withRepeat(withTiming(1, { duration: 650 }), -1, true));
  }, [pulse]);
  const border = useAnimatedStyle(() => ({
    borderColor: `rgba(255,59,79,${0.35 + pulse.value * 0.65})`,
    shadowOpacity: 0.4 + pulse.value * 0.6,
  }));

  return (
    <Animated.View style={[styles.face, styles.impFace, border]}>
      <LinearGradient colors={['rgba(255,59,79,0.35)', 'rgba(138,15,31,0.15)']} style={[StyleSheet.absoluteFill, styles.faceBg]} />
      <Text style={{ fontSize: fs(30) }}>🕵️</Text>
      <Text style={[styles.impTitle, { fontSize: fs(40) }]} numberOfLines={1} adjustsFontSizeToFit>
        IMPOSTOR
      </Text>
      <Animated.View style={[styles.hintBox, hintStyle]}>
        <Text style={styles.hintLabel}>Hinweis</Text>
        <Text style={[styles.hintText, { fontSize: fs(fitFont(hint, 22, 400)) }]} numberOfLines={2} adjustsFontSizeToFit>
          {hint}
        </Text>
      </Animated.View>
      {coImpostor ? <Text style={styles.co}>Mit-Impostor: {coImpostor}</Text> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: colors.bgDeep,
    borderWidth: 1,
    borderColor: colors.cardEdge,
  },
  // Inhalt sitzt unten, damit er beim Hochziehen als Erstes vollständig sichtbar wird.
  secretBg: { backgroundColor: '#050c08', alignItems: 'center', justifyContent: 'flex-end', padding: 18 },
  secret: { width: '100%', alignItems: 'center' },
  face: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 22,
    paddingHorizontal: 18,
    justifyContent: 'center',
    borderRadius: 24,
    overflow: 'hidden',
  },
  faceBg: { borderRadius: 24 },
  crewLabel: { color: colors.textDim, fontSize: 13, letterSpacing: 3, textTransform: 'uppercase', ...font.bold },
  crewName: {
    color: colors.gold,
    fontSize: 44,
    ...font.black,
    textAlign: 'center',
    marginTop: 10,
    textShadowColor: 'rgba(255,209,102,0.8)',
    textShadowRadius: 22,
    textShadowOffset: { width: 0, height: 0 },
  },
  crewFoot: { color: colors.textDim, fontSize: 13, marginTop: 16 },
  impFace: {
    borderWidth: 3,
    shadowColor: colors.red,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
  },
  impTitle: {
    color: '#fff',
    fontSize: 50,
    ...font.black,
    letterSpacing: 2,
    marginTop: 4,
    textShadowColor: colors.red,
    textShadowRadius: 20,
    textShadowOffset: { width: 0, height: 0 },
  },
  hintBox: {
    marginTop: 18,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
  },
  hintLabel: { color: colors.textDim, fontSize: 11, letterSpacing: 2, textTransform: 'uppercase' },
  hintText: { color: colors.text, fontSize: 22, ...font.bold, textAlign: 'center', marginTop: 2 },
  co: { color: colors.textDim, fontSize: 13, marginTop: 14 },
  cover: { flex: 1, borderRadius: 30, padding: 24, justifyContent: 'space-between' },
  coverCircle: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
    top: '50%',
    left: '50%',
    marginLeft: -75,
    marginTop: -75,
  },
  coverLine: { position: 'absolute', left: 0, right: 0, top: '50%', height: 2, backgroundColor: 'rgba(255,255,255,0.08)' },
  coverBoxTop: {
    position: 'absolute',
    top: -2,
    left: '25%',
    right: '25%',
    height: 60,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  coverBoxBottom: {
    position: 'absolute',
    bottom: -2,
    left: '25%',
    right: '25%',
    height: 60,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  coverTop: { alignItems: 'center', marginTop: 16 },
  coverLabel: { color: colors.textDim, fontSize: 14, letterSpacing: 2, textTransform: 'uppercase' },
  coverName: { color: colors.text, fontSize: 40, ...font.black, marginTop: 4 },
  coverMid: { alignItems: 'center' },
  coverBottom: { alignItems: 'center' },
  chev: { color: colors.neon, fontSize: 34, ...font.black },
  coverHint: { color: colors.text, fontSize: 15, ...font.bold, marginTop: 2 },
  grip: { width: 60, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.25)', marginTop: 14 },
});
