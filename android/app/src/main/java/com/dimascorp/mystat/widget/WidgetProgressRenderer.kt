package com.dimascorp.mystat.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Shader
import android.icu.text.CompactDecimalFormat
import com.dimascorp.mystat.R
import java.text.NumberFormat
import java.util.Locale
import kotlin.math.min
import kotlin.math.roundToInt

object WidgetProgressRenderer {
  private const val WIDTH = 300f

  fun createBitmap(
    context: Context,
    payload: WidgetPayload?,
    widthPx: Int,
    heightPx: Int,
    target: Boolean,
  ): Bitmap {
    val scale = min(1f, 840f / maxOf(widthPx, heightPx))
    val width = (widthPx * scale).roundToInt().coerceAtLeast(1)
    val height = (heightPx * scale).roundToInt().coerceAtLeast(1)
    val logicalHeight = (WIDTH * height / width).coerceAtLeast(230f)
    val bitmap = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap).apply { scale(width / WIDTH, height / logicalHeight) }

    val title = chartText(context, R.color.widget_text_inverse, 19f)
    val titleRes = if (target) R.string.widget_core_target_title else R.string.widget_core_totals_title
    drawGlyph(context, canvas, if (target) R.drawable.widget_glyph_target else R.drawable.widget_glyph_totals, 19, 17, 25)
    canvas.drawTextAtCenter(context.getString(titleRes), 52f, 29f, title)

    val cores = payload.chartCores()
    if (cores.isEmpty()) {
      val empty = chartText(context, R.color.widget_chart_muted, 14f, Paint.Align.CENTER)
      canvas.drawTextAtCenter(context.getString(R.string.widget_chart_sync_title), WIDTH / 2, logicalHeight / 2 - 8f, empty)
      canvas.drawTextAtCenter(context.getString(R.string.widget_chart_sync_caption), WIDTH / 2, logicalHeight / 2 + 10f, empty)
      return bitmap
    }

    if (!target) {
      val totalLabel = chartText(context, R.color.widget_chart_label, 13f)
      val total = chartText(context, R.color.widget_text_inverse, 30f)
      val value = payload?.totalScoreLabel ?: "0"
      total.fitText(value, 30f, WIDTH - 92)
      canvas.drawTextAtCenter(context.getString(R.string.widget_total_short), 20f, 64f, totalLabel)
      canvas.drawTextAtCenter(value, 65f, 64f, total)
    }

    val divider = if (target) payload?.averageScoreTarget else cores.maxOfOrNull { it.totalScore }
    val denominator = divider?.takeIf { it.isFinite() && it > 0.0 } ?: 1.0
    val formatter = if (payload?.compactNumbers == true) {
      CompactDecimalFormat.getInstance(Locale.getDefault(), CompactDecimalFormat.CompactStyle.SHORT)
    } else null
    val exact = NumberFormat.getNumberInstance().apply { maximumFractionDigits = 1 }
    val label = chartText(context, R.color.widget_chart_label, 13f)
    val amount = chartText(context, R.color.widget_text_inverse, 14f, Paint.Align.RIGHT)
    val track = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = context.getColor(R.color.widget_chart_track) }
    val fill = Paint(Paint.ANTI_ALIAS_FLAG)
    val contentTop = if (target) 48f else 84f
    val availableHeight = logicalHeight - contentTop - 14f
    val rowHeight = min(56f, availableHeight / cores.size)
    val rowsTop = contentTop + (availableHeight - rowHeight * cores.size) * 0.25f

    cores.forEachIndexed { index, core ->
      val centerY = rowsTop + (index + 0.5f) * rowHeight
      val fraction = (core.totalScore / denominator).coerceIn(0.0, 1.0)
      val value = if (target) context.getString(R.string.widget_percent_label, (fraction * 100).toInt())
                  else formatter?.format(core.totalScore) ?: exact.format(core.totalScore)
      val color = core.chartColor()
      val glyph = core.visualStyle()?.glyph
      if (glyph != null) {
        drawGlyph(context, canvas, glyph, 20, (centerY - 9f).roundToInt(), 18)
      } else {
        fill.shader = null
        fill.color = color
        canvas.drawCircle(29f, centerY, 4f, fill)
      }
      label.fitText(core.label, 13f, 39f)
      canvas.drawTextAtCenter(core.label, 45f, centerY, label)
      amount.fitText(value, 14f, 52f)
      canvas.drawTextAtCenter(value, WIDTH - 18, centerY, amount)
      val left = 90f
      val right = WIDTH - 78
      val barHalfHeight = min(5.5f, rowHeight * 0.23f)
      canvas.drawRoundRect(left, centerY - barHalfHeight, right, centerY + barHalfHeight, barHalfHeight, barHalfHeight, track)
      val filledRight = left + ((right - left) * fraction).toFloat()
      if (filledRight > left) {
        fill.shader = LinearGradient(left, centerY - barHalfHeight, filledRight, centerY + barHalfHeight,
          colorAlpha(color, 160), color, Shader.TileMode.CLAMP)
        canvas.drawRoundRect(left, centerY - barHalfHeight, filledRight, centerY + barHalfHeight,
          barHalfHeight, barHalfHeight, fill)
      }
    }
    return bitmap
  }

  private fun drawGlyph(context: Context, canvas: Canvas, resource: Int, x: Int, y: Int, size: Int) {
    context.getDrawable(resource)?.apply {
      setBounds(x, y, x + size, y + size)
      draw(canvas)
    }
  }
}
