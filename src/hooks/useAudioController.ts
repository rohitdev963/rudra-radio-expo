import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import {
  AudioStatus,
  requestNotificationPermissionsAsync,
  setAudioModeAsync,
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio';
import { AudioItem, IcyLogEntry, RepeatMode, SleepPreset } from '../types/audio';
import { fetchIcyStreamTitle } from '../services/icyMeta';
import { isSafeArtworkUrl, isSafeLocalAudioUri, isSafePublicHttpsUrl } from '../services/security';

interface UseAudioControllerOptions {
  autoReconnect: boolean;
  shuffleEnabled: boolean;
  repeatMode: RepeatMode;
  onItemStarted?: (item: AudioItem) => void;
  onStreamFailure?: (item: AudioItem) => void;
  onStreamSuccess?: (item: AudioItem) => void;
}

export function useAudioController({
  autoReconnect,
  shuffleEnabled,
  repeatMode,
  onItemStarted,
  onStreamFailure,
  onStreamSuccess,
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
  const [volume, setVolumeState] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [liveNowPlaying, setLiveNowPlaying] = useState<string | null>(null);
  const [icyHistory, setIcyHistory] = useState<IcyLogEntry[]>([]);
  const [stopAfterTrack, setStopAfterTrackState] = useState(false);

  const queueRef = useRef<AudioItem[]>([]);
  const indexRef = useRef(-1);
  const itemRef = useRef<AudioItem | null>(null);
  const autoReconnectRef = useRef(autoReconnect);
  const shuffleRef = useRef(shuffleEnabled);
  const repeatRef = useRef(repeatMode);
  const retriedIdRef = useRef<string | null>(null);
  const lastFinishedKeyRef = useRef<string | null>(null);
  const sleepDeadlineRef = useRef(0);
  const stopAfterTrackRef = useRef(false);
  const fadingOutRef = useRef(false);
  const volumeRef = useRef(1);
  const mutedRef = useRef(false);
  const rateRef = useRef(1);
  const positionRef = useRef(0);
  const notifPromptedRef = useRef(false);
  const audioModeReadyRef = useRef(false);
  const onItemStartedRef = useRef(onItemStarted);
  const onStreamFailureRef = useRef(onStreamFailure);
  const onStreamSuccessRef = useRef(onStreamSuccess);
  const reportedErrorIdRef = useRef<string | null>(null);
  const reportedSuccessIdRef = useRef<string | null>(null);

  queueRef.current = queue;
  indexRef.current = currentIndex;
  itemRef.current = currentItem;
  positionRef.current = status.currentTime;
  volumeRef.current = volume;
  mutedRef.current = isMuted;
  rateRef.current = playbackRate;
  autoReconnectRef.current = autoReconnect;
  shuffleRef.current = shuffleEnabled;
  repeatRef.current = repeatMode;
  stopAfterTrackRef.current = stopAfterTrack;
  onItemStartedRef.current = onItemStarted;
  onStreamFailureRef.current = onStreamFailure;
  onStreamSuccessRef.current = onStreamSuccess;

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
        reportedErrorIdRef.current = null;
        reportedSuccessIdRef.current = null;
      }
      lastFinishedKeyRef.current = null;
      setLiveNowPlaying(null);
      setQueue(nextQueue);
      setCurrentIndex(nextIndex);
      setCurrentItem(item);
      setErrorMessage(null);

      try {
        player.replace({ uri: item.streamUrl, name: item.title });
        try {
          player.volume = mutedRef.current ? 0 : volumeRef.current;
          player.muted = mutedRef.current;
          player.setPlaybackRate(item.isLiveRadio ? 1 : rateRef.current, 'high');
        } catch {
          // Safe fallback if native engine resets after play
        }
        player.setActiveForLockScreen(
          true,
          {
            title: item.title,
            artist: item.subtitle,
            albumTitle: item.album || (item.isLiveRadio ? 'Rudra Radio' : 'Local Music'),
            artworkUrl: item.artworkUrl && isSafeArtworkUrl(item.artworkUrl) ? item.artworkUrl : undefined,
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
    if (item && !item.isLiveRadio && positionRef.current > 4) {
      player.seekTo(0).catch(() => {});
      return;
    }
    if (q.length === 0) return;
    const prevIdx = indexRef.current <= 0 ? q.length - 1 : indexRef.current - 1;
    void activateSource(q[prevIdx], q, prevIdx);
  }, [activateSource, player]);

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
      lastFinishedKeyRef.current = null;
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

  const playNext = useCallback(
    (item: AudioItem): boolean => {
      const safe = item.isLiveRadio
        ? isSafePublicHttpsUrl(item.streamUrl)
        : isSafeLocalAudioUri(item.streamUrl);
      if (!safe) return false;
      const q = queueRef.current;
      const cur = indexRef.current;
      if (q.length === 0 || cur < 0) {
        void activateSource(item, [item], 0);
        return true;
      }
      if (q[cur]?.id === item.id) return true;
      const nextQueue = [...q];
      const existingIdx = nextQueue.findIndex((x) => x.id === item.id);
      let adjCur = cur;
      if (existingIdx >= 0) {
        nextQueue.splice(existingIdx, 1);
        if (existingIdx < adjCur) adjCur -= 1;
      }
      nextQueue.splice(adjCur + 1, 0, item);
      setQueue(nextQueue);
      setCurrentIndex(adjCur);
      return true;
    },
    [activateSource]
  );

  const addToQueue = useCallback(
    (item: AudioItem): boolean => {
      const safe = item.isLiveRadio
        ? isSafePublicHttpsUrl(item.streamUrl)
        : isSafeLocalAudioUri(item.streamUrl);
      if (!safe) return false;
      const q = queueRef.current;
      if (q.length === 0) {
        void activateSource(item, [item], 0);
        return true;
      }
      if (q.some((x) => x.id === item.id)) return true;
      setQueue([...q, item]);
      return true;
    },
    [activateSource]
  );

  const moveInQueue = useCallback((fromIndex: number, toIndex: number) => {
    const q = queueRef.current;
    if (
      fromIndex < 0 ||
      toIndex < 0 ||
      fromIndex >= q.length ||
      toIndex >= q.length ||
      fromIndex === toIndex
    ) {
      return;
    }
    const next = [...q];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    const cur = indexRef.current;
    let nextCur = cur;
    if (cur === fromIndex) nextCur = toIndex;
    else if (fromIndex < cur && toIndex >= cur) nextCur = cur - 1;
    else if (fromIndex > cur && toIndex <= cur) nextCur = cur + 1;
    setQueue(next);
    setCurrentIndex(nextCur);
  }, []);

  const setSleepTimer = useCallback((preset: SleepPreset) => {
    setSleepPresetState(preset);
    if (preset > 0) {
      setStopAfterTrackState(false);
      stopAfterTrackRef.current = false;
      sleepDeadlineRef.current = Date.now() + preset * 60_000;
      setSleepMinutesLeft(preset);
    } else {
      sleepDeadlineRef.current = 0;
      setSleepMinutesLeft(0);
    }
  }, []);

  const setStopAfterTrack = useCallback((next: boolean) => {
    setStopAfterTrackState(next);
    stopAfterTrackRef.current = next;
    if (next) {
      sleepDeadlineRef.current = 0;
      setSleepPresetState(0);
      setSleepMinutesLeft(0);
    }
  }, []);

  const setVolume = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(1, next));
      setVolumeState(clamped);
      volumeRef.current = clamped;
      const nextMuted = clamped <= 0.001;
      setIsMuted(nextMuted);
      mutedRef.current = nextMuted;
      try {
        player.muted = nextMuted;
        player.volume = clamped;
      } catch {
        // ignore
      }
    },
    [player]
  );

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    setIsMuted(next);
    mutedRef.current = next;
    const restoredVol = volumeRef.current <= 0.001 ? 0.5 : volumeRef.current;
    if (!next && volumeRef.current <= 0.001) {
      setVolumeState(restoredVol);
      volumeRef.current = restoredVol;
    }
    try {
      player.muted = next;
      player.volume = next ? 0 : restoredVol;
    } catch {
      // ignore
    }
  }, [player]);

  const setPlaybackRate = useCallback(
    (rate: number) => {
      const clamped = Math.max(0.5, Math.min(2, rate));
      setPlaybackRateState(clamped);
      rateRef.current = clamped;
      const item = itemRef.current;
      if (item && !item.isLiveRadio) {
        try {
          player.setPlaybackRate(clamped, 'high');
        } catch {
          // ignore
        }
      }
    },
    [player]
  );

  // Experimental ICY StreamTitle reader (active foreground + live radio only)
  useEffect(() => {
    if (!currentItem || !currentItem.isLiveRadio || !status.playing) {
      setLiveNowPlaying(null);
      return;
    }
    let cancelled = false;
    const url = currentItem.streamUrl;

    const poll = () => {
      if (cancelled || AppState.currentState !== 'active') return;
      fetchIcyStreamTitle(url)
        .then((title) => {
          if (!cancelled && itemRef.current?.streamUrl === url) {
            setLiveNowPlaying(title);
          }
        })
        .catch(() => {});
    };

    const initial = setTimeout(poll, 2200);
    const interval = setInterval(poll, 28_000);
    return () => {
      cancelled = true;
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, [currentItem, status.playing]);

  // Keep Android lockscreen / Bluetooth headunit metadata in sync with live ICY song title
  useEffect(() => {
    if (!currentItem || !currentItem.isLiveRadio) return;
    try {
      player.updateLockScreenMetadata({
        title: currentItem.title,
        artist: liveNowPlaying || currentItem.subtitle,
        albumTitle: currentItem.album || 'Rudra Radio',
        artworkUrl:
          currentItem.artworkUrl && isSafeArtworkUrl(currentItem.artworkUrl)
            ? currentItem.artworkUrl
            : undefined,
      });
    } catch {
      // Safe fallback on platforms without live metadata updates
    }
    if (liveNowPlaying && liveNowPlaying.trim().length >= 2) {
      const clean = liveNowPlaying.trim();
      const stationTitle = currentItem.title;
      setIcyHistory((prev) => {
        if (prev.length > 0 && prev[0].title === clean && prev[0].stationTitle === stationTitle) {
          return prev;
        }
        return [{ title: clean, stationTitle, at: Date.now() }, ...prev].slice(0, 15);
      });
    }
  }, [currentItem, liveNowPlaying, player]);

  // Sleep countdown interval with smooth 3-second volume fade-out
  useEffect(() => {
    const timer = setInterval(() => {
      const deadline = sleepDeadlineRef.current;
      if (deadline <= 0) return;
      const remainingMs = deadline - Date.now();
      if (remainingMs <= 0) {
        sleepDeadlineRef.current = 0;
        fadingOutRef.current = false;
        setSleepPresetState(0);
        setSleepMinutesLeft(0);
        try {
          player.pause();
          player.volume = mutedRef.current ? 0 : volumeRef.current;
        } catch {
          // ignore
        }
      } else {
        if (remainingMs <= 3000) {
          fadingOutRef.current = true;
          try {
            player.volume = Math.max(0.03, (mutedRef.current ? 0 : volumeRef.current) * (remainingMs / 3000));
          } catch {
            // ignore
          }
        } else if (fadingOutRef.current) {
          fadingOutRef.current = false;
          try {
            player.volume = mutedRef.current ? 0 : volumeRef.current;
          } catch {
            // ignore
          }
        }
        const mins = Math.ceil(remainingMs / 60_000);
        setSleepMinutesLeft((prev) => (prev === mins ? prev : mins));
      }
    }, 300);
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
    if (item?.isLiveRadio && reportedErrorIdRef.current !== item.id) {
      reportedErrorIdRef.current = item.id;
      onStreamFailureRef.current?.(item);
    }
    return undefined;
  }, [activateSource, status.error]);

  // Reset stream health failure count once a live radio station starts playing cleanly
  useEffect(() => {
    if (!status.playing) return;
    const item = itemRef.current;
    if (!item?.isLiveRadio || reportedSuccessIdRef.current === item.id) return;
    reportedSuccessIdRef.current = item.id;
    onStreamSuccessRef.current?.(item);
  }, [status.playing, currentItem]);

  // Handle end-of-track auto advance for local music
  useEffect(() => {
    if (!status.didJustFinish) {
      lastFinishedKeyRef.current = null;
      return;
    }
    const item = itemRef.current;
    if (!item || item.isLiveRadio) return;
    const finishKey = `${item.id}:${indexRef.current}`;
    if (lastFinishedKeyRef.current === finishKey) return;
    lastFinishedKeyRef.current = finishKey;

    if (stopAfterTrackRef.current) {
      stopAfterTrackRef.current = false;
      setStopAfterTrackState(false);
      try {
        player.pause();
      } catch {
        // ignore
      }
      return;
    }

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
    volume,
    isMuted,
    playbackRate,
    liveNowPlaying,
    icyHistory,
    stopAfterTrack,
    playItem,
    playIndex,
    togglePlayPause,
    nextTrack,
    prevTrack,
    seekTo,
    retryCurrent,
    removeFromQueue,
    clearQueue,
    playNext,
    addToQueue,
    moveInQueue,
    setSleepTimer,
    setStopAfterTrack,
    setVolume,
    toggleMute,
    setPlaybackRate,
  };
}
