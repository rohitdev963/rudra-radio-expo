/*
 * Vinyl disc artwork styling inspired by Uiverse.io by hoshikawamaki
 * https://uiverse.io/hoshikawamaki/pretty-panther-5
 * MIT License, Copyright (c) hoshikawamaki (Haruhi Yunona)
 */
package com.rudra.radio.nativekit

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.BitmapShader
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Shader
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.InetAddress
import java.net.URL
import java.security.MessageDigest
import java.util.concurrent.Executors

internal object RudraArtworkCache {
  private const val MAX_BYTES = 1_500_000
  private const val CONNECT_TIMEOUT_MS = 3500
  private const val READ_TIMEOUT_MS = 4000
  private const val DISC_SIZE_PX = 224

  private val executor = Executors.newSingleThreadExecutor()

  @Volatile
  private var lastUrl: String? = null

  @Volatile
  private var cachedDisc: Bitmap? = null

  fun getCachedDisc(context: Context, url: String?): Bitmap {
    val clean = url?.trim().orEmpty()
    if (clean.isNotEmpty() && clean == lastUrl && cachedDisc != null) {
      return cachedDisc!!
    }
    if (clean.isNotEmpty()) {
      val f = cacheFileFor(context, clean)
      if (f.exists() && f.length() in 1..MAX_BYTES) {
        val raw = BitmapFactory.decodeFile(f.absolutePath)
        if (raw != null) {
          val disc = renderVinylDisc(raw)
          raw.recycle()
          lastUrl = clean
          cachedDisc = disc
          return disc
        }
      }
    }
    return renderVinylDisc(null)
  }

  fun prefetchAsync(context: Context, url: String?, onReady: () -> Unit) {
    val clean = url?.trim().orEmpty()
    if (clean.isEmpty() || !isSafeHttpsUrl(clean)) return
    if (clean == lastUrl && cachedDisc != null) return

    val appCtx = context.applicationContext
    executor.execute {
      try {
        val f = cacheFileFor(appCtx, clean)
        if (!f.exists() || f.length() == 0L) {
          val bytes = downloadCapped(clean) ?: return@execute
          f.parentFile?.mkdirs()
          // Keep only one cached artwork file to stay ultra-lean on disk
          f.parentFile?.listFiles()?.forEach { old ->
            if (old.name != f.name) old.delete()
          }
          f.writeBytes(bytes)
        }
        val raw = BitmapFactory.decodeFile(f.absolutePath) ?: return@execute
        val disc = renderVinylDisc(raw)
        raw.recycle()
        lastUrl = clean
        cachedDisc = disc
        onReady()
      } catch (_: Throwable) {
        // Silently degrade to clean default vinyl disc
      }
    }
  }

  private fun cacheFileFor(context: Context, url: String): File {
    val digest = MessageDigest.getInstance("SHA-256").digest(url.toByteArray(Charsets.UTF_8))
    val key = digest.take(8).joinToString("") { "%02x".format(it) }
    return File(File(context.cacheDir, "widget_art"), "disc_$key.bin")
  }

  private fun isSafeHttpsUrl(raw: String): Boolean {
    return try {
      val u = URL(raw)
      if (!u.protocol.equals("https", ignoreCase = true)) return false
      if (!u.userInfo.isNullOrEmpty()) return false
      val host = u.host?.lowercase()?.trim().orEmpty()
      if (host.isEmpty() || host == "localhost" || host.endsWith(".local")) return false
      val addr = InetAddress.getByName(host)
      !(addr.isAnyLocalAddress ||
        addr.isLoopbackAddress ||
        addr.isLinkLocalAddress ||
        addr.isSiteLocalAddress ||
        addr.isMulticastAddress)
    } catch (_: Throwable) {
      false
    }
  }

