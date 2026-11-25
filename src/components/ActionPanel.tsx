// The panel above your hand. It changes with the phase: bid buttons, the rang
// (trump) picker, the reveal button, or a status line while others play.
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { isRed, SUIT_NAME, SUIT_SYMBOL, SUITS } from '../game/deck';
import { MAX_BID, MIN_BID } from '../game/engine';
import { Bid, Card, Suit } from '../game/types';
import { colors, radius } from '../theme';
import GameButton from './GameButton';

interface BidProps {
  minBid: number;
  onBid: (bid: Bid) => void;
}

export function BidPanel({ minBid, onBid }: BidProps) {
  const options: number[] = [];
  for (let b = MIN_BID; b <= MAX_BID; b++) options.push(b);
  return (
    <Animated.View entering={FadeInDown.springify()} exiting={FadeOut} style={styles.panel}>
      <Text style={styles.title}>Your bid</Text>
      <Text style={styles.sub}>How many of the 13 tricks will your team take? You've seen 5 cards.</Text>
      <View style={styles.grid}>
        {options.map((b) => (
          <GameButton key={b} small label={String(b)} disabled={b < minBid} onPress={() => onBid(b)} style={styles.bidBtn} />
        ))}
        <GameButton small variant="ghost" label="Pass" onPress={() => onBid('pass')} style={styles.bidBtn} />
      </View>
    </Animated.View>
  );
}

interface RangProps {
  hand: Card[];
  onPick: (suit: Suit) => void;
}

export function RangPicker({ hand, onPick }: RangProps) {
  return (
    <Animated.View entering={FadeInDown.springify()} exiting={FadeOut} style={styles.panel}>
      <Text style={styles.title}>Choose your rang</Text>
      <Text style={styles.sub}>Your highest card of that suit goes face down. Only you will know it.</Text>
      <View style={styles.suits}>
        {SUITS.map((suit) => {
          const count = hand.filter((c) => c.suit === suit).length;
          return (
            <View key={suit} style={styles.suitCol}>
              <GameButton
                label={SUIT_SYMBOL[suit]}
                variant={isRed(suit) ? 'danger' : 'teal'}
                disabled={count === 0}
                onPress={() => onPick(suit)}
                style={styles.suitBtn}
              />
              <Text style={styles.suitInfo}>
                {SUIT_NAME[suit]} · {count}
              </Text>
            </View>
          );
        })}
      </View>
    </Animated.View>
  );
}

export function StatusLine({ text, highlight }: { text: string; highlight?: boolean }) {
  return (
    <Animated.View key={text} entering={FadeIn.duration(220)} style={styles.status}>
      <Text style={[styles.statusText, highlight && { color: colors.gold }]}>{text}</Text>
    </Animated.View>
  );
}

export function RevealButton({ onReveal, isBidder }: { onReveal: () => void; isBidder: boolean }) {
  return (
    <Animated.View entering={FadeInDown.springify()} exiting={FadeOut} style={styles.revealRow}>
      <GameButton small variant="gold" label="Reveal Rang" onPress={onReveal} />
      <Text style={styles.revealHint}>
        {isBidder ? 'Make your rang public at any time.' : "You can't follow suit, so you may expose the rang."}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: 'rgba(18,10,31,0.92)',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginHorizontal: 12,
  },
  title: { color: colors.gold, fontSize: 17, fontWeight: '900' },
  sub: { color: colors.textDim, fontSize: 12, marginTop: 2, marginBottom: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bidBtn: { minWidth: 56, flexGrow: 1 },
  suits: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  suitCol: { flex: 1, alignItems: 'stretch' },
  suitBtn: { width: '100%' },
  suitInfo: { color: colors.textDim, fontSize: 11, textAlign: 'center', marginTop: 4 },
  status: { alignItems: 'center', paddingVertical: 6, minHeight: 32, justifyContent: 'center' },
  statusText: { color: colors.textDim, fontSize: 14, fontWeight: '700' },
  revealRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 12, marginBottom: 4 },
  revealHint: { color: colors.textDim, fontSize: 12, flex: 1 },
});
