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
  searchRadioStations,
} from './src/services/radioBrowser';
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
  loadRecents,
  loadSettings,
  parseBackupJson,
  saveCustomStations,
  saveFavorites,
  saveImportedTracks,
  savePlaylists,
  saveRecents,
  saveSettings,
} from './src/services/storage';
import { useAudioController } from './src/hooks/useAudioController';
import { BottomTabBar } from './src/components/BottomTabBar';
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

  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestTokenRef = useRef(0);

  const recordRecent = useCallback((item: AudioItem) => {
    setRecents((prev) => {
      const next = [item, ...prev.filter((r) => r.id !== item.id)].slice(0, 25);
      saveRecents(next).catch(() => {});
      return next;
    });
  }, []);

  const audio = useAudioController({
    autoReconnect: settings.autoReconnect,
    shuffleEnabled: settings.shuffleEnabled,
    repeatMode: settings.repeatMode,
    onItemStarted: recordRecent,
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
    if (isRefresh) setRefreshingStations(true);
    else setLoadingStations(true);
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
      setRadioError('Unable to reach Radio-Browser directory.');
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

  const runSearch = useCallback(async (query: string) => {
    cancelPendingSearch();
    const clean = query.trim();
    if (!clean) {
      void loadPresetStations(activePreset);
      return;
    }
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
  }, [activePreset, cancelPendingSearch, loadPresetStations]);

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
      const [loadedSettings, loadedFavs, loadedRecents, loadedImported, loadedCustom, loadedPlaylists, permGranted] =
        await Promise.all([
          loadSettings(),
          loadFavorites(),
          loadRecents(),
          loadImportedTracks(),
          loadCustomStations(),
          loadPlaylists(),
          checkAudioPermission(),
        ]);
      if (!mounted) return;
      setSettings(loadedSettings);
      setFavorites(loadedFavs);
      setRecents(loadedRecents);
      setImportedTracks(loadedImported);
      setCustomStations(loadedCustom);
      setPlaylists(loadedPlaylists);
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
  }, [activeTab, nowPlayingOpen, queueOpen]);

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

  const handleRefreshRadio = useCallback(() => {
    cancelPendingSearch();
    if (searchQuery.trim()) void runSearch(searchQuery);
    else void loadPresetStations(activePreset, true);
  }, [activePreset, cancelPendingSearch, loadPresetStations, runSearch, searchQuery]);

  const handleToggleFavorite = useCallback((item: AudioItem) => {
    if (!item.isLiveRadio) return;
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === item.id);
      const next = exists ? prev.filter((f) => f.id !== item.id) : [item, ...prev].slice(0, 80);
      saveFavorites(next).catch(() => {});
      return next;
    });
  }, []);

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
    Alert.alert('Cache Cleared', 'Radio directory mirrors and query cache refreshed.');
  }, [activePreset, loadPresetStations]);

  const handleClearRecents = useCallback(() => {
    setRecents([]);
    clearStoredList('recents').catch(() => {});
  }, []);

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

  const handleAddToPlaylist = useCallback((playlistId: string, item: AudioItem) => {
    setPlaylists((prev) => {
      const next = prev.map((p) => {
        if (p.id !== playlistId) return p;
        if (p.items.some((x) => x.id === item.id)) return p;
        return { ...p, items: [item, ...p.items].slice(0, 200) };
      });
      savePlaylists(next).catch(() => {});
      return next;
    });
    Alert.alert('Added', `"${item.title}" added to playlist.`);
  }, []);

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
            loading={loadingStations}
            refreshing={refreshingStations}
            errorMessage={radioError}
            searchQuery={searchQuery}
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
            onRefresh={handleRefreshRadio}
            onPlayStation={audio.playItem}
            onToggleFavorite={handleToggleFavorite}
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
            onToggleFavorite={handleToggleFavorite}
            onDeleteCustomStation={handleDeleteCustomStation}
            onClearRecents={handleClearRecents}
            onBrowseRadio={handleBrowseRadio}
            onCreatePlaylist={handleCreatePlaylist}
            onDeletePlaylist={handleDeletePlaylist}
            onRemoveFromPlaylist={handleRemoveFromPlaylist}
          />
        ) : null}

        {activeTab === 'settings' ? (
          <SettingsScreen
            settings={settings}
            sleepPreset={audio.sleepPreset}
            sleepMinutesLeft={audio.sleepMinutesLeft}
            favoritesCount={favorites.length}
            recentsCount={recents.length}
            importedCount={importedTracks.length}
            bottomPadding={listBottomPadding}
            accent={activeTheme.accent}
            reduceMotion={reduceMotion}
            onSelectSleep={audio.setSleepTimer}
            onSelectTheme={handleSelectTheme}
            onSelectArtworkStyle={handleSelectArtworkStyle}
            onToggleDaylightMood={handleToggleDaylightMood}
            onToggleHideShort={handleSetHideShort}
            onToggleAutoReconnect={handleToggleAutoReconnect}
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
        onSelectSleep={audio.setSleepTimer}
        onSetVolume={audio.setVolume}
        onToggleMute={audio.toggleMute}
        onSetPlaybackRate={audio.setPlaybackRate}
        onAddToPlaylist={handleAddToPlaylist}
        onShare={handleShareCurrent}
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
        onClearQueue={handleClearQueueAndClose}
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
