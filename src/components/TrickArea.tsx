// The centre of the table. Each card slides in from the side of the player
// who played it, and when the trick is collected the cards fly to the winner.
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeInUp,
  FadeOutDown,
  FadeOutLeft,
  FadeOutRight,
  FadeOutUp,
  ZoomIn,
} from 'react-native-reanimated';
import { PlayedCard, Seat } from '../game/types';
import { colors } from '../theme';
import PlayingCard from './PlayingCard';

// Where each seat's card sits inside the trick area.
const POS: Record<Seat, object> = {
  0: { bottom: 0, alignSelf: 'center' },
  1: { left: 0, top: '28%' },
  2: { top: 0, alignSelf: 'center' },
  3: { right: 0, top: '28%' },
};
const ENTER = { 0: FadeInDown, 1: FadeInLeft, 2: FadeInUp, 3: FadeInRight } as const;
const EXIT = { 0: FadeOutDown, 1: FadeOutLeft, 2: FadeOutUp, 3: FadeOutRight } as const;

interface Props {
  trick: PlayedCard[];
  winner: Seat | null; // set once the trick is complete
  pile: number;
  revealed: boolean;
}

export default function TrickArea({ trick, winner, pile, revealed }: Props) {
  return (
    <View style={styles.area}>
      {revealed && pile > 0 && (
        <Animated.View entering={ZoomIn} style={styles.pile}>
          <Text style={styles.pileNum}>{pile}</Text>
          <Text style={styles.pileLabel}>waiting</Text>
        </Animated.View>
      )}
      {trick.map(({ seat, card }) => (
        <Animated.View
          key={card.id}
          entering={ENTER[seat].springify().damping(15)}
          exiting={winner !== null ? EXIT[winner].duration(380) : FadeIn}
          style={[styles.slot, POS[seat]]}
        >
          <PlayingCard card={card} size="md" glow={winner === seat} />
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  area: { width: 190, height: 190, alignItems: 'center', justifyContent: 'center' },
  slot: { position: 'absolute' },
  pile: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  pileNum: { color: colors.gold, fontSize: 18, fontWeight: '900' },
  pileLabel: { color: colors.goldSoft, fontSize: 9, fontWeight: '700' },
});
