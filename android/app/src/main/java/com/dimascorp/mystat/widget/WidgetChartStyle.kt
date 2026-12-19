package com.dimascorp.mystat.widget

import android.content.Context
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.Typeface
import android.hardware.display.DisplayManager
import android.view.Display
import com.dimascorp.mystat.R
import java.util.Locale
import kotlin.math.sqrt

private const val MAX_WIDGET_BITMAP_PIXELS = 240_000L

internal fun widgetBitmapScale(context: Context, width: Int, height: Int): Double {
  // Widget updates share a system bitmap budget based on the primary display.
  val mode = context.getSystemService(DisplayManager::class.java)?.getDisplay(Display.DEFAULT_DISPLAY)?.mode
  val displayPixels = mode?.let { it.physicalWidth.toLong() * it.physicalHeight } ?: MAX_WIDGET_BITMAP_PIXELS
  val maxPixels = minOf(displayPixels, MAX_WIDGET_BITMAP_PIXELS)
  return sqrt(maxPixels.toDouble() / (width.toLong() * height)).coerceAtMost(1.0)
}

internal enum class WidgetCoreStyle(
  val id: String,
  val originalColor: Int,
  val color: Int,
  val glyph: Int,
) {
  Social("core-social", 0xFF22C55E.toInt(), 0xFF20DBEE.toInt(), R.drawable.widget_glyph_social),
  Intelligence("core-intelligence", 0xFF3B82F6.toInt(), 0xFFAA84FF.toInt(), R.drawable.widget_glyph_intelligence),
  Spiritual("core-spiritual", 0xFF8B5CF6.toInt(), 0xFFFFCB74.toInt(), R.drawable.widget_glyph_spiritual),
  Health("core-health", 0xFFF97316.toInt(), 0xFF67F3C2.toInt(), R.drawable.widget_glyph_health),
  SelfControl("core-selfcontrol", 0xFFEC4899.toInt(), 0xFFFF8F9E.toInt(), R.drawable.widget_glyph_self),
}

internal fun WidgetCore.visualStyle(): WidgetCoreStyle? =
  WidgetCoreStyle.entries.firstOrNull { style ->
    style.id == id || (id.isEmpty() && style.id == "core-" + name.lowercase(Locale.ROOT).replace("-", ""))
  }

internal fun WidgetCore.chartColor(): Int =
  visualStyle()?.takeIf { it.originalColor == color }?.color ?: color

internal fun WidgetPayload?.chartCores(): List<WidgetCore> =
  this?.cores.orEmpty().sortedBy { it.visualStyle()?.ordinal ?: Int.MAX_VALUE }

internal fun chartText(
  context: Context,
  color: Int,
  size: Float,
  alignment: Paint.Align = Paint.Align.LEFT,
): Paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
  this.color = context.getColor(color)
  textSize = size
  textAlign = alignment
  typeface = Typeface.create("sans-serif", Typeface.BOLD)
}

internal fun Canvas.drawTextAtCenter(value: String, x: Float, y: Float, paint: Paint) {
  drawText(value, x, y - (paint.ascent() + paint.descent()) / 2f, paint)
}

internal fun Paint.fitText(value: String, size: Float, width: Float) {
  textSize = size
  val measured = measureText(value)
  if (measured > width) textSize = size * width / measured
}

internal fun colorAlpha(color: Int, alpha: Int): Int =
  Color.argb(alpha, Color.red(color), Color.green(color), Color.blue(color))
