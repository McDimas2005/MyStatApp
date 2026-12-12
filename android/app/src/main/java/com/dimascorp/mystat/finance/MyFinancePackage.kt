package com.dimascorp.mystat.finance

import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

class MyFinancePackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(MyFinanceLinksModule(reactContext), MyFinanceWidgetsModule(reactContext))

  override fun createViewManagers(
    reactContext: ReactApplicationContext,
  ): List<ViewManager<*, *>> = emptyList()
}

class MyFinanceLinksModule(
  reactContext: ReactApplicationContext,
) : ReactContextBaseJavaModule(reactContext) {
  private val markets = setOf("id", "my", "sg", "ph", "th", "vn", "tw", "br", "mx")

  override fun getName(): String = "MyFinanceLinks"

  @ReactMethod
  fun openShopeeUrl(url: String, market: String, promise: Promise) {
    val uri = Uri.parse(url)
    if (uri.scheme != "https" || uri.host.isNullOrEmpty() || market !in markets) {
      promise.reject("INVALID_SHOPEE_LINK", "The Shopee link is invalid.")
      return
    }

    val intent = Intent(Intent.ACTION_VIEW, uri)
      .setPackage("com.shopee.$market")
      .addCategory(Intent.CATEGORY_BROWSABLE)
      .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

    try {
      reactApplicationContext.startActivity(intent)
      promise.resolve(true)
    } catch (_: ActivityNotFoundException) {
      promise.resolve(false)
    } catch (_: SecurityException) {
      promise.resolve(false)
    }
  }
}
