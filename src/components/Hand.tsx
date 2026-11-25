// The player's own hand, fanned along the bottom of the screen.
// Tap a card to lift it, tap it again to play it.
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown, FadeOutUp, LinearTransition } from 'react-native-reanimated';
import { Card, Suit } from '../game/types';
import { MAX_CONTENT_WIDTH } from '../theme';
import PlayingCard, { CARD_SIZES } from './PlayingCard';

interface Props {
  cards: Card[];
  playableIds: Set<string>;
  selectedId: string | null;
  trump: Suit | null; // only shown when you are allowed to know it
  rangCardId: string | null;
  onCardPress: (card: Card) => void;
}

export default function Hand({ cards, playableIds, selectedId, trump, rangCardId, onCardPress }: Props) {
  const { width, height } = useWindowDimensions();
  const columnWidth = Math.min(width, MAX_CONTENT_WIDTH);
  // Bigger cards only when there is room both across and down (short laptop screens get md).
  const size = columnWidth >= 420 && height >= 760 ? 'lg' : 'md';
  const cardW = CARD_SIZES[size].w;
  const available = columnWidth - 24;
  // Overlap cards so the whole hand always fits on one row.
  const step = cards.length > 1 ? Math.min(cardW + 4, (available - cardW) / (cards.length - 1)) : 0;
  const total = cardW + step * Math.max(0, cards.length - 1);

  return (
    <View style={[styles.row, { height: CARD_SIZES[size].h + 26 }]}>
      <View style={{ width: total, height: '100%' }}>
        {cards.map((card, i) => (
          <Animated.View
            key={card.id}
            entering={FadeInDown.delay(i * 45).springify().damping(14)}
            exiting={FadeOutUp.duration(200)}
            layout={LinearTransition.springify().damping(16)}
            style={[styles.slot, { left: i * step, zIndex: i }]}
          >
            <PlayingCard
              card={card}
              size={size}
              disabled={!playableIds.has(card.id)}
              selected={selectedId === card.id}
              glow={card.id === rangCardId}
              trump={trump !== null && card.suit === trump}
              onPress={() => onCardPress(card)}
            />
          </Animated.View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  slot: { position: 'absolute', bottom: 4 },
});
