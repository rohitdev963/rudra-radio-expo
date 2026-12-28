import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  AudioStatus,
  requestNotificationPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio';
import { AudioItem, RepeatMode, SleepPreset } from '../types/audio';
import { isSafeLocalAudioUri, isSafePublicHttpsUrl } from '../services/security';

interface UseAudioControllerOptions {
  autoReconnect: boolean;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  onItemStarted?: (item: AudioItem) => void;
}

export function useAudioController({
  autoReconnect,
  shuffleEnabled,
  repeatMode,
  onItemStarted,
}: UseAudioControllerOptions) {
  const player = useAudioPlayer(null, {
    updateInterval: 500,
    keepAudioSessionActive: true,
    preferredForwardBufferDuration: 12,
  });
  const status: AudioStatus = useAudioPlayerStatus(player);

  const [queue, setQueue] = useState<AudioItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [currentItem, setCurrentItem] = useState<AudioItem | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sleepPreset, setSleepPresetState] = useState<SleepPreset>(0);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState(0);

  const queueRef = useRef<AudioItem[]>([]);
  const indexRef = useRef(-1);
  const itemRef = useRef<AudioItem | null>(null);
  const autoReconnectRef = useRef(autoReconnect);
  const shuffleRef = useRef(shuffleEnabled);
  const repeatRef = useRef(repeatMode);
  const retriedIdRef = useRef<string | null>(null);
  const lastFinishedKeyRef = useRef<string | null>(null);
  const sleepDeadlineRef = useRef(0);
  const notifPromptedRef = useRef(false);
  const audioModeReadyRef = useRef(false);
  const onItemStartedRef = useRef(onItemStarted);

  queueRef.current = queue;
  indexRef.current = currentIndex;
  itemRef.current = currentItem;
  autoReconnectRef.current = autoReconnect;
  shuffleRef.current = shuffleEnabled;
  repeatRef.current = repeatMode;
  onItemStartedRef.current = onItemStarted;

  useEffect(() => {
    let mounted = true;
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
      allowsRecording: false,
      shouldRouteThroughEarpiece: false,
    })
      .then(() => {
        if (mounted) audioModeReadyRef.current = true;
      })
      .catch(() => {});
    return () => {
      mounted = false;
      try {
        player.clearLockScreenControls();
      } catch {
        // Ignore teardown race
      }
    };
  }, [player]);

  const ensureNotificationPermission = useCallback(async () => {
    if (Platform.OS !== 'android' || notifPromptedRef.current) return;
    notifPromptedRef.current = true;
    try {
      await requestNotificationPermissionsAsync();
    } catch {
      // Optional on older API levels
    }
  }, []);

  const activateSource = useCallback(
    async (item: AudioItem, nextQueue: AudioItem[], nextIndex: number, isRetry = false) => {
      const safe = item.isLiveRadio
        ? isSafePublicHttpsUrl(item.streamUrl)
        : isSafeLocalAudioUri(item.streamUrl);
      if (!safe) {
        setErrorMessage(
          item.isLiveRadio
            ? 'Blocked unsafe or non-HTTPS stream URL'
            : 'Invalid local audio file path'
        );
        return;
      }

      if (!audioModeReadyRef.current) {
        try {
          await setAudioModeAsync({
            playsInSilentMode: true,
            shouldPlayInBackground: true,
            interruptionMode: 'doNotMix',
            allowsRecording: false,
            shouldRouteThroughEarpiece: false,
          });
          audioModeReadyRef.current = true;
        } catch {
          // Proceed anyway
        }
      }

      await ensureNotificationPermission();

      if (!isRetry) {
        retriedIdRef.current = null;
      }
      lastFinishedKeyRef.current = null;
      setQueue(nextQueue);
      setCurrentIndex(nextIndex);
      setCurrentItem(item);
      setErrorMessage(null);

      try {
        player.replace({ uri: item.streamUrl, name: item.title });
        player.setActiveForLockScreen(
          true,
          {
            title: item.title,
            artist: item.subtitle,
            albumTitle: item.album || (item.isLiveRadio ? 'Rudra Radio' : 'Local Music'),
            artworkUrl: item.artworkUrl && isSafePublicHttpsUrl(item.artworkUrl) ? item.artworkUrl : undefined,
          },
          {
            isLiveStream: item.isLiveRadio,
            showNextTrack: nextQueue.length > 1,
            showPreviousTrack: nextQueue.length > 1,
            showSeekForward: !item.isLiveRadio,
            showSeekBackward: !item.isLiveRadio,
            seekForwardIntervalSeconds: 15,
            seekBackwardIntervalSeconds: 15,
          }
        );
        player.play();
        if (!isRetry) {
          onItemStartedRef.current?.(item);
        }
      } catch {
        setErrorMessage('Could not start playback. Tap Retry to try again.');
      }
    },
    [ensureNotificationPermission, player]
  );

  const playItem = useCallback(
    (item: AudioItem, listContext?: AudioItem[]) => {
      const base = listContext && listContext.length > 0 ? listContext : [item];
      const safeQueue = base.filter((entry) =>
        entry.isLiveRadio ? isSafePublicHttpsUrl(entry.streamUrl) : isSafeLocalAudioUri(entry.streamUrl)
      );
      if (safeQueue.length === 0) {
        setErrorMessage('Blocked unsafe audio source');
        return;
      }
      const idx = Math.max(
        0,
        safeQueue.findIndex((entry) => entry.id === item.id)
      );
      void activateSource(safeQueue[idx], safeQueue, idx);
    },
    [activateSource]
  );

  const playIndex = useCallback(
    (index: number) => {
      const q = queueRef.current;
      if (index < 0 || index >= q.length) return;
      void activateSource(q[index], q, index);
    },
    [activateSource]
  );

  const nextTrack = useCallback(() => {
    const q = queueRef.current;
    if (q.length === 0) return;
    const cur = indexRef.current;
    if (shuffleRef.current && q.length > 1) {
      let target = Math.floor(Math.random() * q.length);
      if (target === cur) target = (cur + 1) % q.length;
      void activateSource(q[target], q, target);
      return;
    }
    const nextIdx = (cur + 1) % q.length;
    void activateSource(q[nextIdx], q, nextIdx);
  }, [activateSource]);

  const prevTrack = useCallback(() => {
    const q = queueRef.current;
    const item = itemRef.current;
    if (item && !item.isLiveRadio && status.currentTime > 4) {
      player.seekTo(0).catch(() => {});
      return;
    }
    if (q.length === 0) return;
    const prevIdx = indexRef.current <= 0 ? q.length - 1 : indexRef.current - 1;
    void activateSource(q[prevIdx], q, prevIdx);
  }, [activateSource, player, status.currentTime]);

  const togglePlayPause = useCallback(() => {
    const item = itemRef.current;
    if (!item) return;
    try {
      if (status.playing) {
        player.pause();
      } else {
        setErrorMessage(null);
        if (status.error) {
          void activateSource(item, queueRef.current, Math.max(0, indexRef.current), true);
        } else {
          player.play();
        }
      }
    } catch {
      setErrorMessage('Playback command failed');
    }
  }, [activateSource, player, status.error, status.playing]);

  const seekTo = useCallback(
    (targetSec: number) => {
      const item = itemRef.current;
      if (!item || item.isLiveRadio) return;
      const dur = status.duration > 0 ? status.duration : (item.durationMs ?? 0) / 1000;
      const clamped = dur > 0 ? Math.min(dur, Math.max(0, targetSec)) : Math.max(0, targetSec);
      player.seekTo(clamped).catch(() => {});
    },
    [player, status.duration]
  );

  const retryCurrent = useCallback(() => {
    const item = itemRef.current;
    if (!item) return;
    retriedIdRef.current = null;
    void activateSource(item, queueRef.current, Math.max(0, indexRef.current), true);
  }, [activateSource]);

  const removeFromQueue = useCallback(
    (index: number) => {
      const q = queueRef.current;
      if (index < 0 || index >= q.length) return;
      const updated = q.filter((_, i) => i !== index);
      const cur = indexRef.current;
      if (updated.length === 0) {
        player.pause();
        try {
          player.clearLockScreenControls();
        } catch {
          // ignore
        }
        setQueue([]);
        setCurrentIndex(-1);
        setCurrentItem(null);
        setErrorMessage(null);
        return;
      }
      if (index === cur) {
        const nextIdx = Math.min(index, updated.length - 1);
        void activateSource(updated[nextIdx], updated, nextIdx);
      } else {
        setQueue(updated);
        if (index < cur) setCurrentIndex(cur - 1);
      }
    },
    [activateSource, player]
  );

  const clearQueue = useCallback(() => {
    try {
      player.pause();
      player.clearLockScreenControls();
    } catch {
      // ignore
    }
    setQueue([]);
    setCurrentIndex(-1);
    setCurrentItem(null);
    setErrorMessage(null);
  }, [player]);

  const setSleepTimer = useCallback((preset: SleepPreset) => {
    setSleepPresetState(preset);
    if (preset <= 0) {
      sleepDeadlineRef.current = 0;
      setSleepMinutesLeft(0);
    } else {
      sleepDeadlineRef.current = Date.now() + preset * 60_000;
      setSleepMinutesLeft(preset);
    }
  }, []);

  // Sleep countdown interval
  useEffect(() => {
    const timer = setInterval(() => {
      const deadline = sleepDeadlineRef.current;
      if (deadline <= 0) return;
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        sleepDeadlineRef.current = 0;
        setSleepPresetState(0);
        setSleepMinutesLeft(0);
        try {
          player.pause();
        } catch {
          // ignore
        }
      } else {
        const mins = Math.ceil(remainingMs / 60_000);
        setSleepMinutesLeft((prev) => (prev === mins ? prev : mins));
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [player]);

  // Handle playback errors + optional single auto-reconnect for live streams
  useEffect(() => {
    if (!status.error) return;
    const item = itemRef.current;
    if (item?.isLiveRadio && autoReconnectRef.current && retriedIdRef.current !== item.id) {
      retriedIdRef.current = item.id;
      const t = setTimeout(() => {
        if (itemRef.current?.id === item.id) {
          void activateSource(item, queueRef.current, Math.max(0, indexRef.current), true);
        }
      }, 1800);
      return () => clearTimeout(t);
    }
    setErrorMessage(
      item?.isLiveRadio
        ? 'Stream interrupted · Check connection or switch station'
        : 'Could not play this audio file'
    );
    return undefined;
  }, [activateSource, status.error]);

  // Handle end-of-track auto advance for local music
  useEffect(() => {
    if (!status.didJustFinish) return;
    const item = itemRef.current;
    if (!item || item.isLiveRadio) return;
    const finishKey = `${item.id}:${indexRef.current}`;
    if (lastFinishedKeyRef.current === finishKey) return;
    lastFinishedKeyRef.current = finishKey;

    if (repeatRef.current === 'one') {
      player.seekTo(0).then(() => player.play()).catch(() => {});
      return;
    }
    const q = queueRef.current;
    if (q.length <= 1) {
      if (repeatRef.current === 'all') {
        player.seekTo(0).then(() => player.play()).catch(() => {});
      }
      return;
    }
    if (shuffleRef.current) {
      let target = Math.floor(Math.random() * q.length);
      if (target === indexRef.current) target = (indexRef.current + 1) % q.length;
      void activateSource(q[target], q, target);
      return;
    }
    if (indexRef.current + 1 < q.length) {
      void activateSource(q[indexRef.current + 1], q, indexRef.current + 1);
    } else if (repeatRef.current === 'all') {
      void activateSource(q[0], q, 0);
    }
  }, [activateSource, player, status.didJustFinish]);

  const durationSec =
    status.duration > 0
      ? status.duration
      : currentItem?.durationMs
        ? currentItem.durationMs / 1000
        : 0;

  return {
    queue,
    currentIndex,
    currentItem,
    isPlaying: status.playing,
    isBuffering: status.isBuffering,
    positionSec: status.currentTime,
    durationSec,
    errorMessage,
    sleepPreset,
    sleepMinutesLeft,
    playItem,
    playIndex,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seekTo,
    retryCurrent,
    removeFromQueue,
    clearQueue,
    setSleepTimer,
  };
}
