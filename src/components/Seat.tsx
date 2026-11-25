// A player's seat around the table: avatar, name, cards left, bid bubble and
// a pulsing ring when it is their turn.
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { Bid } from '../game/types';
import { colors, teamColor } from '../theme';
import { CardBack } from './PlayingCard';

interface Props {
  name: string;
  team: number;
  cardsLeft: number;
  active: boolean;
  isBidder: boolean;
  isDealer: boolean;
  bid: Bid | null;
  showBid: boolean;
  hiddenRang: boolean; // the bidder's face-down rang card is still on the table
  compact?: boolean;
}

export default function Seat({ name, team, cardsLeft, active, isBidder, isDealer, bid, showBid, hiddenRang, compact }: Props) {
  const pulse = useSharedValue(0);
  useEffect(() => {
    if (active) {
      pulse.value = withRepeat(withSequence(withTiming(1, { duration: 650 }), withTiming(0, { duration: 650 })), -1);
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(0, { duration: 200 });
    }
  }, [active, pulse]);

  const ring = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + pulse.value * 0.12 }],
    opacity: active ? 0.35 + pulse.value * 0.65 : 0,
  }));

  const tc = teamColor(team);
  return (
    <View style={styles.wrap}>
      <View style={styles.avatarWrap}>
        <Animated.View style={[styles.ring, { borderColor: colors.gold }, ring]} />
        <View style={[styles.avatar, { borderColor: tc }]}>
          <Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text>
        </View>
        {isBidder && (
          <Animated.View entering={ZoomIn} style={styles.crown}>
            <Text style={styles.crownText}>♛</Text>
          </Animated.View>
        )}
        {isDealer && (
          <View style={styles.dealer}>
            <Text style={styles.dealerText}>D</Text>
          </View>
        )}
        {hiddenRang && (
          <Animated.View entering={ZoomIn} style={styles.rangMarker}>
            <View style={styles.tilt}>
              <CardBack size="xs" />
            </View>
          </Animated.View>
        )}
      </View>
      <Text style={[styles.name, { color: tc }]} numberOfLines={1}>
        {name}
      </Text>
      {!compact && <Text style={styles.count}>{cardsLeft} cards</Text>}
      {showBid && bid !== null && (
        <Animated.View entering={ZoomIn.springify()} style={[styles.bubble, bid === 'pass' ? styles.pass : styles.bidBubble]}>
          <Text style={[styles.bubbleText, bid !== 'pass' && { color: colors.bgDeep }]}>
            {bid === 'pass' ? 'Pass' : `Bid ${bid}`}
          </Text>
        </Animated.View>
      )}
    </View>
  );
}

const SIZE = 46;
const styles = StyleSheet.create({
  wrap: { alignItems: 'center', width: 84 },
  avatarWrap: { width: SIZE + 12, height: SIZE + 12, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: SIZE + 12,
    height: SIZE + 12,
    borderRadius: (SIZE + 12) / 2,
    borderWidth: 3,
  },
  avatar: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 3,
    backgroundColor: colors.surfaceHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: { color: colors.text, fontSize: 20, fontWeight: '800' },
  crown: {
    position: 'absolute',
    top: -6,
    backgroundColor: colors.gold,
    borderRadius: 10,
    paddingHorizontal: 5,
  },
  crownText: { color: colors.bgDeep, fontSize: 12, fontWeight: '900' },
  dealer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dealerText: { fontSize: 10, fontWeight: '900', color: colors.bgDeep },
  rangMarker: { position: 'absolute', right: -14, bottom: -2 },
  tilt: { transform: [{ rotate: '14deg' }] },
  name: { fontSize: 13, fontWeight: '700', marginTop: 2, maxWidth: 84 },
  count: { color: colors.textMuted, fontSize: 11 },
  bubble: { marginTop: 4, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  pass: { backgroundColor: colors.surfaceHigh, borderWidth: 1, borderColor: colors.border },
  bidBubble: { backgroundColor: colors.gold },
  bubbleText: { color: colors.textDim, fontWeight: '800', fontSize: 12 },
});
