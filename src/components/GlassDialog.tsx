/*
 * Adapted from Liquid Glass UI (glass-dialog.tsx)
 * MIT License, Copyright (c) 2026 Bilal Abdullah Gürşen
 */
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { RADIUS, SPACING } from '../theme/tokens';

interface GlassDialogProps {
  visible: boolean;
  onClose: () => void;
  reduceMotion?: boolean;
  cardStyle?: StyleProp<ViewStyle>;
  accessibilityCloseLabel?: string;
  children: React.ReactNode;
}

/**
 * Unified frosted specular glass dialog card with damped spring rise
 * (scale 0.94 -> 1 + fade), tap-outside dismissal, and keyboard avoidance.
 */
export function GlassDialog({
  visible,
  onClose,
  reduceMotion = false,
  cardStyle,
  accessibilityCloseLabel = 'Close dialog',
  children,
}: GlassDialogProps) {
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    if (reduceMotion) {
      anim.setValue(1);
      return;
    }
    anim.setValue(0);
    Animated.spring(anim, {
      toValue: 1,
      tension: 250,
      friction: 22,
      useNativeDriver: true,
    }).start();
  }, [anim, reduceMotion, visible]);

  const cardScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1],
  });
  const cardY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.scrim}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={accessibilityCloseLabel}
        />
        <Animated.View
          style={[
            styles.card,
            {
              opacity: anim.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0.8, 1] }),
              transform: [{ scale: cardScale }, { translateY: cardY }],
            },
            cardStyle,
          ]}
        >
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(34, 34, 42, 0.98)', 'rgba(20, 20, 25, 0.98)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            pointerEvents="none"
            colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0)']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.topRim}
          />
          <View style={styles.inner}>{children}</View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  card: {
    borderRadius: RADIUS.lg + 2,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.24)',
    borderLeftColor: 'rgba(255, 255, 255, 0.14)',
    borderRightColor: 'rgba(255, 255, 255, 0.10)',
    borderBottomColor: 'rgba(0, 0, 0, 0.45)',
    overflow: 'hidden',
    position: 'relative',
  },
  topRim: {
    position: 'absolute',
    top: 0,
    left: 20,
    right: 20,
    height: 1,
    zIndex: 2,
  },
  inner: {
    padding: SPACING.lg,
    gap: 10,
  },
});
