package com.dimascorp.widgetpreview;

import android.app.Activity;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProviderInfo;
import android.content.Intent;
import android.content.res.Resources;
import android.graphics.Color;
import android.graphics.drawable.BitmapDrawable;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

public final class PreviewActivity extends Activity {
    private static final String APP = "com.dimascorp.mystat";
    private static final String TAG = "MyStatWidgetPreview";
    private static final int BIND_WIDGET = 24;
    private final ArrayList<Card> cards = new ArrayList<>();
    private final ArrayList<Entry> entries = new ArrayList<>();
    private AppWidgetHost host;
    private AppWidgetManager manager;
    private Resources widgetResources;
    private LinearLayout root;
    private Handler handler;
    private int page;
    private int pendingWidgetId;
    private AppWidgetProviderInfo pendingProvider;

    private record Card(LinearLayout parent, String provider, String viewId, boolean bitmap, float width, int height) {}

    private record Entry(AppWidgetHostView view, String provider, String viewId, boolean bitmap) {}

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN, WindowManager.LayoutParams.FLAG_FULLSCREEN);
        try {
            widgetResources = getPackageManager().getResourcesForApplication(APP);
        } catch (Exception error) {
            throw new IllegalStateException(APP + " is required", error);
        }

        host = new AppWidgetHost(this, 410);
        host.deleteHost();
        host.startListening();
        manager = AppWidgetManager.getInstance(this);
        handler = new Handler(Looper.getMainLooper());
        page = getIntent().getIntExtra("page", 1);

        root = new LinearLayout(this);
        root.setBackgroundColor(Color.rgb(11, 15, 28));
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(dp(8), dp(4), dp(8), dp(8));
        setContentView(root);
        root.post(this::addCards);
    }

    private void addCards() {
        float width = root.getWidth() / getResources().getDisplayMetrics().density - 20;
        if (page == 1) {
            LinearLayout row = new LinearLayout(this);
            root.addView(row);
            float small = (width - 12) / 3;
            addCard(row, "MyStatRadar2x2WidgetProvider", "widget_radar", true, small, 124);
            addCard(row, "MyStatPie2x2WidgetProvider", "widget_chart", true, small, 124);
            addCard(row, "FinanceSavingsWidget", "finance_widget_saved", false, small, 124);
            addCard(root, "MyStatHomeWidgetProvider", "widget_radar", true, width, 146);
            addCard(root, "MyStatRadarAverageQuickLog4x2WidgetProvider", "widget_radar", true, width, 146);
        } else if (page == 2) {
            addCard(root, "FinanceBudgetWidget", "finance_widget_actual", false, width, 146);
            addCard(root, "MyStatRadarScoreQuickLog4x3WidgetProvider", "widget_radar", true, width, 214);
        } else {
            addCard(root, "MyStatTargetProgress4x4WidgetProvider", "widget_chart", true, width, 300);
            addCard(root, "MyStatTotalProgress4x4WidgetProvider", "widget_chart", true, width, 300);
        }
        bindNext();
    }

    private void addCard(LinearLayout parent, String provider, String viewId, boolean bitmap, float width, int height) {
        cards.add(new Card(parent, provider, viewId, bitmap, width, height));
    }

    private void bindNext() {
        if (entries.size() == cards.size()) {
            handler.postDelayed(() -> checkReady(0), 400);
            return;
        }

        Card card = cards.get(entries.size());
        AppWidgetProviderInfo provider = manager.getInstalledProviders().stream()
                .filter(item -> item.provider.getPackageName().equals(APP) && item.provider.getClassName().endsWith("." + card.provider))
                .findFirst().orElseThrow(() -> new IllegalStateException("Widget provider missing: " + card.provider));
        int widgetId = host.allocateAppWidgetId();
        Bundle options = new Bundle();
        options.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, Math.round(card.width));
        options.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, Math.round(card.width));
        options.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, card.height);
        options.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, card.height);
        if (manager.bindAppWidgetIdIfAllowed(widgetId, provider.provider, options)) {
            showCard(card, widgetId, provider);
            return;
        }

        pendingWidgetId = widgetId;
        pendingProvider = provider;
        Intent request = new Intent(AppWidgetManager.ACTION_APPWIDGET_BIND)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, widgetId)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_PROVIDER, provider.provider)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_OPTIONS, options);
        Log.i(TAG, "Waiting for Android to approve " + card.provider);
        startActivityForResult(request, BIND_WIDGET);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == BIND_WIDGET && resultCode == RESULT_OK && pendingProvider != null) {
            AppWidgetProviderInfo provider = pendingProvider;
            pendingProvider = null;
            showCard(cards.get(entries.size()), pendingWidgetId, provider);
        }
    }

    private void showCard(Card card, int widgetId, AppWidgetProviderInfo provider) {
        AppWidgetHostView view = host.createView(this, widgetId, provider);
        view.setPadding(0, 0, 0, 0);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(dp(card.width), dp(card.height));
        params.setMargins(dp(3), dp(5), dp(3), dp(5));
        card.parent.addView(view, params);
        entries.add(new Entry(view, card.provider, card.viewId, card.bitmap));
        bindNext();
    }

    private boolean isReady(Entry entry) {
        View target = entry.view.findViewById(widgetResources.getIdentifier(entry.viewId, "id", APP));
        if (entry.bitmap) {
            return target instanceof ImageView image && image.getDrawable() instanceof BitmapDrawable;
        }
        if (!(target instanceof TextView label) || label.getText().length() == 0) {
            return false;
        }
        if (!getIntent().getBooleanExtra("seeded", false)) {
            return true;
        }
        String expected = entry.viewId.equals("finance_widget_saved") ? "Rp 1.850.000" : "Rp 1.250.000";
        return expected.contentEquals(label.getText());
    }

    private void checkReady(int attempt) {
        List<Entry> missing = entries.stream().filter(entry -> !isReady(entry)).collect(Collectors.toList());
        if (!missing.isEmpty()) {
            if (attempt < 24) {
                handler.postDelayed(() -> checkReady(attempt + 1), 500);
            } else {
                Log.e(TAG, "Widget views missing: " + missing.stream().map(Entry::provider).collect(Collectors.toList()));
            }
            return;
        }
        Log.i(TAG, "Rendered page " + page + ": " + entries.stream().map(Entry::provider).collect(Collectors.toList()));
        int id = widgetResources.getIdentifier("widget_quick_log_button", "id", APP);
        for (Entry entry : entries) {
            View quick = entry.view.findViewById(id);
            if (quick == null) continue;
            int[] location = new int[2];
            quick.getLocationOnScreen(location);
            Log.i(TAG, "Quick Log tap: " + (location[0] + quick.getWidth() / 2)
                    + " " + (location[1] + quick.getHeight() / 2));
            break;
        }
    }

    @Override
    protected void onDestroy() {
        if (host != null) host.stopListening();
        super.onDestroy();
    }

    private int dp(float value) {
        return Math.round(value * getResources().getDisplayMetrics().density);
    }
}
