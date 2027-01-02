package com.rudra.radio.nativekit

import android.content.Context
import android.media.audiofx.BassBoost
import android.media.audiofx.Equalizer
import android.os.Looper
import android.util.Log
import expo.modules.kotlin.AppContext
import java.lang.ref.WeakReference
import java.util.concurrent.ConcurrentHashMap

internal data class EqSnapshot(
  val supported: Boolean,
  val attached: Boolean,
  val sessionId: Int,
  val enabled: Boolean,
  val preset: String,
  val bandsMb: List<Int>,
  val minMb: Int,
  val maxMb: Int,
  val centerFreqsHz: List<Int>,
  val bassBoost: Int
)

internal class RudraEqualizerEngine(
  private val appContextRef: WeakReference<AppContext>
) {
  private var equalizer: Equalizer? = null
  private var bassBoostFx: BassBoost? = null
  private var attachedSessionId: Int = 0
  private var bandCount: Int = 5
  private var minMb: Int = -1200
  private var maxMb: Int = 1200
  private var centerFreqsHz: List<Int> = listOf(60, 230, 910, 3600, 14000)

  @Synchronized
  fun ensureAttached(context: Context): Boolean {
    val sessionId = resolveExoAudioSessionId() ?: return false
    if (sessionId <= 0) return false
    if (attachedSessionId == sessionId && equalizer != null) {
      applySavedState(context)
      return true
    }

    release()
    return try {
      val eq = Equalizer(0, sessionId)
      val range = eq.bandLevelRange
      minMb = range.getOrNull(0)?.toInt() ?: -1200
      maxMb = range.getOrNull(1)?.toInt() ?: 1200
      bandCount = eq.numberOfBands.toInt().coerceAtLeast(1)
      centerFreqsHz = (0 until minOf(5, bandCount)).map { b ->
        (eq.getCenterFreq(b.toShort()) / 1000).coerceAtLeast(20)
      }
      equalizer = eq

      bassBoostFx = try {
        BassBoost(0, sessionId)
      } catch (_: Throwable) {
        null
      }

      attachedSessionId = sessionId
      applySavedState(context)
      Log.i("RudraEQ", "Attached Equalizer+BassBoost session=$sessionId bands=$bandCount range=[$minMb,$maxMb]")
      true
    } catch (t: Throwable) {
      Log.w("RudraEQ", "Attach failed for session=$sessionId: ${t.javaClass.simpleName}: ${t.message}")
      release()
      false
    }
  }

  @Synchronized
  fun applySavedState(context: Context) {
    val sp = RudraPrefs.prefs(context)
    val enabled = sp.getBoolean(RudraPrefs.KEY_EQ_ENABLED, false)
    val bands = RudraPrefs.readBands(context)
    val bass = sp.getInt(RudraPrefs.KEY_BASS_BOOST, 0).coerceIn(0, 1000)

    try {
      equalizer?.let { eq ->
        eq.enabled = enabled
        val count = minOf(bandCount, bands.size)
        for (i in 0 until count) {
          val clamped = bands[i].coerceIn(minMb, maxMb).toShort()
          eq.setBandLevel(i.toShort(), clamped)
        }
      }
    } catch (_: Throwable) {
      // Device audio HAL may transiently reject updates while rebuffering
    }

    try {
      bassBoostFx?.let { bb ->
        if (bb.strengthSupported) {
          bb.enabled = enabled && bass > 0
          bb.setStrength(bass.toShort())
        }
      }
    } catch (_: Throwable) {
      // Ignore unsupported OEM bass boost HAL errors
    }
  }

  @Synchronized
  fun snapshot(context: Context): EqSnapshot {
    val attached = ensureAttached(context)
    val sp = RudraPrefs.prefs(context)
    val bands = RudraPrefs.readBands(context).toList()
    return EqSnapshot(
      supported = true,
      attached = attached,
      sessionId = attachedSessionId,
      enabled = sp.getBoolean(RudraPrefs.KEY_EQ_ENABLED, false),
      preset = sp.getString(RudraPrefs.KEY_EQ_PRESET, "flat") ?: "flat",
      bandsMb = bands,
      minMb = minMb,
      maxMb = maxMb,
      centerFreqsHz = centerFreqsHz,
      bassBoost = sp.getInt(RudraPrefs.KEY_BASS_BOOST, 0).coerceIn(0, 1000)
    )
  }

  @Synchronized
  fun setEnabled(context: Context, enabled: Boolean): EqSnapshot {
    RudraPrefs.prefs(context).edit().putBoolean(RudraPrefs.KEY_EQ_ENABLED, enabled).apply()
    ensureAttached(context)
    applySavedState(context)
    return snapshot(context)
  }

  @Synchronized
  fun setBand(context: Context, index: Int, gainMb: Int): EqSnapshot {
    if (index in 0..4) {
      val bands = RudraPrefs.readBands(context)
      bands[index] = gainMb.coerceIn(minMb, maxMb)
      RudraPrefs.saveBands(context, bands)
      RudraPrefs.prefs(context).edit().putString(RudraPrefs.KEY_EQ_PRESET, "custom").apply()
    }
    ensureAttached(context)
    applySavedState(context)
    return snapshot(context)
  }

  @Synchronized
  fun applyPreset(context: Context, presetId: String, bandsMb: IntArray): EqSnapshot {
    RudraPrefs.saveBands(context, bandsMb)
    RudraPrefs.prefs(context).edit()
      .putString(RudraPrefs.KEY_EQ_PRESET, presetId)
      .putBoolean(RudraPrefs.KEY_EQ_ENABLED, true)
      .apply()
    ensureAttached(context)
    applySavedState(context)
    return snapshot(context)
  }

  @Synchronized
  fun setBassBoost(context: Context, strength: Int): EqSnapshot {
    RudraPrefs.prefs(context).edit()
      .putInt(RudraPrefs.KEY_BASS_BOOST, strength.coerceIn(0, 1000))
      .apply()
    ensureAttached(context)
    applySavedState(context)
    return snapshot(context)
  }

  @Synchronized
  fun release() {
    try {
      equalizer?.release()
    } catch (_: Throwable) {}
    try {
      bassBoostFx?.release()
    } catch (_: Throwable) {}
    equalizer = null
    bassBoostFx = null
    attachedSessionId = 0
  }

  /**
   * Reads the live ExoPlayer audioSessionId from expo-audio's registered ExpoAudio
   * module via safe reflection so node_modules/expo-audio stays 100% unmodified.
   */
  private fun resolveExoAudioSessionId(): Int? {
    if (Looper.myLooper() != Looper.getMainLooper()) {
      Log.w("RudraEQ", "resolveExoAudioSessionId skipped off main thread")
      return null
    }
    return try {
      val appCtx = appContextRef.get() ?: return null
      val audioModule = appCtx.registry.getModule("ExpoAudio") ?: run {
        Log.w("RudraEQ", "ExpoAudio module not found in registry")
        return null
      }
      val playersField = audioModule.javaClass.getDeclaredField("players")
      playersField.isAccessible = true
      val playersMap = playersField.get(audioModule) as? ConcurrentHashMap<*, *> ?: return null
      if (playersMap.isEmpty()) return null

      var fallbackSession: Int? = null
      for (playerObj in playersMap.values) {
        if (playerObj == null) continue
        val refMethod = runCatching { playerObj.javaClass.getMethod("getRef") }.getOrNull()
        val exo = refMethod?.invoke(playerObj) ?: run {
          var cls: Class<*>? = playerObj.javaClass
          var found: Any? = null
          while (cls != null && found == null) {
            try {
              val f = cls.getDeclaredField("ref")
              f.isAccessible = true
              found = f.get(playerObj)
            } catch (_: NoSuchFieldException) {
              cls = cls.superclass
            }
          }
          found
        } ?: continue

        val sessionMethod = exo.javaClass.getMethod("getAudioSessionId")
        val sid = (sessionMethod.invoke(exo) as? Int) ?: 0
        if (sid > 0) {
          val playing = runCatching {
            exo.javaClass.getMethod("isPlaying").invoke(exo) as? Boolean ?: false
          }.getOrDefault(false)
          if (playing) return sid
          if (fallbackSession == null) fallbackSession = sid
        }
      }
      fallbackSession
    } catch (t: Throwable) {
      Log.w("RudraEQ", "Session resolve failed: ${t.javaClass.simpleName}: ${t.message}")
      null
    }
  }
}