  private fun downloadCapped(urlStr: String): ByteArray? {
    var conn: HttpURLConnection? = null
    return try {
      conn = (URL(urlStr).openConnection() as HttpURLConnection).apply {
        instanceFollowRedirects = false
        connectTimeout = CONNECT_TIMEOUT_MS
        readTimeout = READ_TIMEOUT_MS
        requestMethod = "GET"
      }
      if (conn.responseCode !in 200..299) return null
      conn.inputStream.use { input ->
        val out = ByteArrayOutputStream()
        val buf = ByteArray(8192)
        var total = 0
        while (true) {
          val r = input.read(buf)
          if (r <= 0) break
          total += r
          if (total > MAX_BYTES) return null
          out.write(buf, 0, r)
        }
        out.toByteArray()
      }
    } catch (_: Throwable) {
      null
    } finally {
      conn?.disconnect()
    }
  }

  /**
   * Renders a sharp circular vinyl disc with concentric groove rings,
   * center-cropped station/album artwork label, and spindle hole.
   */
  fun renderVinylDisc(artwork: Bitmap?): Bitmap {
    val size = DISC_SIZE_PX
    val cx = size / 2f
    val cy = size / 2f
    val out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    val paint = Paint(Paint.ANTI_ALIAS_FLAG)

    // Outer dark vinyl record disc
    paint.color = Color.parseColor("#11131A")
    canvas.drawCircle(cx, cy, cx - 2f, paint)

    // Subtle brushed groove rings
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 2f
    paint.color = Color.parseColor("#2A2E3A")
    canvas.drawCircle(cx, cy, cx - 4f, paint)

    paint.strokeWidth = 1.2f
    paint.color = Color.argb(38, 255, 255, 255)
    canvas.drawCircle(cx, cy, cx * 0.88f, paint)
    canvas.drawCircle(cx, cy, cx * 0.78f, paint)
    canvas.drawCircle(cx, cy, cx * 0.68f, paint)

    // Circular center artwork label (or clean coral/obsidian fallback ring)
    paint.style = Paint.Style.FILL
    val labelR = cx * 0.62f
    if (artwork != null && artwork.width > 8 && artwork.height > 8) {
      val minSide = minOf(artwork.width, artwork.height)
      val sx = (artwork.width - minSide) / 2
      val sy = (artwork.height - minSide) / 2
      val cropped = Bitmap.createBitmap(artwork, sx, sy, minSide, minSide)
      val labelDiam = (labelR * 2f).toInt().coerceAtLeast(16)
      val scaled = Bitmap.createScaledBitmap(cropped, labelDiam, labelDiam, true)
      if (cropped !== artwork) cropped.recycle()

      val shader = BitmapShader(scaled, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP)
      val labelPaint = Paint(Paint.ANTI_ALIAS_FLAG)
      labelPaint.shader = shader
      canvas.save()
      canvas.translate(cx - labelR, cy - labelR)
      canvas.drawCircle(labelR, labelR, labelR, labelPaint)
      canvas.restore()
      scaled.recycle()
    } else {
      paint.color = Color.parseColor("#1E2330")
      canvas.drawCircle(cx, cy, labelR, paint)
      paint.style = Paint.Style.STROKE
      paint.strokeWidth = 4f
      paint.color = Color.parseColor("#FF6A4A")
      canvas.drawCircle(cx, cy, labelR * 0.72f, paint)
      paint.style = Paint.Style.FILL
    }

    // Fine rim around center artwork label
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 2.5f
    paint.color = Color.argb(120, 255, 255, 255)
    canvas.drawCircle(cx, cy, labelR, paint)

    // Center spindle hole (pretty-panther-5 inspired)
    paint.style = Paint.Style.FILL
    paint.color = Color.parseColor("#0B0E16")
    canvas.drawCircle(cx, cy, cx * 0.14f, paint)
    paint.style = Paint.Style.STROKE
    paint.strokeWidth = 3f
    paint.color = Color.argb(175, 255, 255, 255)
    canvas.drawCircle(cx, cy, cx * 0.14f, paint)

    return out
  }
}
