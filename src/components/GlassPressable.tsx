import React, { useRef } from 'react';
import {
  Animated,
  GestureResponderEvent,
  Pressable,
  PressableProps,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { triggerSelectionHaptic } from '../utils/haptics';
import { MOTION } from '../theme/tokens';

interface GlassPressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
  haptic?: boolean;
  children: React.ReactNode;
}

export function GlassPressable({
  style,
  containerStyle,
  scaleTo = 0.968,
  haptic = false,
  onPressIn,
  onPressOut,
  onPress,
  disabled,
  children,
  ...rest
}: GlassPressableProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = (e: GestureResponderEvent) => {
    Animated.timing(scale, {
      toValue: scaleTo,
      duration: MOTION.pressMs,
      easing: MOTION.easeOut,
      useNativeDriver: true,
    }).start();
    onPressIn?.(e);
  };

  const handlePressOut = (e: GestureResponderEvent) => {
    Animated.spring(scale, {
      toValue: 1,
      speed: 28,
      bounciness: 4,
      useNativeDriver: true,
    }).start();
    onPressOut?.(e);
  };

  const handlePress = (e: GestureResponderEvent) => {
    if (haptic) {
      triggerSelectionHaptic();
    }
    onPress?.(e);
  };

  return (
    <Animated.View style={[containerStyle, { transform: [{ scale }] }]}>
      <Pressable
        disabled={disabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={[style, disabled ? { opacity: 0.45 } : null]}
        {...rest}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}
