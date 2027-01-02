package com.rudra.radio.nativekit

import android.content.Context
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

class RudraNativeModule : Module() {
  private val eqEngine by lazy { RudraEqualizerEngine(WeakReference(appContext)) }

  private val ctx: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context unavailable")

  fun emitNativeAction(action: String): Boolean {
    return try {
      sendEvent("onNativeAction", mapOf("action" to action))
      true
    } catch (_: Throwable) {
      false
    }
  }

  private fun snapshotToMap(snap: EqSnapshot): Map<String, Any> = mapOf(
    "supported" to snap.supported,
    "attached" to snap.attached,
    "sessionId" to snap.sessionId,
    "enabled" to snap.enabled,
    "preset" to snap.preset,
    "bandsMb" to snap.bandsMb,
    "minMb" to snap.minMb,
    "maxMb" to snap.maxMb,
    "centerFreqsHz" to snap.centerFreqsHz,
    "bassBoost" to snap.bassBoost
  )

  override fun definition() = ModuleDefinition {
    Name("RudraNative")

    Events("onNativeAction")

    OnCreate {
      RudraActionReceiver.activeModuleRef = WeakReference(this@RudraNativeModule)
    }

    OnDestroy {
      if (RudraActionReceiver.activeModuleRef?.get() === this@RudraNativeModule) {
        RudraActionReceiver.activeModuleRef = null
      }
      eqEngine.release()
    }

    Function("consumePendingAction") {
      val act = RudraActionReceiver.pendingAction
      RudraActionReceiver.pendingAction = null
      act ?: ""
    }

    AsyncFunction("syncPlaybackState") { payload: Map<String, Any?> ->
      val context = ctx
      val title = (payload["title"] as? String).orEmpty()
      val subtitle = (payload["subtitle"] as? String).orEmpty()
      val isPlaying = (payload["isPlaying"] as? Boolean) ?: false
      val isLive = (payload["isLiveRadio"] as? Boolean) ?: true
      val accent = (payload["accent"] as? String) ?: "#FF6A4A"
      val artworkUrl = payload["artworkUrl"] as? String
      val progressPct = ((payload["progressPct"] as? Number)?.toInt() ?: 0).coerceIn(0, 100)
      val hasTrack = (payload["hasTrack"] as? Boolean) ?: title.isNotBlank()

      RudraPrefs.savePlaybackState(
        context = context,
        title = title,
        subtitle = subtitle,
        isPlaying = isPlaying,
        isLive = isLive,
        accentHex = accent,
        artworkUrl = artworkUrl,
        progressPct = progressPct,
        hasTrack = hasTrack
      )

      // Refresh widgets + Quick Settings Tile immediately, then refetch artwork off-thread
      RudraWidgetUpdater.updateAll(context)
      RudraArtworkCache.prefetchAsync(context, artworkUrl) {
        RudraWidgetUpdater.updateAll(context)
      }

      // Attach EQ / BassBoost automatically on main thread whenever playback becomes active
      if (hasTrack) {
        val appCtx = context.applicationContext
        Handler(Looper.getMainLooper()).post {
          eqEngine.ensureAttached(appCtx)
        }
      }
      true
    }

    AsyncFunction("getEqualizerState") {
      snapshotToMap(eqEngine.snapshot(ctx))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("setEqualizerEnabled") { enabled: Boolean ->
      snapshotToMap(eqEngine.setEnabled(ctx, enabled))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("setEqualizerBand") { index: Int, gainMb: Int ->
      snapshotToMap(eqEngine.setBand(ctx, index, gainMb))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("applyEqualizerPreset") { presetId: String, bandsMb: List<Double> ->
      val ints = IntArray(5) { idx -> bandsMb.getOrNull(idx)?.toInt() ?: 0 }
      snapshotToMap(eqEngine.applyPreset(ctx, presetId, ints))
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("setBassBoost") { strength: Int ->
      snapshotToMap(eqEngine.setBassBoost(ctx, strength))
    }.runOnQueue(Queues.MAIN)
  }
}
