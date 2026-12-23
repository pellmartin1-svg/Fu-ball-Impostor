import { Redirect, useRouter } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, FadeIn, Keyframe, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Background } from '../components/Background';
import { IconButton, PrimaryButton } from '../components/Buttons';
import { SwipeCard } from '../components/SwipeCard';
import { confirmAction } from '../confirm';
import { useGame } from '../game/GameContext';
import { colors, font } from '../theme';

const exitCard = new Keyframe({
  0: { opacity: 1, transform: [{ translateY: 0 }, { rotate: '0deg' }, { scale: 1 }] },
  100: {
    opacity: 0,
    transform: [{ translateY: -700 }, { rotate: '-14deg' }, { scale: 0.85 }],
    easing: Easing.in(Easing.cubic),
  },
}).duration(450);

// Neue Karte rückt aus dem Stapel nach vorn.
const enterCard = new Keyframe({
  0: { opacity: 0.5, transform: [{ translateY: 22 }, { scale: 0.96 }] },
  100: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }], easing: Easing.out(Easing.back(1.6)) },
})
  .duration(420)
  .delay(120);

export default function CardsScreen() {
  useKeepAwake();
  const router = useRouter();
  const { round } = useGame();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  if (!round) return <Redirect href="/" />;

  const total = round.players.length;
  const last = index === total - 1;
  const cardW = Math.min(width - 48, 380);
  const cardH = Math.min(cardW * 1.38, height * 0.62);
  const isImpostor = round.impostorIndices.includes(index);
  const otherImpostor = isImpostor
    ? round.impostorIndices.filter((i) => i !== index).map((i) => round.players[i])[0] ?? null
    : null;

  const next = () => {
    if (last) {
      router.replace('/reveal');
      return;
    }
    setRevealed(false);
    setIndex((i) => i + 1);
  };

  const abort = () =>
    confirmAction({
      title: 'Runde abbrechen?',
      message: 'Die aktuelle Runde geht verloren.',
      cancelText: 'Weiterspielen',
      confirmText: 'Abbrechen',
      onConfirm: () => router.dismissTo('/'),
    });

  const remaining = total - index - 1;

  return (
    <View style={{ flex: 1 }}>
      <Background />
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <IconButton label="✕" onPress={abort} />
          <View style={styles.dots}>
            {round.players.map((_, i) => (
              <Animated.View
                key={i}
                layout={LinearTransition.springify()}
                style={[
                  styles.dot,
                  i < index && { backgroundColor: colors.neon },
                  i === index && { backgroundColor: colors.gold, width: 22 },
                ]}
              />
            ))}
          </View>
          <Text style={styles.counter}>
            {index + 1}/{total}
          </Text>
        </View>

        <View style={styles.stage}>
          {/* Stapel dahinter */}
          {remaining >= 2 && <Ghost w={cardW} h={cardH} depth={2} />}
          {remaining >= 1 && <Ghost w={cardW} h={cardH} depth={1} />}

          <Animated.View key={index} entering={index === 0 ? FadeIn.duration(400) : enterCard} exiting={exitCard} style={styles.cardSlot}>
            <SwipeCard
              width={cardW}
              height={cardH}
              playerName={round.players[index]}
              isImpostor={isImpostor}
              footballerName={round.footballer.name}
              hint={round.hint}
              coImpostor={otherImpostor}
              onRevealed={() => setRevealed(true)}
            />
          </Animated.View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.instruction}>
            {revealed
              ? 'Merken, loslassen und weitergeben'
              : `Nur ${round.players[index]} schaut hin 👀`}
          </Text>
          <PrimaryButton
            title={last ? "Alle bereit – los geht's" : 'Verdeckt weitergeben'}
            onPress={next}
            disabled={!revealed}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

function Ghost({ w, h, depth }: { w: number; h: number; depth: 1 | 2 }) {
  return (
    // Einblend-Animation außen, Deckkraft innen – sonst überschreibt die Animation die Opacity.
    <Animated.View entering={FadeIn} style={styles.ghostWrap}>
      <View
        style={[
          styles.ghost,
          {
            width: w,
            height: h,
            transform: [{ translateY: depth * 22 }, { scale: 1 - depth * 0.04 }],
            opacity: depth === 1 ? 0.6 : 0.3,
          },
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingTop: 4, gap: 12 },
  dots: { flex: 1, flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.2)' },
  counter: { color: colors.textDim, width: 44, textAlign: 'right', ...font.bold },
  stage: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  cardSlot: { position: 'absolute' },
  ghostWrap: { position: 'absolute' },
  ghost: {
    borderRadius: 30,
    backgroundColor: '#123322',
    borderWidth: 1,
    borderColor: colors.cardEdge,
  },
  footer: { paddingHorizontal: 20, paddingBottom: 8, gap: 12 },
  instruction: { color: colors.textDim, textAlign: 'center', fontSize: 14 },
});
