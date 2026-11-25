// A single playing card, face up or face down. Selected cards lift up with a
// spring animation; unplayable cards are dimmed.
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { isRed, rankLabel, SUIT_SYMBOL } from '../game/deck';
import { Card } from '../game/types';
import { colors } from '../theme';

export type CardSize = 'xs' | 'sm' | 'md' | 'lg';

export const CARD_SIZES: Record<CardSize, { w: number; h: number; rank: number; pip: number; corner: number }> = {
  xs: { w: 26, h: 38, rank: 0, pip: 0, corner: 0 },
  sm: { w: 44, h: 64, rank: 13, pip: 22, corner: 9 },
  md: { w: 58, h: 84, rank: 16, pip: 30, corner: 11 },
  lg: { w: 68, h: 98, rank: 18, pip: 36, corner: 12 },
};

interface Props {
  card?: Card;
  faceDown?: boolean;
  size?: CardSize;
  disabled?: boolean;
  selected?: boolean;
  glow?: boolean; // gold outline (winning card / rang card)
  trump?: boolean; // small rang badge
  onPress?: () => void;
}

export function CardBack({ size = 'md' }: { size?: CardSize }) {
  const s = CARD_SIZES[size];
  return (
    <LinearGradient
      colors={[colors.cardBackA, colors.cardBackB]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.card, { width: s.w, height: s.h, borderColor: colors.gold }]}
    >
      <View style={[styles.backInner, { borderRadius: size === 'xs' ? 3 : 6 }]}>
        <Text style={[styles.backMark, { fontSize: Math.max(10, s.w * 0.38) }]}>✦</Text>
      </View>
    </LinearGradient>
  );
}

export default function PlayingCard({ card, faceDown, size = 'md', disabled, selected, glow, trump, onPress }: Props) {
  const s = CARD_SIZES[size];
  const lift = useSharedValue(0);
  const dim = useSharedValue(disabled ? 0.45 : 1);

  useEffect(() => {
    lift.value = withSpring(selected ? -18 : 0, { damping: 12, stiffness: 180 });
  }, [selected, lift]);
  useEffect(() => {
    dim.value = withTiming(disabled ? 0.45 : 1, { duration: 180 });
  }, [disabled, dim]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: lift.value }],
    opacity: dim.value,
  }));

  if (faceDown || !card) {
    return <CardBack size={size} />;
  }

  const color = isRed(card.suit) ? colors.cardRed : colors.cardBlack;
  const label = rankLabel(card.rank);
  const pip = SUIT_SYMBOL[card.suit];

  const face = (
    <Animated.View
      style={[
        styles.card,
        styles.face,
        { width: s.w, height: s.h },
        glow && styles.glow,
        selected && styles.selected,
        animated,
      ]}
    >
      <View style={styles.corner}>
        <Text style={[styles.rank, { color, fontSize: s.rank }]}>{label}</Text>
        <Text style={[styles.cornerPip, { color, fontSize: s.corner }]}>{pip}</Text>
      </View>
      <Text style={[styles.pip, { color, fontSize: s.pip }]}>{pip}</Text>
      {trump && (
        <View style={styles.trumpBadge}>
          <Text style={styles.trumpText}>R</Text>
        </View>
      )}
    </Animated.View>
  );

  if (!onPress) return face;
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={4} accessibilityRole="button"
      accessibilityLabel={`${label} of ${card.suit}`}>
      {face}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 8,
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  face: {
    backgroundColor: colors.cardFace,
    borderColor: '#E6DCC8',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  glow: {
    borderColor: colors.gold,
    borderWidth: 3,
  },
  selected: {
    borderColor: colors.us,
    borderWidth: 3,
  },
  corner: {
    position: 'absolute',
    top: 3,
    left: 5,
    alignItems: 'center',
  },
  rank: { fontWeight: '800', lineHeight: undefined },
  cornerPip: { marginTop: -3 },
  pip: { marginTop: 10 },
  backInner: {
    flex: 1,
    margin: 3,
    borderWidth: 1,
    borderColor: 'rgba(242,193,78,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backMark: { color: colors.gold, opacity: 0.9 },
  trumpBadge: {
    position: 'absolute',
    bottom: 3,
    right: 3,
    backgroundColor: colors.gold,
    borderRadius: 6,
    paddingHorizontal: 3,
  },
  trumpText: { fontSize: 9, fontWeight: '900', color: colors.bgDeep },
});
