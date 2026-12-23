import * as Haptics from 'expo-haptics';
import { Redirect, useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Background } from '../components/Background';
import { PrimaryButton } from '../components/Buttons';
import { Confetti } from '../components/Confetti';
import { confirmAction } from '../confirm';
import { useGame } from '../game/GameContext';
import { LEVELS } from '../game/types';
import { colors, font } from '../theme';
import { fitFont, useScale } from '../useScale';

type Phase = 'discuss' | 'rolling' | 'done';

export default function RevealScreen() {
  useKeepAwake();
  const router = useRouter();
  const { round, startRound } = useGame();
  const { s, compact } = useScale();
  const [phase, setPhase] = useState<Phase>('discuss');
  const [rollName, setRollName] = useState('');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  if (!round) return <Redirect href="/" />;

  const impostors = round.impostorIndices.map((i) => round.players[i]);

  /** Namens-Roulette, das immer langsamer wird und beim Impostor stehen bleibt. */
  const roll = () => {
    setPhase('rolling');
    const names = round.players;
    const steps = 18;
    let at = 0;
    for (let s = 0; s < steps; s++) {
      at += 55 + s * s * 0.9;
      // Reihum durch alle Namen, der letzte Schritt landet auf dem Impostor.
      const name = s === steps - 1 ? impostors.join(' & ') : names[s % names.length];
      timers.current.push(
        setTimeout(() => {
          setRollName(name);
          Haptics.selectionAsync();
        }, at),
      );
    }
    timers.current.push(
      setTimeout(() => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setPhase('done');
      }, at + 350),
    );
  };

  const confirmReveal = () =>
    confirmAction({
      title: 'Abgestimmt?',
      message: 'Erst auflösen, wenn ihr euch auf einen Verdächtigen geeinigt habt.',
      cancelText: 'Noch nicht',
      confirmText: 'Auflösen',
      onConfirm: roll,
    });

  const again = async () => {
    await startRound();
    router.replace('/cards');
  };

  const starter = round.players[round.startIndex];

  return (
    <View style={{ flex: 1 }}>
      <Background tint={phase === 'discuss' ? 'green' : 'red'} />
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll}>
          {phase === 'discuss' && (
            <View style={styles.center}>
              <Animated.Text entering={ZoomIn.springify().damping(10)} style={{ fontSize: s(compact ? 44 : 64) }}>
                🎙️
              </Animated.Text>
              <Animated.Text entering={FadeInDown.delay(150)} style={[styles.h1, { fontSize: s(40) }]}>
                Diskussion
              </Animated.Text>
              <Animated.View entering={FadeInDown.delay(250)} style={styles.starterBox}>
                <Text style={styles.starterLabel}>Es beginnt</Text>
                <Text style={[styles.starter, { fontSize: s(fitFont(starter, 30, 420)) }]} numberOfLines={1} adjustsFontSizeToFit>
                  {starter}
                </Text>
              </Animated.View>
              <Animated.View entering={FadeInDown.delay(350)} style={styles.rules}>
                <Rule n="1" text="Reihum nennt jeder einen Begriff zum Fußballer – nicht zu offensichtlich!" />
                <Rule n="2" text="Nach 1–3 Runden stimmt ihr ab, wer der Impostor ist." />
                <Rule
                  n="3"
                  text={`Der Impostor gewinnt, wenn er nicht rausgewählt wird – oder den Fußballer am Ende errät.`}
                />
              </Animated.View>
              <Animated.View entering={FadeIn.delay(450)}>
                <Text style={styles.meta}>
                  Level: {LEVELS[round.level].label}
                  {impostors.length > 1 ? ' · 2 Impostoren' : ''}
                </Text>
              </Animated.View>
              <Stopwatch size={s(44)} />
            </View>
          )}

          {phase === 'rolling' && (
            <View style={[styles.center, { paddingTop: s(120) }]}>
              <Text style={styles.drum}>Der Impostor ist …</Text>
              <Spotlight>
                <Text key={rollName} style={[styles.rollName, { fontSize: s(fitFont(rollName, 44, 520)) }]} numberOfLines={2} adjustsFontSizeToFit>
                  {rollName}
                </Text>
              </Spotlight>
            </View>
          )}

          {phase === 'done' && (
            <View style={[styles.center, { paddingTop: s(compact ? 10 : 40) }]}>
              <Text style={styles.drum}>{impostors.length > 1 ? 'Die Impostoren sind' : 'Der Impostor ist'}</Text>
              <Spotlight>
                <ImpostorName name={impostors.join(' & ')} size={s(fitFont(impostors.join(' & '), 52, 560))} />
              </Spotlight>

              <Animated.View entering={FadeInUp.delay(700).springify()} style={styles.solution}>
                <Text style={styles.solutionLabel}>Der Fußballer war</Text>
                <Text style={[styles.solutionName, { fontSize: s(fitFont(round.footballer.name, 34, 480, 'word')) }]} numberOfLines={2} adjustsFontSizeToFit>
                  {round.footballer.name}
                </Text>
                <Text style={styles.solutionHint}>Hinweis für den Impostor: „{round.hint}“</Text>
              </Animated.View>
              <Animated.Text entering={FadeIn.delay(1200)} style={styles.guess}>
                Wurde der Impostor erwischt? Dann darf er jetzt noch einmal raten!
              </Animated.Text>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          {phase === 'discuss' && <PrimaryButton title="Impostor auflösen" variant="red" onPress={confirmReveal} />}
          {phase === 'done' && (
            <Animated.View entering={FadeInUp.delay(1000)} style={{ gap: 10 }}>
              <PrimaryButton title="Nochmal spielen" onPress={again} />
              <PrimaryButton title="Neues Setup" variant="ghost" onPress={() => router.dismissTo('/')} />
            </Animated.View>
          )}
        </View>
      </SafeAreaView>
      {phase === 'done' && <Confetti />}
    </View>
  );
}

