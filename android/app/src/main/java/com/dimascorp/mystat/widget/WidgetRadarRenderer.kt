package com.dimascorp.mystat.widget

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PointF
import android.graphics.RadialGradient
import android.graphics.Shader
import android.graphics.SweepGradient
import com.dimascorp.mystat.R
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

object WidgetRadarRenderer {
  private const val SIZE = 200f
  private const val CENTER_X = 100f
  private const val CENTER_Y = 103f
  private const val RADIUS = 62f
  private const val LABEL_RADIUS = 80f
  private const val GRID_LEVELS = 4

  fun createBitmap(context: Context, payload: WidgetPayload?, sizePx: Int): Bitmap {
    val requestedSize = sizePx.coerceIn(200, 640)
    val size = (requestedSize * widgetBitmapScale(context, requestedSize, requestedSize)).toInt().coerceAtLeast(1)
    val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap).apply { scale(size / SIZE, size / SIZE) }
    val cores = payload.chartCores()
    val glow = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = RadialGradient(CENTER_X, CENTER_Y, RADIUS * 1.2f, 0x37295DB7, Color.TRANSPARENT, Shader.TileMode.CLAMP)
    }
    canvas.drawCircle(CENTER_X, CENTER_Y, RADIUS * 1.2f, glow)
    val grid = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      style = Paint.Style.STROKE
      color = context.getColor(R.color.widget_chart_grid)
    }

    if (cores.size < 3) {
      grid.strokeWidth = 1.4f
      canvas.drawCircle(CENTER_X, CENTER_Y, RADIUS * 0.85f, grid)
      val title = chartText(context, R.color.widget_chart_label, 13f, Paint.Align.CENTER)
      val caption = chartText(context, R.color.widget_chart_muted, 10f, Paint.Align.CENTER)
      canvas.drawTextAtCenter(context.getString(R.string.widget_chart_sync_title), CENTER_X, CENTER_Y - 7f, title)
      canvas.drawTextAtCenter(context.getString(R.string.widget_chart_sync_caption), CENTER_X, CENTER_Y + 10f, caption)
      return bitmap
    }

    val axis = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = context.getColor(R.color.widget_chart_axis)
      strokeWidth = 0.9f
    }
    for (level in 1..GRID_LEVELS) {
      val radius = RADIUS * level / GRID_LEVELS
      grid.strokeWidth = if (level == GRID_LEVELS) 1.45f else 0.85f
      canvas.drawPath(polygon(cores.indices.map { point(it, cores.size, radius) }), grid)
    }
    cores.indices.forEach { index ->
      val end = point(index, cores.size, RADIUS)
      canvas.drawLine(CENTER_X, CENTER_Y, end.x, end.y, axis)
    }

    val target = payload?.averageScoreTarget?.takeIf { it.isFinite() && it > 0 } ?: 1.0
    val scores = cores.map { (it.totalScore / target).coerceIn(0.0, 1.0).toFloat() }
    val points = scores.mapIndexed { index, fraction -> point(index, cores.size, fraction * RADIUS) }
    val colors = cores.map { it.chartColor() }
    if (scores.any { it > 0f }) {
      val outline = SweepGradient(CENTER_X, CENTER_Y, (colors + colors.first()).toIntArray(), null)
      outline.setLocalMatrix(Matrix().apply { setRotate(-90f, CENTER_X, CENTER_Y) })
      val shape = polygon(points)
      val fill = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        shader = LinearGradient(
          CENTER_X - RADIUS, CENTER_Y - RADIUS, CENTER_X + RADIUS, CENTER_Y + RADIUS,
          intArrayOf(0x8620DBEE.toInt(), 0x802D5BAA.toInt(), 0x86AA84FF.toInt()),
          null, Shader.TileMode.CLAMP,
        )
      }
      val edge = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeJoin = Paint.Join.ROUND
        strokeWidth = 1.9f
        shader = outline
      }
      canvas.drawPath(shape, fill)
      canvas.drawPath(shape, edge)
    }

    val dot = Paint(Paint.ANTI_ALIAS_FLAG)
    val halo = Paint(Paint.ANTI_ALIAS_FLAG)
    val label = chartText(context, R.color.widget_text_inverse, 12f, Paint.Align.CENTER)
    points.forEachIndexed { index, position ->
      val color = colors[index]
      if (scores[index] > 0f) {
        halo.shader = RadialGradient(position.x, position.y, 10f, colorAlpha(color, 150), Color.TRANSPARENT, Shader.TileMode.CLAMP)
        canvas.drawCircle(position.x, position.y, 10f, halo)
        dot.color = color
        canvas.drawCircle(position.x, position.y, 4.2f, dot)
      }

      val anchor = point(index, cores.size, LABEL_RADIUS)
      val text = cores[index].label
      val halfWidth = label.measureText(text) / 2f
      canvas.drawTextAtCenter(text, anchor.x.coerceIn(halfWidth + 2f, SIZE - halfWidth - 2f), anchor.y, label)
    }
    if (scores.none { it > 0f }) {
      dot.color = context.getColor(R.color.widget_border_cyan)
      canvas.drawCircle(CENTER_X, CENTER_Y, 2.6f, dot)
    }
    return bitmap
  }

  private fun point(index: Int, count: Int, radius: Float): PointF {
    val angle = -PI / 2 + index * PI * 2 / count
    return PointF(CENTER_X + cos(angle).toFloat() * radius, CENTER_Y + sin(angle).toFloat() * radius)
  }

  private fun polygon(points: List<PointF>): Path = Path().apply {
    moveTo(points.first().x, points.first().y)
    points.drop(1).forEach { lineTo(it.x, it.y) }
    close()
  }
}
