// Big animated announcements in the middle of the table:
// "Rang revealed" (with a card flip) and "Pile collected".
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { SUIT_NAME } from '../game/deck';
import { Card } from '../game/types';
import { colors, radius, teamColor } from '../theme';
import PlayingCard, { CardBack } from './PlayingCard';

export function RevealBanner({ card, by }: { card: Card; by: string }) {
  // Flip: rotate the back away (0 → 90°), then the face in (90° → 0).
  const flip = useSharedValue(0);
  useEffect(() => {
    flip.value = withDelay(250, withTiming(1, { duration: 650 }));
  }, [flip]);
  const back = useAnimatedStyle(() => ({
    transform: [{ perspective: 600 }, { rotateY: `${Math.min(flip.value * 180, 90)}deg` }],
    opacity: flip.value < 0.5 ? 1 : 0,
  }));
  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: 600 }, { rotateY: `${(1 - flip.value) * 180}deg` }],
    opacity: flip.value >= 0.5 ? 1 : 0,
  }));

  return (
    <Animated.View entering={ZoomIn.springify().damping(12)} exiting={FadeOut.duration(300)} style={styles.banner}>
      <Text style={styles.kicker}>RANG REVEALED</Text>
      <View style={styles.flipBox}>
        <Animated.View style={[styles.abs, back]}>
          <CardBack size="lg" />
        </Animated.View>
        <Animated.View style={[styles.abs, front]}>
          <PlayingCard card={card} size="lg" glow />
        </Animated.View>
      </View>
      <Text style={styles.title}>{SUIT_NAME[card.suit]} are trump</Text>
      <Text style={styles.sub}>revealed by {by}</Text>
    </Animated.View>
  );
}

export function CollectBanner({ team, count }: { team: number; count: number }) {
  const bump = useSharedValue(0.6);
  useEffect(() => {
    bump.value = withSpring(1, { damping: 8 });
  }, [bump]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: bump.value }] }));
  return (
    <Animated.View exiting={FadeOut} style={styles.collectWrap}>
      <Animated.View style={[styles.collect, { borderColor: teamColor(team) }, style]}>
        <Text style={[styles.collectText, { color: teamColor(team) }]}>
          +{count} {count === 1 ? 'trick' : 'tricks'} · {team === 0 ? 'Your team' : 'Opponents'}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    alignSelf: 'center',
    top: '22%',
    backgroundColor: 'rgba(10,6,20,0.94)',
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.gold,
    paddingVertical: 18,
    paddingHorizontal: 30,
    alignItems: 'center',
    zIndex: 50,
    elevation: 20,
  },
  kicker: { color: colors.gold, fontWeight: '900', letterSpacing: 3, fontSize: 13 },
  flipBox: { width: 68, height: 98, marginVertical: 12 },
  abs: { position: 'absolute', top: 0, left: 0 },
  title: { color: colors.text, fontSize: 20, fontWeight: '900' },
  sub: { color: colors.textDim, fontSize: 12, marginTop: 2 },
  collectWrap: {
    position: 'absolute',
    alignSelf: 'center',
    top: '46%',
    zIndex: 40,
    elevation: 15,
  },
  collect: {
    backgroundColor: 'rgba(10,6,20,0.92)',
    borderWidth: 2,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    zIndex: 40,
    elevation: 15,
  },
  collectText: { fontWeight: '900', fontSize: 15 },
});
