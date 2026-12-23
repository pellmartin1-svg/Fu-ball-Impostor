import { useRouter } from 'expo-router';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
  ZoomOut,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Background } from '../components/Background';
import { IconButton, PressableScale, PrimaryButton } from '../components/Buttons';
import { LevelTile } from '../components/LevelTile';
import { useGame } from '../game/GameContext';
import { Level, MAX_PLAYERS, MIN_PLAYERS } from '../game/types';
import { colors, font } from '../theme';
import { useScale } from '../useScale';

const LEVEL_ORDER: Level[] = ['easy', 'medium', 'hard'];

/** true, solange die Bildschirmtastatur offen ist. */
function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

export default function SetupScreen() {
  const router = useRouter();
  const { ready, settings, setSettings, startRound, footballerCount } = useGame();
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const keyboardOpen = useKeyboardVisible();

  const { names, level, twoImpostors } = settings;
  const canStart = names.length >= MIN_PLAYERS;
  const twoAllowed = names.length >= 7;

  const addName = () => {
    const name = draft.trim();
    if (!name) return;
    if (names.some((n) => n.toLowerCase() === name.toLowerCase())) {
      setError(`${name} ist schon dabei`);
      return;
    }
    if (names.length >= MAX_PLAYERS) {
      setError(`Maximal ${MAX_PLAYERS} Spieler`);
      return;
    }
    setError(null);
    setSettings({ ...settings, names: [...names, name] });
    setDraft('');
    inputRef.current?.focus();
  };

  const removeName = (name: string) => setSettings({ ...settings, names: names.filter((n) => n !== name) });

  const start = async () => {
    if (!canStart) return;
    await startRound();
    router.push('/cards');
  };

  if (!ready) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <View style={{ flex: 1 }}>
      <Background />
      <SafeAreaView style={{ flex: 1 }}>
        {/* iOS: ScrollView passt sich selbst an die Tastatur an; Android: Layout wird verkleinert. */}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'android' ? 'height' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets
          >
            <Title />

            <Animated.Text entering={FadeInDown.delay(150)} style={styles.section}>
              Ball Knowledge
            </Animated.Text>
            <Animated.View entering={FadeInDown.delay(220)} style={styles.levels}>
              {LEVEL_ORDER.map((l) => (
                <LevelTile key={l} level={l} selected={level === l} onPress={() => setSettings({ ...settings, level: l })} />
              ))}
            </Animated.View>

            <Animated.Text entering={FadeInDown.delay(290)} style={styles.section}>
              Wer spielt mit? <Text style={styles.count}>({names.length})</Text>
            </Animated.Text>
            <Animated.View entering={FadeInDown.delay(360)} style={styles.inputRow}>
              <TextInput
                ref={inputRef}
                value={draft}
                onChangeText={(t) => {
                  setDraft(t);
                  setError(null);
                }}
                onSubmitEditing={addName}
                submitBehavior="submit"
                placeholder="Name eingeben"
                placeholderTextColor={colors.textDim}
                style={styles.input}
                returnKeyType="done"
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={20}
              />
              <IconButton label="+" onPress={addName} />
            </Animated.View>
            {error && <Text style={styles.error}>{error}</Text>}

            <Animated.View layout={LinearTransition.springify()} style={styles.chips}>
              {names.map((n) => (
                <Animated.View key={n} entering={ZoomIn.springify().damping(12)} exiting={ZoomOut.duration(150)} layout={LinearTransition.springify()}>
                  <PressableScale onPress={() => removeName(n)} style={styles.chip}>
                    <Text style={styles.chipText}>{n}</Text>
                    <Text style={styles.chipX}>✕</Text>
                  </PressableScale>
                </Animated.View>
              ))}
              {names.length === 0 && <Text style={styles.hint}>Mindestens {MIN_PLAYERS} Spieler eintragen</Text>}
            </Animated.View>

            {twoAllowed && (
              <Animated.View entering={FadeInDown} style={styles.option}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionTitle}>2 Impostoren</Text>
                  <Text style={styles.optionSub}>Für große Runden ab 7 Spielern</Text>
                </View>
                <Switch
                  value={twoImpostors}
                  onValueChange={(v) => setSettings({ ...settings, twoImpostors: v })}
                  trackColor={{ true: colors.red, false: 'rgba(255,255,255,0.15)' }}
                />
              </Animated.View>
            )}
          </ScrollView>

          {/* Während getippt wird, würde der Button das Eingabefeld verdecken – dann ausblenden. */}
          {!keyboardOpen && (
            <Animated.View entering={FadeInDown.duration(200)} style={styles.footer}>
              <PrimaryButton
                title={canStart ? 'Spiel starten' : `Noch ${MIN_PLAYERS - names.length} Spieler`}
                onPress={start}
                disabled={!canStart}
              />
              <Text style={styles.db}>{footballerCount} Fußballer in der Datenbank</Text>
            </Animated.View>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

function Title() {
  const { s, compact } = useScale();
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 600, easing: Easing.out(Easing.quad) }),
        withTiming(0, { duration: 600, easing: Easing.in(Easing.quad) }),
      ),
      -1,
    );
  }, [bob]);
  const ball = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }, { rotate: `${bob.value * 6}deg` }] }));

  return (
    <Animated.View entering={FadeInDown.springify()} style={[styles.titleWrap, compact && { marginBottom: 6 }]}>
      {!compact && <Animated.Text style={[{ fontSize: s(44), marginBottom: 4 }, ball]}>⚽</Animated.Text>}
      <Text style={[styles.titleTop, { fontSize: s(16), letterSpacing: s(8) }]}>FUSSBALL</Text>
      <Text style={[styles.title, { fontSize: s(48) }]} numberOfLines={1} adjustsFontSizeToFit>
        IMPOSTOR
      </Text>
      <Text style={[styles.tagline, { fontSize: s(14) }]}>Wer kennt den Spieler nicht?</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 40 },
  titleWrap: { alignItems: 'center', marginTop: 8, marginBottom: 18 },
  ball: { fontSize: 44, marginBottom: 4 },
  titleTop: { color: colors.neon, fontSize: 16, letterSpacing: 8, ...font.bold },
  title: {
    color: colors.text,
    fontSize: 48,
    ...font.black,
    letterSpacing: 2,
    textShadowColor: 'rgba(255,59,79,0.7)',
    textShadowRadius: 18,
    textShadowOffset: { width: 0, height: 0 },
  },
  tagline: { color: colors.textDim, fontSize: 14, marginTop: 4 },
  section: { color: colors.text, fontSize: 15, ...font.bold, marginTop: 18, marginBottom: 10, textTransform: 'uppercase', letterSpacing: 1.5 },
  count: { color: colors.textDim },
  levels: { flexDirection: 'row', gap: 10 },
  inputRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  input: {
    flex: 1,
    height: 52,
    borderRadius: 16,
    paddingHorizontal: 16,
    backgroundColor: 'rgba(0,0,0,0.35)',
    color: colors.text,
    fontSize: 17,
    borderWidth: 1,
    borderColor: colors.cardEdge,
  },
  error: { color: colors.red, marginTop: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: 'rgba(61,255,154,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(61,255,154,0.35)',
  },
  chipText: { color: colors.text, fontSize: 15, ...font.bold },
  chipX: { color: colors.textDim, fontSize: 12 },
  hint: { color: colors.textDim, fontStyle: 'italic' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  optionTitle: { color: colors.text, fontSize: 16, ...font.bold },
  optionSub: { color: colors.textDim, fontSize: 12 },
  footer: { paddingHorizontal: 20, paddingBottom: 8 },
  db: { color: colors.textDim, fontSize: 11, textAlign: 'center', marginTop: 8 },
});
