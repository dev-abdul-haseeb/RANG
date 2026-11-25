// Home screen: animated logo, your name, match length and navigation.
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import GameButton from '../components/GameButton';
import PlayingCard from '../components/PlayingCard';
import { SUIT_SYMBOL, SUITS } from '../game/deck';
import { Card } from '../game/types';
import { loadHistory } from '../services/history';
import { getPlayerName, setPlayerName } from '../services/profile';
import { colors, radius } from '../theme';

const MATCH_OPTIONS = [
  { target: 1, label: 'Quick', sub: '1 hand' },
  { target: 2, label: 'Best of 3', sub: 'first to 2' },
  { target: 3, label: 'Best of 5', sub: 'first to 3' },
];

const LOGO_CARDS: Card[] = SUITS.map((suit) => ({ id: `${suit}14`, suit, rank: 14 }));

/** A suit symbol that drifts slowly up and down in the background. */
function FloatingSuit({ index }: { index: number }) {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(
      index * 300,
      withRepeat(withSequence(withTiming(-18, { duration: 2400, easing: Easing.inOut(Easing.sin) }), withTiming(18, { duration: 2400, easing: Easing.inOut(Easing.sin) })), -1, true)
    );
  }, [index, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const pos = [
    { top: '8%', left: '8%' },
    { top: '14%', right: '10%' },
    { top: '52%', left: '4%' },
    { top: '62%', right: '6%' },
    { top: '84%', left: '30%' },
    { top: '36%', right: '30%' },
  ][index];
  return (
    <Animated.Text style={[styles.floating, pos as object, style]}>{SUIT_SYMBOL[SUITS[index % 4]]}</Animated.Text>
  );
}

/** One card of the fanned logo; springs into its angle on mount. */
function LogoCard({ card, index }: { card: Card; index: number }) {
  const angle = (index - 1.5) * 14;
  const rot = useSharedValue(0);
  useEffect(() => {
    rot.value = withDelay(250 + index * 110, withSpring(angle, { damping: 9 }));
  }, [angle, index, rot]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: rot.value * 2.2 }, { translateY: Math.abs(rot.value) * 0.6 }, { rotate: `${rot.value}deg` }],
  }));
  return (
    <Animated.View style={[styles.logoCard, style]}>
      <PlayingCard card={card} size="lg" />
    </Animated.View>
  );
}

export default function Home() {
  const [name, setName] = useState('');
  const [target, setTarget] = useState(1);
  const [stats, setStats] = useState<{ played: number; won: number } | null>(null);

  useEffect(() => {
    getPlayerName().then(setName);
  }, []);

  // Refresh the small stats line whenever we come back to this screen.
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      loadHistory().then((h) => {
        if (alive) setStats({ played: h.records.length, won: h.records.filter((r) => r.won).length });
      });
      return () => {
        alive = false;
      };
    }, [])
  );

  const start = () => {
    const finalName = name.trim() || 'You';
    setPlayerName(finalName);
    router.push({ pathname: '/game', params: { name: finalName, target: String(target) } });
  };

  return (
    <LinearGradient colors={[colors.bgDeep, '#24103D', colors.bg]} style={styles.flex}>
      {Array.from({ length: 6 }, (_, i) => (
        <FloatingSuit key={i} index={i} />
      ))}
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            <View style={styles.logo}>
              {LOGO_CARDS.map((c, i) => (
                <LogoCard key={c.id} card={c} index={i} />
              ))}
            </View>
            <Animated.Text entering={FadeInDown.delay(150).springify()} style={styles.title}>
              RANG
            </Animated.Text>
            <Animated.Text entering={FadeIn.delay(400)} style={styles.tagline}>
              Bid bold. Hide your trump. Win in pairs.
            </Animated.Text>

            <Animated.View entering={FadeInDown.delay(450).springify()} style={styles.panel}>
              <Text style={styles.label}>Your name</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                placeholderTextColor={colors.textMuted}
                maxLength={14}
                style={styles.input}
                returnKeyType="done"
              />

              <Text style={[styles.label, { marginTop: 16 }]}>Match length</Text>
              <View style={styles.segment}>
                {MATCH_OPTIONS.map((o) => {
                  const active = o.target === target;
                  return (
                    <Pressable
                      key={o.target}
                      onPress={() => setTarget(o.target)}
                      style={[styles.segItem, active && styles.segActive]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                    >
                      <Text style={[styles.segLabel, active && { color: colors.bgDeep }]}>{o.label}</Text>
                      <Text style={[styles.segSub, active && { color: colors.bgDeep }]}>{o.sub}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.teams}>
                <Text style={styles.teamsText}>
                  <Text style={{ color: colors.us, fontWeight: '800' }}>You + Hamza</Text>
                  <Text style={{ color: colors.textMuted }}>  vs  </Text>
                  <Text style={{ color: colors.them, fontWeight: '800' }}>Sana + Ayesha</Text>
                </Text>
              </View>

              <GameButton label="Deal the Cards" onPress={start} />
              <GameButton
                variant="ghost"
                label="Score History"
                onPress={() => router.push('/history')}
                style={{ marginTop: 10 }}
              />
            </Animated.View>

            {stats && stats.played > 0 && (
              <Animated.Text entering={FadeIn} style={styles.stats}>
                {stats.played} matches played · {stats.won} won
              </Animated.Text>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  floating: { position: 'absolute', fontSize: 46, color: 'rgba(242,193,78,0.10)' },
  logo: { height: 130, width: 220, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  logoCard: { position: 'absolute' },
  title: { color: colors.gold, fontSize: 64, fontWeight: '900', letterSpacing: 12, marginLeft: 12 },
  tagline: { color: colors.textDim, fontSize: 14, marginTop: -4, marginBottom: 22 },
  panel: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: 'rgba(31,20,51,0.9)',
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
  },
  label: { color: colors.textDim, fontSize: 12, fontWeight: '800', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 6 },
  input: {
    backgroundColor: colors.bgDeep,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    fontSize: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  segment: { flexDirection: 'row', gap: 8 },
  segItem: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bgDeep,
    alignItems: 'center',
  },
  segActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  segLabel: { color: colors.text, fontWeight: '800', fontSize: 14 },
  segSub: { color: colors.textMuted, fontSize: 11, marginTop: 1 },
  teams: { alignItems: 'center', marginVertical: 16 },
  teamsText: { fontSize: 14 },
  stats: { color: colors.textMuted, marginTop: 16, fontSize: 13 },
});
