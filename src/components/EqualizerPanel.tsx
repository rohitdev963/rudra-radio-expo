import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  applyEqualizerPreset,
  DEFAULT_EQ_STATE,
  EQ_PRESETS,
  EqualizerState,
  getEqualizerState,
  isRudraNativeAvailable,
  setBassBoost,
  setEqualizerBand,
  setEqualizerEnabled,
} from '../services/nativeSuite';
import { COLORS, FONTS, RADIUS, SPACING } from '../theme/tokens';
import { triggerSelectionHaptic } from '../utils/haptics';
import { GlassPressable } from './GlassPressable';
import { PixelCoinSwitch } from './PixelCoinSwitch';

interface EqualizerPanelProps {
  accent: string;
  reduceMotion?: boolean;
  onStateChange?: (enabled: boolean, presetLabel: string) => void;
}

const BAND_TRACK_H = 122;

function formatHz(hz: number): string {
  if (hz >= 1000) {
    const khz = hz / 1000;
    return khz % 1 === 0 ? `${khz}k` : `${khz.toFixed(1)}k`;
  }
  return `${hz}`;
}

function formatDb(mb: number): string {
  const db = mb / 100;
  if (Math.abs(db) < 0.15) return '0';
  return `${db > 0 ? '+' : ''}${Math.round(db)}`;
}

interface VerticalBandSliderProps {
  index: number;
  freqHz: number;
  valueMb: number;
  minMb: number;
  maxMb: number;
  enabled: boolean;
  accent: string;
  onChangeLive: (idx: number, valMb: number) => void;
  onCommit: (idx: number, valMb: number) => void;
}

const VerticalBandSlider = React.memo(function VerticalBandSlider({
  index,
  freqHz,
  valueMb,
  minMb,
  maxMb,
  enabled,
  accent,
  onChangeLive,
  onCommit,
}: VerticalBandSliderProps) {
  const ref = useRef<React.ComponentRef<typeof View>>(null);
  const topRef = useRef(0);
  const measuredRef = useRef(false);
  const range = Math.max(100, maxMb - minMb);
  const lastValRef = useRef(valueMb);
  lastValRef.current = valueMb;
  const minRef = useRef(minMb);
  minRef.current = minMb;
  const maxRef = useRef(maxMb);
  maxRef.current = maxMb;
  const onLiveRef = useRef(onChangeLive);
  onLiveRef.current = onChangeLive;
  const onCommitRef = useRef(onCommit);
  onCommitRef.current = onCommit;
  const detentZeroRef = useRef(Math.abs(valueMb) < 60);

  const measure = useCallback(() => {
    ref.current?.measureInWindow((_x, y, _w, h) => {
      if (Number.isFinite(y) && Number.isFinite(h) && h > 0) {
        topRef.current = y;
        measuredRef.current = true;
      }
    });
  }, []);

  const calcValue = useCallback((pageY: number, locY: number) => {
    const rel = measuredRef.current ? pageY - topRef.current : locY;
    const ratio = 1 - Math.max(0, Math.min(1, rel / BAND_TRACK_H));
    const raw = minRef.current + ratio * (maxRef.current - minRef.current);
    // Soft snap to 0 dB center for effortless flat tuning
    const snapped = Math.abs(raw) < 70 ? 0 : Math.round(raw / 50) * 50;
    if (snapped === 0 && !detentZeroRef.current) {
      detentZeroRef.current = true;
      triggerSelectionHaptic();
    } else if (snapped !== 0) {
      detentZeroRef.current = false;
    }
    return Math.max(minRef.current, Math.min(maxRef.current, snapped));
  }, []);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          measure();
          const v = calcValue(evt.nativeEvent.pageY, evt.nativeEvent.locationY);
          lastValRef.current = v;
          onLiveRef.current(index, v);
        },
        onPanResponderMove: (evt) => {
          const v = calcValue(evt.nativeEvent.pageY, evt.nativeEvent.locationY);
          lastValRef.current = v;
          onLiveRef.current(index, v);
        },
        onPanResponderRelease: () => {
          onCommitRef.current(index, lastValRef.current);
        },
        onPanResponderTerminate: () => {
          onCommitRef.current(index, lastValRef.current);
        },
      }),
    [calcValue, index, measure]
  );

  const ratio = Math.max(0, Math.min(1, (valueMb - minMb) / range));
  const thumbTop = (1 - ratio) * (BAND_TRACK_H - 18);
  const zeroRatio = Math.max(0, Math.min(1, (0 - minMb) / range));
  const zeroY = (1 - zeroRatio) * BAND_TRACK_H;
  const valY = (1 - ratio) * BAND_TRACK_H;
  const fillTop = Math.min(zeroY, valY);
  const fillH = Math.max(2, Math.abs(zeroY - valY));

  return (
    <View style={styles.bandCol}>
      <Text style={[styles.bandDb, !enabled ? styles.dimText : null]}>
        {formatDb(valueMb)}
      </Text>
      <View
        ref={ref}
        collapsable={false}
        onLayout={measure}
        style={styles.trackTouch}
        {...pan.panHandlers}
        accessibilityRole="adjustable"
        accessibilityLabel={`${formatHz(freqHz)} Hz band, ${formatDb(valueMb)} dB`}
      >
        <View style={styles.trackRail} pointerEvents="none">
          <View style={[styles.zeroTick, { top: zeroY }]} />
          <View
            style={[
              styles.trackFill,
              {
                top: fillTop,
                height: fillH,
                backgroundColor: enabled ? accent : 'rgba(255,255,255,0.22)',
              },
            ]}
          />
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              top: thumbTop,
              borderColor: enabled ? accent : 'rgba(255,255,255,0.32)',
              opacity: enabled ? 1 : 0.55,
            },
          ]}
        />
      </View>
      <Text style={styles.bandHz}>{formatHz(freqHz)}</Text>
    </View>
  );
});

