package com.rudra.radio.nativekit

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import java.lang.ref.WeakReference

class RudraActionReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val action = when (intent?.action) {
      ACTION_TOGGLE -> "toggle"
      ACTION_NEXT -> "next"
      ACTION_PREV -> "prev"
      else -> return
    }
    dispatch(context, action, fromTile = false)
  }

  companion object {
    const val ACTION_TOGGLE = "com.rudra.radio.expo.action.WIDGET_TOGGLE"
    const val ACTION_NEXT = "com.rudra.radio.expo.action.WIDGET_NEXT"
    const val ACTION_PREV = "com.rudra.radio.expo.action.WIDGET_PREV"
    const val EXTRA_PENDING_ACTION = "rudra_pending_action"

    @Volatile
    var activeModuleRef: WeakReference<RudraNativeModule>? = null

    @Volatile
    var pendingAction: String? = null

    fun dispatch(context: Context, action: String, fromTile: Boolean) {
      val mod = activeModuleRef?.get()
      if (mod != null && mod.emitNativeAction(action)) {
        return
      }

      // If JS bridge isn't active yet, queue the action and try AudioControlsService for toggle
      if (action == "toggle") {
        val svcWorked = try {
          val svcIntent = Intent().apply {
            setClassName(context.packageName, "expo.modules.audio.service.AudioControlsService")
            this.action = "expo.modules.audio.action.TOGGLE"
          }
          context.startService(svcIntent)
          true
        } catch (_: Throwable) {
          false
        }
        if (svcWorked) {
          // Optimistically flip cached widget/tile play indicator until service/JS syncs
          val sp = RudraPrefs.prefs(context)
          val nextPlaying = !sp.getBoolean(RudraPrefs.KEY_IS_PLAYING, false)
          sp.edit().putBoolean(RudraPrefs.KEY_IS_PLAYING, nextPlaying).apply()
          RudraWidgetUpdater.updateAll(context)
          return
        }
      }

      // Cold fallback: open MainActivity and let JS consume pendingAction once mounted
      pendingAction = action
      if (!fromTile) {
        try {
          val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
            ?.apply {
              addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
              putExtra(EXTRA_PENDING_ACTION, action)
            }
          if (launch != null) context.startActivity(launch)
        } catch (_: Throwable) {}
      }
    }
  }
}
