package com.tquocdev.neonstriker

import android.content.Context
import android.webkit.WebResourceResponse
import org.json.JSONObject
import java.io.ByteArrayInputStream
import java.io.File
import java.io.FileInputStream
import java.net.HttpURLConnection
import java.net.URL

class OtaManager(private val ctx: Context) {
    private val root: File = ctx.filesDir
    private val current = File(root, "ota_current")
    private val metaFile = File(root, "ota_meta.json")

    @Volatile var usingOta = false
        private set

    private fun readMeta(): JSONObject = try { JSONObject(metaFile.readText()) } catch (_: Exception) { JSONObject() }
    private fun writeMeta(m: JSONObject) { metaFile.writeText(m.toString()) }

    fun bundledOta(): Int = try {
        ctx.assets.open("game/data/version.json").use {
            JSONObject(it.readBytes().toString(Charsets.UTF_8)).optInt("otaVersion", 1)
        }
    } catch (_: Exception) { 1 }

    fun activeOta(): Int = if (usingOta) readMeta().optInt("activeOta", bundledOta()) else bundledOta()

    fun prepareOnStartup() {
        val meta = readMeta()
        val active = meta.optInt("activeOta", 0)
        if (current.exists()) {
            val stale = active <= bundledOta()
            val crashed = meta.optBoolean("pendingBoot", false)
            if (stale || crashed || !File(current, "index.html").exists()) {
                rollback()
            } else {
                meta.put("pendingBoot", true)
                writeMeta(meta)
                usingOta = true
            }
        } else {
            usingOta = false
        }
    }

    fun markBootSuccess() {
        if (!usingOta) return
        val m = readMeta()
        m.put("pendingBoot", false)
        writeMeta(m)
    }

    fun rollback() {
        current.deleteRecursively()
        metaFile.delete()
        usingOta = false
    }

    fun open(rawPath: String): WebResourceResponse? {
        var p = rawPath.trimStart('/')
        if (p.isEmpty()) p = "index.html"
        if (p.contains("..")) return null
        val mime = mimeOf(p)
        val enc = if (mime.startsWith("text/") || mime.contains("javascript") || mime.contains("json") || mime.contains("svg")) "UTF-8" else null
        val headers = mapOf("Cache-Control" to "no-store")
        try {
            if (usingOta) {
                val f = File(current, p)
                if (f.isFile && f.canonicalPath.startsWith(current.canonicalPath + File.separator)) {
                    return WebResourceResponse(mime, enc, 200, "OK", headers, FileInputStream(f))
                }
            }
            return WebResourceResponse(mime, enc, 200, "OK", headers, ctx.assets.open("game/$p"))
        } catch (_: Exception) {
            return WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", headers, ByteArrayInputStream(ByteArray(0)))
        }
    }

    fun download(url: String, out: File) {
        val c = (URL(url).openConnection() as HttpURLConnection).apply {
            connectTimeout = 8000
            readTimeout = 25000
            instanceFollowRedirects = true
        }
        try {
            if (c.responseCode != 200) throw IllegalStateException("HTTP ${c.responseCode}")
            c.inputStream.use { ins -> out.outputStream().use { ins.copyTo(it) } }
        } finally {
            c.disconnect()
        }
    }

    private fun mimeOf(p: String): String = when (p.substringAfterLast('.', "").lowercase()) {
        "html" -> "text/html"
        "css" -> "text/css"
        "js", "mjs" -> "application/javascript"
        "json" -> "application/json"
        "svg" -> "image/svg+xml"
        else -> "application/octet-stream"
    }

    companion object {
        const val HOST = "game.neonstriker.local"
    }
}
