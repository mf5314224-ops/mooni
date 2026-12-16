package com.mooni.app

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.graphics.Path
import android.graphics.Rect
import android.os.Bundle
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONArray
import org.json.JSONObject

class MooniAccessibilityService : AccessibilityService() {

    companion object {
        @Volatile
        var instance: MooniAccessibilityService? = null
            private set

        fun isServiceEnabled(): Boolean = instance != null
    }

    override fun onServiceConnected() {
        super.onServiceConnected()
        instance = this
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        // يُقرأ المحتوى عند الطلب الصريح من الجسر حفاظًا على الخصوصية والأداء
    }

    override fun onInterrupt() = Unit

    override fun onDestroy() {
        super.onDestroy()
        if (instance == this) {
            instance = null
        }
    }

    fun readScreenTreeJson(maxNodes: Int = 60): JSONObject {
        val root = rootInActiveWindow ?: return JSONObject()
            .put("ok", false)
            .put("error", "NO_ACTIVE_WINDOW")

        val nodesArray = JSONArray()
        val bounds = Rect()

        fun traverse(node: AccessibilityNodeInfo?, depth: Int) {
            if (node == null || nodesArray.length() >= maxNodes || depth > 10) return

            node.getBoundsInScreen(bounds)
            val label = node.text?.toString()?.takeIf { it.isNotBlank() }
                ?: node.contentDescription?.toString()?.takeIf { it.isNotBlank() }

            if (label != null || node.isClickable || node.isEditable) {
                val item = JSONObject()
                    .put("id", node.viewIdResourceName ?: "")
                    .put("className", node.className?.toString() ?: "")
                    .put("text", label ?: "")
                    .put("clickable", node.isClickable)
                    .put("editable", node.isEditable)
                    .put("centerX", bounds.centerX())
                    .put("centerY", bounds.centerY())
                nodesArray.put(item)
            }

            for (i in 0 until node.childCount) {
                if (nodesArray.length() >= maxNodes) break
                val child = node.getChild(i)
                traverse(child, depth + 1)
                child?.recycle()
            }
        }

        try {
            traverse(root, 0)
        } finally {
            root.recycle()
        }

        return JSONObject()
            .put("ok", true)
            .put("count", nodesArray.length())
            .put("nodes", nodesArray)
    }

    fun tapAt(x: Float, y: Float, callback: (Boolean) -> Unit) {
        val path = Path().apply { moveTo(x, y) }
        val gesture = GestureDescription.Builder()
            .addStroke(GestureDescription.StrokeDescription(path, 0L, 90L))
            .build()

        val dispatched = dispatchGesture(
            gesture,
            object : GestureResultCallback() {
                override fun onCompleted(gestureDescription: GestureDescription?) {
                    callback(true)
                }

                override fun onCancelled(gestureDescription: GestureDescription?) {
                    callback(false)
                }
            },
            null
        )
        if (!dispatched) {
            callback(false)
        }
    }

    fun typeTextIntoFocusedOrTarget(text: String, targetId: String?): Boolean {
        val root = rootInActiveWindow ?: return false
        try {
            val target = findEditableNode(root, targetId) ?: return false
            val args = Bundle().apply {
                putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text)
            }
            val setOk = target.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
            if (setOk) return true

            target.performAction(AccessibilityNodeInfo.ACTION_FOCUS)
            return target.performAction(AccessibilityNodeInfo.ACTION_PASTE)
        } finally {
            root.recycle()
        }
    }

    private fun findEditableNode(node: AccessibilityNodeInfo?, targetId: String?): AccessibilityNodeInfo? {
        if (node == null) return null
        val idMatches = !targetId.isNullOrBlank() && node.viewIdResourceName == targetId
        if (node.isEditable && (idMatches || node.isFocused)) {
            return node
        }
        if (node.isEditable && targetId.isNullOrBlank()) {
            return node
        }
        for (i in 0 until node.childCount) {
            val child = node.getChild(i) ?: continue
            val match = findEditableNode(child, targetId)
            if (match != null) return match
            child.recycle()
        }
        return null
    }
}