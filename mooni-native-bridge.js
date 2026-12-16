/* =========================================================
   MooniNative Bridge — Part 2 Real Android Hardware & Agent Wiring
   ========================================================= */
(function initMooniNativePart2() {
  const SECRET_BLOCK_REGEX =
    /(password|passwd|pin|otp|2fa|one.?time|verification.?code|كلمة\s*المرور|رمز\s*التحقق|كود\s*التحقق)/i;

  const KNOWN_APP_PACKAGES = {
    whatsapp: "com.whatsapp",
    "واتساب": "com.whatsapp",
    telegram: "org.telegram.messenger",
    "تيليجرام": "org.telegram.messenger",
    "تليجرام": "org.telegram.messenger",
    youtube: "com.google.android.youtube",
    "يوتيوب": "com.google.android.youtube",
    chrome: "com.android.chrome",
    "كروم": "com.android.chrome",
    settings: "com.android.settings",
    "الإعدادات": "com.android.settings",
    camera: "com.android.camera",
    "الكاميرا": "com.android.camera",
    files: "com.android.documentsui",
    "الملفات": "com.android.documentsui",
  };

  function detectNativeBridge() {
    const bridge = window.MooniNative;
    if (!bridge || typeof bridge.isNativeBridge !== "function") return null;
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

  function isLangEn() {
    return typeof appState !== "undefined" && appState.lang === "en";
  }

  function showNotice(msg) {
    if (typeof showUiOnlyToast === "function") {
      showUiOnlyToast(msg);
    }
  }

  function recordAuditResult(entry) {
    const isEn = isLangEn();
    const nowStr =
      typeof getFormattedNowClock === "function"
        ? getFormattedNowClock(isEn)
        : new Date().toTimeString().slice(0, 5);

    if (typeof appState !== "undefined" && appState.audit && Array.isArray(appState.audit.entries)) {
      appState.audit.entries.unshift({
        id: `aud_nat_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        time: nowStr,
        ...entry,
      });
      if (typeof saveAuditState === "function") {
        saveAuditState(appState.audit);
      }
      if (typeof renderAuditLogScreen === "function") {
        renderAuditLogScreen();
      }
    }
  }

  function resolvePackageFromCommand(rawText) {
    const trimmed = (rawText || "").trim();
    const lower = trimmed.toLowerCase();

    for (const [alias, pkg] of Object.entries(KNOWN_APP_PACKAGES)) {
      if (lower.includes(alias.toLowerCase())) {
        return pkg;
      }
    }

    const pkgMatch = trimmed.match(/\b([a-z][a-z0-9_]*(\.[a-z0-9_]+){1,})\b/i);
    if (pkgMatch) return pkgMatch[1];

    const afterOpen = trimmed
      .replace(/^(افتح|شغّل|شغل|open|launch)\s+/i, "")
      .trim()
      .toLowerCase();
    return KNOWN_APP_PACKAGES[afterOpen] || afterOpen;
  }

  function extractWriteTextFromCommand(rawText) {
    const trimmed = (rawText || "").trim();
    const arMatch = trimmed.match(/^(?:اكتب|أكتب|write|type)\s+(.+)$/i);
    return arMatch ? arMatch[1].trim() : trimmed;
  }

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

  /* ---------- (1) بيانات «هذا الهاتف» الحقيقية + فحص + إعدادات إمكانية الوصول ---------- */
  function renderLiveLocalDeviceCard() {
    const isEn = isLangEn();
    const subEl = document.getElementById("dev-local-sub");
    const pillEl = document.getElementById("dev-local-status-pill");
    const telemetryEl = document.getElementById("dev-local-live-telemetry");
    const a11yBar = document.getElementById("dev-local-a11y-bar");
    const a11yTxt = document.getElementById("dev-local-a11y-text");
    const a11yBtn = document.getElementById("btn-open-a11y-settings");
    const engineVal = document.getElementById("drawer-engine-value");

    if (!isNativeApp) {
      if (telemetryEl) telemetryEl.innerHTML = "";
      if (a11yBar) a11yBar.hidden = true;
      return;
    }

    const info = window.mooniHost.getDeviceInfo();
    if (!info || !info.ok) return;

    const modelName = `${info.manufacturer || ""} ${info.model || "Android"}`.trim();
    const batTxt =
      typeof info.batteryPercent === "number" && info.batteryPercent >= 0
        ? `${info.batteryPercent}%${info.isCharging ? (isEn ? " (Charging)" : " (يشحن)") : ""}`
        : isEn ? "Unknown" : "غير متاح";
    const netMap = {
      wifi: isEn ? "Wi-Fi" : "واي فاي",
      cellular: isEn ? "Mobile Data" : "بيانات الجوال",
      offline: isEn ? "Offline" : "غير متصل",
      other: isEn ? "Connected" : "متصل",
    };
    const netTxt = netMap[info.networkType] || info.networkType;
    const a11yOn = Boolean(info.accessibilityEnabled);

    if (subEl) {
      subEl.textContent = isEn
        ? `${modelName} • Android ${info.androidRelease || ""}`
        : `${modelName} • أندرويد ${info.androidRelease || ""}`;
    }

    if (pillEl) {
      pillEl.className = a11yOn ? "pill-tag pill-tag--green" : "pill-tag pill-tag--amber";
      pillEl.textContent = a11yOn
        ? isEn ? "Ready • A11y ON" : "جاهز • الوصول مفعّل"
        : isEn ? "A11y Required" : "يحتاج تفعيل الوصول";
    }

    if (telemetryEl) {
      telemetryEl.innerHTML =
        `<span class="device-live-chip">${isEn ? "Model" : "الموديل"}: ${modelName}</span>` +
        `<span class="device-live-chip">${isEn ? "Battery" : "البطارية"}: ${batTxt}</span>` +
        `<span class="device-live-chip">${isEn ? "Network" : "الشبكة"}: ${netTxt}</span>` +
        `<span class="device-live-chip">${isEn ? "Accessibility" : "إمكانية الوصول"}: ${
          a11yOn ? (isEn ? "Enabled" : "مفعّلة") : (isEn ? "Disabled" : "غير مفعّلة")
        }</span>`;
    }

    if (a11yBar) a11yBar.hidden = a11yOn;
    if (a11yTxt) {
      a11yTxt.textContent = isEn
        ? "Accessibility service is not enabled on this phone."
        : "خدمة إمكانية الوصول غير مفعّلة على الهاتف.";
    }
    if (a11yBtn) {
      a11yBtn.textContent = isEn
        ? "Open Accessibility Settings"
        : "فتح إعدادات إمكانية الوصول";
    }

    if (engineVal) {
      engineVal.textContent = isEn
        ? `Connected • ${info.model || "Android"} • ${batTxt}`
        : `متصل • ${info.model || "أندرويد"} • ${batTxt}`;
    }
  }

  function runLiveDeviceCheck() {
    const isEn = isLangEn();
    renderLiveLocalDeviceCard();
    const info = window.mooniHost.getDeviceInfo();
    const box = document.getElementById("dev-local-check-result");
    if (!box || !info || !info.ok) return;

    const modelName = `${info.manufacturer || ""} ${info.model || "Android"}`.trim();
    const a11yTxt = info.accessibilityEnabled
      ? isEn ? "Accessibility service is active" : "خدمة إمكانية الوصول نشطة"
      : isEn ? "Accessibility service is OFF" : "خدمة إمكانية الوصول متوقفة";

    box.hidden = false;
    box.textContent = isEn
      ? `Live check: ${modelName} (Android ${info.androidRelease}, SDK ${info.sdkInt}) • Battery ${info.batteryPercent}% • Network: ${info.networkType} • ${a11yTxt}.`
      : `فحص فعلي: ${modelName} (أندرويد ${info.androidRelease}، SDK ${info.sdkInt}) • البطارية ${info.batteryPercent}% • الشبكة: ${info.networkType} • ${a11yTxt}.`;

    recordAuditResult({
      status: "success",
      agentAr: "محرك الهاتف",
      agentEn: "Phone Engine",
      actionAr: "فحص بيانات الجهاز والبطارية والشبكة",
      actionEn: "Checked device, battery & network status",
      deviceAr: modelName,
      deviceEn: modelName,
      toolAr: "معلومات الجهاز",
      toolEn: "Device Info",
      approvalAr: "قراءة مباشرة",
      approvalEn: "Direct Read",
      resultAr: `ناجح — البطارية ${info.batteryPercent}% • ${a11yTxt}`,
      resultEn: `Success — Battery ${info.batteryPercent}% • ${a11yTxt}`,
      detailsAr: JSON.stringify(info, null, 2),
      detailsEn: JSON.stringify(info, null, 2),
    });

    showNotice(isEn ? "Device status refreshed" : "تم تحديث بيانات الجهاز الحية");
  }

  /* ---------- (2) تنفيذ أدوات الهاتف فعليًا في شاشة تفاصيل الأداة ---------- */
  function syncToolDetailsNativeRunner() {
    const runnerEl = document.getElementById("td-live-runner");
    if (!runnerEl) return;

    if (!isNativeApp) {
      runnerEl.hidden = true;
      return;
    }

    const toolId = typeof activeToolDetailsId === "string" ? activeToolDetailsId : "";
    const supportedPhoneTools = [
      "phone_screen_read",
      "phone_open_apps",
      "phone_tap_type",
    ];
    const isSupported = supportedPhoneTools.includes(toolId);
    runnerEl.hidden = !isSupported;
    if (!isSupported) return;

    const isEn = isLangEn();
    const info = window.mooniHost.getDeviceInfo();
    const a11yOn = Boolean(info && info.accessibilityEnabled);
    const openA11yBtn = document.getElementById("btn-td-open-a11y");
    const inp = document.getElementById("td-runner-input");
    const runBtn = document.getElementById("btn-td-run-tool");
    const badge = document.getElementById("td-runner-badge");

    if (openA11yBtn) {
      openA11yBtn.hidden = toolId === "phone_open_apps" ? true : a11yOn;
      openA11yBtn.textContent = isEn
        ? "Open Accessibility"
        : "فتح إعدادات الوصول";
    }

    if (badge) {
      badge.textContent = isEn ? "Live Android Execution" : "تنفيذ فعلي على الهاتف";
    }

    if (inp) {
      if (toolId === "phone_open_apps") {
        inp.placeholder = isEn ? "Package e.g. com.whatsapp" : "اسم الحزمة مثل: com.whatsapp";
        if (!inp.value) inp.value = "com.whatsapp";
      } else if (toolId === "phone_tap_type") {
        inp.placeholder = isEn ? "Text to type into active field..." : "اكتب نصًا لإدخاله في الحقل النشط...";
      } else {
        inp.placeholder = isEn ? "Optional max nodes (default 40)" : "الحد الأقصى للعناصر (افتراضي 40)";
      }
    }

    if (runBtn) {
      if (toolId === "phone_screen_read") {
        runBtn.textContent = isEn ? "Read Screen" : "قراءة الشاشة";
      } else if (toolId === "phone_open_apps") {
        runBtn.textContent = isEn ? "Open App" : "فتح التطبيق";
      } else {
        runBtn.textContent = isEn ? "Type Text" : "كتابة النص";
      }
    }
  }

  function executePhoneToolFromDetails() {
    const isEn = isLangEn();
    const toolId = typeof activeToolDetailsId === "string" ? activeToolDetailsId : "";
    const inp = document.getElementById("td-runner-input");
    const outEl = document.getElementById("td-runner-output");
    const val = (inp ? inp.value : "").trim();
    const info = window.mooniHost.getDeviceInfo();
    const devLabel = info && info.model ? info.model : "Android";

    let res = { ok: false, error: "Unsupported tool" };
    let actionAr = "تنفيذ أداة الهاتف";
    let actionEn = "Execute phone tool";

    if (toolId === "phone_screen_read") {
      actionAr = "قراءة عناصر الشاشة الحالية";
      actionEn = "Read active screen nodes";
      const maxN = parseInt(val, 10) || 40;
      res = window.mooniHost.readScreenTree(maxN);
    } else if (toolId === "phone_open_apps") {
      const pkg = resolvePackageFromCommand(val || "com.whatsapp");
      actionAr = `فتح التطبيق (${pkg})`;
      actionEn = `Open app (${pkg})`;
      res = window.mooniHost.openApp(pkg);
    } else if (toolId === "phone_tap_type") {
      actionAr = `كتابة نص عبر إمكانية الوصول`;
      actionEn = `Type text via Accessibility`;
      if (!val) {
        res = { ok: false, error: isEn ? "Please enter text first." : "يرجى إدخال نص أولًا." };
      } else {
        res = window.mooniHost.typeText(val, "", actionAr);
      }
    }

    if (outEl) {
      outEl.hidden = false;
      if (res.ok) {
        outEl.textContent =
          toolId === "phone_screen_read"
            ? `${isEn ? "Read" : "تمت قراءة"} ${res.count || 0} ${isEn ? "elements" : "عنصرًا"}:\n${JSON.stringify(
                (res.nodes || []).slice(0, 8),
                null,
                2
              )}`
            : `${isEn ? "Success:" : "نجح التنفيذ:"} ${JSON.stringify(res, null, 2)}`;
      } else {
        outEl.textContent = `${isEn ? "Failed:" : "تعذّر التنفيذ:"} ${res.error || res.code || "Error"}`;
      }
    }

    const isBlocked = res.code === "BLOCKED_SENSITIVE_SECRET";
    recordAuditResult({
      status: res.ok ? "success" : isBlocked ? "dangerous" : "failed",
      agentAr: "أدوات الهاتف",
      agentEn: "Phone Tools",
      actionAr,
      actionEn,
      deviceAr: devLabel,
      deviceEn: devLabel,
      toolAr: toolId,
      toolEn: toolId,
      approvalAr: res.ok ? "معتمدة" : "مرفوضة / غير متاحة",
      approvalEn: res.ok ? "Approved" : "Rejected / Unavailable",
      resultAr: res.ok ? "نجح التنفيذ على الهاتف" : `فشل: ${res.error || res.code || "تعذّر التنفيذ"}`,
      resultEn: res.ok ? "Executed on device" : `Failed: ${res.error || res.code || "Error"}`,
      detailsAr: JSON.stringify(res, null, 2),
      detailsEn: JSON.stringify(res, null, 2),
    });

    showNotice(
      res.ok
        ? isEn ? "Executed on phone via MooniNative" : "تم التنفيذ فعليًا على الهاتف"
        : res.error || (isEn ? "Action did not run" : "لم يتم تنفيذ الإجراء")
    );
  }

  /* ---------- (3) أوامر المحادثة والوكلاء والمهام («افتح واتساب» / «اكتب ...») ---------- */
  function interceptNativeChatCommand(userText) {
    if (!isNativeApp) return false;

    const trimmed = (userText || "").trim();
    if (!trimmed) return false;

    const isOpenCmd = /^(افتح|شغّل|شغل|open|launch)\b/i.test(trimmed);
    const isTypeCmd = /^(اكتب|أكتب|write|type)\s+/i.test(trimmed);
    if (!isOpenCmd && !isTypeCmd) return false;

    const isEn = isLangEn();
    const info = window.mooniHost.getDeviceInfo();
    const devLabel = info && info.model ? info.model : "Android";
    const agentName =
      typeof getActiveAgentObj === "function" && typeof getAgentDisplayName === "function"
        ? getAgentDisplayName(getActiveAgentObj())
        : isEn ? "Main Assistant" : "المساعد الرئيسي";

    if (isTypeCmd) {
      const textToType = extractWriteTextFromCommand(trimmed);
      const res = window.mooniHost.typeText(textToType, "", trimmed);

      if (typeof appendMessage === "function") {
        appendMessage("user", trimmed, isEn ? "You" : "أنت");
        appendMessage(
          "ai",
          res.ok
            ? isEn
              ? `Typed text into the active input field on ${devLabel}.`
              : `تمت كتابة النص في الحقل النشط على ${devLabel}.`
            : isEn
              ? `Could not type text: ${res.error || res.code || "Action blocked or failed"}.`
              : `تعذّر كتابة النص: ${res.error || res.code || "تم الحظر أو فشل التنفيذ"}.`,
          `${agentName} • MooniNative`
        );
      }

      const blocked = res.code === "BLOCKED_SENSITIVE_SECRET";
      recordAuditResult({
        status: res.ok ? "success" : blocked ? "dangerous" : res.code === "USER_REJECTED" ? "rejected" : "failed",
        agentAr: agentName,
        agentEn: agentName,
        actionAr: `أمر كتابة: «${textToType.slice(0, 40)}»`,
        actionEn: `Type command: "${textToType.slice(0, 40)}"`,
        deviceAr: devLabel,
        deviceEn: devLabel,
        toolAr: "لمس وكتابة (typeText)",
        toolEn: "Tap & Type (typeText)",
        approvalAr: res.ok ? "موافقة المستخدم: تمت" : "موافقة المستخدم: مرفوضة / محظورة",
        approvalEn: res.ok ? "User Approval: Granted" : "User Approval: Denied / Blocked",
        resultAr: res.ok ? "نجح — تمت الكتابة على الشاشة" : `فشل/حظر: ${res.error || res.code}`,
        resultEn: res.ok ? "Success — typed on screen" : `Blocked/Failed: ${res.error || res.code}`,
        detailsAr: JSON.stringify(res, null, 2),
        detailsEn: JSON.stringify(res, null, 2),
      });

      showNotice(
        res.ok
          ? isEn ? "Text typed via MooniNative" : "تمت كتابة النص فعليًا عبر MooniNative"
          : res.error || (isEn ? "Type action failed" : "تعذّر تنفيذ أمر الكتابة")
      );
      return true;
    }

    const pkgName = resolvePackageFromCommand(trimmed);
    const res = window.mooniHost.openApp(pkgName);

    if (typeof appendMessage === "function") {
      appendMessage("user", trimmed, isEn ? "You" : "أنت");
      appendMessage(
        "ai",
        res.ok
          ? isEn
            ? `Launched app (${pkgName}) on ${devLabel}.`
            : `تم فتح التطبيق (${pkgName}) على ${devLabel}.`
          : isEn
            ? `Failed to open app (${pkgName}): ${res.error || res.code || "App not found"}.`
            : `تعذّر فتح التطبيق (${pkgName}): ${res.error || res.code || "غير متاح"}.`,
        `${agentName} • MooniNative`
      );
    }

    recordAuditResult({
      status: res.ok ? "success" : res.code === "USER_REJECTED" ? "rejected" : "failed",
      agentAr: agentName,
      agentEn: agentName,
      actionAr: `فتح التطبيق: ${pkgName}`,
      actionEn: `Open app: ${pkgName}`,
      deviceAr: devLabel,
      deviceEn: devLabel,
      toolAr: "فتح التطبيقات (openApp)",
      toolEn: "Open Apps (openApp)",
      approvalAr: res.ok ? "تم التنفيذ" : "مرفوض / غير متاح",
      approvalEn: res.ok ? "Executed" : "Rejected / Unavailable",
      resultAr: res.ok ? `نجح — تم فتح ${pkgName}` : `فشل: ${res.error || res.code || "تعذّر الفتح"}`,
      resultEn: res.ok ? `Success — opened ${pkgName}` : `Failed: ${res.error || res.code || "Error"}`,
      detailsAr: JSON.stringify(res, null, 2),
      detailsEn: JSON.stringify(res, null, 2),
    });

    showNotice(
      res.ok
        ? isEn ? `Opened ${pkgName}` : `تم فتح ${pkgName}`
        : res.error || (isEn ? `Could not open ${pkgName}` : `تعذّر فتح ${pkgName}`)
    );
    return true;
  }

  // اعتراض إرسال أوامر «افتح ...» و«اكتب ...» في المحادثة داخل التطبيق فقط
  document.addEventListener(
    "submit",
    (e) => {
      if (!isNativeApp) return;
      const form = e.target;
      if (!form || !form.closest("#screen-home")) return;
      const inputEl =
        form.querySelector("textarea, input[type='text']") ||
        document.getElementById("chat-input");
      if (!inputEl) return;

      const text = (inputEl.value || "").trim();
      if (!/^(افتح|شغّل|شغل|open|launch|اكتب|أكتب|write|type)\b/i.test(text)) {
        return;
      }

      e.preventDefault();
      e.stopImmediatePropagation();
      inputEl.value = "";
      inputEl.style.height = "auto";
      const welcome = document.getElementById("welcome-state");
      if (welcome) welcome.hidden = true;
      interceptNativeChatCommand(text);
    },
    true
  );

  // ربط تشغيل الوكيل أو المهمة لأوامر «افتح ...» و«اكتب ...» داخل التطبيق فقط
  document.addEventListener(
    "click",
    (e) => {
      if (!isNativeApp) return;

      if (e.target.closest('[data-action="local-engine-check"]')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        runLiveDeviceCheck();
        return;
      }

      if (e.target.closest('[data-action="open-accessibility-settings"], #btn-open-a11y-settings, #btn-td-open-a11y')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        window.mooniHost.openAccessibilitySettings();
        return;
      }

      if (e.target.closest('[data-action="td-execute-native-tool"]')) {
        e.preventDefault();
        e.stopImmediatePropagation();
        executePhoneToolFromDetails();
        return;
      }

      const runAgentBtn = e.target.closest("[data-run-agent]");
      if (runAgentBtn && typeof appState !== "undefined" && Array.isArray(appState.agents)) {
        const ag = appState.agents.find((a) => a.id === runAgentBtn.dataset.runAgent);
        const cmdSource = `${ag ? ag.name : ""} ${ag ? ag.desc : ""} ${ag ? ag.instructions : ""}`;
        if (/(افتح|شغّل|شغل|open|launch|واتساب|whatsapp|اكتب|type)/i.test(cmdSource)) {
          const matchedCmd =
            cmdSource.match(/(?:افتح|شغّل|شغل|open|launch)\s+[^\n.،]+/i)?.[0] ||
            cmdSource.match(/(?:اكتب|type)\s+[^\n.،]+/i)?.[0] ||
            "افتح واتساب";
          setTimeout(() => {
            interceptNativeChatCommand(matchedCmd);
          }, 120);
        }
      }

      const allowHubTaskBtn = e.target.closest("[data-hub-task-allow]");
      if (allowHubTaskBtn && typeof appState !== "undefined" && Array.isArray(appState.hubTasks)) {
        const task = appState.hubTasks.find((t) => t.id === allowHubTaskBtn.dataset.hubTaskAllow);
        const rawPrompt = task ? `${task.titleAr || ""} ${task.linkedPromptAr || ""}` : "";
        if (/(افتح|شغّل|شغل|open|launch|اكتب|type)/i.test(rawPrompt)) {
          const cmd =
            rawPrompt.match(/(?:افتح|شغّل|شغل|open|launch)\s+[^\n.،]+/i)?.[0] ||
            rawPrompt.match(/(?:اكتب|type)\s+[^\n.،]+/i)?.[0] ||
            "";
          if (cmd) {
            interceptNativeChatCommand(cmd);
          }
        }
      }

      if (e.target.closest("[data-open-tool-details]")) {
        setTimeout(syncToolDetailsNativeRunner, 40);
      }

      if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
        setTimeout(() => {
          renderLiveLocalDeviceCard();
          syncToolDetailsNativeRunner();
        }, 0);
      }
    },
    true
  );

  function refreshNativeIntegration() {
    if (!isNativeApp) return;
    renderLiveLocalDeviceCard();
    syncToolDetailsNativeRunner();
  }

  document.addEventListener("DOMContentLoaded", refreshNativeIntegration);
  window.addEventListener("mooni:native-ready", refreshNativeIntegration);
  window.addEventListener("focus", refreshNativeIntegration);

  if (document.readyState !== "loading") {
    refreshNativeIntegration();
  }
})();
