package com.rudra.radio.nativekit

import android.content.Context
import android.content.SharedPreferences

internal object RudraPrefs {
  private const val PREF_NAME = "rudra_native_prefs"

  const val KEY_TITLE = "title"
  const val KEY_SUBTITLE = "subtitle"
  const val KEY_IS_PLAYING = "is_playing"
  const val KEY_IS_LIVE = "is_live"
  const val KEY_ACCENT = "accent"
  const val KEY_ARTWORK_URL = "artwork_url"
  const val KEY_PROGRESS_PCT = "progress_pct"
  const val KEY_HAS_TRACK = "has_track"

  const val KEY_EQ_ENABLED = "eq_enabled"
  const val KEY_EQ_PRESET = "eq_preset"
  const val KEY_EQ_BANDS = "eq_bands"
  const val KEY_BASS_BOOST = "bass_boost"

  fun prefs(context: Context): SharedPreferences =
    context.applicationContext.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE)

  fun savePlaybackState(
    context: Context,
    title: String,
    subtitle: String,
    isPlaying: Boolean,
    isLive: Boolean,
    accentHex: String,
    artworkUrl: String?,
    progressPct: Int,
    hasTrack: Boolean
  ) {
    prefs(context).edit()
      .putString(KEY_TITLE, title)
      .putString(KEY_SUBTITLE, subtitle)
      .putBoolean(KEY_IS_PLAYING, isPlaying)
      .putBoolean(KEY_IS_LIVE, isLive)
      .putString(KEY_ACCENT, accentHex)
      .putString(KEY_ARTWORK_URL, artworkUrl ?: "")
      .putInt(KEY_PROGRESS_PCT, progressPct.coerceIn(0, 100))
      .putBoolean(KEY_HAS_TRACK, hasTrack)
      .apply()
  }

  fun readBands(context: Context): IntArray {
    val raw = prefs(context).getString(KEY_EQ_BANDS, null) ?: return IntArray(5) { 0 }
    val parts = raw.split(",")
    return IntArray(5) { idx ->
      parts.getOrNull(idx)?.trim()?.toIntOrNull()?.coerceIn(-1200, 1200) ?: 0
    }
  }

  fun saveBands(context: Context, bands: IntArray) {
    val safe = (0 until 5).joinToString(",") { i ->
      (bands.getOrNull(i) ?: 0).coerceIn(-1200, 1200).toString()
    }
    prefs(context).edit().putString(KEY_EQ_BANDS, safe).apply()
  }
}
