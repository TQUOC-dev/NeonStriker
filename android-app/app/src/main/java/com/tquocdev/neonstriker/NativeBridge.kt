package com.tquocdev.neonstriker

import android.content.Intent
import android.net.Uri
import android.provider.Settings
import android.webkit.JavascriptInterface
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File
import kotlin.concurrent.thread

/**
 * Cầu nối JS <-> Android: lưu tiến trình bền vững ngoài thư mục OTA + cài đè APK bản mới.
 */
class NativeBridge(private val act: MainActivity, private val ota: OtaManager) {
    private val saveFile = File(act.filesDir, "player_save.json")
    private val bakFile = File(act.filesDir, "player_save.bak")
    private val tmpFile = File(act.filesDir, "player_save.tmp")
    private val lock = Any()

    private fun readValid(f: File): String? = try {
        if (f.exists()) f.readText(Charsets.UTF_8).takeIf { it.isNotBlank() }?.also { JSONObject(it) } else null
    } catch (_: Exception) { null }

    @JavascriptInterface
    fun loadSave(): String = synchronized(lock) { readValid(saveFile) ?: readValid(bakFile) ?: "" }

    @JavascriptInterface
    fun writeSave(json: String): Boolean = synchronized(lock) {
        try {
            JSONObject(json)
            tmpFile.writeText(json, Charsets.UTF_8)
            if (saveFile.exists() && readValid(saveFile) != null) saveFile.copyTo(bakFile, overwrite = true)
            if (!tmpFile.renameTo(saveFile)) { saveFile.delete(); tmpFile.renameTo(saveFile) }
            true
        } catch (_: Exception) { false }
    }

    @JavascriptInterface
    fun getVersionInfo(): String {
        val pi = act.packageManager.getPackageInfo(act.packageName, 0)
        @Suppress("DEPRECATION")
        val code = if (android.os.Build.VERSION.SDK_INT >= 28) pi.longVersionCode else pi.versionCode.toLong()
        return JSONObject()
            .put("apkVersionCode", code)
            .put("apkVersionName", pi.versionName)
            .put("bundledOta", ota.bundledOta())
            .put("activeOta", ota.activeOta())
            .put("native", true)
            .toString()
    }

    @JavascriptInterface
    fun markBootSuccess() { act.runOnUiThread { act.onBootConfirmed() } }

    @JavascriptInterface
    fun downloadAndInstallApk(apkUrl: String) {
        if (!ota.isAllowedUpdateUrl(apkUrl)) return
        thread(name = "neon-apk-update") {
            try {
                val dir = File(act.cacheDir, "updates").apply { mkdirs() }
                val out = File(dir, "update.apk")
                ota.download(apkUrl, out)
                act.runOnUiThread {
                    if (android.os.Build.VERSION.SDK_INT >= 26 && !act.packageManager.canRequestPackageInstalls()) {
                        act.startActivity(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:${act.packageName}")))
                    } else {
                        val uri = FileProvider.getUriForFile(act, "${act.packageName}.fileprovider", out)
                        act.startActivity(Intent(Intent.ACTION_VIEW).apply {
                            setDataAndType(uri, "application/vnd.android.package-archive")
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
                        })
                    }
                }
            } catch (_: Exception) {}
        }
    }
}
