import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  BackHandler,
  Keyboard,
  Share,
  StyleSheet,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider, useSafeAreaInsets } from './src/context/SafeInsets';
import {
  AppSettings,
  AudioItem,
  DEFAULT_SETTINGS,
  Playlist,
  TabId,
} from './src/types/audio';
import { COLORS, getThemeConfig } from './src/theme/tokens';
import {
  clearRadioCache,
  fetchRadioPreset,
  loadPersistedRadioPreset,
  searchRadioStations,
} from './src/services/radioBrowser';
import {
  consumePendingNativeAction,
  subscribeNativeActions,
  syncNativePlaybackState,
} from './src/services/nativeSuite';
import { setHapticsEnabled } from './src/utils/haptics';
import {
  checkAudioPermission,
  pickLocalAudioFiles,
  requestAudioPermission,
  scanDeviceMusic,
} from './src/services/localMusic';
import { isSafePublicHttpsUrl } from './src/services/security';
import {
  buildBackupJson,
  clearStoredList,
  loadCustomStations,
  loadFavorites,
  loadImportedTracks,
  loadPlaylists,
  loadQuickDial,
  loadRecents,
  loadRecentSearches,
  loadSettings,
  loadStreamHealth,
  parseBackupJson,
  QUICK_DIAL_SLOTS,
  saveCustomStations,
  saveFavorites,
  saveImportedTracks,
  savePlaylists,
  saveQuickDial,
  saveRecents,
  saveRecentSearches,
  saveSettings,
  saveStreamHealth,
} from './src/services/storage';
import { useAudioController } from './src/hooks/useAudioController';
import { BottomTabBar } from './src/components/BottomTabBar';
import { GlassMenu, GlassMenuEntry } from './src/components/GlassMenu';
import { GlassSweep } from './src/components/GlassSweep';
import { GlassToast, GlassToastData } from './src/components/GlassToast';
import { MiniPlayer } from './src/components/MiniPlayer';
import { NowPlayingModal } from './src/components/NowPlayingModal';
import { PlayerBackdrop } from './src/components/PlayerBackdrop';
import { QueueDrawerModal } from './src/components/QueueDrawerModal';
import { RadioScreen } from './src/screens/RadioScreen';
import { MusicScreen } from './src/screens/MusicScreen';
import { FavoritesScreen } from './src/screens/FavoritesScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

SplashScreen.preventAutoHideAsync().catch(() => {});

