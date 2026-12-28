import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  BackHandler,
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
  TabId,
} from './src/types/audio';
import { COLORS } from './src/theme/tokens';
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
import {
  clearStoredList,
  loadFavorites,
  loadImportedTracks,
  loadRecents,
  loadSettings,
  saveFavorites,
  saveImportedTracks,
  saveRecents,
  saveSettings,
} from './src/services/storage';
import { useAudioController } from './src/hooks/useAudioController';
import { BottomTabBar } from './src/components/BottomTabBar';
import { MiniPlayer } from './src/components/MiniPlayer';
import { NowPlayingModal } from './src/components/NowPlayingModal';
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

  const runSearch = useCallback(async (query: string) => {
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
  }, [activePreset, loadPresetStations]);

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
      const [loadedSettings, loadedFavs, loadedRecents, loadedImported, permGranted] =
        await Promise.all([
          loadSettings(),
          loadFavorites(),
          loadRecents(),
          loadImportedTracks(),
          checkAudioPermission(),
        ]);
      if (!mounted) return;
      setSettings(loadedSettings);
      setFavorites(loadedFavs);
      setRecents(loadedRecents);
      setImportedTracks(loadedImported);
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
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
      setSearchQuery('');
      setActivePreset(presetId);
      updateSettings({ lastPreset: presetId });
      void loadPresetStations(presetId);
    },
    [loadPresetStations, updateSettings]
  );

  const handleSearchChange = useCallback(
    (text: string) => {
      setSearchQuery(text);
      if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
      if (!text.trim()) {
        void loadPresetStations(activePreset);
        return;
      }
      if (text.trim().length < 2) return;
      searchTimerRef.current = setTimeout(() => {
        void runSearch(text);
      }, 420);
    },
    [activePreset, loadPresetStations, runSearch]
  );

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

  const listBottomPadding = audio.currentItem ? 24 : 20;

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      <View style={[styles.screenHost, { paddingTop: insets.top }]}>
        {activeTab === 'radio' ? (
          <RadioScreen
            presetsActiveId={activePreset}
            stations={stations}
            loading={loadingStations}
            refreshing={refreshingStations}
            errorMessage={radioError}
            searchQuery={searchQuery}
            currentId={audio.currentItem?.id}
            isPlaying={audio.isPlaying}
            favoriteIds={favoriteIds}
            bottomPadding={listBottomPadding}
            reduceMotion={reduceMotion}
            onSelectPreset={handleSelectPreset}
            onSearchChange={handleSearchChange}
            onSearchSubmit={() => void runSearch(searchQuery)}
            onClearSearch={() => {
              setSearchQuery('');
              void loadPresetStations(activePreset);
            }}
            onRefresh={() =>
              searchQuery.trim()
                ? void runSearch(searchQuery)
                : void loadPresetStations(activePreset, true)
            }
            onPlayStation={(item, list) => audio.playItem(item, list)}
            onToggleFavorite={handleToggleFavorite}
          />
        ) : null}

        {activeTab === 'music' ? (
          <MusicScreen
            tracks={combinedMusicTracks}
            importedCount={importedTracks.length}
            hasPermission={hasAudioPermission}
            scanning={scanningMusic}
            currentId={audio.currentItem?.id}
            isPlaying={audio.isPlaying}
            bottomPadding={listBottomPadding}
            reduceMotion={reduceMotion}
            onRequestPermission={() => void handleRequestPermission()}
            onRescan={() => void rescanMusic()}
            onPickFiles={() => void handlePickFiles()}
            onPlayTrack={(item, list) => audio.playItem(item, list)}
            onPlayAllShuffle={handlePlayAllShuffle}
            onRemoveImported={handleRemoveImported}
          />
        ) : null}

        {activeTab === 'favorites' ? (
          <FavoritesScreen
            favorites={favorites}
            recents={recents}
            currentId={audio.currentItem?.id}
            isPlaying={audio.isPlaying}
            bottomPadding={listBottomPadding}
            reduceMotion={reduceMotion}
            onPlayItem={(item, list) => audio.playItem(item, list)}
            onToggleFavorite={handleToggleFavorite}
            onClearRecents={handleClearRecents}
            onBrowseRadio={() => setActiveTab('radio')}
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
            onSelectSleep={audio.setSleepTimer}
            onToggleAutoReconnect={(next) => updateSettings({ autoReconnect: next })}
            onClearCache={handleClearCache}
            onClearRecents={handleClearRecents}
            onClearFavorites={handleClearFavorites}
            onRescanMusic={() => {
              setActiveTab('music');
              void rescanMusic();
            }}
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
          onExpand={() => setNowPlayingOpen(true)}
          onTogglePlay={audio.togglePlayPause}
          onNext={audio.nextTrack}
        />
      ) : null}

      <BottomTabBar
        activeTab={activeTab}
        onSelect={setActiveTab}
        favoritesCount={favorites.length}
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
        sleepMinutesLeft={audio.sleepMinutesLeft}
        sleepPreset={audio.sleepPreset}
        queueLength={audio.queue.length}
        errorMessage={audio.errorMessage}
        reduceMotion={reduceMotion}
        onClose={() => setNowPlayingOpen(false)}
        onTogglePlay={audio.togglePlayPause}
        onPrev={audio.prevTrack}
        onNext={audio.nextTrack}
        onSeek={audio.seekTo}
        onToggleFavorite={() => {
          if (audio.currentItem) handleToggleFavorite(audio.currentItem);
        }}
        onToggleShuffle={() => updateSettings({ shuffleEnabled: !settings.shuffleEnabled })}
        onCycleRepeat={() =>
          updateSettings({
            repeatMode:
              settings.repeatMode === 'off'
                ? 'all'
                : settings.repeatMode === 'all'
                  ? 'one'
                  : 'off',
          })
        }
        onSelectSleep={audio.setSleepTimer}
        onOpenQueue={() => setQueueOpen(true)}
        onRetry={audio.retryCurrent}
      />

      <QueueDrawerModal
        visible={queueOpen}
        queue={audio.queue}
        currentId={audio.currentItem?.id}
        reduceMotion={reduceMotion}
        onClose={() => setQueueOpen(false)}
        onSelectIndex={(idx) => {
          audio.playIndex(idx);
          setQueueOpen(false);
        }}
        onRemoveIndex={audio.removeFromQueue}
        onClearQueue={() => {
          audio.clearQueue();
          setQueueOpen(false);
          setNowPlayingOpen(false);
        }}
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
