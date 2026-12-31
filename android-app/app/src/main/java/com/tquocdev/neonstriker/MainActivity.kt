package com.tquocdev.neonstriker

import android.app.Activity
import android.graphics.drawable.ColorDrawable
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient

class MainActivity : Activity() {
    lateinit var webView: WebView
    lateinit var ota: OtaManager
    private var bootConfirmed = false

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        window.setBackgroundDrawable(ColorDrawable(BG))
        ota = OtaManager(this)
        ota.prepareOnStartup()

        webView = WebView(this)
        webView.setBackgroundColor(BG)
        setContentView(webView)
        enterImmersive()

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false
            allowContentAccess = false
            cacheMode = WebSettings.LOAD_NO_CACHE
            setSupportZoom(false)
        }
        webView.overScrollMode = View.OVER_SCROLL_NEVER
        webView.isVerticalScrollBarEnabled = false
        webView.addJavascriptInterface(NativeBridge(this, ota), "NeonNative")
        webView.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? {
                val u = request.url
                if (u.host == OtaManager.HOST) return ota.open(u.path ?: "/")
                return null
            }
        }
        loadGame()
    }

    fun loadGame() {
        bootConfirmed = false
        webView.loadUrl("https://${OtaManager.HOST}/index.html")
        if (ota.usingOta) {
            webView.postDelayed({
                if (!bootConfirmed && ota.usingOta) {
                    ota.rollback()
                    loadGame()
                }
            }, 6000)
        }
    }

    fun onBootConfirmed() {
        bootConfirmed = true
        ota.markBootSuccess()
    }

    private fun enterImmersive() {
        @Suppress("DEPRECATION")
        window.decorView.systemUiVisibility = (View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            or View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            or View.SYSTEM_UI_FLAG_LAYOUT_STABLE or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enterImmersive()
    }

    override fun onPause() { super.onPause(); webView.onPause() }
    override fun onResume() { super.onResume(); webView.onResume() }

    @Deprecated("Classic back handler")
    override fun onBackPressed() {
        webView.evaluateJavascript("(window.__onAndroidBack ? window.__onAndroidBack() : false)") { r ->
            if (r != "true") finish()
        }
    }

    override fun onDestroy() {
        webView.removeJavascriptInterface("NeonNative")
        webView.destroy()
        super.onDestroy()
    }

    companion object { const val BG = 0xFF04020D.toInt() }
}
