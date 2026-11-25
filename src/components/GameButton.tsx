// A reusable button with a springy press animation.
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { colors, radius } from '../theme';

type Variant = 'gold' | 'ghost' | 'teal' | 'danger';

interface Props {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}

const GRADIENTS: Record<Variant, [string, string]> = {
  gold: ['#F7D774', '#E0A82E'],
  teal: ['#45D9C9', '#1F9E93'],
  danger: ['#FF8A8A', '#E0474C'],
  ghost: ['transparent', 'transparent'],
};

export default function GameButton({ label, onPress, variant = 'gold', disabled, small, style }: Props) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const textColor = variant === 'ghost' ? colors.text : colors.bgDeep;

  return (
    <Animated.View style={[animated, style, disabled && { opacity: 0.4 }]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        onPressIn={() => (scale.value = withSpring(0.94))}
        onPressOut={() => (scale.value = withSpring(1))}
        accessibilityRole="button"
        accessibilityLabel={label}
      >
        <LinearGradient
          colors={GRADIENTS[variant]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={[styles.btn, small && styles.small, variant === 'ghost' && styles.ghost]}
        >
          <Text style={[styles.label, small && styles.smallLabel, { color: textColor }]}>{label}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  small: { paddingVertical: 9, paddingHorizontal: 12, borderRadius: radius.sm },
  ghost: { borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface },
  label: { fontSize: 16, fontWeight: '800', letterSpacing: 0.5 },
  smallLabel: { fontSize: 14 },
});
