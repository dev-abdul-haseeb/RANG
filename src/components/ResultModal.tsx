// Shown when a hand ends. Displays whether the bid was made, the trick count,
// the match score, and buttons for the next hand / replay / home.
import { useEffect, useMemo } from 'react';
import { Modal, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { SUIT_NAME, SUIT_SYMBOL, SUITS } from '../game/deck';
import { HandResult } from '../game/types';
import { colors, radius, teamColor } from '../theme';
import GameButton from './GameButton';

interface Props {
  visible: boolean;
  result: HandResult | null;
  players: string[];
  handsWon: [number, number];
  target: number;
  matchOver: boolean;
  saveStatus: string | null;
  onNext: () => void;
  onReplay: () => void;
  onHome: () => void;
  onHistory: () => void;
}

/** One falling suit symbol used for the celebration burst. */
function FallingSuit({ index, width }: { index: number; width: number }) {
  const y = useSharedValue(-60);
  const rot = useSharedValue(0);
  const x = useMemo(() => Math.random() * width, [width]);
  const suit = SUITS[index % 4];
  useEffect(() => {
    const delay = (index % 12) * 90;
    y.value = withDelay(delay, withTiming(900, { duration: 2200 + (index % 5) * 300, easing: Easing.in(Easing.quad) }));
    rot.value = withDelay(delay, withTiming(360 * (index % 2 ? 1 : -1), { duration: 2600 }));
  }, [index, y, rot]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { rotate: `${rot.value}deg` }],
  }));
  const color = suit === 'H' || suit === 'D' ? colors.them : colors.gold;
  return (
    <Animated.Text style={[styles.confetti, { left: x, color }, style]}>{SUIT_SYMBOL[suit]}</Animated.Text>
  );
}

export default function ResultModal(p: Props) {
  const { width } = useWindowDimensions();
  if (!p.result) return null;
  const r = p.result;
  const made = r.winnerTeam === r.bidTeam;
  const youWonHand = r.winnerTeam === 0;
  const youWonMatch = p.handsWon[0] >= p.target;
  const headline = p.matchOver ? (youWonMatch ? 'Match won!' : 'Match lost') : youWonHand ? 'Hand won!' : 'Hand lost';
  const celebrate = p.matchOver ? youWonMatch : youWonHand;

  return (
    <Modal visible={p.visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        {celebrate && Array.from({ length: 24 }, (_, i) => <FallingSuit key={i} index={i} width={width} />)}
        <Animated.View entering={ZoomIn.springify().damping(13)} style={styles.card}>
          <Text style={[styles.headline, { color: celebrate ? colors.gold : colors.them }]}>{headline}</Text>
          <Text style={styles.contract}>
            {p.players[r.bidder]} bid {r.bid} with {SUIT_SYMBOL[r.rang]} {SUIT_NAME[r.rang]}
          </Text>
          <Text style={[styles.verdict, { color: made ? colors.success : colors.danger }]}>
            {made ? 'Contract made' : 'Contract broken'}
          </Text>

          <Animated.View entering={FadeInDown.delay(200)} style={styles.tricksRow}>
            <TeamScore label="Your team" value={r.tricks[0]} team={0} bidding={r.bidTeam === 0} />
            <Text style={styles.vs}>tricks</Text>
            <TeamScore label="Opponents" value={r.tricks[1]} team={1} bidding={r.bidTeam === 1} />
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(320)} style={styles.matchBox}>
            <Text style={styles.matchLabel}>
              Match · first to {p.target} {p.target === 1 ? 'hand' : 'hands'}
            </Text>
            <Text style={styles.matchScore}>
              <Text style={{ color: colors.us }}>{p.handsWon[0]}</Text>
              <Text style={{ color: colors.textMuted }}>  –  </Text>
              <Text style={{ color: colors.them }}>{p.handsWon[1]}</Text>
            </Text>
            {p.matchOver && p.saveStatus && <Text style={styles.save}>{p.saveStatus}</Text>}
          </Animated.View>

          <View style={styles.buttons}>
            {p.matchOver ? (
              <>
                <GameButton label="↻  Play Again" onPress={p.onReplay} />
                <View style={styles.twoCol}>
                  <GameButton variant="ghost" small label="History" onPress={p.onHistory} style={styles.flex} />
                  <GameButton variant="ghost" small label="Home" onPress={p.onHome} style={styles.flex} />
                </View>
              </>
            ) : (
              <>
                <GameButton label="Next Hand  ›" onPress={p.onNext} />
                <GameButton variant="ghost" small label="Restart match" onPress={p.onReplay} />
              </>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

function TeamScore({ label, value, team, bidding }: { label: string; value: number; team: number; bidding: boolean }) {
  return (
    <View style={styles.teamScore}>
      <Text style={[styles.teamValue, { color: teamColor(team) }]}>{value}</Text>
      <Text style={styles.teamLabel}>{label}</Text>
      <Text style={styles.teamRole}>{bidding ? 'bidding' : 'defending'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5,2,12,0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    overflow: 'hidden',
  },
  confetti: { position: 'absolute', top: 0, fontSize: 26 },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.gold,
    padding: 22,
    alignItems: 'center',
  },
  headline: { fontSize: 32, fontWeight: '900' },
  contract: { color: colors.textDim, marginTop: 6, textAlign: 'center' },
  verdict: { fontWeight: '800', marginTop: 4, fontSize: 15 },
  tricksRow: { flexDirection: 'row', alignItems: 'center', marginTop: 18, gap: 14 },
  vs: { color: colors.textMuted, fontSize: 12 },
  teamScore: { alignItems: 'center', minWidth: 90 },
  teamValue: { fontSize: 40, fontWeight: '900' },
  teamLabel: { color: colors.text, fontWeight: '700' },
  teamRole: { color: colors.textMuted, fontSize: 11 },
  matchBox: {
    marginTop: 16,
    alignSelf: 'stretch',
    backgroundColor: colors.bgDeep,
    borderRadius: radius.md,
    padding: 12,
    alignItems: 'center',
  },
  matchLabel: { color: colors.textMuted, fontSize: 12 },
  matchScore: { fontSize: 28, fontWeight: '900', marginTop: 2 },
  save: { color: colors.textDim, fontSize: 11, marginTop: 4 },
  buttons: { alignSelf: 'stretch', marginTop: 18, gap: 10 },
  twoCol: { flexDirection: 'row', gap: 10 },
  flex: { flex: 1 },
});
