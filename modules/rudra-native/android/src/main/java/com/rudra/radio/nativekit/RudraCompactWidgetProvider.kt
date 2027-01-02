package com.rudra.radio.nativekit

import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.Context

class RudraCompactWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    val rv = RudraWidgetUpdater.buildCompactViews(context)
    appWidgetIds.forEach { appWidgetManager.updateAppWidget(it, rv) }
  }
}
