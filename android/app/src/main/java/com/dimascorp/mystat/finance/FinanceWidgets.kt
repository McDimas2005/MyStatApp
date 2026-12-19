package com.dimascorp.mystat.finance

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.widget.RemoteViews
import com.dimascorp.mystat.MainActivity
import com.dimascorp.mystat.R
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

private const val PREFS = "my_finance_widgets"
private const val SAVINGS = "savings"
private const val BUDGET = "budget"

class MyFinanceWidgetsModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "MyFinanceWidgets"

  @ReactMethod
  fun syncFinanceWidget(kind: String, payload: String, promise: Promise) {
    try {
      require(kind == SAVINGS || kind == BUDGET)
      JSONObject(payload)
      val context = reactApplicationContext
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(kind, payload).apply()
      val provider = if (kind == SAVINGS) FinanceSavingsWidget() else FinanceBudgetWidget()
      provider.refresh(context)
      promise.resolve(true)
    } catch (error: Exception) {
      promise.reject("FINANCE_WIDGET_SYNC", error)
    }
  }
}

class FinanceSavingsWidget : FinanceWidget(SAVINGS, R.layout.finance_widget_savings, "app/finance")
class FinanceBudgetWidget : FinanceWidget(BUDGET, R.layout.finance_widget_budget, "app/finance/budget")

abstract class FinanceWidget(
  private val kind: String,
  private val layout: Int,
  private val destination: String,
) : AppWidgetProvider() {

  fun refresh(context: Context) {
    val manager = AppWidgetManager.getInstance(context)
    onUpdate(context, manager, manager.getAppWidgetIds(ComponentName(context, javaClass)))
  }

  override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
    if (ids.isEmpty()) return
    val raw = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(kind, "{}")
    val data = runCatching { JSONObject(raw ?: "{}") }.getOrElse { JSONObject() }
    val view = RemoteViews(context.packageName, layout)
    val open = Intent(Intent.ACTION_VIEW, Uri.parse("mystat://$destination"), context, MainActivity::class.java)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    view.setOnClickPendingIntent(R.id.finance_widget_root, PendingIntent.getActivity(
      context, 0, open, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    ))

    val zero = context.getString(R.string.finance_widget_zero)
    if (kind == SAVINGS) {
      val goals = data.optInt("goals").coerceAtLeast(0)
      val ready = data.optInt("ready").coerceIn(0, goals)
      view.setTextViewText(R.id.finance_widget_saved, data.optString("saved", zero))
      view.setTextViewText(R.id.finance_widget_goals, context.getString(R.string.finance_widget_ready, ready, goals))
      view.setProgressBar(R.id.finance_widget_progress, goals.coerceAtLeast(1), ready, false)
    } else {
      val now = Date()
      val key = SimpleDateFormat("yyyy-MM", Locale.US).format(now)
      val month = SimpleDateFormat("MMM yyyy", Locale.ENGLISH).format(now)
      val budget = data.optJSONObject(key)
      val previousMonth = if (budget == null) data.keys().asSequence().filter { it < key }.maxOrNull() else null
      val carried = previousMonth?.let { data.optJSONObject(it)?.optString("actual", zero) } ?: zero
      view.setTextViewText(R.id.finance_widget_month, month)
      val projected = budget?.optString("projected", zero) ?: carried
      val actual = budget?.optString("actual", zero) ?: carried
      view.setTextViewText(R.id.finance_widget_projected, projected)
      view.setTextViewText(R.id.finance_widget_actual, actual)
      view.setTextColor(R.id.finance_widget_projected, balanceColor(context, projected))
      view.setTextColor(R.id.finance_widget_actual, balanceColor(context, actual))
      view.setTextViewText(R.id.finance_widget_received, budget?.optString("received", zero) ?: zero)
      view.setTextViewText(R.id.finance_widget_paid, budget?.optString("paid", zero) ?: zero)
    }
    manager.updateAppWidget(ids, view)
  }

  private fun balanceColor(context: Context, value: String): Int {
    val color = if ('-' in value || '−' in value) R.color.widget_chart_coral else R.color.widget_chart_mint
    return context.getColor(color)
  }

  override fun onAppWidgetOptionsChanged(context: Context, manager: AppWidgetManager, id: Int, newOptions: Bundle) {
    onUpdate(context, manager, intArrayOf(id))
  }
}
