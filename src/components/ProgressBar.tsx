import React, { useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, PanResponder, StyleSheet, View } from 'react-native';
import { COLORS } from '../theme/tokens';

interface ProgressBarProps {
  positionSec: number;
  durationSec: number;
  isLiveRadio: boolean;
  onSeek: (targetSec: number) => void;
}

export function ProgressBar({
  positionSec,
  durationSec,
  isLiveRadio,
  onSeek,
}: ProgressBarProps) {
  const [width, setWidth] = useState(1);
  const [dragging, setDragging] = useState(false);
  const [dragRatio, setDragRatio] = useState(0);
  const widthRef = useRef(1);
  const durationRef = useRef(durationSec);
  durationRef.current = durationSec;

  const canSeek = !isLiveRadio && durationSec > 0;

  const ratioFromX = (x: number): number => {
    const w = Math.max(1, widthRef.current);
    return Math.min(1, Math.max(0, x / w));
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !isLiveRadio && durationRef.current > 0,
        onMoveShouldSetPanResponder: () => !isLiveRadio && durationRef.current > 0,
        onPanResponderGrant: (e) => {
          setDragging(true);
          setDragRatio(ratioFromX(e.nativeEvent.locationX));
        },
        onPanResponderMove: (e) => {
          setDragRatio(ratioFromX(e.nativeEvent.locationX));
        },
        onPanResponderRelease: (e) => {
          const ratio = ratioFromX(e.nativeEvent.locationX);
          setDragging(false);
          if (durationRef.current > 0) {
            onSeek(ratio * durationRef.current);
          }
        },
        onPanResponderTerminate: () => {
          setDragging(false);
        },
      }),
    [isLiveRadio, onSeek]
  );

  const handleLayout = (e: LayoutChangeEvent) => {
    const next = Math.max(1, e.nativeEvent.layout.width);
    widthRef.current = next;
    setWidth(next);
  };

  const liveRatio = isLiveRadio
    ? 1
    : durationSec > 0
      ? Math.min(1, Math.max(0, positionSec / durationSec))
      : 0;
  const shownRatio = dragging ? dragRatio : liveRatio;
  const thumbX = Math.max(0, Math.min(width - 12, shownRatio * width - 6));

  return (
    <View
      style={styles.touchArea}
      onLayout={handleLayout}
      accessible={canSeek}
      accessibilityRole={canSeek ? 'adjustable' : undefined}
      accessibilityLabel={canSeek ? 'Seek playback position' : undefined}
      {...(canSeek ? panResponder.panHandlers : {})}
    >
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              width: `${Math.round(shownRatio * 1000) / 10}%`,
              backgroundColor: isLiveRadio ? COLORS.liveCoral : COLORS.primary,
            },
          ]}
        />
      </View>
      {canSeek ? (
        <View
          style={[
            styles.thumb,
            {
              transform: [{ translateX: thumbX }, { scale: dragging ? 1.3 : 1 }],
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  touchArea: {
    height: 48,
    justifyContent: 'center',
  },
  track: {
    height: 3,
    borderRadius: 99,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    overflow: 'hidden',
  },
  fill: {
    height: 3,
    borderRadius: 99,
  },
  thumb: {
    position: 'absolute',
    left: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.primary,
  },
});
