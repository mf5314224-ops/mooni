/* =========================================================
   MooniNative Bridge Detector & Android Native Connector
   ========================================================= */
(function initMooniNativeIntegration() {
  const SECRET_BLOCK_REGEX =
    /(password|passwd|pin|otp|2fa|one.?time|verification.?code|كلمة\s*المرور|رمز\s*التحقق|كود\s*التحقق)/i;

  function detectNativeBridge() {
    const bridge = window.MooniNative;
    if (!bridge || typeof bridge.isNativeBridge !== "function") {
      return null;
    }
    try {
      return bridge.isNativeBridge() === true ? bridge : null;
    } catch (_) {
      return null;
    }
  }

  function safeParseJson(raw, fallback) {
    if (typeof raw !== "string") return fallback;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  const nativeBridge = detectNativeBridge();
  const isNativeApp = Boolean(nativeBridge);

  window.mooniHost = {
    isNativeApp,
    mode: isNativeApp ? "android-native" : "browser-demo",
    getDeviceInfo() {
      if (!nativeBridge || typeof nativeBridge.getDeviceInfoJson !== "function") {
        return {
          ok: false,
          mode: "browser-demo",
          note: "واجهة تجريبية في المتصفح؛ لا يوجد جسر MooniNative متصل.",
        };
      }
      return safeParseJson(nativeBridge.getDeviceInfoJson(), {
        ok: false,
        error: "PARSE_ERROR",
      });
    },
    openApp(packageName) {
      if (!nativeBridge || typeof nativeBridge.openApp !== "function") {
        return { ok: false, mode: "browser-demo" };
      }
      return safeParseJson(nativeBridge.openApp(String(packageName || "")), {
        ok: false,
        error: "PARSE_ERROR",
      });
    },
    openAccessibilitySettings() {
      if (!nativeBridge || typeof nativeBridge.openAccessibilitySettings !== "function") {
        return { ok: false, mode: "browser-demo" };
      }
      return safeParseJson(nativeBridge.openAccessibilitySettings(), {
        ok: false,
        error: "PARSE_ERROR",
      });
    },
    readScreenTree(maxNodes = 60) {
      if (!nativeBridge || typeof nativeBridge.readScreenTree !== "function") {
        return { ok: false, mode: "browser-demo", nodes: [] };
      }
      return safeParseJson(nativeBridge.readScreenTree(Number(maxNodes) || 60), {
        ok: false,
        nodes: [],
      });
    },
    tapAt(x, y, label = "نقر على الشاشة") {
      if (SECRET_BLOCK_REGEX.test(String(label || ""))) {
        return {
          ok: false,
          code: "BLOCKED_SENSITIVE_SECRET",
          error: "ممنوع تنفيذ كلمات المرور أو أكواد التحقق تلقائيًا أبدًا",
        };
      }
      if (!nativeBridge || typeof nativeBridge.tapAt !== "function") {
        return { ok: false, mode: "browser-demo" };
      }
      return safeParseJson(
        nativeBridge.tapAt(Number(x), Number(y), String(label || "")),
        { ok: false, error: "PARSE_ERROR" }
      );
    },
    typeText(text, targetId = "", label = "كتابة نص") {
      if (
        SECRET_BLOCK_REGEX.test(String(text || "")) ||
        SECRET_BLOCK_REGEX.test(String(label || ""))
      ) {
        return {
          ok: false,
          code: "BLOCKED_SENSITIVE_SECRET",
          error: "ممنوع تنفيذ كلمات المرور أو أكواد التحقق تلقائيًا أبدًا",
        };
      }
      if (!nativeBridge || typeof nativeBridge.typeText !== "function") {
        return { ok: false, mode: "browser-demo" };
      }
      return safeParseJson(
        nativeBridge.typeText(
          String(text || ""),
          String(targetId || ""),
          String(label || "")
        ),
        { ok: false, error: "PARSE_ERROR" }
      );
    },
  };

  function applyRuntimeModeUI() {
    const isEn = typeof appState !== "undefined" && appState.lang === "en";
    document.body.classList.toggle("mooni-native-host", isNativeApp);
    document.body.classList.toggle("mooni-browser-demo", !isNativeApp);

    const engineVal = document.getElementById("drawer-engine-value");
    if (engineVal && isNativeApp) {
      const info = window.mooniHost.getDeviceInfo();
      const bat =
        typeof info.batteryPercent === "number" && info.batteryPercent >= 0
          ? ` • ${info.batteryPercent}%`
          : "";
      const devLabel = info.model ? `${info.model}${bat}` : "Android";
      engineVal.textContent = isEn
        ? `Connected — ${devLabel}`
        : `متصل — ${devLabel}`;
    }

    const demoNotes = document.querySelectorAll(".provider-note, .chat-demo-hint");
    demoNotes.forEach((el) => {
      if (isNativeApp) {
        if (!el.dataset.origDemoText) {
          el.dataset.origDemoText = el.textContent;
        }
        el.textContent = isEn
          ? "MooniNative bridge active on Android. Passwords, OTP codes, payments, and unapproved sensitive actions are strictly blocked."
          : "جسر MooniNative نشط على أندرويد. كلمات المرور وأكواد التحقق والمدفوعات والأفعال الحساسة غير المعتمدة محظورة تمامًا.";
      } else if (el.dataset.origDemoText) {
        el.textContent = el.dataset.origDemoText;
      }
    });
  }

  document.addEventListener("click", (e) => {
    if (!isNativeApp) return;

    const isEn = typeof appState !== "undefined" && appState.lang === "en";
    const notify = (msg) => {
      if (typeof showUiOnlyToast === "function") showUiOnlyToast(msg);
    };

    if (e.target.closest('[data-action="local-engine-check"]')) {
      const info = window.mooniHost.getDeviceInfo();
      const box = document.getElementById("dev-local-check-result");
      if (box && info.ok) {
        box.hidden = false;
        const a11yTxt = info.accessibilityEnabled
          ? isEn ? "Accessibility ON" : "إمكانية الوصول مفعّلة"
          : isEn ? "Accessibility OFF" : "إمكانية الوصول متوقفة";
        box.textContent = isEn
          ? `Device: ${info.manufacturer} ${info.model} (Android ${info.androidRelease}) • Battery: ${info.batteryPercent}% • Network: ${info.networkType} • ${a11yTxt}`
          : `الجهاز: ${info.manufacturer} ${info.model} (أندرويد ${info.androidRelease}) • البطارية: ${info.batteryPercent}% • الشبكة: ${info.networkType} • ${a11yTxt}`;
        notify(isEn ? "Read live device info via MooniNative" : "تمت قراءة بيانات الجهاز عبر MooniNative");
      }
    }

    if (e.target.closest('[data-action="open-accessibility-settings"], #btn-open-a11y')) {
      window.mooniHost.openAccessibilitySettings();
    }
  });

  document.addEventListener("DOMContentLoaded", applyRuntimeModeUI);
  window.addEventListener("mooni:native-ready", applyRuntimeModeUI);
  document.addEventListener("click", (e) => {
    if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
      setTimeout(applyRuntimeModeUI, 0);
    }
  });

  if (document.readyState !== "loading") {
    applyRuntimeModeUI();
  }
})();