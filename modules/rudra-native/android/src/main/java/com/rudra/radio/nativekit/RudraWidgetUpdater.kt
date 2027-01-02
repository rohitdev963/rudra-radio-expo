/*
 * Vinyl Card Home-Screen Widget adapted visually from Uiverse.io by hoshikawamaki
 * https://uiverse.io/hoshikawamaki/pretty-panther-5
 * MIT License, Copyright (c) hoshikawamaki (Haruhi Yunona)
 */
package com.rudra.radio.nativekit

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.os.Build
import android.service.quicksettings.TileService
import android.widget.RemoteViews

internal object RudraWidgetUpdater {
  private fun pendingAction(context: Context, action: String, reqCode: Int): PendingIntent {
    val intent = Intent(context, RudraActionReceiver::class.java).apply {
      this.action = action
    }
    return PendingIntent.getBroadcast(
      context,
      reqCode,
      intent,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun pendingLaunch(context: Context): PendingIntent {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)
      ?: Intent()
    launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
    return PendingIntent.getActivity(
      context,
      900,
      launch,
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
    )
  }

  private fun parseAccent(hex: String?, fallback: String = "#FF6A4A"): Int {
    return try {
      Color.parseColor(if (hex.isNullOrBlank()) fallback else hex)
    } catch (_: Throwable) {
      Color.parseColor(fallback)
    }
  }

  fun updateAll(context: Context) {
    val appCtx = context.applicationContext
    val mgr = AppWidgetManager.getInstance(appCtx)

    val vinylIds = mgr.getAppWidgetIds(ComponentName(appCtx, RudraVinylWidgetProvider::class.java))
    if (vinylIds.isNotEmpty()) {
      val rv = buildVinylViews(appCtx)
      vinylIds.forEach { mgr.updateAppWidget(it, rv) }
    }

    val compactIds = mgr.getAppWidgetIds(ComponentName(appCtx, RudraCompactWidgetProvider::class.java))
    if (compactIds.isNotEmpty()) {
      val rv = buildCompactViews(appCtx)
      compactIds.forEach { mgr.updateAppWidget(it, rv) }
    }

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      try {
        TileService.requestListeningState(
          appCtx,
          ComponentName(appCtx, RudraTileService::class.java)
        )
      } catch (_: Throwable) {}
    }
  }

  fun buildVinylViews(context: Context): RemoteViews {
    val sp = RudraPrefs.prefs(context)
    val title = sp.getString(RudraPrefs.KEY_TITLE, null)?.takeIf { it.isNotBlank() }
      ?: "Rudra Radio & Music"
    val subtitle = sp.getString(RudraPrefs.KEY_SUBTITLE, null)?.takeIf { it.isNotBlank() }
      ?: "Tap to tune live FM or music"
    val isPlaying = sp.getBoolean(RudraPrefs.KEY_IS_PLAYING, false)
    val isLive = sp.getBoolean(RudraPrefs.KEY_IS_LIVE, true)
    val accentHex = sp.getString(RudraPrefs.KEY_ACCENT, "#FF6A4A")
    val artworkUrl = sp.getString(RudraPrefs.KEY_ARTWORK_URL, null)
    val progress = if (isLive) 100 else sp.getInt(RudraPrefs.KEY_PROGRESS_PCT, 0).coerceIn(0, 100)
    val accentColor = parseAccent(if (isLive) "#FF6A4A" else accentHex)

    val rv = RemoteViews(context.packageName, R.layout.rudra_widget_vinyl)
    rv.setTextViewText(R.id.rudra_wv_title, title)
    rv.setTextViewText(R.id.rudra_wv_subtitle, if (isLive && isPlaying) "LIVE · $subtitle" else subtitle)
    rv.setImageViewBitmap(R.id.rudra_wv_disc, RudraArtworkCache.getCachedDisc(context, artworkUrl))
    rv.setProgressBar(R.id.rudra_wv_progress, 100, progress, false)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      rv.setColorStateList(R.id.rudra_wv_progress, "setProgressTintList", ColorStateList.valueOf(accentColor))
    }
    rv.setImageViewResource(
      R.id.rudra_wv_play,
      if (isPlaying) R.drawable.rudra_ic_pause else R.drawable.rudra_ic_play
    )
    rv.setOnClickPendingIntent(R.id.rudra_wv_root, pendingLaunch(context))
    rv.setOnClickPendingIntent(R.id.rudra_wv_prev, pendingAction(context, RudraActionReceiver.ACTION_PREV, 901))
    rv.setOnClickPendingIntent(R.id.rudra_wv_play, pendingAction(context, RudraActionReceiver.ACTION_TOGGLE, 902))
    rv.setOnClickPendingIntent(R.id.rudra_wv_next, pendingAction(context, RudraActionReceiver.ACTION_NEXT, 903))
    return rv
  }

  fun buildCompactViews(context: Context): RemoteViews {
    val sp = RudraPrefs.prefs(context)
    val title = sp.getString(RudraPrefs.KEY_TITLE, null)?.takeIf { it.isNotBlank() }
      ?: "Rudra Radio & Music"
    val subtitle = sp.getString(RudraPrefs.KEY_SUBTITLE, null)?.takeIf { it.isNotBlank() }
      ?: "Tap to open"
    val isPlaying = sp.getBoolean(RudraPrefs.KEY_IS_PLAYING, false)
    val isLive = sp.getBoolean(RudraPrefs.KEY_IS_LIVE, true)
    val artworkUrl = sp.getString(RudraPrefs.KEY_ARTWORK_URL, null)
    val progress = if (isLive) 100 else sp.getInt(RudraPrefs.KEY_PROGRESS_PCT, 0).coerceIn(0, 100)

    val rv = RemoteViews(context.packageName, R.layout.rudra_widget_compact)
    rv.setTextViewText(R.id.rudra_wc_title, title)
    rv.setTextViewText(R.id.rudra_wc_subtitle, if (isLive && isPlaying) "LIVE · $subtitle" else subtitle)
    rv.setImageViewBitmap(R.id.rudra_wc_disc, RudraArtworkCache.getCachedDisc(context, artworkUrl))
    rv.setProgressBar(R.id.rudra_wc_progress, 100, progress, false)
    rv.setImageViewResource(
      R.id.rudra_wc_play,
      if (isPlaying) R.drawable.rudra_ic_pause else R.drawable.rudra_ic_play
    )
    rv.setOnClickPendingIntent(R.id.rudra_wc_root, pendingLaunch(context))
    rv.setOnClickPendingIntent(R.id.rudra_wc_play, pendingAction(context, RudraActionReceiver.ACTION_TOGGLE, 912))
    rv.setOnClickPendingIntent(R.id.rudra_wc_next, pendingAction(context, RudraActionReceiver.ACTION_NEXT, 913))
    return rv
  }
}