function RudraAppContent() {
  const insets = useSafeAreaInsets();
  const [fontsLoaded, fontError] = useFonts({
    'PlusJakartaSans-SemiBold': require('./assets/fonts/PlusJakartaSans-SemiBold.ttf'),
    'Outfit-Regular': require('./assets/fonts/Outfit-Regular.ttf'),
    'JetBrainsMono-Regular': require('./assets/fonts/JetBrainsMono-Regular.ttf'),
  });

  const [ready, setReady] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>('radio');
  const [nowPlayingOpen, setNowPlayingOpen] = useState(false);
  const [queueOpen, setQueueOpen] = useState(false);
  const [menuItem, setMenuItem] = useState<AudioItem | null>(null);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [favorites, setFavorites] = useState<AudioItem[]>([]);
  const [recents, setRecents] = useState<AudioItem[]>([]);
  const [customStations, setCustomStations] = useState<AudioItem[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [importedTracks, setImportedTracks] = useState<AudioItem[]>([]);
  const [deviceTracks, setDeviceTracks] = useState<AudioItem[]>([]);
  const [hasAudioPermission, setHasAudioPermission] = useState(false);
  const [scanningMusic, setScanningMusic] = useState(false);

  const [activePreset, setActivePreset] = useState('india');
  const [stations, setStations] = useState<AudioItem[]>([]);
  const [loadingStations, setLoadingStations] = useState(true);
  const [refreshingStations, setRefreshingStations] = useState(false);
  const [radioError, setRadioError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [quickDial, setQuickDial] = useState<(AudioItem | null)[]>(() =>
    Array<AudioItem | null>(QUICK_DIAL_SLOTS).fill(null)
  );
  const [streamHealth, setStreamHealth] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<GlassToastData | null>(null);

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestTokenRef = useRef(0);
  const toastSeqRef = useRef(0);
  const favoritesRef = useRef(favorites);
  const playlistsRef = useRef(playlists);
  const quickDialRef = useRef(quickDial);
  favoritesRef.current = favorites;
  playlistsRef.current = playlists;
  quickDialRef.current = quickDial;

  const showToast = useCallback((next: Omit<GlassToastData, 'id'>) => {
    toastSeqRef.current += 1;
    setToast({ ...next, id: toastSeqRef.current });
  }, []);

  const dismissToast = useCallback(() => setToast(null), []);

  const recordRecent = useCallback((item: AudioItem) => {
    setRecents((prev) => {
      const next = [item, ...prev.filter((r) => r.id !== item.id)].slice(0, 25);
      saveRecents(next).catch(() => {});
      return next;
    });
  }, []);

  const handleStreamFailure = useCallback((item: AudioItem) => {
    const key = item.streamUrl.trim().toLowerCase();
    setStreamHealth((prev) => {
      const next = { ...prev, [key]: Math.min(20, (prev[key] ?? 0) + 1) };
      saveStreamHealth(next).catch(() => {});
      return next;
    });
  }, []);

  const handleStreamSuccess = useCallback((item: AudioItem) => {
    const key = item.streamUrl.trim().toLowerCase();
    setStreamHealth((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      saveStreamHealth(next).catch(() => {});
      return next;
    });
  }, []);

  const audio = useAudioController({
    autoReconnect: settings.autoReconnect,
    shuffleEnabled: settings.shuffleEnabled,
    repeatMode: settings.repeatMode,
    onItemStarted: recordRecent,
    onStreamFailure: handleStreamFailure,
    onStreamSuccess: handleStreamSuccess,
  });

  const favoriteIds = useMemo(() => new Set(favorites.map((f) => f.id)), [favorites]);
  const quickSuggestions = useMemo(() => stations.slice(0, 5), [stations]);

  const combinedMusicTracks = useMemo(() => {
    const map = new Map<string, AudioItem>();
    for (const t of importedTracks) map.set(t.id, t);
    for (const t of deviceTracks) {
      if (!map.has(t.id)) map.set(t.id, t);
    }
    return Array.from(map.values()).sort((a, b) => a.title.localeCompare(b.title));
  }, [deviceTracks, importedTracks]);

  const loadPresetStations = useCallback(async (presetId: string, isRefresh = false) => {
    const token = ++requestTokenRef.current;
    let hadCached = false;
    if (isRefresh) {
      setRefreshingStations(true);
    } else {
      setLoadingStations(true);
      const cached = await loadPersistedRadioPreset(presetId);
      if (token !== requestTokenRef.current) return;
      if (cached.length > 0) {
        hadCached = true;
        setStations(cached);
        setLoadingStations(false);
      }
    }
    setRadioError(null);

    try {
      const list = await fetchRadioPreset(presetId);
      if (token !== requestTokenRef.current) return;
      setStations(list);
      if (list.length === 0) {
        setRadioError('No HTTPS stations returned for this category.');
      }
    } catch {
      if (token !== requestTokenRef.current) return;
      if (!hadCached) {
        setRadioError('Unable to reach Radio-Browser directory.');
      }
    } finally {
      if (token === requestTokenRef.current) {
        setLoadingStations(false);
        setRefreshingStations(false);
      }
    }
  }, []);

  const cancelPendingSearch = useCallback(() => {
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
  }, []);

  const recordRecentSearch = useCallback((query: string) => {
    const clean = query.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((q) => q.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      saveRecentSearches(next).catch(() => {});
      return next;
    });
  }, []);

  const runSearch = useCallback(async (query: string) => {
    cancelPendingSearch();
    const clean = query.trim();
    if (!clean) {
      void loadPresetStations(activePreset);
      return;
    }
    recordRecentSearch(clean);
    const token = ++requestTokenRef.current;
    setLoadingStations(true);
    setRadioError(null);
    try {
      const found = await searchRadioStations(clean);
      if (token !== requestTokenRef.current) return;
      setStations(found);
    } catch {
      if (token !== requestTokenRef.current) return;
      setRadioError('Search failed. Check your connection and retry.');
    } finally {
      if (token === requestTokenRef.current) {
        setLoadingStations(false);
        setRefreshingStations(false);
      }
    }
  }, [activePreset, cancelPendingSearch, loadPresetStations, recordRecentSearch]);

  const rescanMusic = useCallback(async () => {
    setScanningMusic(true);
    try {
      const granted = await checkAudioPermission();
      setHasAudioPermission(granted);
      if (granted) {
        const scanned = await scanDeviceMusic();
        setDeviceTracks(scanned);
      } else {
        setDeviceTracks([]);
      }
    } finally {
      setScanningMusic(false);
    }
  }, []);

  // Accessibility reduced-motion listener & timer cleanup
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => {
      sub.remove();
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    };
  }, []);

  // Bootstrap persisted state & initial stations
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [loadedSettings, loadedFavs, loadedRecents, loadedImported, loadedCustom, loadedPlaylists, loadedSearches, loadedDial, loadedHealth, permGranted] =
        await Promise.all([
          loadSettings(),
          loadFavorites(),
          loadRecents(),
          loadImportedTracks(),
          loadCustomStations(),
          loadPlaylists(),
          loadRecentSearches(),
          loadQuickDial(),
          loadStreamHealth(),
          checkAudioPermission(),
        ]);
      if (!mounted) return;
      setHapticsEnabled(loadedSettings.hapticsEnabled);
      setSettings(loadedSettings);
      setFavorites(loadedFavs);
      setRecents(loadedRecents);
      setImportedTracks(loadedImported);
      setCustomStations(loadedCustom);
      setPlaylists(loadedPlaylists);
      setRecentSearches(loadedSearches);
      setQuickDial(loadedDial);
      setStreamHealth(loadedHealth);
      setHasAudioPermission(permGranted);
      setActivePreset(loadedSettings.lastPreset || 'india');
      setReady(true);

      void loadPresetStations(loadedSettings.lastPreset || 'india');
      if (permGranted) {
        scanDeviceMusic()
          .then((list) => {
            if (mounted) setDeviceTracks(list);
          })
          .catch(() => {});
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadPresetStations]);

  // Hide splash screen once fonts + storage are ready
  useEffect(() => {
    if (ready && (fontsLoaded || fontError)) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready, fontsLoaded, fontError]);

  // Android hardware BackHandler navigation stack
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (menuItem) {
        setMenuItem(null);
        return true;
      }
      if (queueOpen) {
        setQueueOpen(false);
        return true;
      }
      if (nowPlayingOpen) {
        setNowPlayingOpen(false);
        return true;
      }
      if (activeTab !== 'radio') {
        setActiveTab('radio');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeTab, menuItem, nowPlayingOpen, queueOpen]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next).catch(() => {});
      return next;
    });
  }, []);

  const handleSelectPreset = useCallback(
    (presetId: string) => {
      cancelPendingSearch();
      Keyboard.dismiss();
      setSearchQuery('');
      setActivePreset(presetId);
      updateSettings({ lastPreset: presetId });
      void loadPresetStations(presetId);
    },
    [cancelPendingSearch, loadPresetStations, updateSettings]
  );

  const handleSearchChange = useCallback(
    (text: string) => {
      setSearchQuery(text);
      cancelPendingSearch();
      if (!text.trim()) {
        void loadPresetStations(activePreset);
        return;
      }
      if (text.trim().length < 2) return;
      searchTimerRef.current = setTimeout(() => {
        void runSearch(text);
      }, 420);
    },
    [activePreset, cancelPendingSearch, loadPresetStations, runSearch]
  );

  const handleSearchSubmit = useCallback(() => {
    cancelPendingSearch();
    Keyboard.dismiss();
    void runSearch(searchQuery);
  }, [cancelPendingSearch, runSearch, searchQuery]);

  const handleClearSearch = useCallback(() => {
    cancelPendingSearch();
    setSearchQuery('');
    void loadPresetStations(activePreset);
  }, [activePreset, cancelPendingSearch, loadPresetStations]);

  const handleSelectRecentSearch = useCallback(
    (q: string) => {
      cancelPendingSearch();
      Keyboard.dismiss();
      setSearchQuery(q);
      void runSearch(q);
    },
    [cancelPendingSearch, runSearch]
  );

  const handleClearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    saveRecentSearches([]).catch(() => {});
    showToast({ title: 'Recent searches cleared', icon: 'time-outline' });
  }, [showToast]);

  const handleRefreshRadio = useCallback(() => {
    cancelPendingSearch();
    if (searchQuery.trim()) void runSearch(searchQuery);
    else void loadPresetStations(activePreset, true);
  }, [activePreset, cancelPendingSearch, loadPresetStations, runSearch, searchQuery]);

  const handleToggleFavorite = useCallback((item: AudioItem) => {
    if (!item.isLiveRadio) return;
    const exists = favoritesRef.current.some((f) => f.id === item.id);
    setFavorites((prev) => {
      const next = exists ? prev.filter((f) => f.id !== item.id) : [item, ...prev].slice(0, 80);
      saveFavorites(next).catch(() => {});
      return next;
    });
    showToast({
      title: exists ? 'Removed from Saved' : 'Saved to Library',
      description: item.title,
      icon: exists ? 'heart-dislike-outline' : 'heart',
      tone: exists ? 'neutral' : 'accent',
      actionLabel: 'Undo',
      onAction: () => {
        setFavorites((curr) => {
          const restored = exists
            ? [item, ...curr.filter((f) => f.id !== item.id)].slice(0, 80)
            : curr.filter((f) => f.id !== item.id);
          saveFavorites(restored).catch(() => {});
          return restored;
        });
      },
    });
  }, [showToast]);

  const handleRequestPermission = useCallback(async () => {
    const granted = await requestAudioPermission();
    setHasAudioPermission(granted);
    if (granted) {
      void rescanMusic();
    } else {
      Alert.alert(
        'Audio Permission Needed',
        'You can still play local songs anytime by tapping "Add Files" to pick MP3, M4A, FLAC, or WAV files.'
      );
    }
  }, [rescanMusic]);

  const handlePickFiles = useCallback(async () => {
    try {
      const picked = await pickLocalAudioFiles();
      if (picked.length === 0) return;
      setImportedTracks((prev) => {
        const seen = new Set(prev.map((t) => t.id));
        const merged = [...picked.filter((t) => !seen.has(t.id)), ...prev].slice(0, 200);
        saveImportedTracks(merged).catch(() => {});
        return merged;
      });
      setActiveTab('music');
    } catch {
      Alert.alert('Import Failed', 'Could not open selected audio file.');
    }
  }, []);

  const handleRemoveImported = useCallback((id: string) => {
    setImportedTracks((prev) => {
      const next = prev.filter((t) => t.id !== id);
      saveImportedTracks(next).catch(() => {});
      return next;
    });
  }, []);

  const handlePlayAllShuffle = useCallback(
    (list: AudioItem[]) => {
      if (list.length === 0) return;
      updateSettings({ shuffleEnabled: true });
      const idx = Math.floor(Math.random() * list.length);
      audio.playItem(list[idx], list);
    },
    [audio, updateSettings]
  );

  const handleClearCache = useCallback(() => {
    clearRadioCache();
    void loadPresetStations(activePreset, true);
    showToast({
      title: 'Station cache cleared',
      description: 'Directory mirrors refreshed',
      icon: 'refresh-circle',
      tone: 'accent',
    });
  }, [activePreset, loadPresetStations, showToast]);

  const handleClearRecents = useCallback(() => {
    setRecents([]);
    clearStoredList('recents').catch(() => {});
    showToast({
      title: 'History cleared',
      icon: 'time-outline',
    });
  }, [showToast]);

  const handleClearFavorites = useCallback(() => {
    setFavorites([]);
    clearStoredList('favorites').catch(() => {});
  }, []);

  const handleAddCustomStation = useCallback((name: string, url: string, tag: string) => {
    const item: AudioItem = {
      id: `custom:${Date.now()}`,
      title: name,
      subtitle: tag ? `Custom · ${tag}` : 'Custom HTTPS Stream',
      streamUrl: url,
      isLiveRadio: true,
      tags: tag || undefined,
      source: 'radio',
    };
    setCustomStations((prev) => {
      const next = [item, ...prev.filter((s) => s.streamUrl !== url)].slice(0, 50);
      saveCustomStations(next).catch(() => {});
      return next;
    });
    setFavorites((prev) => {
      const next = [item, ...prev.filter((f) => f.streamUrl !== url)].slice(0, 80);
      saveFavorites(next).catch(() => {});
      return next;
    });
    audio.playItem(item, [item, ...stations]);
  }, [audio, stations]);

  const handleDeleteCustomStation = useCallback((id: string) => {
    setCustomStations((prev) => {
      const next = prev.filter((s) => s.id !== id);
      saveCustomStations(next).catch(() => {});
      return next;
    });
    setFavorites((prev) => {
      if (!prev.some((f) => f.id === id)) return prev;
      const next = prev.filter((f) => f.id !== id);
      saveFavorites(next).catch(() => {});
      return next;
    });
  }, []);

  const handleShareItem = useCallback((item: AudioItem) => {
    const lines = [item.title, item.subtitle];
    if (item.isLiveRadio && isSafePublicHttpsUrl(item.streamUrl)) {
      lines.push(item.streamUrl);
    }
    Share.share({
      title: item.title,
      message: lines.filter(Boolean).join('\n'),
    }).catch(() => {});
  }, []);

  const handleQuickDialTap = useCallback(
    (slotIdx: number) => {
      const slot = quickDialRef.current[slotIdx];
      if (slot) {
        const pool = quickDialRef.current.filter((x): x is AudioItem => Boolean(x));
        audio.playItem(slot, pool.length > 0 ? pool : [slot]);
        return;
      }
      const cur = audio.currentItem;
      if (cur && cur.isLiveRadio) {
        const prev = quickDialRef.current[slotIdx];
        setQuickDial((list) => {
          const next = [...list];
          next[slotIdx] = cur;
          saveQuickDial(next).catch(() => {});
          return next;
        });
        showToast({
          title: `Pinned to Preset ${slotIdx + 1}`,
          description: cur.title,
          icon: 'radio',
          tone: 'accent',
          actionLabel: 'Undo',
          onAction: () => {
            setQuickDial((list) => {
              const reverted = [...list];
              reverted[slotIdx] = prev;
              saveQuickDial(reverted).catch(() => {});
              return reverted;
            });
          },
        });
      } else {
        showToast({
          title: `Preset ${slotIdx + 1} is empty`,
          description: 'Play a live station, then tap or hold to pin',
          icon: 'information-circle',
        });
      }
    },
    [audio, showToast]
  );

  const handleQuickDialLongPress = useCallback(
    (slotIdx: number) => {
      const prev = quickDialRef.current[slotIdx];
      const cur = audio.currentItem;
      if (cur && cur.isLiveRadio) {
        setQuickDial((list) => {
          const next = [...list];
          next[slotIdx] = cur;
          saveQuickDial(next).catch(() => {});
          return next;
        });
        showToast({
          title: `Preset ${slotIdx + 1} updated`,
          description: cur.title,
          icon: 'radio',
          tone: 'accent',
          actionLabel: 'Undo',
          onAction: () => {
            setQuickDial((list) => {
              const reverted = [...list];
              reverted[slotIdx] = prev;
              saveQuickDial(reverted).catch(() => {});
              return reverted;
            });
          },
        });
      } else if (prev) {
        setQuickDial((list) => {
          const next = [...list];
          next[slotIdx] = null;
          saveQuickDial(next).catch(() => {});
          return next;
        });
        showToast({
          title: `Cleared Preset ${slotIdx + 1}`,
          description: prev.title,
          icon: 'trash-outline',
          actionLabel: 'Undo',
          onAction: () => {
            setQuickDial((list) => {
              const reverted = [...list];
              reverted[slotIdx] = prev;
              saveQuickDial(reverted).catch(() => {});
              return reverted;
            });
          },
        });
      }
    },
    [audio.currentItem, showToast]
  );

  const handleShareText = useCallback((text: string, title?: string) => {
    Share.share({
      title: title ?? 'Rudra Radio',
      message: text,
    }).catch(() => {});
  }, []);

  const handleOpenQueue = useCallback(() => setQueueOpen(true), []);
  const handleCloseQueue = useCallback(() => setQueueOpen(false), []);
  const handleOpenNowPlaying = useCallback(() => setNowPlayingOpen(true), []);
  const handleCloseNowPlaying = useCallback(() => setNowPlayingOpen(false), []);
  const handleBrowseRadio = useCallback(() => setActiveTab('radio'), []);
  const handleToggleHideShort = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, hideShortClips: !prev.hideShortClips };
      saveSettings(next).catch(() => {});
      return next;
    });
  }, []);
  const handleToggleShuffle = useCallback(() => {
    setSettings((prev) => {
      const next = { ...prev, shuffleEnabled: !prev.shuffleEnabled };
      saveSettings(next).catch(() => {});
      return next;
    });
  }, []);
  const handleCycleRepeat = useCallback(() => {
    setSettings((prev) => {
      const next: AppSettings = {
        ...prev,
        repeatMode:
          prev.repeatMode === 'off'
            ? 'all'
            : prev.repeatMode === 'all'
              ? 'one'
              : 'off',
      };
      saveSettings(next).catch(() => {});
      return next;
    });
  }, []);
  const handleSelectTheme = useCallback(
    (playerTheme: AppSettings['playerTheme']) => updateSettings({ playerTheme }),
    [updateSettings]
  );
  const handleSelectArtworkStyle = useCallback(
    (artworkStyle: AppSettings['artworkStyle']) => updateSettings({ artworkStyle }),
    [updateSettings]
  );
  const handleToggleDaylightMood = useCallback(
    (daylightMood: boolean) => updateSettings({ daylightMood }),
    [updateSettings]
  );
  const handleSetHideShort = useCallback(
    (hideShortClips: boolean) => updateSettings({ hideShortClips }),
    [updateSettings]
  );
  const handleToggleAutoReconnect = useCallback(
    (autoReconnect: boolean) => updateSettings({ autoReconnect }),
    [updateSettings]
  );
  const handleToggleHaptics = useCallback(
    (hapticsEnabled: boolean) => {
      setHapticsEnabled(hapticsEnabled);
      updateSettings({ hapticsEnabled });
    },
    [updateSettings]
  );
  const handleQueueMenu = useCallback((item: AudioItem) => {
    setMenuItem(item);
  }, []);
  const handleRescanAndSwitch = useCallback(() => {
    setActiveTab('music');
    void rescanMusic();
  }, [rescanMusic]);
  const handleSelectQueueIndex = useCallback(
    (idx: number) => {
      audio.playIndex(idx);
      setQueueOpen(false);
    },
    [audio]
  );
  const handleClearQueueAndClose = useCallback(() => {
    audio.clearQueue();
    setQueueOpen(false);
    setNowPlayingOpen(false);
  }, [audio]);
  const handleToggleCurrentFavorite = useCallback(() => {
    if (audio.currentItem) handleToggleFavorite(audio.currentItem);
  }, [audio.currentItem, handleToggleFavorite]);
  const handleShareCurrent = useCallback(() => {
    if (audio.currentItem) handleShareItem(audio.currentItem);
  }, [audio.currentItem, handleShareItem]);

  const handleSurpriseMe = useCallback(() => {
    const pool = stations.length > 0 ? stations : [...customStations, ...favorites];
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    audio.playItem(pick, pool);
    setNowPlayingOpen(true);
  }, [audio, customStations, favorites, stations]);

  const handleCreatePlaylist = useCallback((name: string) => {
    const pl: Playlist = {
      id: `pl:${Date.now()}`,
      name,
      items: [],
      createdAt: Date.now(),
    };
    setPlaylists((prev) => {
      const next = [pl, ...prev].slice(0, 30);
      savePlaylists(next).catch(() => {});
      return next;
    });
  }, []);

  const handleDeletePlaylist = useCallback((playlistId: string) => {
    setPlaylists((prev) => {
      const next = prev.filter((p) => p.id !== playlistId);
      savePlaylists(next).catch(() => {});
      return next;
    });
  }, []);

  const handleRenamePlaylist = useCallback((playlistId: string, name: string) => {
    setPlaylists((prev) => {
      const next = prev.map((p) => (p.id === playlistId ? { ...p, name } : p));
      savePlaylists(next).catch(() => {});
      return next;
    });
    showToast({ title: 'Playlist renamed', description: name, icon: 'create-outline', tone: 'accent' });
  }, [showToast]);

  const handleAddToPlaylist = useCallback((playlistId: string, item: AudioItem) => {
    const targetPl = playlistsRef.current.find((p) => p.id === playlistId);
    const alreadyIn = targetPl?.items.some((x) => x.id === item.id) ?? false;
    const playlistName = targetPl?.name ?? 'playlist';
    if (!alreadyIn) {
      setPlaylists((prev) => {
        const next = prev.map((p) => {
          if (p.id !== playlistId) return p;
          if (p.items.some((x) => x.id === item.id)) return p;
          return { ...p, items: [item, ...p.items].slice(0, 200) };
        });
        savePlaylists(next).catch(() => {});
        return next;
      });
    }
    showToast({
      title: alreadyIn ? `Already in ${playlistName}` : `Added to ${playlistName}`,
      description: item.title,
      icon: alreadyIn ? 'information-circle' : 'checkmark-circle',
      tone: alreadyIn ? 'neutral' : 'accent',
      actionLabel: alreadyIn ? undefined : 'Undo',
      onAction: alreadyIn
        ? undefined
        : () => {
            setPlaylists((curr) => {
              const reverted = curr.map((p) =>
                p.id === playlistId ? { ...p, items: p.items.filter((x) => x.id !== item.id) } : p
              );
              savePlaylists(reverted).catch(() => {});
              return reverted;
            });
          },
    });
  }, [showToast]);

  const contextMenuItems = useMemo<GlassMenuEntry[]>(() => {
    if (!menuItem) return [];
    const isFav = favoriteIds.has(menuItem.id);
    const isCustom = menuItem.id.startsWith('custom:');
    const entries: GlassMenuEntry[] = [
      {
        id: 'play-next',
        label: 'Play Next',
        icon: 'play-forward-outline',
        onPress: () => {
          if (audio.playNext(menuItem)) {
            showToast({
              title: 'Playing next',
              description: menuItem.title,
              icon: 'play-forward-circle',
              tone: 'accent',
            });
          } else {
            Alert.alert('Blocked', 'Cannot queue an unsafe audio source.');
          }
        },
      },
      {
        id: 'add-queue',
        label: 'Add to Queue',
        icon: 'list-outline',
        onPress: () => {
          if (audio.addToQueue(menuItem)) {
            showToast({
              title: 'Added to queue',
              description: menuItem.title,
              icon: 'list-circle',
              tone: 'accent',
            });
          } else {
            Alert.alert('Blocked', 'Cannot queue an unsafe audio source.');
          }
        },
      },
    ];

    if (menuItem.isLiveRadio) {
      entries.push({
        id: 'fav',
        label: isFav ? 'Remove from Library' : 'Save to Library',
        icon: isFav ? 'heart' : 'heart-outline',
        onPress: () => handleToggleFavorite(menuItem),
      });
    }

    entries.push({
      id: 'playlist',
      label: 'Add to Playlist',
      icon: 'albums-outline',
      emptySubText: 'Create a playlist in Library → Lists first.',
      subItems: playlists.map((pl) => ({
        id: pl.id,
        label: pl.name,
        subtitle: `${pl.items.length}`,
        icon: 'musical-notes-outline',
        onPress: () => handleAddToPlaylist(pl.id, menuItem),
      })),
    });

    entries.push({
      id: 'share',
      label: 'Share',
      icon: 'share-outline',
      onPress: () => handleShareItem(menuItem),
    });

    if (isCustom) {
      entries.push('separator');
      entries.push({
        id: 'delete-custom',
        label: 'Delete Custom Stream',
        icon: 'trash-outline',
        destructive: true,
        onPress: () => {
          handleDeleteCustomStation(menuItem.id);
          showToast({
            title: 'Custom stream removed',
            description: menuItem.title,
            icon: 'trash-outline',
          });
        },
      });
    }

    return entries;
  }, [
    audio,
    favoriteIds,
    handleAddToPlaylist,
    handleDeleteCustomStation,
    handleShareItem,
    handleToggleFavorite,
    menuItem,
    playlists,
    showToast,
  ]);

  const handleRemoveFromPlaylist = useCallback((playlistId: string, itemId: string) => {
    setPlaylists((prev) => {
      const next = prev.map((p) =>
        p.id === playlistId ? { ...p, items: p.items.filter((x) => x.id !== itemId) } : p
      );
      savePlaylists(next).catch(() => {});
      return next;
    });
  }, []);

  const handleExportBackup = useCallback(() => {
    const json = buildBackupJson({ favorites, customStations, playlists, settings });
    Share.share({ message: json, title: 'Rudra Radio Backup' }).catch(() => {});
  }, [customStations, favorites, playlists, settings]);

  const handleRestoreBackup = useCallback((rawJson: string) => {
    const parsed = parseBackupJson(rawJson);
    if (!parsed) {
      Alert.alert('Invalid Backup', 'Could not parse backup JSON. Please paste a valid Rudra Radio export.');
      return false;
    }
    if (parsed.favorites.length > 0) {
      setFavorites(parsed.favorites);
      saveFavorites(parsed.favorites).catch(() => {});
    }
    if (parsed.customStations.length > 0) {
      setCustomStations(parsed.customStations);
      saveCustomStations(parsed.customStations).catch(() => {});
    }
    if (parsed.playlists.length > 0) {
      setPlaylists(parsed.playlists);
      savePlaylists(parsed.playlists).catch(() => {});
    }
    if (Object.keys(parsed.settings).length > 0) {
      updateSettings(parsed.settings);
    }
    Alert.alert('Restored', `Restored ${parsed.favorites.length} saved stations and ${parsed.playlists.length} playlists.`);
    return true;
  }, [updateSettings]);

  const listBottomPadding = audio.currentItem ? 24 : 20;
  const activeTheme = getThemeConfig(settings.playerTheme);
  const progressBucket = audio.currentItem?.isLiveRadio
    ? 100
    : audio.durationSec > 0
      ? Math.min(100, Math.max(0, Math.round((audio.positionSec / audio.durationSec) * 20) * 5))
      : 0;

  // Keep Android home-screen widgets, Quick Settings tile, and hardware EQ attached
  useEffect(() => {
    const cur = audio.currentItem;
    syncNativePlaybackState({
      title: cur?.title ?? 'Rudra Radio & Music',
      subtitle: cur
        ? cur.isLiveRadio && audio.liveNowPlaying
          ? audio.liveNowPlaying
          : cur.subtitle
        : 'Tap to tune live FM or music',
      isPlaying: audio.isPlaying,
      isLiveRadio: cur?.isLiveRadio ?? true,
      accent: activeTheme.accent,
      artworkUrl: cur?.artworkUrl,
      progressPct: progressBucket,
      hasTrack: Boolean(cur),
    });
  }, [
    activeTheme.accent,
    audio.currentItem,
    audio.isPlaying,
    audio.liveNowPlaying,
    progressBucket,
  ]);

  // Handle transport commands fired from home-screen widgets or Quick Settings tile
  useEffect(() => {
    const dispatchNative = (action: 'toggle' | 'next' | 'prev') => {
      if (action === 'toggle') {
        audio.togglePlayPause();
      } else if (action === 'next') {
        audio.nextTrack();
      } else if (action === 'prev') {
        audio.prevTrack();
      }
    };
    const unsub = subscribeNativeActions(dispatchNative);
    if (ready) {
      const pending = consumePendingNativeAction();
      if (pending) dispatchNative(pending);
    }
    return unsub;
  }, [audio.nextTrack, audio.prevTrack, audio.togglePlayPause, ready]);

  return (
    <View style={styles.root}>
      <PlayerBackdrop
        themeId={settings.playerTheme}
        daylightMood={settings.daylightMood}
        reduceMotion={reduceMotion}
        animate={false}
      />
      <StatusBar style="light" />

      <View style={[styles.screenHost, { paddingTop: insets.top }]}>
        {activeTab === 'radio' ? (
          <RadioScreen
            presetsActiveId={activePreset}
            stations={stations}
            recents={recents}
            quickDial={quickDial}
            streamHealth={streamHealth}
            loading={loadingStations}
            refreshing={refreshingStations}
            errorMessage={radioError}
            searchQuery={searchQuery}
            recentSearches={recentSearches}
            currentId={audio.currentItem?.id}
            isPlaying={audio.isPlaying}
            favoriteIds={favoriteIds}
            bottomPadding={listBottomPadding}
            accent={activeTheme.accent}
            reduceMotion={reduceMotion}
            onSelectPreset={handleSelectPreset}
            onSearchChange={handleSearchChange}
            onSearchSubmit={handleSearchSubmit}
            onClearSearch={handleClearSearch}
            onSelectRecentSearch={handleSelectRecentSearch}
            onClearRecentSearches={handleClearRecentSearches}
            onRefresh={handleRefreshRadio}
            onPlayStation={audio.playItem}
            onTogglePlay={audio.togglePlayPause}
            onLongPressItem={handleQueueMenu}
            onToggleFavorite={handleToggleFavorite}
            onQuickDialTap={handleQuickDialTap}
            onQuickDialLongPress={handleQuickDialLongPress}
            onAddCustomStation={handleAddCustomStation}
            onSurpriseMe={handleSurpriseMe}
          />
        ) : null}

        {activeTab === 'music' ? (
          <MusicScreen
            tracks={combinedMusicTracks}
            importedCount={importedTracks.length}
            hasPermission={hasAudioPermission}
            scanning={scanningMusic}
            hideShortClips={settings.hideShortClips}
            currentId={audio.currentItem?.id}
            isPlaying={audio.isPlaying}
            bottomPadding={listBottomPadding}
            accent={activeTheme.accent}
            reduceMotion={reduceMotion}
            onRequestPermission={handleRequestPermission}
            onRescan={rescanMusic}
            onPickFiles={handlePickFiles}
            onToggleHideShort={handleToggleHideShort}
            onPlayTrack={audio.playItem}
            onLongPressItem={handleQueueMenu}
            onPlayAllShuffle={handlePlayAllShuffle}
            onRemoveImported={handleRemoveImported}
          />
        ) : null}

        {activeTab === 'favorites' ? (
          <FavoritesScreen
            favorites={favorites}
            recents={recents}
            customStations={customStations}
            playlists={playlists}
            quickSuggestions={quickSuggestions}
            currentId={audio.currentItem?.id}
            isPlaying={audio.isPlaying}
            bottomPadding={listBottomPadding}
            accent={activeTheme.accent}
            reduceMotion={reduceMotion}
            onPlayItem={audio.playItem}
            onLongPressItem={handleQueueMenu}
            onToggleFavorite={handleToggleFavorite}
            onDeleteCustomStation={handleDeleteCustomStation}
            onClearRecents={handleClearRecents}
            onBrowseRadio={handleBrowseRadio}
            onCreatePlaylist={handleCreatePlaylist}
            onRenamePlaylist={handleRenamePlaylist}
            onDeletePlaylist={handleDeletePlaylist}
            onRemoveFromPlaylist={handleRemoveFromPlaylist}
            onShufflePlaylist={handlePlayAllShuffle}
          />
        ) : null}

        {activeTab === 'settings' ? (
          <SettingsScreen
            settings={settings}
            sleepPreset={audio.sleepPreset}
            sleepMinutesLeft={audio.sleepMinutesLeft}
            stopAfterTrack={audio.stopAfterTrack}
            favoritesCount={favorites.length}
            recentsCount={recents.length}
            importedCount={importedTracks.length}
            bottomPadding={listBottomPadding}
            accent={activeTheme.accent}
            reduceMotion={reduceMotion}
            onSelectSleep={audio.setSleepTimer}
            onToggleStopAfterTrack={audio.setStopAfterTrack}
            onSelectTheme={handleSelectTheme}
            onSelectArtworkStyle={handleSelectArtworkStyle}
            onToggleDaylightMood={handleToggleDaylightMood}
            onToggleHideShort={handleSetHideShort}
            onToggleAutoReconnect={handleToggleAutoReconnect}
            onToggleHaptics={handleToggleHaptics}
            onClearCache={handleClearCache}
            onClearRecents={handleClearRecents}
            onClearFavorites={handleClearFavorites}
            onRescanMusic={handleRescanAndSwitch}
            onExportBackup={handleExportBackup}
            onRestoreBackup={handleRestoreBackup}
          />
        ) : null}
      </View>

      {audio.currentItem && !nowPlayingOpen && !queueOpen ? (
        <MiniPlayer
          item={audio.currentItem}
          isPlaying={audio.isPlaying}
          isBuffering={audio.isBuffering}
          positionSec={audio.positionSec}
          durationSec={audio.durationSec}
          accent={activeTheme.accent}
          liveNowPlaying={audio.liveNowPlaying}
          sleepMinutesLeft={audio.sleepMinutesLeft}
          stopAfterTrack={audio.stopAfterTrack}
          reduceMotion={reduceMotion}
          onExpand={handleOpenNowPlaying}
          onTogglePlay={audio.togglePlayPause}
          onNext={audio.nextTrack}
          onPrev={audio.prevTrack}
        />
      ) : null}

      <BottomTabBar
        activeTab={activeTab}
        onSelect={setActiveTab}
        favoritesCount={favorites.length}
        accent={activeTheme.accent}
        reduceMotion={reduceMotion}
      />

      <NowPlayingModal
        visible={nowPlayingOpen}
        item={audio.currentItem}
        isPlaying={audio.isPlaying}
        isBuffering={audio.isBuffering}
        isFavorite={audio.currentItem ? favoriteIds.has(audio.currentItem.id) : false}
        positionSec={audio.positionSec}
        durationSec={audio.durationSec}
        shuffleEnabled={settings.shuffleEnabled}
        repeatMode={settings.repeatMode}
        playerTheme={settings.playerTheme}
        artworkStyle={settings.artworkStyle}
        daylightMood={settings.daylightMood}
        sleepMinutesLeft={audio.sleepMinutesLeft}
        sleepPreset={audio.sleepPreset}
        queueLength={audio.queue.length}
        errorMessage={audio.errorMessage}
        volume={audio.volume}
        isMuted={audio.isMuted}
        playbackRate={audio.playbackRate}
        liveNowPlaying={audio.liveNowPlaying}
        icyHistory={audio.icyHistory}
        stopAfterTrack={audio.stopAfterTrack}
        playlists={playlists}
        reduceMotion={reduceMotion}
        onClose={handleCloseNowPlaying}
        onTogglePlay={audio.togglePlayPause}
        onPrev={audio.prevTrack}
        onNext={audio.nextTrack}
        onSeek={audio.seekTo}
        onToggleFavorite={handleToggleCurrentFavorite}
        onToggleShuffle={handleToggleShuffle}
        onCycleRepeat={handleCycleRepeat}
        onChangeArtworkStyle={handleSelectArtworkStyle}
        onChangeTheme={handleSelectTheme}
        onToggleDaylightMood={handleToggleDaylightMood}
        onSelectSleep={audio.setSleepTimer}
        onToggleStopAfterTrack={audio.setStopAfterTrack}
        onSetVolume={audio.setVolume}
        onToggleMute={audio.toggleMute}
        onSetPlaybackRate={audio.setPlaybackRate}
        onAddToPlaylist={handleAddToPlaylist}
        onShare={handleShareCurrent}
        onShareText={handleShareText}
        onOpenQueue={handleOpenQueue}
        onRetry={audio.retryCurrent}
      />

      <QueueDrawerModal
        visible={queueOpen}
        queue={audio.queue}
        currentId={audio.currentItem?.id}
        accent={activeTheme.accent}
        reduceMotion={reduceMotion}
        onClose={handleCloseQueue}
        onSelectIndex={handleSelectQueueIndex}
        onRemoveIndex={audio.removeFromQueue}
        onMoveIndex={audio.moveInQueue}
        onClearQueue={handleClearQueueAndClose}
      />

      <GlassMenu
        visible={Boolean(menuItem)}
        title={menuItem?.title}
        subtitle={menuItem?.subtitle}
        items={contextMenuItems}
        accent={activeTheme.accent}
        reduceMotion={reduceMotion}
        onClose={() => setMenuItem(null)}
      />

      <GlassSweep
        triggerKey={settings.playerTheme}
        color={activeTheme.accent}
        reduceMotion={reduceMotion}
      />

      <GlassToast
        toast={toast}
        accent={activeTheme.accent}
        reduceMotion={reduceMotion}
        onDismiss={dismissToast}
      />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <RudraAppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.obsidian,
  },
  screenHost: {
    flex: 1,
  },
});