function Rule({ n, text }: { n: string; text: string }) {
  return (
    <View style={styles.rule}>
      <Text style={styles.ruleN}>{n}</Text>
      <Text style={styles.ruleText}>{text}</Text>
    </View>
  );
}

function Stopwatch({ size }: { size: number }) {
  const [running, setRunning] = useState(false);
  const [sec, setSec] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return (
    <Animated.View entering={FadeIn.delay(550)} style={styles.watch}>
      <Text style={[styles.watchTime, { fontSize: size }]}>
        {mm}:{ss}
      </Text>
      <Text style={styles.watchBtn} onPress={() => setRunning((r) => !r)}>
        {running ? '⏸ Pause' : sec ? '▶ Weiter' : '▶ Timer starten'}
      </Text>
    </Animated.View>
  );
}

/** Lichtkegel, der über dem Namen pulsiert. */
function Spotlight({ children }: { children: React.ReactNode }) {
  const s = useSharedValue(0.9);
  useEffect(() => {
    s.value = withRepeat(withTiming(1.08, { duration: 900, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [s]);
  const glow = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: 0.12 + (s.value - 0.9) * 1.1 }));
  return (
    <View style={styles.spotWrap}>
      <Animated.View style={[styles.spot, glow]} />
      {children}
    </View>
  );
}

function ImpostorName({ name, size }: { name: string; size: number }) {
  const shake = useSharedValue(0);
  const scale = useSharedValue(2.4);
  useEffect(() => {
    scale.value = withSpring(1, { damping: 9, stiffness: 140 });
    shake.value = withSequence(withTiming(0, { duration: 250 }), withRepeat(withTiming(8, { duration: 60 }), 6, true), withSpring(0));
  }, [scale, shake]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }, { translateX: shake.value }] }));
  return (
    <Animated.Text style={[styles.impName, { fontSize: size }, style]} numberOfLines={2} adjustsFontSizeToFit>
      {name}
    </Animated.Text>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 30, flexGrow: 1 },
  center: { alignItems: 'center' },
  h1: { color: colors.text, fontSize: 40, ...font.black, marginTop: 4 },
  starterBox: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 20,
    backgroundColor: 'rgba(61,255,154,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(61,255,154,0.35)',
  },
  starterLabel: { color: colors.textDim, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase' },
  starter: { color: colors.neon, fontSize: 30, ...font.black },
  rules: { marginTop: 22, gap: 12, alignSelf: 'stretch' },
  rule: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  ruleN: {
    color: colors.bg,
    backgroundColor: colors.gold,
    width: 24,
    height: 24,
    borderRadius: 12,
    textAlign: 'center',
    lineHeight: 24,
    overflow: 'hidden',
    ...font.black,
  },
  ruleText: { color: colors.text, fontSize: 15, flex: 1, lineHeight: 21 },
  meta: { color: colors.textDim, marginTop: 18 },
  watch: { marginTop: 18, alignItems: 'center' },
  watchTime: { color: colors.text, fontSize: 44, ...font.black, fontVariant: ['tabular-nums'] },
  watchBtn: { color: colors.gold, fontSize: 15, ...font.bold, padding: 8 },
  drum: { color: colors.textDim, fontSize: 18, letterSpacing: 2, textTransform: 'uppercase', ...font.bold },
  spotWrap: { marginVertical: 26, alignItems: 'center', justifyContent: 'center', minHeight: 160, alignSelf: 'stretch' },
  spot: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.red,
    shadowColor: colors.red,
    shadowRadius: 60,
    shadowOpacity: 1,
    shadowOffset: { width: 0, height: 0 },
  },
  rollName: { color: colors.text, fontSize: 44, ...font.black, textAlign: 'center' },
  impName: {
    color: '#fff',
    fontSize: 52,
    ...font.black,
    textAlign: 'center',
    textShadowColor: colors.red,
    textShadowRadius: 26,
    textShadowOffset: { width: 0, height: 0 },
  },
  solution: {
    alignSelf: 'stretch',
    alignItems: 'center',
    padding: 20,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.45)',
    borderWidth: 1,
    borderColor: 'rgba(255,209,102,0.4)',
  },
  solutionLabel: { color: colors.textDim, fontSize: 12, letterSpacing: 2, textTransform: 'uppercase' },
  solutionName: { color: colors.gold, fontSize: 34, ...font.black, textAlign: 'center', marginTop: 4 },
  solutionHint: { color: colors.textDim, fontSize: 14, marginTop: 8, textAlign: 'center' },
  guess: { color: colors.text, textAlign: 'center', marginTop: 18, fontSize: 15, lineHeight: 21 },
  footer: { paddingHorizontal: 20, paddingBottom: 8 },
});
