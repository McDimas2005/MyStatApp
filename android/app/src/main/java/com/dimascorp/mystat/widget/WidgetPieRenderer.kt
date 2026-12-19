package com.dimascorp.mystat.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.graphics.SweepGradient
import com.dimascorp.mystat.R

object WidgetPieRenderer {
  fun progress(payload: WidgetPayload?): Double {
    val target = payload?.averageScoreTarget?.takeIf { it.isFinite() && it > 0.0 } ?: return 0.0
    val score = payload.averageScore.takeIf { it.isFinite() } ?: return 0.0
    return (score / target).coerceIn(0.0, 1.0)
  }

  fun createBitmap(context: Context, payload: WidgetPayload?, sizePx: Int): Bitmap {
    val requestedSize = sizePx.coerceIn(200, 640)
    val size = (requestedSize * widgetBitmapScale(context, requestedSize, requestedSize)).toInt().coerceAtLeast(1)
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap).apply { scale(size / 200f, size / 200f) }
    val center = 100f
    val ring = RectF(26f, 26f, 174f, 174f)
    val track = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      color = context.getColor(R.color.widget_chart_track)
      strokeWidth = 15f
    }
    val cyan = context.getColor(R.color.widget_chart_teal)
    val violet = context.getColor(R.color.widget_chart_violet)
    val mint = context.getColor(R.color.widget_chart_mint)
    val gradient = SweepGradient(center, center, intArrayOf(cyan, violet, cyan, mint, cyan), null)
    gradient.setLocalMatrix(Matrix().apply { setRotate(-90f, center, center) })
    val ringPaint = Paint(track).apply {
      strokeCap = Paint.Cap.ROUND
      shader = gradient
    }
    val glow = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = RadialGradient(center, center, 88f, intArrayOf(
        Color.TRANSPARENT, 0x0E6285ED, 0x1D4B88D8, Color.TRANSPARENT,
      ), floatArrayOf(0f, 0.60f, 0.84f, 1f), Shader.TileMode.CLAMP)
    }

    canvas.drawCircle(center, center, 88f, glow)
    canvas.drawOval(ring, track)
    val fraction = progress(payload)
    if (fraction > 0) canvas.drawArc(ring, -90f, (fraction * 360f).toFloat(), false, ringPaint)

    val percent = chartText(context, R.color.widget_text_inverse, 42f, Paint.Align.CENTER)
    val caption = chartText(context, R.color.widget_chart_label, 12f, Paint.Align.CENTER)
    canvas.drawTextAtCenter(context.getString(R.string.widget_percent_label, (fraction * 100).toInt()), center, 90f, percent)
    canvas.drawTextAtCenter(context.getString(R.string.widget_average_target_top), center, 115f, caption)
    canvas.drawTextAtCenter(context.getString(R.string.widget_average_target_bottom), center, 129f, caption)
    return bitmap
  }
}
