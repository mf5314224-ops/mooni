package com.mooni.app

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.Build
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.appcompat.app.AlertDialog
import org.json.JSONObject
import java.util.concurrent.CountDownLatch
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicBoolean

class MooniNativeBridge(
    private val activity: Activity,
    private val webView: WebView
) {

    private val sensitivePattern = Regex(
        pattern = "(send|submit|pay|payment|checkout|transfer|purchase|delete|remove|erase|wipe|uninstall|reset|security|permission|accessibility|password|passwd|pin|otp|2fa|verification|إرسال|دفع|شراء|تحويل|حذف|إزالة|فرمتة|أمان|صلاحية|إمكانية الوصول|كلمة مرور|رمز تحقق)",
        option = RegexOption.IGNORE_CASE
    )

    private val hardBlockedSecretPattern = Regex(
        pattern = "(password|passwd|pin|otp|2fa|one.?time|verification.?code|كلمة\\s*المرور|رمز\\s*التحقق|كود\\s*التحقق)",
        option = RegexOption.IGNORE_CASE
    )

    @JavascriptInterface
    fun isNativeBridge(): Boolean = true

    @JavascriptInterface
    fun getDeviceInfoJson(): String {
        val batteryManager = activity.getSystemService(Context.BATTERY_SERVICE) as? BatteryManager
        val batteryPct = batteryManager?.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY) ?: -1
        val isCharging = batteryManager?.isCharging ?: false

        val cm = activity.getSystemService(Context.CONNECTIVITY_SERVICE) as? ConnectivityManager
        val activeNet = cm?.activeNetwork
        val caps = activeNet?.let { cm.getNetworkCapabilities(it) }
        val networkType = when {
            caps == null -> "offline"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
            caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "cellular"
            else -> "other"
        }

        return JSONObject()
            .put("ok", true)
            .put("platform", "android")
            .put("manufacturer", Build.MANUFACTURER)
            .put("model", Build.MODEL)
            .put("device", Build.DEVICE)
            .put("androidRelease", Build.VERSION.RELEASE)
            .put("sdkInt", Build.VERSION.SDK_INT)
            .put("batteryPercent", batteryPct)
            .put("isCharging", isCharging)
            .put("networkType", networkType)
            .put("accessibilityEnabled", MooniAccessibilityService.isServiceEnabled())
            .toString()
    }

    @JavascriptInterface
    fun openApp(packageName: String): String {
        val pkg = packageName.trim()
        if (pkg.isEmpty()) {
            return errorJson("INVALID_PACKAGE", "اسم الحزمة فارغ")
        }
        if (isDangerousAction("open_app:$pkg", pkg)) {
            val approved = requestUserApprovalBlocking(
                actionTitle = "فتح تطبيق حساس",
                detail = "الحزمة: $pkg"
            )
            if (!approved) {
                return errorJson("USER_REJECTED", "رفض المستخدم تنفيذ الإجراء")
            }
        }

        val pm = activity.packageManager
        val launchIntent: Intent? = try {
            pm.getLaunchIntentForPackage(pkg)
        } catch (_: PackageManager.NameNotFoundException) {
            null
        }

        if (launchIntent == null) {
            return errorJson("APP_NOT_FOUND", "التطبيق غير مثبت أو لا يملك شاشة تشغيل: $pkg")
        }

        launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        activity.startActivity(launchIntent)
        return JSONObject()
            .put("ok", true)
            .put("packageName", pkg)
            .toString()
    }

    @JavascriptInterface
    fun openAccessibilitySettings(): String {
        val intent = Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        }
        activity.startActivity(intent)
        return JSONObject().put("ok", true).toString()
    }

    @JavascriptInterface
    fun readScreenTree(maxNodes: Int = 60): String {
        val service = MooniAccessibilityService.instance
            ?: return errorJson("ACCESSIBILITY_DISABLED", "خدمة إمكانية الوصول غير مفعّلة")
        val bounded = maxNodes.coerceIn(1, 150)
        return service.readScreenTreeJson(bounded).toString()
    }

    @JavascriptInterface
    fun tapAt(x: Float, y: Float, actionLabel: String = "نقر على الشاشة"): String {
        if (hardBlockedSecretPattern.containsMatchIn(actionLabel)) {
            return errorJson("BLOCKED_SENSITIVE_SECRET", "ممنوع تنفيذ كلمات المرور أو أكواد التحقق تلقائيًا أبدًا")
        }
        val service = MooniAccessibilityService.instance
            ?: return errorJson("ACCESSIBILITY_DISABLED", "خدمة إمكانية الوصول غير مفعّلة")

        if (isDangerousAction(actionLabel, "tap($x, $y)")) {
            val approved = requestUserApprovalBlocking(
                actionTitle = "تأكيد لمس الشاشة",
                detail = "$actionLabel عند الإحداثيات (${x.toInt()}, ${y.toInt()})"
            )
            if (!approved) {
                return errorJson("USER_REJECTED", "رفض المستخدم تنفيذ اللمس")
            }
        }

        val latch = CountDownLatch(1)
        val resultOk = AtomicBoolean(false)
        service.tapAt(x, y) { ok ->
            resultOk.set(ok)
            latch.countDown()
        }
        latch.await(3, TimeUnit.SECONDS)
        return if (resultOk.get()) {
            JSONObject().put("ok", true).put("x", x).put("y", y).toString()
        } else {
            errorJson("GESTURE_FAILED", "تعذّر تنفيذ إيماءة اللمس")
        }
    }

    @JavascriptInterface
    fun typeText(text: String, targetId: String = "", actionLabel: String = "كتابة نص"): String {
        if (hardBlockedSecretPattern.containsMatchIn(text) || hardBlockedSecretPattern.containsMatchIn(actionLabel)) {
            return errorJson("BLOCKED_SENSITIVE_SECRET", "ممنوع تنفيذ كلمات المرور أو أكواد التحقق تلقائيًا أبدًا")
        }
        val service = MooniAccessibilityService.instance
            ?: return errorJson("ACCESSIBILITY_DISABLED", "خدمة إمكانية الوصول غير مفعّلة")

        if (isDangerousAction(actionLabel, text)) {
            val approved = requestUserApprovalBlocking(
                actionTitle = "تأكيد كتابة نص حساس",
                detail = "الإجراء: $actionLabel"
            )
            if (!approved) {
                return errorJson("USER_REJECTED", "رفض المستخدم كتابة النص")
            }
        }

        val latch = CountDownLatch(1)
        val typedOk = AtomicBoolean(false)
        activity.runOnUiThread {
            typedOk.set(service.typeTextIntoFocusedOrTarget(text, targetId.ifBlank { null }))
            latch.countDown()
        }
        latch.await(3, TimeUnit.SECONDS)

        return if (typedOk.get()) {
            JSONObject().put("ok", true).toString()
        } else {
            errorJson("TYPE_FAILED", "لم يتم العثور على حقل نص قابل للكتابة")
        }
    }

    private fun isDangerousAction(label: String, payload: String): Boolean {
        return sensitivePattern.containsMatchIn(label) || sensitivePattern.containsMatchIn(payload)
    }

    private fun requestUserApprovalBlocking(actionTitle: String, detail: String): Boolean {
        if (activity.isFinishing || activity.isDestroyed) return false
        val latch = CountDownLatch(1)
        val approved = AtomicBoolean(false)

        activity.runOnUiThread {
            AlertDialog.Builder(activity)
                .setTitle("موافقة مطلوبة قبل التنفيذ")
                .setMessage("$actionTitle\n$detail\n\nهل تسمح بتنفيذ هذا الإجراء الآن؟")
                .setCancelable(false)
                .setPositiveButton("سماح") { dialog, _ ->
                    approved.set(true)
                    dialog.dismiss()
                    latch.countDown()
                }
                .setNegativeButton("رفض") { dialog, _ ->
                    approved.set(false)
                    dialog.dismiss()
                    latch.countDown()
                }
                .show()
        }

        latch.await(30, TimeUnit.SECONDS)
        return approved.get()
    }

    private fun errorJson(code: String, message: String): String {
        return JSONObject()
            .put("ok", false)
            .put("code", code)
            .put("error", message)
            .toString()
    }

    fun notifyHostReady() {
        webView.post {
            webView.evaluateJavascript(
                "window.dispatchEvent(new CustomEvent('mooni:native-ready'));",
                null
            )
        }
    }
}