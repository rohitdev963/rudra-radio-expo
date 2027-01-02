/*
 * 4x2 Vinyl Card Home-Screen Widget adapted from Uiverse.io by hoshikawamaki
 * https://uiverse.io/hoshikawamaki/pretty-panther-5
 * MIT License, Copyright (c) hoshikawamaki (Haruhi Yunona)
 */
package com.rudra.radio.nativekit

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context

class RudraVinylWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    val rv = RudraWidgetUpdater.buildVinylViews(context)
    appWidgetIds.forEach { appWidgetManager.updateAppWidget(it, rv) }
    val artworkUrl = RudraPrefs.prefs(context).getString(RudraPrefs.KEY_ARTWORK_URL, null)
    RudraArtworkCache.prefetchAsync(context, artworkUrl) {
      RudraWidgetUpdater.updateAll(context)
    }
  }
}
