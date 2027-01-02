package com.rudra.radio.nativekit

import android.content.Intent
import android.graphics.drawable.Icon
import android.os.Build
import android.service.quicksettings.Tile
import android.service.quicksettings.TileService

class RudraTileService : TileService() {
  override fun onStartListening() {
    super.onStartListening()
    refreshTile()
  }

  override fun onClick() {
    super.onClick()
    val sp = RudraPrefs.prefs(this)
    val hasTrack = sp.getBoolean(RudraPrefs.KEY_HAS_TRACK, false)
    val modActive = RudraActionReceiver.activeModuleRef?.get() != null

    if (!hasTrack && !modActive) {
      // Cold launch into the app so user can start playing immediately
      val launch = packageManager.getLaunchIntentForPackage(packageName)?.apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        putExtra(RudraActionReceiver.EXTRA_PENDING_ACTION, "toggle")
      }
      if (launch != null) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
          startActivityAndCollapse(
            android.app.PendingIntent.getActivity(
              this,
              950,
              launch,
              android.app.PendingIntent.FLAG_UPDATE_CURRENT or android.app.PendingIntent.FLAG_IMMUTABLE
            )
          )
        } else {
          @Suppress("DEPRECATION")
          startActivityAndCollapse(launch)
        }
      }
      return
    }

    RudraActionReceiver.dispatch(this, "toggle", fromTile = true)
    // Optimistically reflect state immediately; JS sync corrects if needed
    val nextPlaying = !sp.getBoolean(RudraPrefs.KEY_IS_PLAYING, false)
    sp.edit().putBoolean(RudraPrefs.KEY_IS_PLAYING, nextPlaying).apply()
    refreshTile()
  }

  private fun refreshTile() {
    val tile = qsTile ?: return
    val sp = RudraPrefs.prefs(this)
    val isPlaying = sp.getBoolean(RudraPrefs.KEY_IS_PLAYING, false)
    val title = sp.getString(RudraPrefs.KEY_TITLE, null)?.takeIf { it.isNotBlank() }
      ?: "Rudra Radio"

    tile.state = if (isPlaying) Tile.STATE_ACTIVE else Tile.STATE_INACTIVE
    tile.label = "Rudra Radio"
    tile.icon = Icon.createWithResource(this, R.drawable.rudra_qs_radio)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      tile.subtitle = if (isPlaying) title else "Paused"
    }
    tile.updateTile()
  }
}