export const EqualizerPanel = React.memo(function EqualizerPanel({
  accent,
  reduceMotion = false,
  onStateChange,
}: EqualizerPanelProps) {
  const [eq, setEq] = useState<EqualizerState>(DEFAULT_EQ_STATE);
  const [bassWidth, setBassWidth] = useState(0);
  const bassRef = useRef<React.ComponentRef<typeof View>>(null);
  const bassLeftRef = useRef(0);
  const bassWidthRef = useRef(0);
  const bassValRef = useRef(0);
  const available = isRudraNativeAvailable();

  const notifyParent = useCallback(
    (s: EqualizerState) => {
      const label =
        EQ_PRESETS.find((p) => p.id === s.preset)?.label ??
        (s.preset === 'custom' ? 'Custom' : 'Flat');
      onStateChange?.(s.enabled, label);
    },
    [onStateChange]
  );

  useEffect(() => {
    let active = true;
    void getEqualizerState().then((s) => {
      if (!active) return;
      setEq(s);
      bassValRef.current = s.bassBoost;
      notifyParent(s);
    });
    return () => {
      active = false;
    };
  }, [notifyParent]);

  const handleToggle = useCallback(
    (next: boolean) => {
      setEq((prev) => ({ ...prev, enabled: next }));
      void setEqualizerEnabled(next).then((s) => {
        setEq(s);
        notifyParent(s);
      });
    },
    [notifyParent]
  );

  const handlePreset = useCallback(
    (presetId: string, bands: readonly number[]) => {
      triggerSelectionHaptic();
      setEq((prev) => ({ ...prev, enabled: true, preset: presetId, bandsMb: [...bands] }));
      void applyEqualizerPreset(presetId, bands).then((s) => {
        setEq(s);
        notifyParent(s);
      });
    },
    [notifyParent]
  );

  const handleBandLive = useCallback((idx: number, gainMb: number) => {
    setEq((prev) => {
      const nextBands = [...prev.bandsMb];
      nextBands[idx] = gainMb;
      return { ...prev, preset: 'custom', bandsMb: nextBands };
    });
  }, []);

  const handleBandCommit = useCallback(
    (idx: number, gainMb: number) => {
      void setEqualizerBand(idx, gainMb).then((s) => {
        setEq(s);
        notifyParent(s);
      });
    },
    [notifyParent]
  );

  const bassMeasure = useCallback(() => {
    bassRef.current?.measureInWindow((x, _y, w) => {
      if (Number.isFinite(x) && Number.isFinite(w) && w > 0) {
        bassLeftRef.current = x;
        bassWidthRef.current = w;
      }
    });
  }, []);

  const bassPan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (evt) => {
          bassMeasure();
          const w = bassWidthRef.current;
          const rel = w > 0 ? evt.nativeEvent.pageX - bassLeftRef.current : evt.nativeEvent.locationX;
          const pct = w > 0 ? Math.max(0, Math.min(1, rel / w)) : 0;
          const strength = Math.round(pct * 1000);
          bassValRef.current = strength;
          setEq((prev) => ({ ...prev, bassBoost: strength }));
        },
        onPanResponderMove: (evt) => {
          const w = bassWidthRef.current;
          const rel = w > 0 ? evt.nativeEvent.pageX - bassLeftRef.current : evt.nativeEvent.locationX;
          const pct = w > 0 ? Math.max(0, Math.min(1, rel / w)) : 0;
          const strength = Math.round(pct * 1000);
          bassValRef.current = strength;
          setEq((prev) => ({ ...prev, bassBoost: strength }));
        },
        onPanResponderRelease: () => {
          triggerSelectionHaptic();
          void setBassBoost(bassValRef.current).then(setEq);
        },
        onPanResponderTerminate: () => {
          void setBassBoost(bassValRef.current).then(setEq);
        },
      }),
    [bassMeasure]
  );

  const bassPct = Math.round((eq.bassBoost / 1000) * 100);

  return (
    <View>
      <View style={styles.topRow}>
        <View style={{ flex: 1, paddingRight: SPACING.md }}>
          <Text style={styles.title}>5-Band Equalizer</Text>
          <Text style={styles.sub}>
            {!available
              ? 'Requires native Android release build.'
              : eq.attached
                ? 'Active on hardware audio session.'
                : 'Play a station or song to attach DSP.'}
          </Text>
        </View>
        <PixelCoinSwitch
          value={eq.enabled}
          onValueChange={handleToggle}
          onColor={accent}
          accessibilityLabel="Toggle 5-band hardware equalizer"
          reduceMotion={reduceMotion}
        />
      </View>

      {/* Preset chips */}
      <View style={styles.presetWrap}>
        {EQ_PRESETS.map((p) => {
          const active = eq.enabled && eq.preset === p.id;
          return (
            <GlassPressable
              key={p.id}
              haptic
              scaleTo={0.94}
              onPress={() => handlePreset(p.id, p.bandsMb)}
              style={[
                styles.presetChip,
                active
                  ? {
                      borderColor: `${accent}AA`,
                      backgroundColor: `${accent}24`,
                    }
                  : null,
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${p.label} equalizer preset`}
            >
              <Text
                style={[
                  styles.presetText,
                  active ? { color: COLORS.ink } : null,
                ]}
              >
                {p.label}
              </Text>
            </GlassPressable>
          );
        })}
      </View>

      {/* 5 Vertical Sliders */}
      <View style={styles.bandsRow}>
        {eq.centerFreqsHz.slice(0, 5).map((hz, i) => (
          <VerticalBandSlider
            key={`eqb:${i}`}
            index={i}
            freqHz={hz}
            valueMb={eq.bandsMb[i] ?? 0}
            minMb={eq.minMb}
            maxMb={eq.maxMb}
            enabled={eq.enabled}
            accent={accent}
            onChangeLive={handleBandLive}
            onCommit={handleBandCommit}
          />
        ))}
      </View>

      {/* Bass Boost Bar */}
      <View style={styles.bassWrap}>
        <View style={styles.bassHeader}>
          <Text style={styles.bassLabel}>Bass Boost</Text>
          <Text style={[styles.bassVal, eq.enabled && bassPct > 0 ? { color: accent } : null]}>
            {`${bassPct}%`}
          </Text>
        </View>
        <View
          ref={bassRef}
          collapsable={false}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            setBassWidth(w);
            bassWidthRef.current = w;
            bassMeasure();
          }}
          style={styles.bassTouch}
          {...bassPan.panHandlers}
          accessibilityRole="adjustable"
          accessibilityLabel={`Bass boost ${bassPct} percent`}
        >
          <View style={styles.bassTrack} pointerEvents="none">
            <View
              style={[
                styles.bassFill,
                {
                  width: bassWidth > 0 ? (bassPct / 100) * bassWidth : `${bassPct}%`,
                  backgroundColor: eq.enabled ? accent : 'rgba(255,255,255,0.22)',
                },
              ]}
            />
          </View>
          <View
            pointerEvents="none"
            style={[
              styles.bassThumb,
              {
                left: bassWidth > 0 ? Math.max(0, Math.min(bassWidth - 18, (bassPct / 100) * bassWidth - 9)) : 0,
                borderColor: eq.enabled ? accent : 'rgba(255,255,255,0.32)',
              },
            ]}
          />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontFamily: FONTS.heading,
    fontSize: 14.5,
    color: COLORS.ink,
  },
  sub: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkDim,
    marginTop: 2,
  },
  presetWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
    marginBottom: 14,
  },
  presetChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  presetText: {
    fontFamily: FONTS.body,
    fontSize: 12,
    color: COLORS.inkMuted,
  },
  bandsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
    marginBottom: 14,
  },
  bandCol: {
    alignItems: 'center',
    flex: 1,
  },
  bandDb: {
    fontFamily: FONTS.mono,
    fontSize: 11,
    color: COLORS.ink,
    fontVariant: ['tabular-nums'],
    marginBottom: 6,
  },
  dimText: {
    color: COLORS.inkDim,
  },
  trackTouch: {
    width: 38,
    height: BAND_TRACK_H,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackRail: {
    width: 4,
    height: BAND_TRACK_H,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.10)',
    overflow: 'hidden',
  },
  zeroTick: {
    position: 'absolute',
    left: -3,
    right: -3,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  trackFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderRadius: 2,
  },
  thumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#141720',
    borderWidth: 2,
  },
  bandHz: {
    fontFamily: FONTS.mono,
    fontSize: 10.5,
    color: COLORS.inkDim,
    marginTop: 6,
  },
  bassWrap: {
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  bassHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  bassLabel: {
    fontFamily: FONTS.heading,
    fontSize: 13,
    color: COLORS.ink,
  },
  bassVal: {
    fontFamily: FONTS.mono,
    fontSize: 12,
    color: COLORS.inkMuted,
    fontVariant: ['tabular-nums'],
  },
  bassTouch: {
    height: 30,
    justifyContent: 'center',
  },
  bassTrack: {
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  bassFill: {
    height: 5,
    borderRadius: 3,
  },
  bassThumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#141720',
    borderWidth: 2,
  },
});
