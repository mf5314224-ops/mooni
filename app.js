/* =========================================================
   الحالة العامة للواجهة (تُستخدم في الجزء 6أ وتكملتها في 6ب)
   ========================================================= */
const appState = {
  currentScreen: "home",
  previousScreen: "home",
  model: "نموذج برو 2.5",
  thinking: "تفكير متوسط",
  policy: "دايمًا اسأل",
  isMuted: false,
  isSpeaker: true,
  callSeconds: 18,
  callTimerId: null,
};

const screens = document.querySelectorAll(".screen");
const chatViewport = document.getElementById("chat-viewport");
const welcomeState = document.getElementById("welcome-state");
const chatMessages = document.getElementById("chat-messages");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");

/* =========================================================
   إدارة التنقل بين الشاشات والنوافذ المنبثقة
   ========================================================= */
function openOverlay(id) {
  const el = document.getElementById(id);
  if (el) el.hidden = false;
}

function closeOverlay(id) {
  const el = document.getElementById(id);
  if (el) el.hidden = true;
}

function navigateTo(targetName) {
  const nextScreen = document.getElementById(`screen-${targetName}`);
  if (!nextScreen) return;

  if (appState.currentScreen !== targetName) {
    appState.previousScreen = appState.currentScreen;
    appState.currentScreen = targetName;
  }

  screens.forEach((screen) => {
    const isTarget = screen === nextScreen;
    screen.hidden = !isTarget;
    screen.classList.toggle("screen--active", isTarget);
  });

  const body = nextScreen.querySelector(".screen-body");
  if (body) body.scrollTop = 0;

  if (typeof window.onScreenEntered === "function") {
    window.onScreenEntered(targetName);
  }
}

/* =========================================================
   منطق المحادثة (إرسال، رد تجريبي، ومحادثة جديدة)
   ========================================================= */
function getNowTime() {
  return new Date().toLocaleTimeString("ar-EG", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function appendMessage(role, text, metaText, attachment = null) {
  const wrapper = document.createElement("div");
  wrapper.className = `msg msg--${role}`;

  const bubble = document.createElement("div");
  bubble.className = "msg__bubble";

  if (attachment && attachment.name) {
    const tag = document.createElement("div");
    tag.className = "msg__attachment";
    const icon = attachment.kind === "file" ? "📎" : "🖼️";
    tag.textContent = `${icon} ${attachment.name}`;
    bubble.appendChild(tag);
  }

  if (text) {
    const textEl = document.createElement("div");
    textEl.textContent = text;
    bubble.appendChild(textEl);
  }

  const meta = document.createElement("div");
  meta.className = "msg__meta";
  meta.textContent = metaText;

  wrapper.append(bubble, meta);
  chatMessages.appendChild(wrapper);
  chatViewport.scrollTop = chatViewport.scrollHeight;
}

function buildDemoReply(userText, attachment = null) {
  const isFile = Boolean(attachment && attachment.kind === "file");
  const attachName = attachment ? attachment.name : "";
  const attachLabel = isFile ? "الملف المرفق" : "الصورة المرفقة";

  if (attachName && !userText) {
    return (
      `تم استلام ${attachLabel}: «${attachName}».\n` +
      `هذا رد تجريبي من الواجهة باستخدام (${appState.model} • ${appState.thinking}).`
    );
  }

  const attachSuffix = attachName
    ? `\n(تمت مراجعة ${attachLabel}: «${attachName}»)`
    : "";

  if (userText.includes("مهمة") || userText.includes("خطوات")) {
    return (
      `تم استلام طلبك. سأجهّز خطة تنفيذ مرتبة خطوة بخطوة مع الالتزام بسياسة التأكيد الحالية («${appState.policy}»).${attachSuffix}\n` +
      `يمكنك الضغط على «عرض مهمة تجريبية» بالأعلى لمعاينة شاشة الخطوات والتفاصيل.`
    );
  }

  if (userText.includes("خطة") || userText.includes("يومي")) {
    return (
      "إليك ترتيب مقترح وسريع ليومك:\n" +
      "1. إنهاء المهمة الأهم خلال أول 90 دقيقة.\n" +
      "2. مراجعة الرسائل والملاحظات في وقت محدد.\n" +
      `3. تخصيص 20 دقيقة آخر اليوم لتلخيص ما أُنجز وتجهيز الغد.${attachSuffix}`
    );
  }

  const attachInline = attachName ? ` (مع ${attachLabel}: «${attachName}»)` : "";
  return (
    `وصلت رسالتك: «${userText}»${attachInline}.\n` +
    `هذا رد تجريبي من الواجهة باستخدام (${appState.model} • ${appState.thinking}).`
  );
}

function sendChatMessage(rawText = "") {
  const text = (typeof rawText === "string" ? rawText : "").trim();
  const attachment = appState.attachedItem ? { ...appState.attachedItem } : null;
  if (!text && !attachment) return;

  if (welcomeState) welcomeState.hidden = true;
  appendMessage("user", text, `أنت • ${getNowTime()}`, attachment);

  clearAttachment();
  chatInput.value = "";
  chatInput.style.height = "auto";

  setTimeout(() => {
    const reply = buildDemoReply(text, attachment);
    appendMessage("ai", reply, `${appState.model} • ${getNowTime()}`);
  }, 420);
}

function startNewChat() {
  chatMessages.innerHTML = "";
  clearAttachment();
  if (welcomeState) welcomeState.hidden = false;
  chatInput.value = "";
  chatInput.style.height = "auto";
  navigateTo("home");
  chatInput.focus();
}

/* =========================================================
   أحداث المحادثة، التنقل، الشريط الجانبي، وقائمة الزائد
   ========================================================= */
chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  sendChatMessage(chatInput.value);
});

chatInput.addEventListener("input", () => {
  chatInput.style.height = "auto";
  chatInput.style.height = `${Math.min(chatInput.scrollHeight, 112)}px`;
});

chatInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendChatMessage(chatInput.value);
  }
});

document.addEventListener("click", (e) => {
  // إغلاق الشريط الجانبي أو اللوحة السفلية عند الضغط على الخلفية المعتمة
  if (
    e.target.classList.contains("drawer-backdrop") ||
    e.target.classList.contains("sheet-backdrop")
  ) {
    e.target.hidden = true;
    return;
  }

  const closeBtn = e.target.closest("[data-close-overlay]");
  if (closeBtn) closeOverlay(closeBtn.dataset.closeOverlay);

  const navBtn = e.target.closest("[data-nav]");
  if (navBtn) {
    navigateTo(navBtn.dataset.nav);
    return;
  }

  const backBtn = e.target.closest("[data-back]");
  if (backBtn) {
    const fallback = backBtn.dataset.back || "home";
    const dest =
      appState.previousScreen && appState.previousScreen !== appState.currentScreen
        ? appState.previousScreen
        : fallback;
    navigateTo(dest);
    return;
  }

  const promptBtn = e.target.closest("[data-prompt]");
  if (promptBtn) {
    sendChatMessage(promptBtn.dataset.prompt);
    return;
  }

  const actionBtn = e.target.closest("[data-action]");
  if (!actionBtn) return;

  const action = actionBtn.dataset.action;
  if (action === "open-sidebar") openOverlay("drawer-sidebar");
  else if (action === "open-plus-menu") openOverlay("sheet-plus-menu");
  else if (action === "new-chat") startNewChat();
});

// [نهاية الجزء 6أ — سيستكمل الجزء 6ب اختيار النموذج ومستوى التفكير، شاشة التأكيد، والمكالمة الصوتية وإغلاق app.js]
/* =========================================================
   تحديث واجهة النموذج النشط ومستوى التفكير
   ========================================================= */
function syncModelUI() {
  const topModel = document.getElementById("active-model-label");
  const topThinking = document.getElementById("active-thinking-label");
  const settingsSub = document.getElementById("settings-active-model-sub");
  const modelsName = document.getElementById("models-screen-active-name");
  const modelsThinking = document.getElementById("models-screen-active-thinking");

  if (topModel) topModel.textContent = appState.model;
  if (topThinking) topThinking.textContent = appState.thinking;
  if (settingsSub) settingsSub.textContent = `${appState.model} • ${appState.thinking}`;
  if (modelsName) modelsName.textContent = appState.model;
  if (modelsThinking) modelsThinking.textContent = appState.thinking;

  document.querySelectorAll("[data-select-model]").forEach((btn) => {
    const selected = btn.dataset.selectModel === appState.model;
    btn.classList.toggle("is-selected", selected);
    btn.setAttribute("aria-checked", String(selected));
  });

  document.querySelectorAll("[data-select-thinking]").forEach((btn) => {
    const selected = btn.dataset.selectThinking === appState.thinking;
    btn.classList.toggle("is-selected", selected);
    btn.setAttribute("aria-checked", String(selected));
  });
}

/* =========================================================
   تحديث واجهة سياسة تأكيد التحكم بالهاتف
   (دايمًا اسأل / المهمة دي / دايمًا تخطي — حالة واجهة فقط)
   ========================================================= */
function syncPolicyUI() {
  const homeLabel = document.getElementById("home-confirm-policy-label");
  const plusLabel = document.getElementById("plus-confirm-policy-label");
  const settingsSub = document.getElementById("settings-policy-sub");
  const phoneLabel = document.getElementById("phone-control-policy-label");
  const taskLabel = document.getElementById("task-policy-label");

  if (homeLabel) homeLabel.textContent = appState.policy;
  if (plusLabel) plusLabel.textContent = appState.policy;
  if (settingsSub) settingsSub.textContent = `التأكيد: ${appState.policy}`;
  if (phoneLabel) phoneLabel.textContent = appState.policy;
  if (taskLabel) taskLabel.textContent = appState.policy;

  document.querySelectorAll("[data-select-policy]").forEach((btn) => {
    const selected = btn.dataset.selectPolicy === appState.policy;
    btn.classList.toggle("is-selected", selected);
    btn.setAttribute("aria-checked", String(selected));
  });
}

/* =========================================================
   أحداث فتح وتحديث اختيار النموذج، مستوى التفكير، وسياسة التأكيد
   ========================================================= */
document.addEventListener("click", (e) => {
  const actionBtn = e.target.closest("[data-action]");
  if (actionBtn) {
    const action = actionBtn.dataset.action;
    if (action === "open-model-picker") {
      syncModelUI();
      openOverlay("sheet-model-picker");
      return;
    }
    if (action === "open-confirm-policy") {
      closeOverlay("sheet-plus-menu");
      syncPolicyUI();
      openOverlay("modal-confirm-policy");
      return;
    }
  }

  const modelBtn = e.target.closest("[data-select-model]");
  if (modelBtn) {
    appState.model = modelBtn.dataset.selectModel;
    syncModelUI();
    return;
  }

  const thinkingBtn = e.target.closest("[data-select-thinking]");
  if (thinkingBtn) {
    appState.thinking = thinkingBtn.dataset.selectThinking;
    syncModelUI();
    return;
  }

  const policyBtn = e.target.closest("[data-select-policy]");
  if (policyBtn) {
    appState.policy = policyBtn.dataset.selectPolicy;
    syncPolicyUI();
  }
});

syncModelUI();
syncPolicyUI();

// [نهاية الجزء 6ب-1 — سيستكمل الجزء 6ب-2 منطق المكالمة الصوتية وإشعار الأزرار الشكلية وإغلاق app.js]
/* =========================================================
   واجهة المكالمة الصوتية (المؤقّت + كتم / سماعة / إنهاء)
   ========================================================= */
const voiceTimerEl = document.getElementById("voice-call-timer");
const voiceOrbWrap = document.getElementById("voice-orb-wrap");
const voiceStatusLabel = document.getElementById("voice-status-label");
const transcriptSubEl = document.querySelector("#screen-call-transcript .top-bar__sub");

function formatCallTime(totalSeconds) {
  const mins = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const secs = String(totalSeconds % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function updateCallTimerUI() {
  const formatted = formatCallTime(appState.callSeconds);
  if (voiceTimerEl) voiceTimerEl.textContent = formatted;
  if (transcriptSubEl) transcriptSubEl.textContent = `مكالمة نشطة • ${formatted}`;
}

function startCallTimer() {
  if (appState.callTimerId) return;
  updateCallTimerUI();
  appState.callTimerId = setInterval(() => {
    appState.callSeconds += 1;
    updateCallTimerUI();
  }, 1000);
}

function stopCallTimer(reset = false) {
  if (appState.callTimerId) {
    clearInterval(appState.callTimerId);
    appState.callTimerId = null;
  }
  if (reset) {
    appState.callSeconds = 0;
    updateCallTimerUI();
  }
}

function syncVoiceCallUI() {
  if (voiceOrbWrap) {
    voiceOrbWrap.classList.toggle("is-muted", appState.isMuted);
  }
  if (voiceStatusLabel) {
    voiceStatusLabel.textContent = appState.isMuted
      ? "الميكروفون مكتوم"
      : "جارٍ الاستماع إليك...";
  }

  document.querySelectorAll('[data-toggle-state="muted"]').forEach((btn) => {
    btn.classList.toggle("is-active", appState.isMuted);
    btn.setAttribute("aria-pressed", String(appState.isMuted));
  });

  document.querySelectorAll('[data-toggle-state="speaker"]').forEach((btn) => {
    btn.classList.toggle("is-active", appState.isSpeaker);
    btn.setAttribute("aria-pressed", String(appState.isSpeaker));
  });
}

function endVoiceCall() {
  stopCallTimer(true);
  appState.isMuted = false;
  appState.isSpeaker = true;
  syncVoiceCallUI();
  navigateTo("home");
}

window.onScreenEntered = (screenName) => {
  const inCallFlow =
    screenName === "voice-call" ||
    screenName === "call-transcript" ||
    screenName === "call-settings";

  if (screenName === "voice-call") {
    syncVoiceCallUI();
    startCallTimer();
  } else if (!inCallFlow) {
    stopCallTimer(false);
  }
};

document.addEventListener("click", (e) => {
  const toggleBtn = e.target.closest("[data-toggle-state]");
  if (toggleBtn) {
    const kind = toggleBtn.dataset.toggleState;
    if (kind === "muted") appState.isMuted = !appState.isMuted;
    if (kind === "speaker") appState.isSpeaker = !appState.isSpeaker;
    syncVoiceCallUI();
    return;
  }

  const endBtn = e.target.closest('[data-action="end-call"]');
  if (endBtn) endVoiceCall();
});

syncVoiceCallUI();
updateCallTimerUI();

// [نهاية الجزء 6ب-2 — سيستكمل الجزء الأخير إشعار الأزرار الشكلية ومفاتيح الاختصار وإغلاق app.js]
/* =========================================================
   مزامنة واجهة تنفيذ المهمة وتفاصيلها + الطرفية (شكل فقط)
   ========================================================= */
const uiToastEl = document.getElementById("ui-toast");
let toastTimerId = null;

function showUiOnlyToast(message = "عنصر شكلي للعرض فقط") {
  if (!uiToastEl) return;
  uiToastEl.textContent = message;
  uiToastEl.hidden = false;
  clearTimeout(toastTimerId);
  toastTimerId = setTimeout(() => {
    uiToastEl.hidden = true;
  }, 1600);
}

function syncTaskScreensUI() {
  const detailsModelSub = document.querySelector(
    "#screen-task-details .list-card .list-row__subtitle"
  );
  if (detailsModelSub) {
    detailsModelSub.textContent = `${appState.model} • ${appState.thinking}`;
  }

  const taskPolicyBadge = document.getElementById("task-policy-label");
  if (taskPolicyBadge) {
    taskPolicyBadge.textContent = appState.policy;
  }

  const termViewport = document.querySelector("#screen-terminal .terminal-viewport");
  if (termViewport) {
    termViewport.scrollTop = termViewport.scrollHeight;
  }
}

/* توسيع معالج الدخول للشاشات دون إلغاء منطق المكالمة في الجزء 6ب-2 */
const prevOnScreenEntered = window.onScreenEntered;
window.onScreenEntered = (screenName) => {
  if (typeof prevOnScreenEntered === "function") {
    prevOnScreenEntered(screenName);
  }
  if (
    screenName === "task-run" ||
    screenName === "task-details" ||
    screenName === "terminal"
  ) {
    syncTaskScreensUI();
  }
};

/* إبقاء أزرار الطرفية وباقي الأزرار الشكلية بدون تنفيذ فعلي */
document.addEventListener("click", (e) => {
  const uiOnlyEl = e.target.closest('[data-ui-only="true"]');
  if (!uiOnlyEl) return;

  if (uiOnlyEl.tagName === "INPUT" && uiOnlyEl.type === "checkbox") {
    showUiOnlyToast("مفتاح شكلي للعرض فقط");
    return;
  }

  e.preventDefault();
  const inTerminal = Boolean(uiOnlyEl.closest("#screen-terminal"));
  showUiOnlyToast(inTerminal ? "الطرفية للعرض الشكلي فقط" : "زر شكلي للعرض فقط");
});

/* إغلاق أي نافذة أو قائمة مفتوحة بزر Escape */
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  ["drawer-sidebar", "sheet-plus-menu", "sheet-model-picker", "modal-confirm-policy"].forEach(
    (id) => closeOverlay(id)
  );
});

/* =========================================================
   تهيئة التطبيق عند التحميل
   ========================================================= */
function initApp() {
  syncModelUI();
  syncPolicyUI();
  syncVoiceCallUI();
  syncTaskScreensUI();
  navigateTo("home");
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}

/* =========================================================
   تشغيل أزرار «صور» و«كاميرا» و«ملف» في قائمة الزائد (+)
   ========================================================= */
appState.attachedItem = null;

const imageFileInput = document.getElementById("image-file-input");
const cameraFileInput = document.getElementById("camera-file-input");
const anyFileInput = document.getElementById("any-file-input");
const attachmentBar = document.getElementById("attachment-bar");
const attachmentIconEl = document.querySelector("#attachment-bar .attachment-chip__icon");
const attachmentNameEl = document.getElementById("attachment-name");
const removeAttachmentBtn = document.getElementById("btn-remove-attachment");
const defaultImageIconHTML = attachmentIconEl ? attachmentIconEl.innerHTML : "🖼️";

function clearAttachment() {
  appState.attachedItem = null;
  if (attachmentNameEl) attachmentNameEl.textContent = "";
  if (attachmentIconEl) attachmentIconEl.innerHTML = defaultImageIconHTML;
  if (attachmentBar) attachmentBar.hidden = true;
  if (imageFileInput) imageFileInput.value = "";
  if (cameraFileInput) cameraFileInput.value = "";
  if (anyFileInput) anyFileInput.value = "";
}

function setAttachment(name, kind) {
  appState.attachedItem = { name, kind };

  if (attachmentIconEl) {
    if (kind === "file") {
      attachmentIconEl.textContent = "📎";
    } else {
      attachmentIconEl.innerHTML = defaultImageIconHTML;
    }
  }

  if (attachmentNameEl) attachmentNameEl.textContent = name;
  if (removeAttachmentBtn) {
    removeAttachmentBtn.setAttribute(
      "aria-label",
      kind === "file" ? "إزالة الملف المرفق" : "إزالة الصورة المرفقة"
    );
  }
  if (attachmentBar) attachmentBar.hidden = false;
}

function handleSelectedImage(inputEl, isCamera = false) {
  closeOverlay("sheet-plus-menu");

  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;

  if (file.type && !file.type.startsWith("image/")) {
    inputEl.value = "";
    showUiOnlyToast(
      isCamera ? "يرجى التقاط أو اختيار صورة فقط" : "يرجى اختيار ملف صورة فقط"
    );
    return;
  }

  const fileName =
    file.name || (isCamera ? `camera-${Date.now()}.jpg` : `image-${Date.now()}.jpg`);
  setAttachment(fileName, "image");
  inputEl.value = "";
}

function handleSelectedFile(inputEl) {
  closeOverlay("sheet-plus-menu");

  const file = inputEl && inputEl.files && inputEl.files[0];
  if (!file) return;

  const fileName = file.name || `file-${Date.now()}`;
  setAttachment(fileName, "file");
  inputEl.value = "";
}

document.addEventListener("click", (e) => {
  const actionBtn = e.target.closest(
    '#btn-pick-image, [data-action="pick-image"], ' +
      '#btn-capture-camera, [data-action="capture-camera"], ' +
      '#btn-pick-file, [data-action="pick-file"]'
  );
  if (!actionBtn) return;

  closeOverlay("sheet-plus-menu");

  const action = actionBtn.dataset.action;
  if (action === "pick-file" || actionBtn.id === "btn-pick-file") {
    if (anyFileInput) anyFileInput.click();
  } else if (action === "capture-camera" || actionBtn.id === "btn-capture-camera") {
    if (cameraFileInput) cameraFileInput.click();
  } else if (action === "pick-image" || actionBtn.id === "btn-pick-image") {
    if (imageFileInput) imageFileInput.click();
  }
});

if (imageFileInput) {
  imageFileInput.addEventListener("change", () =>
    handleSelectedImage(imageFileInput, false)
  );
  imageFileInput.addEventListener("cancel", () => closeOverlay("sheet-plus-menu"));
}

if (cameraFileInput) {
  cameraFileInput.addEventListener("change", () =>
    handleSelectedImage(cameraFileInput, true)
  );
  cameraFileInput.addEventListener("cancel", () => closeOverlay("sheet-plus-menu"));
}

if (anyFileInput) {
  anyFileInput.addEventListener("change", () => handleSelectedFile(anyFileInput));
  anyFileInput.addEventListener("cancel", () => closeOverlay("sheet-plus-menu"));
}

if (removeAttachmentBtn) {
  removeAttachmentBtn.addEventListener("click", clearAttachment);
}

/* =========================================================
   تشغيل زر «إنشاء صور» في قائمة الزائد (+)
   ========================================================= */
document.addEventListener("click", (e) => {
  const createImageBtn = e.target.closest(
    '#btn-create-image, [data-action="create-image"]'
  );
  if (!createImageBtn) return;

  closeOverlay("sheet-plus-menu");
  if (appState.currentScreen !== "home") navigateTo("home");

  if (chatInput) {
    const prefix = appState.lang === "en" ? "Create an image: " : "أنشئ صورة: ";
    chatInput.value = prefix;
    chatInput.style.height = "auto";
    chatInput.style.height = `${Math.min(chatInput.scrollHeight, 112)}px`;
    chatInput.focus();
    if (typeof chatInput.setSelectionRange === "function") {
      chatInput.setSelectionRange(prefix.length, prefix.length);
    }
  }
});

/* =========================================================
   تشغيل زر «المظهر» في الإعدادات (داكن / فاتح + حفظ تلقائي)
   ========================================================= */
const THEME_STORAGE_KEY = "mooni_theme";

function readSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "light" ? "light" : "dark";
  } catch (_) {
    return "dark";
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

function applyTheme(theme, persist = false) {
  const nextTheme = theme === "light" ? "light" : "dark";
  const isLight = nextTheme === "light";

  appState.theme = nextTheme;
  document.documentElement.dataset.theme = nextTheme;

  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) {
    themeMeta.setAttribute("content", isLight ? "#eef2f8" : "#090B10");
  }

  const themeBtn = document.getElementById("btn-toggle-theme");
  const themeBadge = document.getElementById("theme-badge");
  const themeSubtitle = document.getElementById("theme-subtitle");

  if (themeBtn) themeBtn.setAttribute("aria-pressed", String(isLight));
  if (themeBadge) themeBadge.textContent = isLight ? "فاتح" : "داكن";
  if (themeSubtitle) {
    themeSubtitle.textContent = isLight ? "فاتح زجاجي مريح" : "داكن زجاجي (افتراضي)";
  }

  if (persist) saveTheme(nextTheme);
}

document.addEventListener("click", (e) => {
  const toggleThemeBtn = e.target.closest(
    '#btn-toggle-theme, [data-action="toggle-theme"]'
  );
  if (!toggleThemeBtn) return;

  const nextTheme = appState.theme === "light" ? "dark" : "light";
  applyTheme(nextTheme, true);
});

applyTheme(readSavedTheme(), false);

/* =========================================================
   تشغيل زر «حول التطبيق» في الإعدادات
   ========================================================= */
document.addEventListener("click", (e) => {
  const aboutBtn = e.target.closest('#btn-open-about, [data-action="open-about"]');
  if (!aboutBtn) return;

  openOverlay("modal-about-app");
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-about-app");
  }
});

/* =========================================================
   تشغيل عناصر سجل المحادثات الأربعة في الشريط الجانبي
   ========================================================= */
appState.activeHistoryId = null;

const HISTORY_CONVERSATIONS = {
  "daily-plan": {
    userText: "رتّب لي مهام اليوم حسب الأولوية بشكل واضح ومختصر.",
    userMeta: "أنت • 10:30 ص",
    aiText:
      "إليك ترتيب مقترح لمهام اليوم:\n" +
      "1. إنهاء المهمة الأساسية ذات الأولوية القصوى خلال أول 90 دقيقة.\n" +
      "2. مراجعة الرسائل والملاحظات العاجلة في وقت محدد دون تشتيت.\n" +
      "3. تنفيذ المهام المتوسطة بعد استراحة قصيرة.\n" +
      "4. تخصيص 15 دقيقة آخر اليوم لمراجعة ما أُنجز وتجهيز خطة الغد.",
    aiMeta: "نموذج برو 2.5 • 10:30 ص",
  },
  "phone-control": {
    userText: "عايز أراجع إعدادات التحكم بالهاتف وأتأكد إن الأمان والتأكيد شغالين صح.",
    userMeta: "أنت • منذ ساعتين",
    aiText:
      "إعدادات الأمان مضبوطة بشكل سليم:\n" +
      "• خدمة إمكانية الوصول متصلة وجاهزة.\n" +
      "• سياسة التأكيد مضبوطة لطلب موافقتك قبل التنفيذ.\n" +
      "• التأكيد الإلزامي مفعّل للإجراءات الحساسة مثل إرسال الرسائل أو الحذف أو تعديل الإعدادات.",
    aiMeta: "نموذج برو 2.5 • منذ ساعتين",
  },
  "models-compare": {
    userText: "إيه الفرق العملي بين النماذج المحلية على الجهاز والنماذج السحابية؟",
    userMeta: "أنت • أمس",
    aiText:
      "الفرق العملي باختصار:\n" +
      "• النماذج السحابية (برو 2.5 وفلاش 2.5): أقوى في التحليل العميق والسياق الطويل والمهام المعقدة، وتحتاج اتصالًا بالإنترنت.\n" +
      "• النماذج المحلية (1.7B و0.6B): تعمل بدون إنترنت بخصوصية كاملة وتوفير للبيانات، ومناسبة للمهام اليومية السريعة.",
    aiMeta: "نموذج برو 2.5 • أمس",
  },
  "voice-summary": {
    userText: "لخّص لي أهم النقاط اللي اتفقنا عليها في المكالمة الصوتية الأخيرة.",
    userMeta: "أنت • الأسبوع الماضي",
    aiText:
      "ملخص المكالمة الصوتية:\n" +
      "• مراجعة خطوات المهمة قبل البدء والالتزام بالتأكيد قبل أي تعديل.\n" +
      "• إنجاز 3 خطوات من أصل 4 وفحص الملفات الأساسية.\n" +
      "• مراجعة الوقت والملفات المتأثرة من شاشة تفاصيل المهمة قبل الحفظ النهائي.",
    aiMeta: "نموذج فلاش 2.5 • الأسبوع الماضي",
  },
};

function setActiveHistoryItem(historyId) {
  appState.activeHistoryId = historyId || null;
  document.querySelectorAll(".history-item[data-history-id]").forEach((btn) => {
    const isActive = Boolean(historyId) && btn.dataset.historyId === historyId;
    btn.classList.toggle("history-item--active", isActive);
    btn.setAttribute("aria-current", isActive ? "true" : "false");
  });
}

function openHistoryConversation(historyId) {
  const thread = HISTORY_CONVERSATIONS[historyId];
  if (!thread) return;

  setActiveHistoryItem(historyId);
  closeOverlay("drawer-sidebar");
  navigateTo("home");

  if (welcomeState) welcomeState.hidden = true;
  if (chatMessages) chatMessages.innerHTML = "";

  appendMessage("user", thread.userText, thread.userMeta);
  appendMessage("ai", thread.aiText, thread.aiMeta);
}

document.addEventListener("click", (e) => {
  const historyBtn = e.target.closest(".history-item[data-history-id]");
  if (historyBtn) {
    openHistoryConversation(historyBtn.dataset.historyId);
    return;
  }

  const newChatBtn = e.target.closest('[data-action="new-chat"]');
  if (newChatBtn) {
    setActiveHistoryItem(null);
  }
});

/* =========================================================
   تشغيل بطاقة ونافذة «حساب المستخدم» (تعديل + حفظ في localStorage)
   ========================================================= */
const ACCOUNT_STORAGE_KEY = "mooni_user_account";
const VALID_ACCOUNT_MODES = ["محلي فقط", "سحابي فقط", "محلي + سحابي"];
const DEFAULT_ACCOUNT = {
  name: "حساب المستخدم",
  mode: "محلي + سحابي",
};

function readSavedAccount() {
  try {
    const raw = localStorage.getItem(ACCOUNT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_ACCOUNT };
    const parsed = JSON.parse(raw);
    const name =
      typeof parsed.name === "string" && parsed.name.trim()
        ? parsed.name.trim()
        : DEFAULT_ACCOUNT.name;
    const mode = VALID_ACCOUNT_MODES.includes(parsed.mode)
      ? parsed.mode
      : DEFAULT_ACCOUNT.mode;
    return { name, mode };
  } catch (_) {
    return { ...DEFAULT_ACCOUNT };
  }
}

function saveAccount(account) {
  try {
    localStorage.setItem(ACCOUNT_STORAGE_KEY, JSON.stringify(account));
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

function getAvatarLetter(name) {
  const clean = (name || "").trim();
  return clean ? Array.from(clean)[0] : "ح";
}

appState.account = readSavedAccount();
let draftAccountMode = appState.account.mode;

const accountForm = document.getElementById("account-form");
const accountNameInput = document.getElementById("account-name-input");
const accountModalAvatar = document.getElementById("account-modal-avatar");
const sidebarUserAvatar = document.getElementById("sidebar-user-avatar");
const sidebarUserName = document.getElementById("sidebar-user-name");
const sidebarUserMode = document.getElementById("sidebar-user-mode");

function syncAccountCardUI() {
  const { name, mode } = appState.account;
  const letter = getAvatarLetter(name);

  if (sidebarUserAvatar) sidebarUserAvatar.textContent = letter;
  if (sidebarUserName) sidebarUserName.textContent = name;
  if (sidebarUserMode) sidebarUserMode.textContent = `الوضع: ${mode}`;
}

function syncAccountModalModes(selectedMode) {
  document.querySelectorAll("[data-account-mode]").forEach((btn) => {
    const isSelected = btn.dataset.accountMode === selectedMode;
    btn.classList.toggle("is-selected", isSelected);
    btn.setAttribute("aria-checked", String(isSelected));
  });
}

function openAccountModal() {
  draftAccountMode = appState.account.mode;
  if (accountNameInput) accountNameInput.value = appState.account.name;
  if (accountModalAvatar) {
    accountModalAvatar.textContent = getAvatarLetter(appState.account.name);
  }
  syncAccountModalModes(draftAccountMode);
  openOverlay("modal-user-account");
  if (accountNameInput) accountNameInput.focus();
}

if (accountNameInput) {
  accountNameInput.addEventListener("input", () => {
    if (accountModalAvatar) {
      accountModalAvatar.textContent = getAvatarLetter(
        accountNameInput.value || DEFAULT_ACCOUNT.name
      );
    }
  });
}

if (accountForm) {
  accountForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nextName =
      (accountNameInput ? accountNameInput.value : "").trim() ||
      DEFAULT_ACCOUNT.name;
    const nextMode = VALID_ACCOUNT_MODES.includes(draftAccountMode)
      ? draftAccountMode
      : DEFAULT_ACCOUNT.mode;

    appState.account = { name: nextName, mode: nextMode };
    saveAccount(appState.account);
    syncAccountCardUI();
    closeOverlay("modal-user-account");
    showUiOnlyToast("تم حفظ بيانات الحساب");
  });
}

document.addEventListener("click", (e) => {
  const openBtn = e.target.closest(
    '#btn-open-account, [data-action="open-account"]'
  );
  if (openBtn) {
    openAccountModal();
    return;
  }

  const modeBtn = e.target.closest("[data-account-mode]");
  if (modeBtn) {
    draftAccountMode = modeBtn.dataset.accountMode;
    syncAccountModalModes(draftAccountMode);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-user-account");
  }
});

syncAccountCardUI();

/* =========================================================
   تشغيل زر «اللغة» في الإعدادات (العربية RTL / English LTR)
   ========================================================= */
const LANG_STORAGE_KEY = "mooni_lang";
const originalDocTitle = document.title;
const i18nBindings = [];

function registerI18n(el, enValue, attr = null) {
  if (!el) return;
  const arValue = attr ? el.getAttribute(attr) || "" : el.textContent;
  i18nBindings.push({ el, arValue, enValue, attr });
}

function initI18nBindings() {
  const bySel = (sel) => document.querySelector(sel);

  // الشاشة الرئيسية والترحيب وخانة الكتابة
  registerI18n(bySel("#screen-home .welcome-title"), "How can I help you now?");
  registerI18n(
    bySel("#screen-home .welcome-subtitle"),
    "Ask me anything, or open extensions and tasks, with safe and clear control at every step."
  );
  registerI18n(
    bySel("#screen-home .status-strip .status-chip:first-child > span:nth-of-type(2)"),
    "Phone Control:"
  );
  registerI18n(bySel("#screen-home .status-chip--subtle > span"), "View Demo Task");
  registerI18n(bySel("#chat-input"), "Type your message here...", "placeholder");

  const quickCards = document.querySelectorAll("#screen-home .quick-prompt-card");
  const quickEn = [
    ["Organize Today's Tasks", "A quick, clear plan by priority"],
    ["Preview Task Execution", "Organized steps with safety confirmation"],
    ["Start Voice Call", "Speak directly with live transcript"],
    ["Open Terminal", "View command log and output"],
  ];
  quickCards.forEach((card, idx) => {
    if (!quickEn[idx]) return;
    registerI18n(card.querySelector(".quick-prompt-card__title"), quickEn[idx][0]);
    registerI18n(card.querySelector(".quick-prompt-card__desc"), quickEn[idx][1]);
  });

  // قائمة الزائد (+)
  registerI18n(bySel("#plus-menu-title"), "Add & Quick Actions");
  registerI18n(bySel("#btn-pick-image .plus-tile__label"), "Photos");
  registerI18n(bySel("#btn-capture-camera .plus-tile__label"), "Camera");
  registerI18n(bySel("#btn-pick-file .plus-tile__label"), "File");
  registerI18n(bySel("#btn-create-image .plus-tile__label"), "Create image");
  registerI18n(bySel("#sheet-plus-menu .plus-tile--accent .plus-tile__label"), "Voice Call");
  registerI18n(bySel("#sheet-plus-menu .control-card__title"), "Phone Control");
  registerI18n(
    bySel("#sheet-plus-menu .control-card__subtitle"),
    "Run steps inside apps with your permission"
  );
  registerI18n(
    bySel("#sheet-plus-menu .policy-btn__label"),
    "Confirmation policy before execution"
  );

  // الشريط الجانبي
  registerI18n(bySel("#drawer-sidebar .drawer-brand__title"), "Smart Assistant");
  registerI18n(bySel("#drawer-sidebar .drawer-brand__sub"), "Organized workspace");
  registerI18n(bySel("#drawer-sidebar .search-field__input"), "Search chats...", "placeholder");
  registerI18n(bySel("#drawer-sidebar .drawer-actions .primary-btn span"), "New Chat");

  const drawerLabels = document.querySelectorAll("#drawer-sidebar .section-label");
  registerI18n(drawerLabels[0], "Recent Chats");
  registerI18n(drawerLabels[1], "System Tools");

  const historyEn = {
    "daily-plan": ["Organize Today's Tasks & Priorities", "Now"],
    "phone-control": ["Review Phone Control Settings", "2h ago"],
    "models-compare": ["Compare Local & Cloud Models", "Yesterday"],
    "voice-summary": ["Short Voice Call Summary", "Last week"],
  };
  Object.entries(historyEn).forEach(([id, [titleEn, metaEn]]) => {
    const item = bySel(`#chat-history-list [data-history-id="${id}"]`);
    if (!item) return;
    registerI18n(item.querySelector(".history-item__title"), titleEn);
    registerI18n(item.querySelector(".history-item__meta"), metaEn);
  });

  registerI18n(bySel('#drawer-sidebar [data-nav="models"] .drawer-nav__text'), "Models");
  registerI18n(bySel('#drawer-sidebar [data-nav="phone-control"] .drawer-nav__text'), "Phone Control");
  registerI18n(bySel('#drawer-sidebar [data-nav="phone-control"] .drawer-nav__pill'), "On");
  registerI18n(bySel('#drawer-sidebar [data-nav="task-run"] .drawer-nav__text'), "Run Task");
  registerI18n(bySel('#drawer-sidebar [data-nav="terminal"] .drawer-nav__text'), "Terminal");
  registerI18n(bySel('#drawer-sidebar [data-nav="settings"] .drawer-nav__text'), "Settings");

  // الإعدادات الأساسية
  registerI18n(bySel("#screen-settings .top-bar__title"), "Settings");
  const settingsLabels = document.querySelectorAll("#screen-settings .section-label");
  registerI18n(settingsLabels[0], "Intelligence & Capabilities");
  registerI18n(settingsLabels[1], "Voice & Tasks");
  registerI18n(settingsLabels[2], "General & Appearance");

  registerI18n(bySel('#screen-settings [data-nav="models"] .list-row__title'), "Models");
  registerI18n(bySel('#screen-settings [data-nav="phone-control"] .list-row__title'), "Phone Control");
  registerI18n(bySel('#screen-settings [data-nav="permissions"] .list-row__title'), "Permissions");
  registerI18n(
    bySel('#screen-settings [data-nav="permissions"] .list-row__subtitle'),
    "Accessibility, notifications, mic, files"
  );
  registerI18n(bySel('#screen-settings [data-nav="web-search"] .list-row__title'), "Web Search");
  registerI18n(
    bySel('#screen-settings [data-nav="web-search"] .list-row__subtitle'),
    "Up-to-date sources & live summaries"
  );
  registerI18n(bySel('#screen-settings [data-nav="extensions"] .list-row__title'), "Extensions");
  registerI18n(
    bySel('#screen-settings [data-nav="extensions"] .list-row__subtitle'),
    "Connected tools & custom services"
  );
  registerI18n(bySel('#screen-settings [data-nav="call-settings"] .list-row__title'), "Voice Call Settings");
  registerI18n(
    bySel('#screen-settings [data-nav="call-settings"] .list-row__subtitle'),
    "Voice, speed, and transcript"
  );
  registerI18n(bySel('#screen-settings [data-nav="task-run"] .list-row__title'), "Task Execution & Details");
  registerI18n(
    bySel('#screen-settings [data-nav="task-run"] .list-row__subtitle'),
    "Preview execution steps & file log"
  );
  registerI18n(bySel('#screen-settings [data-nav="terminal"] .list-row__title'), "Terminal");
  registerI18n(
    bySel('#screen-settings [data-nav="terminal"] .list-row__subtitle'),
    "Command log & live output"
  );
  registerI18n(bySel("#btn-toggle-theme .list-row__title"), "Appearance");
  registerI18n(bySel("#screen-settings .list-row--static .list-row__title"), "Save Chats Locally");
  registerI18n(
    bySel("#screen-settings .list-row--static .list-row__subtitle"),
    "Keep history on this device only"
  );
  registerI18n(bySel("#btn-open-about .list-row__title"), "About App");
  registerI18n(bySel("#btn-open-about .list-row__subtitle"), "Version 4.1 • Clean Organized UI");

  // عناوين الشاشات الفرعية
  registerI18n(bySel("#screen-models .top-bar__title"), "Models");
  registerI18n(bySel("#screen-phone-control .top-bar__title"), "Phone Control");
  registerI18n(bySel("#screen-permissions .top-bar__title"), "Permissions");
  registerI18n(bySel("#screen-web-search .top-bar__title"), "Web Search");
  registerI18n(bySel("#screen-extensions .top-bar__title"), "Extensions");
  registerI18n(bySel("#screen-call-settings .top-bar__title"), "Call Settings");
  registerI18n(bySel("#screen-call-transcript .top-bar__title"), "Transcript");
  registerI18n(bySel("#screen-task-run .top-bar__title"), "Task Execution");
  registerI18n(bySel("#screen-task-details .top-bar__title"), "Task Details");
  registerI18n(bySel("#screen-terminal .top-bar__title"), "Terminal");
}

function readSavedLang() {
  try {
    return localStorage.getItem(LANG_STORAGE_KEY) === "en" ? "en" : "ar";
  } catch (_) {
    return "ar";
  }
}

function saveLang(lang) {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

function syncThemeLabelsForLang() {
  const isEn = appState.lang === "en";
  const isLight = appState.theme === "light";
  const themeBadge = document.getElementById("theme-badge");
  const themeSubtitle = document.getElementById("theme-subtitle");

  if (themeBadge) {
    themeBadge.textContent = isEn
      ? isLight ? "Light" : "Dark"
      : isLight ? "فاتح" : "داكن";
  }
  if (themeSubtitle) {
    themeSubtitle.textContent = isEn
      ? isLight ? "Light glass (comfortable)" : "Dark glass (default)"
      : isLight ? "فاتح زجاجي مريح" : "داكن زجاجي (افتراضي)";
  }
}

function applyLanguage(lang, persist = false) {
  const nextLang = lang === "en" ? "en" : "ar";
  const isEn = nextLang === "en";

  appState.lang = nextLang;
  document.documentElement.lang = nextLang;
  document.documentElement.dir = isEn ? "ltr" : "rtl";
  document.title = isEn ? "Smart Assistant — Clean UI" : originalDocTitle;

  i18nBindings.forEach(({ el, arValue, enValue, attr }) => {
    const val = isEn ? enValue : arValue;
    if (attr) el.setAttribute(attr, val);
    else el.textContent = val;
  });

  const langBtn = document.getElementById("btn-toggle-lang");
  const langTitle = document.getElementById("lang-title");
  const langSubtitle = document.getElementById("lang-subtitle");
  const langBadge = document.getElementById("lang-badge");

  if (langBtn) langBtn.setAttribute("aria-pressed", String(isEn));
  if (langTitle) langTitle.textContent = isEn ? "Language" : "اللغة";
  if (langSubtitle) {
    langSubtitle.textContent = isEn
      ? "English (Left to Right)"
      : "العربية (من اليمين إلى اليسار)";
  }
  if (langBadge) langBadge.textContent = isEn ? "English" : "العربية";

  syncThemeLabelsForLang();

  if (persist) saveLang(nextLang);
}

document.addEventListener("click", (e) => {
  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    applyLanguage(appState.lang === "en" ? "ar" : "en", true);
    return;
  }

  // إبقاء نص زر المظهر متوافقًا مع اللغة عند التبديل في الوضع الإنجليزي
  const themeBtn = e.target.closest('#btn-toggle-theme, [data-action="toggle-theme"]');
  if (themeBtn) {
    syncThemeLabelsForLang();
  }
});

initI18nBindings();
applyLanguage(readSavedLang(), false);

/* =========================================================
   تشغيل زر «إعداد» للمزوّد السحابي الأساسي في شاشة النماذج
   ========================================================= */
const PRIMARY_PROVIDER_STORAGE_KEY = "mooni_primary_provider";
const DEFAULT_PROVIDER_NAME_AR = "المزوّد السحابي الأساسي";
const DEFAULT_PROVIDER_NAME_EN = "Primary Cloud Provider";

function readSavedProvider() {
  try {
    const raw = localStorage.getItem(PRIMARY_PROVIDER_STORAGE_KEY);
    if (!raw) return { name: "", apiKey: "" };
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed.name === "string" ? parsed.name.trim() : "",
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey.trim() : "",
    };
  } catch (_) {
    return { name: "", apiKey: "" };
  }
}

function saveProvider(data) {
  try {
    localStorage.setItem(PRIMARY_PROVIDER_STORAGE_KEY, JSON.stringify(data));
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

function maskApiKey(key) {
  const clean = (key || "").trim();
  if (!clean) return "";
  const last4 = clean.slice(-4);
  return `\u2066••••${last4}\u2069`;
}

appState.primaryProvider = readSavedProvider();
let providerKeyVisible = false;
let providerResultCode = null; // null | "test-ok" | "test-missing" | "save-missing"

const providerTitleEl = document.getElementById("primary-provider-title");
const providerSubtitleEl = document.getElementById("primary-provider-subtitle");
const providerSetupBtn = document.getElementById("btn-setup-primary-provider");
const providerForm = document.getElementById("provider-form");
const providerNameInput = document.getElementById("provider-name-input");
const providerKeyInput = document.getElementById("provider-key-input");
const providerKeyToggleBtn = document.getElementById("btn-toggle-provider-key");
const providerTestBtn = document.getElementById("btn-test-provider");
const providerSaveBtn = document.getElementById("btn-save-provider");
const providerCloseBtn = document.getElementById("btn-close-provider");
const providerTestResultEl = document.getElementById("provider-test-result");

function renderProviderTestResult() {
  if (!providerTestResultEl) return;
  if (!providerResultCode) {
    providerTestResultEl.hidden = true;
    providerTestResultEl.textContent = "";
    providerTestResultEl.className = "provider-test-result";
    return;
  }

  const isEn = appState.lang === "en";
  const messages = {
    "test-ok": {
      type: "ok",
      ar: "الخانات مكتملة وجاهزة. هذا فحص محلي داخل الواجهة فقط ولا يتم إجراء أي اتصال حقيقي بالإنترنت.",
      en: "Fields are filled and ready. This is a local UI check only — no real internet connection is made.",
    },
    "test-missing": {
      type: "error",
      ar: "يرجى إدخال اسم المزوّد ومفتاح API معًا قبل اختبار الاتصال.",
      en: "Please enter both the provider name and API key before testing.",
    },
    "save-missing": {
      type: "error",
      ar: "يرجى إدخال اسم المزوّد ومفتاح API قبل الحفظ.",
      en: "Please enter both the provider name and API key before saving.",
    },
  };

  const entry = messages[providerResultCode];
  if (!entry) return;
  providerTestResultEl.textContent = isEn ? entry.en : entry.ar;
  providerTestResultEl.className = `provider-test-result provider-test-result--${entry.type}`;
  providerTestResultEl.hidden = false;
}

function syncProviderKeyVisibilityUI() {
  const isEn = appState.lang === "en";
  if (providerKeyInput) {
    providerKeyInput.type = providerKeyVisible ? "text" : "password";
  }
  if (providerKeyToggleBtn) {
    providerKeyToggleBtn.setAttribute("aria-pressed", String(providerKeyVisible));
    providerKeyToggleBtn.textContent = providerKeyVisible
      ? isEn ? "Hide" : "إخفاء"
      : isEn ? "Show" : "إظهار";
  }
}

function syncProviderUI() {
  const isEn = appState.lang === "en";
  const { name, apiKey } = appState.primaryProvider;

  if (providerTitleEl) {
    providerTitleEl.textContent =
      name || (isEn ? DEFAULT_PROVIDER_NAME_EN : DEFAULT_PROVIDER_NAME_AR);
  }

  if (providerSubtitleEl) {
    if (apiKey) {
      const masked = maskApiKey(apiKey);
      providerSubtitleEl.textContent = isEn
        ? `Connected • Key ${masked}`
        : `متصل • المفتاح ${masked}`;
    } else {
      providerSubtitleEl.textContent = isEn
        ? "Connected • API key saved securely"
        : "متصل • مفتاح API محفوظ بأمان";
    }
  }

  if (providerSetupBtn) {
    providerSetupBtn.textContent = isEn ? "Setup" : "إعداد";
  }

  const modalTitle = document.getElementById("provider-modal-title");
  const modalSub = document.getElementById("provider-modal-subtitle");
  const nameLabel = document.getElementById("provider-name-label");
  const keyLabel = document.getElementById("provider-key-label");
  const demoNote = document.getElementById("provider-demo-note");

  if (modalTitle) {
    modalTitle.textContent = isEn
      ? "Primary Cloud Provider Setup"
      : "إعداد المزوّد السحابي الأساسي";
  }
  if (modalSub) {
    modalSub.textContent = isEn
      ? "Edit provider name and locally saved API key"
      : "عدّل اسم المزوّد ومفتاح API المحفوظ محليًا";
  }
  if (nameLabel) nameLabel.textContent = isEn ? "Provider Name" : "اسم المزوّد";
  if (keyLabel) keyLabel.textContent = isEn ? "API Key" : "مفتاح API";
  if (providerNameInput) {
    providerNameInput.placeholder = isEn
      ? "e.g. Primary Cloud Provider"
      : "مثال: المزوّد السحابي الأساسي";
  }
  if (demoNote) {
    demoNote.textContent = isEn
      ? "Note: This is a demo UI only. Your key is stored locally in this browser and is never sent anywhere."
      : "ملحوظة: هذه واجهة تجريبية فقط؛ يُحفظ المفتاح في هذا المتصفح محليًا ولا يُرسل إلى أي خادم أو جهة خارجية.";
  }
  if (providerTestBtn) {
    providerTestBtn.textContent = isEn ? "Test Connection" : "اختبار الاتصال";
  }
  if (providerSaveBtn) providerSaveBtn.textContent = isEn ? "Save" : "حفظ";
  if (providerCloseBtn) providerCloseBtn.textContent = isEn ? "Close" : "إغلاق";

  syncProviderKeyVisibilityUI();
  renderProviderTestResult();
}

function openProviderModal() {
  const isEn = appState.lang === "en";
  providerKeyVisible = false;
  providerResultCode = null;

  if (providerNameInput) {
    providerNameInput.value =
      appState.primaryProvider.name ||
      (isEn ? DEFAULT_PROVIDER_NAME_EN : DEFAULT_PROVIDER_NAME_AR);
  }
  if (providerKeyInput) {
    providerKeyInput.value = appState.primaryProvider.apiKey || "";
  }

  syncProviderUI();
  openOverlay("modal-primary-provider");
  if (providerNameInput) providerNameInput.focus();
}

if (providerKeyToggleBtn) {
  providerKeyToggleBtn.addEventListener("click", () => {
    providerKeyVisible = !providerKeyVisible;
    syncProviderKeyVisibilityUI();
  });
}

if (providerTestBtn) {
  providerTestBtn.addEventListener("click", () => {
    const nameVal = (providerNameInput ? providerNameInput.value : "").trim();
    const keyVal = (providerKeyInput ? providerKeyInput.value : "").trim();
    providerResultCode = nameVal && keyVal ? "test-ok" : "test-missing";
    renderProviderTestResult();
  });
}

if (providerForm) {
  providerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameVal = (providerNameInput ? providerNameInput.value : "").trim();
    const keyVal = (providerKeyInput ? providerKeyInput.value : "").trim();

    if (!nameVal || !keyVal) {
      providerResultCode = "save-missing";
      renderProviderTestResult();
      return;
    }

    appState.primaryProvider = { name: nameVal, apiKey: keyVal };
    saveProvider(appState.primaryProvider);
    providerResultCode = null;
    providerKeyVisible = false;
    syncProviderUI();
    closeOverlay("modal-primary-provider");
    showUiOnlyToast(
      appState.lang === "en" ? "Provider settings saved" : "تم حفظ إعدادات المزوّد"
    );
  });
}

document.addEventListener("click", (e) => {
  const setupBtn = e.target.closest(
    '#btn-setup-primary-provider, [data-action="setup-primary-provider"]'
  );
  if (setupBtn) {
    openProviderModal();
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncProviderUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-primary-provider");
  }
});

syncProviderUI();

/* =========================================================
   تشغيل زر «ربط» لبوابة نماذج إضافية في شاشة النماذج
   ========================================================= */
const EXTRA_GATEWAY_STORAGE_KEY = "mooni_extra_gateway";

function readSavedGateway() {
  try {
    const raw = localStorage.getItem(EXTRA_GATEWAY_STORAGE_KEY);
    if (!raw) return { name: "", url: "", apiKey: "", connected: false };
    const parsed = JSON.parse(raw);
    const name = typeof parsed.name === "string" ? parsed.name.trim() : "";
    const url = typeof parsed.url === "string" ? parsed.url.trim() : "";
    const apiKey = typeof parsed.apiKey === "string" ? parsed.apiKey.trim() : "";
    const connected = Boolean(parsed.connected && name && url && apiKey);
    return { name, url, apiKey, connected };
  } catch (_) {
    return { name: "", url: "", apiKey: "", connected: false };
  }
}

function saveGateway(data) {
  try {
    localStorage.setItem(EXTRA_GATEWAY_STORAGE_KEY, JSON.stringify(data));
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

function clearSavedGateway() {
  try {
    localStorage.removeItem(EXTRA_GATEWAY_STORAGE_KEY);
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

function isValidGatewayUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    const validProtocol = parsed.protocol === "http:" || parsed.protocol === "https:";
    const host = parsed.hostname || "";
    const validHost = host === "localhost" || host.includes(".");
    return validProtocol && validHost;
  } catch (_) {
    return false;
  }
}

appState.extraGateway = readSavedGateway();
let gatewayKeyVisible = false;
let gatewayErrorCode = null; // null | "missing" | "invalid-url"

const gatewayTitleEl = document.getElementById("gateway-provider-title");
const gatewaySubtitleEl = document.getElementById("gateway-provider-subtitle");
const gatewayConnectBtn = document.getElementById("btn-connect-gateway");
const gatewayForm = document.getElementById("gateway-form");
const gatewayNameInput = document.getElementById("gateway-name-input");
const gatewayUrlInput = document.getElementById("gateway-url-input");
const gatewayKeyInput = document.getElementById("gateway-key-input");
const gatewayKeyToggleBtn = document.getElementById("btn-toggle-gateway-key");
const gatewaySaveBtn = document.getElementById("btn-save-gateway");
const gatewayDisconnectBtn = document.getElementById("btn-disconnect-gateway");
const gatewayCloseBtn = document.getElementById("btn-close-gateway");
const gatewayFeedbackEl = document.getElementById("gateway-feedback");

function renderGatewayFeedback() {
  if (!gatewayFeedbackEl) return;
  if (!gatewayErrorCode) {
    gatewayFeedbackEl.hidden = true;
    gatewayFeedbackEl.textContent = "";
    gatewayFeedbackEl.className = "provider-test-result";
    return;
  }

  const isEn = appState.lang === "en";
  const messages = {
    missing: {
      ar: "يرجى تعبئة اسم البوابة ورابط البوابة ومفتاح API قبل الربط والحفظ.",
      en: "Please fill in the gateway name, URL, and API key before connecting.",
    },
    "invalid-url": {
      ar: "صيغة رابط البوابة غير صحيحة؛ يجب أن يبدأ بـ https:// أو http:// مع نطاق صالح.",
      en: "Invalid gateway URL; it must start with https:// or http:// and a valid host.",
    },
  };

  const entry = messages[gatewayErrorCode];
  if (!entry) return;
  gatewayFeedbackEl.textContent = isEn ? entry.en : entry.ar;
  gatewayFeedbackEl.className = "provider-test-result provider-test-result--error";
  gatewayFeedbackEl.hidden = false;
}

function syncGatewayKeyVisibilityUI() {
  const isEn = appState.lang === "en";
  if (gatewayKeyInput) {
    gatewayKeyInput.type = gatewayKeyVisible ? "text" : "password";
  }
  if (gatewayKeyToggleBtn) {
    gatewayKeyToggleBtn.setAttribute("aria-pressed", String(gatewayKeyVisible));
    gatewayKeyToggleBtn.textContent = gatewayKeyVisible
      ? isEn ? "Hide" : "إخفاء"
      : isEn ? "Show" : "إظهار";
  }
}

function syncGatewayUI() {
  const isEn = appState.lang === "en";
  const { name, connected } = appState.extraGateway;

  if (gatewayTitleEl) {
    gatewayTitleEl.textContent = isEn
      ? "Additional Models Gateway"
      : "بوابة نماذج إضافية";
  }

  if (gatewaySubtitleEl) {
    if (connected) {
      gatewaySubtitleEl.textContent = isEn
        ? `Connected • ${name}`
        : `متصل • ${name}`;
    } else {
      gatewaySubtitleEl.textContent = isEn
        ? "Inactive • Supports multiple models"
        : "غير مفعّل • يدعم نماذج متعددة";
    }
  }

  if (gatewayConnectBtn) {
    gatewayConnectBtn.textContent = connected
      ? isEn ? "Setup" : "إعداد"
      : isEn ? "Connect" : "ربط";
  }

  const modalTitle = document.getElementById("gateway-modal-title");
  const modalSub = document.getElementById("gateway-modal-subtitle");
  const nameLabel = document.getElementById("gateway-name-label");
  const urlLabel = document.getElementById("gateway-url-label");
  const keyLabel = document.getElementById("gateway-key-label");
  const demoNote = document.getElementById("gateway-demo-note");

  if (modalTitle) {
    modalTitle.textContent = connected
      ? isEn ? "Additional Gateway Setup" : "إعداد بوابة النماذج الإضافية"
      : isEn ? "Connect Additional Gateway" : "ربط بوابة نماذج إضافية";
  }
  if (modalSub) {
    modalSub.textContent = isEn
      ? "Enter gateway details to store locally in this browser"
      : "أدخل بيانات البوابة لحفظها محليًا في هذا المتصفح";
  }
  if (nameLabel) nameLabel.textContent = isEn ? "Gateway Name" : "اسم البوابة";
  if (urlLabel) urlLabel.textContent = isEn ? "Gateway URL" : "رابط البوابة (URL)";
  if (keyLabel) keyLabel.textContent = isEn ? "API Key" : "مفتاح API";
  if (gatewayNameInput) {
    gatewayNameInput.placeholder = isEn ? "e.g. OpenRouter Gateway" : "مثال: بوابة OpenRouter";
  }
  if (demoNote) {
    demoNote.textContent = isEn
      ? "Note: This is a demo UI only. Gateway details and API key are saved locally in this browser with no real connection."
      : "ملحوظة: هذه واجهة تجريبية فقط؛ تُحفظ بيانات البوابة والمفتاح في هذا المتصفح محليًا ولا يتم إجراء أي اتصال حقيقي بالإنترنت.";
  }
  if (gatewaySaveBtn) gatewaySaveBtn.textContent = isEn ? "Connect & Save" : "ربط وحفظ";
  if (gatewayDisconnectBtn) {
    gatewayDisconnectBtn.textContent = isEn ? "Disconnect" : "قطع الربط";
    gatewayDisconnectBtn.hidden = !connected;
  }
  if (gatewayCloseBtn) gatewayCloseBtn.textContent = isEn ? "Close" : "إغلاق";

  syncGatewayKeyVisibilityUI();
  renderGatewayFeedback();
}

function openGatewayModal() {
  gatewayKeyVisible = false;
  gatewayErrorCode = null;

  if (gatewayNameInput) gatewayNameInput.value = appState.extraGateway.name || "";
  if (gatewayUrlInput) gatewayUrlInput.value = appState.extraGateway.url || "";
  if (gatewayKeyInput) gatewayKeyInput.value = appState.extraGateway.apiKey || "";

  syncGatewayUI();
  openOverlay("modal-extra-gateway");
  if (gatewayNameInput) gatewayNameInput.focus();
}

if (gatewayKeyToggleBtn) {
  gatewayKeyToggleBtn.addEventListener("click", () => {
    gatewayKeyVisible = !gatewayKeyVisible;
    syncGatewayKeyVisibilityUI();
  });
}

if (gatewayForm) {
  gatewayForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameVal = (gatewayNameInput ? gatewayNameInput.value : "").trim();
    const urlVal = (gatewayUrlInput ? gatewayUrlInput.value : "").trim();
    const keyVal = (gatewayKeyInput ? gatewayKeyInput.value : "").trim();

    if (!nameVal || !urlVal || !keyVal) {
      gatewayErrorCode = "missing";
      renderGatewayFeedback();
      return;
    }

    if (!isValidGatewayUrl(urlVal)) {
      gatewayErrorCode = "invalid-url";
      renderGatewayFeedback();
      return;
    }

    appState.extraGateway = {
      name: nameVal,
      url: urlVal,
      apiKey: keyVal,
      connected: true,
    };
    saveGateway(appState.extraGateway);
    gatewayErrorCode = null;
    gatewayKeyVisible = false;
    syncGatewayUI();
    closeOverlay("modal-extra-gateway");
    showUiOnlyToast(
      appState.lang === "en" ? "Gateway connected locally" : "تم ربط البوابة وحفظها محليًا"
    );
  });
}

if (gatewayDisconnectBtn) {
  gatewayDisconnectBtn.addEventListener("click", () => {
    appState.extraGateway = { name: "", url: "", apiKey: "", connected: false };
    clearSavedGateway();
    gatewayErrorCode = null;
    gatewayKeyVisible = false;
    syncGatewayUI();
    closeOverlay("modal-extra-gateway");
    showUiOnlyToast(
      appState.lang === "en" ? "Gateway disconnected" : "تم قطع ربط البوابة"
    );
  });
}

document.addEventListener("click", (e) => {
  const connectBtn = e.target.closest(
    '#btn-connect-gateway, [data-action="connect-gateway"]'
  );
  if (connectBtn) {
    openGatewayModal();
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncGatewayUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-extra-gateway");
  }
});

syncGatewayUI();

/* =========================================================
   تشغيل زر «استيراد» نموذج محلي جديد في شاشة النماذج
   ========================================================= */
const LOCAL_MODELS_STORAGE_KEY = "mooni_imported_local_models";
const ALLOWED_MODEL_EXTENSIONS = [".gguf", ".bin", ".onnx", ".safetensors"];

function readSavedLocalModels() {
  try {
    const raw = localStorage.getItem(LOCAL_MODELS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.name === "string" &&
          item.name.trim() &&
          typeof item.sizeBytes === "number" &&
          Number.isFinite(item.sizeBytes) &&
          item.sizeBytes >= 0
      )
      .map((item) => ({
        id: item.id,
        name: item.name.trim(),
        sizeBytes: item.sizeBytes,
      }));
  } catch (_) {
    return [];
  }
}

function saveLocalModels(list) {
  try {
    localStorage.setItem(LOCAL_MODELS_STORAGE_KEY, JSON.stringify(list));
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

function getModelFileExtension(fileName) {
  const clean = (fileName || "").trim();
  const dotIdx = clean.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === clean.length - 1) return "";
  return clean.slice(dotIdx).toLowerCase();
}

function formatModelFileSize(bytes, isEn) {
  const safe = Number.isFinite(bytes) && bytes >= 0 ? bytes : 0;
  const units = isEn
    ? ["B", "KB", "MB", "GB"]
    : ["بايت", "كيلوبايت", "ميجابايت", "جيجابايت"];

  if (safe < 1024) return `${safe} ${units[0]}`;

  let value = safe / 1024;
  let unitIdx = 1;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx += 1;
  }

  const formatted =
    value >= 100 ? value.toFixed(0) : value.toFixed(1).replace(/\.0$/, "");
  return `${formatted} ${units[unitIdx]}`;
}

appState.importedLocalModels = readSavedLocalModels();
let localModelErrorFile = null;

const localModelsCard = document.getElementById("local-models-card");
const importLocalModelRow = document.getElementById("row-import-local-model");
const localModelFileInput = document.getElementById("local-model-file-input");
const importLocalModelTitle = document.getElementById("import-local-model-title");
const importLocalModelSub = document.getElementById("import-local-model-subtitle");
const importLocalModelBtn = document.getElementById("btn-import-local-model");
const localModelDemoNote = document.getElementById("local-model-demo-note");
const localModelFeedbackEl = document.getElementById("local-model-feedback");

function renderLocalModelFeedback() {
  if (!localModelFeedbackEl) return;
  if (!localModelErrorFile) {
    localModelFeedbackEl.hidden = true;
    localModelFeedbackEl.textContent = "";
    localModelFeedbackEl.className = "provider-test-result";
    return;
  }

  const isEn = appState.lang === "en";
  localModelFeedbackEl.textContent = isEn
    ? `Unsupported format (${localModelErrorFile}). Please choose a .gguf, .bin, .onnx, or .safetensors file.`
    : `صيغة الملف غير مدعومة (${localModelErrorFile}). يرجى اختيار ملف بصيغة .gguf أو .bin أو .onnx أو .safetensors.`;
  localModelFeedbackEl.className = "provider-test-result provider-test-result--error";
  localModelFeedbackEl.hidden = false;
}

function renderImportedLocalModels() {
  if (!localModelsCard || !importLocalModelRow) return;

  localModelsCard
    .querySelectorAll('[data-imported-row="true"]')
    .forEach((row) => row.remove());

  const isEn = appState.lang === "en";

  appState.importedLocalModels.forEach((item) => {
    const row = document.createElement("div");
    row.className = "list-row list-row--static";
    row.dataset.importedRow = "true";

    const content = document.createElement("span");
    content.className = "list-row__content";

    const title = document.createElement("span");
    title.className = "list-row__title mono-inline imported-model-name";
    title.textContent = item.name;
    title.title = item.name;

    const subtitle = document.createElement("span");
    subtitle.className = "list-row__subtitle";
    const sizeText = formatModelFileSize(item.sizeBytes, isEn);
    subtitle.textContent = isEn
      ? `${sizeText} • Name & size saved only`
      : `${sizeText} • محفوظ بالاسم والحجم فقط`;

    content.append(title, subtitle);

    const actions = document.createElement("div");
    actions.className = "imported-model-actions";

    const status = document.createElement("span");
    status.className = "status-dot-label status-dot-label--cyan";
    status.textContent = isEn ? "Imported" : "مستورد";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "soft-btn soft-btn--danger imported-model-delete";
    delBtn.dataset.deleteLocalModel = item.id;
    delBtn.textContent = isEn ? "Delete" : "حذف";

    actions.append(status, delBtn);
    row.append(content, actions);
    localModelsCard.insertBefore(row, importLocalModelRow);
  });
}

function syncLocalModelsUI() {
  const isEn = appState.lang === "en";

  if (importLocalModelTitle) {
    importLocalModelTitle.textContent = isEn
      ? "Add New Local Model"
      : "إضافة نموذج محلي جديد";
  }
  if (importLocalModelSub) {
    importLocalModelSub.textContent = isEn
      ? "Import a model file from storage (.gguf, .bin, .onnx, .safetensors)"
      : "استيراد ملف نموذج من التخزين (.gguf, .bin, .onnx, .safetensors)";
  }
  if (importLocalModelBtn) {
    importLocalModelBtn.textContent = isEn ? "Import" : "استيراد";
  }
  if (localModelDemoNote) {
    localModelDemoNote.textContent = isEn
      ? "Note: This is a demo UI only. The model file itself is neither stored nor executed — only its name and size are saved locally in this browser."
      : "ملحوظة: هذه واجهة تجريبية فقط؛ لا يتم تخزين ملف النموذج نفسه ولا تشغيله كنموذج حقيقي، بل يُحفظ الاسم والحجم محليًا في هذا المتصفح فقط.";
  }

  renderImportedLocalModels();
  renderLocalModelFeedback();
}

if (localModelFileInput) {
  localModelFileInput.addEventListener("change", () => {
    const file = localModelFileInput.files && localModelFileInput.files[0];
    if (!file) return;

    const ext = getModelFileExtension(file.name);
    if (!ALLOWED_MODEL_EXTENSIONS.includes(ext)) {
      localModelErrorFile = file.name;
      localModelFileInput.value = "";
      renderLocalModelFeedback();
      showUiOnlyToast(
        appState.lang === "en"
          ? "Unsupported model file format"
          : "صيغة ملف النموذج غير مدعومة"
      );
      return;
    }

    const newItem = {
      id: `lm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      sizeBytes: typeof file.size === "number" ? file.size : 0,
    };

    appState.importedLocalModels.push(newItem);
    saveLocalModels(appState.importedLocalModels);
    localModelErrorFile = null;
    localModelFileInput.value = "";
    syncLocalModelsUI();
    showUiOnlyToast(
      appState.lang === "en"
        ? "Model imported (name & size saved)"
        : "تم استيراد النموذج (حُفظ الاسم والحجم فقط)"
    );
  });
}

document.addEventListener("click", (e) => {
  const importBtn = e.target.closest(
    '#btn-import-local-model, [data-action="import-local-model"]'
  );
  if (importBtn) {
    if (localModelFileInput) localModelFileInput.click();
    return;
  }

  const deleteBtn = e.target.closest("[data-delete-local-model]");
  if (deleteBtn) {
    const targetId = deleteBtn.dataset.deleteLocalModel;
    appState.importedLocalModels = appState.importedLocalModels.filter(
      (item) => item.id !== targetId
    );
    saveLocalModels(appState.importedLocalModels);
    localModelErrorFile = null;
    syncLocalModelsUI();
    showUiOnlyToast(
      appState.lang === "en" ? "Imported model deleted" : "تم حذف النموذج المستورد"
    );
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncLocalModelsUI();
  }
});

syncLocalModelsUI();

/* =========================================================
   تشغيل زر «تهيئة» لوضع الفحص المتقدم في شاشة التحكم بالهاتف
   ========================================================= */
const ADVANCED_INSPECT_STORAGE_KEY = "mooni_advanced_inspect";

function readSavedAdvancedInspect() {
  try {
    return localStorage.getItem(ADVANCED_INSPECT_STORAGE_KEY) === "true";
  } catch (_) {
    return false;
  }
}

function saveAdvancedInspect(enabled) {
  try {
    localStorage.setItem(ADVANCED_INSPECT_STORAGE_KEY, enabled ? "true" : "false");
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

appState.advancedInspectEnabled = readSavedAdvancedInspect();

const advancedInspectTitleEl = document.getElementById("advanced-inspect-title");
const advancedInspectSubtitleEl = document.getElementById("advanced-inspect-subtitle");
const advancedInspectStatusEl = document.getElementById("advanced-inspect-status");
const advancedInspectBtn = document.getElementById("btn-advanced-inspect");
const enableAdvancedInspectBtn = document.getElementById("btn-enable-advanced-inspect");
const closeAdvancedInspectBtn = document.getElementById("btn-close-advanced-inspect");

function syncAdvancedInspectUI() {
  const isEn = appState.lang === "en";
  const isEnabled = Boolean(appState.advancedInspectEnabled);

  if (advancedInspectTitleEl) {
    advancedInspectTitleEl.textContent = isEn
      ? "Advanced Inspection Mode (Optional)"
      : "وضع الفحص المتقدم (اختياري)";
  }

  if (advancedInspectSubtitleEl) {
    if (isEnabled) {
      advancedInspectSubtitleEl.textContent = isEn
        ? "Enabled • Deeper command diagnostics without root"
        : "مفعّل • تشخيص أعمق للأوامر بدون صلاحيات جذر";
    } else {
      advancedInspectSubtitleEl.textContent = isEn
        ? "Deeper command diagnostics without root"
        : "تشخيص أعمق للأوامر بدون صلاحيات جذر";
    }
  }

  if (advancedInspectStatusEl) {
    advancedInspectStatusEl.hidden = !isEnabled;
    advancedInspectStatusEl.textContent = isEn ? "Enabled" : "مفعّل";
  }

  if (advancedInspectBtn) {
    advancedInspectBtn.textContent = isEnabled
      ? isEn ? "Disable" : "إيقاف"
      : isEn ? "Setup" : "تهيئة";
    advancedInspectBtn.classList.toggle("soft-btn--danger", isEnabled);
    advancedInspectBtn.setAttribute("aria-pressed", String(isEnabled));
  }

  const modalTitle = document.getElementById("inspect-modal-title");
  const modalSub = document.getElementById("inspect-modal-subtitle");
  const modalDesc = document.getElementById("inspect-modal-desc");
  const stepsLabel = document.getElementById("inspect-steps-label");
  const step1 = document.getElementById("inspect-step-1");
  const step2 = document.getElementById("inspect-step-2");
  const step3 = document.getElementById("inspect-step-3");
  const demoNote = document.getElementById("inspect-demo-note");

  if (modalTitle) {
    modalTitle.textContent = isEn
      ? "Advanced Inspection Setup"
      : "تهيئة وضع الفحص المتقدم";
  }
  if (modalSub) {
    modalSub.textContent = isEn
      ? "Deeper screen & command diagnostics without root"
      : "تشخيص أعمق للأوامر وعناصر الشاشة بدون روت";
  }
  if (modalDesc) {
    modalDesc.textContent = isEn
      ? "Advanced Inspection Mode reads finer screen details and diagnoses commands when standard element detection falls short, without needing root access."
      : "يساعد وضع الفحص المتقدم على قراءة تفاصيل أدق للشاشة وتشخيص الأوامر عند تعذّر اكتشاف بعض العناصر تلقائيًا، دون الحاجة لصلاحيات جذر.";
  }
  if (stepsLabel) {
    stepsLabel.textContent = isEn ? "Activation Steps" : "خطوات التفعيل";
  }
  if (step1) {
    step1.textContent = isEn
      ? "Open phone settings and enable Developer Options, then turn on Wireless Debugging."
      : "افتح إعدادات الهاتف وفعّل «خيارات المطوّر» ثم «التصحيح اللاسلكي».";
  }
  if (step2) {
    step2.textContent = isEn
      ? "Confirm that Accessibility Service is connected for the app in Permissions."
      : "تأكّد من تفعيل خدمة «إمكانية الوصول» للتطبيق من شاشة الأذونات.";
  }
  if (step3) {
    step3.textContent = isEn
      ? "Tap “Enable Advanced Inspection” below to save and activate this mode in the UI."
      : "اضغط «تفعيل الفحص المتقدم» بالأسفل لاعتماد الوضع وحفظه في الواجهة.";
  }
  if (demoNote) {
    demoNote.textContent = isEn
      ? "Note: This is a demo UI only. No real changes are made to your phone; this setting is saved locally in this browser only."
      : "ملحوظة: هذه واجهة تجريبية فقط؛ لا يحدث أي تغيير حقيقي على إعدادات هاتفك، ويُحفظ اختيار التفعيل محليًا في هذا المتصفح فقط.";
  }
  if (enableAdvancedInspectBtn) {
    enableAdvancedInspectBtn.textContent = isEn
      ? "Enable Advanced Inspection"
      : "تفعيل الفحص المتقدم";
  }
  if (closeAdvancedInspectBtn) {
    closeAdvancedInspectBtn.textContent = isEn ? "Close" : "إغلاق";
  }
}

if (enableAdvancedInspectBtn) {
  enableAdvancedInspectBtn.addEventListener("click", () => {
    appState.advancedInspectEnabled = true;
    saveAdvancedInspect(true);
    syncAdvancedInspectUI();
    closeOverlay("modal-advanced-inspect");
    showUiOnlyToast(
      appState.lang === "en"
        ? "Advanced inspection enabled (demo)"
        : "تم تفعيل وضع الفحص المتقدم"
    );
  });
}

document.addEventListener("click", (e) => {
  const inspectBtn = e.target.closest(
    '#btn-advanced-inspect, [data-action="advanced-inspect"]'
  );
  if (inspectBtn) {
    if (appState.advancedInspectEnabled) {
      appState.advancedInspectEnabled = false;
      saveAdvancedInspect(false);
      syncAdvancedInspectUI();
      showUiOnlyToast(
        appState.lang === "en"
          ? "Advanced inspection disabled"
          : "تم إيقاف وضع الفحص المتقدم"
      );
    } else {
      syncAdvancedInspectUI();
      openOverlay("modal-advanced-inspect");
    }
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncAdvancedInspectUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-advanced-inspect");
  }
});

syncAdvancedInspectUI();

/* =========================================================
   تشغيل أزرار شاشة الأذونات الخمسة + تحديث العداد والحفظ المحلي
   ========================================================= */
const PERMISSIONS_STORAGE_KEY = "mooni_permissions";
const DEFAULT_PERMISSIONS_STATE = {
  accessibility: true,
  overlay: true,
  microphone: true,
  notifications: true,
  storage: false,
};

const PERMISSIONS_META = {
  accessibility: {
    titleAr: "إمكانية الوصول (Accessibility)",
    titleEn: "Accessibility",
    subAr: "فهم عناصر الشاشة وتنفيذ الخطوات",
    subEn: "Read screen elements & run steps",
    descAr:
      "يسمح للمساعد بقراءة عناصر الشاشة الحالية والتفاعل معها لتنفيذ الخطوات التي توافق عليها بدون صلاحيات جذر.",
    descEn:
      "Allows the assistant to read current screen elements and interact with them to run approved steps without root.",
  },
  overlay: {
    titleAr: "الظهور فوق التطبيقات",
    titleEn: "Display Over Other Apps",
    subAr: "عرض نافذة التأكيد ومؤشر المهام المصغّر",
    subEn: "Show approval prompt & mini task indicator",
    descAr:
      "يُستخدم لعرض نافذة طلب الموافقة والمؤشر المصغّر فوق التطبيقات الأخرى أثناء متابعة تنفيذ المهام.",
    descEn:
      "Used to display the confirmation prompt and compact floating indicator over other apps while tasks run.",
  },
  microphone: {
    titleAr: "الميكروفون",
    titleEn: "Microphone",
    subAr: "المكالمات الصوتية والإملاء الصوتي",
    subEn: "Voice calls & voice dictation",
    descAr:
      "يُمكّنك من إجراء المكالمات الصوتية المباشرة والتحدث مع المساعد أو إملاء الرسائل بالصوت.",
    descEn:
      "Enables live voice calls and speaking directly with the assistant or dictating messages.",
  },
  notifications: {
    titleAr: "الوصول للإشعارات",
    titleEn: "Notification Access",
    subAr: "تلخيص التنبيهات ومتابعة حالة المهام",
    subEn: "Summarize alerts & track task status",
    descAr:
      "يتيح للمساعد قراءة التنبيهات الواردة لتلخيصها عند طلبك ومتابعة حالة المهام الجارية.",
    descEn:
      "Allows the assistant to read incoming alerts to summarize them on request and track ongoing tasks.",
  },
  storage: {
    titleAr: "الملفات والتخزين",
    titleEn: "Files & Storage",
    subAr: "إرفاق المستندات وحفظ تقارير المهام",
    subEn: "Attach documents & save task reports",
    descAr:
      "يُستخدم لإرفاق الملفات والمستندات داخل المحادثة وحفظ تقارير وملخصات المهام على جهازك.",
    descEn:
      "Used to attach files and documents in chat and save task reports and summaries on your device.",
  },
};

function readSavedPermissions() {
  const result = { ...DEFAULT_PERMISSIONS_STATE };
  try {
    const raw = localStorage.getItem(PERMISSIONS_STORAGE_KEY);
    if (!raw) return result;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      Object.keys(DEFAULT_PERMISSIONS_STATE).forEach((key) => {
        if (typeof parsed[key] === "boolean") {
          result[key] = parsed[key];
        }
      });
    }
  } catch (_) {
    // استخدام القيم الافتراضية عند تعذّر قراءة التخزين المحلي
  }
  return result;
}

function savePermissions(perms) {
  try {
    localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(perms));
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

appState.permissions = readSavedPermissions();
let activePermissionKey = null;

const permHeroCountEl = document.getElementById("permissions-hero-count");
const permModalIconEl = document.getElementById("perm-modal-icon");
const permModalTitleEl = document.getElementById("perm-modal-title");
const permModalSubEl = document.getElementById("perm-modal-subtitle");
const permModalStatusLabelEl = document.getElementById("perm-modal-status-label");
const permModalStatusBadgeEl = document.getElementById("perm-modal-status-badge");
const permModalDescEl = document.getElementById("perm-modal-desc");
const permModalNoteEl = document.getElementById("perm-modal-demo-note");
const permModalToggleBtn = document.getElementById("btn-toggle-permission-state");
const permModalCloseBtn = document.getElementById("btn-close-permission-modal");

function syncPermissionModalUI() {
  if (!activePermissionKey || !PERMISSIONS_META[activePermissionKey]) return;

  const isEn = appState.lang === "en";
  const meta = PERMISSIONS_META[activePermissionKey];
  const isGranted = Boolean(appState.permissions[activePermissionKey]);

  if (permModalIconEl) {
    permModalIconEl.className = isGranted
      ? "perm-modal__icon perm-modal__icon--green"
      : "perm-modal__icon perm-modal__icon--amber";
  }
  if (permModalTitleEl) {
    permModalTitleEl.textContent = isEn ? meta.titleEn : meta.titleAr;
  }
  if (permModalSubEl) {
    permModalSubEl.textContent = isEn ? meta.subEn : meta.subAr;
  }
  if (permModalStatusLabelEl) {
    permModalStatusLabelEl.textContent = isEn ? "Current Status" : "الحالة الحالية";
  }
  if (permModalStatusBadgeEl) {
    permModalStatusBadgeEl.className = isGranted
      ? "pill-tag pill-tag--green"
      : "pill-tag pill-tag--amber";
    permModalStatusBadgeEl.textContent = isGranted
      ? isEn ? "Granted" : "ممنوح"
      : isEn ? "Not Granted" : "غير ممنوح";
  }
  if (permModalDescEl) {
    permModalDescEl.textContent = isEn ? meta.descEn : meta.descAr;
  }
  if (permModalNoteEl) {
    permModalNoteEl.textContent = isEn
      ? "Note: This is a demo UI only. No real permissions are changed on your phone; permission states are saved locally in this browser only."
      : "ملحوظة: هذه واجهة تجريبية فقط؛ لا يتم تعديل أي أذونات حقيقية على هاتفك، وتُحفظ حالة الإذن محليًا في هذا المتصفح فقط.";
  }
  if (permModalToggleBtn) {
    permModalToggleBtn.className = isGranted
      ? "soft-btn soft-btn--danger"
      : "primary-btn";
    permModalToggleBtn.textContent = isGranted
      ? isEn ? "Revoke Permission" : "إلغاء الإذن"
      : isEn ? "Grant Permission" : "منح الإذن";
  }
  if (permModalCloseBtn) {
    permModalCloseBtn.textContent = isEn ? "Close" : "إغلاق";
  }
}

function syncPermissionsUI() {
  const isEn = appState.lang === "en";
  const keys = Object.keys(PERMISSIONS_META);
  const totalCount = keys.length;
  let grantedCount = 0;

  keys.forEach((key) => {
    const isGranted = Boolean(appState.permissions[key]);
    if (isGranted) grantedCount += 1;

    const btn = document.querySelector(`[data-perm-manage="${key}"]`);
    if (!btn) return;

    const row = btn.closest(".list-row");
    const meta = PERMISSIONS_META[key];

    if (row) {
      const titleEl = row.querySelector(".list-row__title");
      const subEl = row.querySelector(".list-row__subtitle");
      const statusEl = row.querySelector(".status-dot-label");

      if (titleEl) titleEl.textContent = isEn ? meta.titleEn : meta.titleAr;
      if (subEl) subEl.textContent = isEn ? meta.subEn : meta.subAr;
      if (statusEl) {
        statusEl.className = isGranted
          ? "status-dot-label status-dot-label--green"
          : "status-dot-label status-dot-label--amber";
        statusEl.textContent = isGranted
          ? isEn ? "Granted" : "ممنوح"
          : isEn ? "Not Granted" : "غير ممنوح";
      }
    }

    btn.className = isGranted ? "soft-btn" : "primary-btn primary-btn--xs";
    btn.textContent = isGranted
      ? isEn ? "Manage" : "إدارة"
      : isEn ? "Grant" : "منح";
  });

  // تحديث عداد بطاقة الأذونات في شاشة الأذونات
  if (permHeroCountEl) {
    permHeroCountEl.className =
      grantedCount > 0 ? "pill-tag pill-tag--green" : "pill-tag pill-tag--amber";
    permHeroCountEl.textContent = isEn
      ? `${grantedCount} of ${totalCount} permissions enabled`
      : `${grantedCount} من ${totalCount} أذونات مفعّلة`;
  }

  const permsHeroTitle = document.querySelector("#screen-permissions .hero-card__title");
  const permsHeroDesc = document.querySelector("#screen-permissions .hero-card__desc");
  const permsSectionLabel = document.querySelector("#screen-permissions .section-label");
  const permsFootnote = document.querySelector("#screen-permissions .screen-footnote");

  if (permsHeroTitle) {
    permsHeroTitle.textContent = isEn
      ? "Device Permissions & Privacy"
      : "صلاحيات الجهاز والخصوصية";
  }
  if (permsHeroDesc) {
    permsHeroDesc.textContent = isEn
      ? "The app uses these permissions locally only when you request a task that needs them."
      : "يستخدم التطبيق هذه الأذونات محليًا فقط عند طلبك لمهمة تحتاجها.";
  }
  if (permsSectionLabel) {
    permsSectionLabel.textContent = isEn ? "Core Permissions" : "الأذونات الأساسية";
  }
  if (permsFootnote) {
    permsFootnote.textContent = isEn
      ? "You can change or revoke any permission anytime without affecting text chat."
      : "يمكنك تعديل أو إلغاء أي إذن في أي وقت من إعدادات النظام دون التأثير على استخدام المحادثة النصية.";
  }

  // تحديث عداد «مراجعة الأذونات المطلوبة» في شاشة التحكم بالهاتف
  const phonePermsCountEl =
    document.getElementById("phone-control-perms-count") ||
    document.querySelector(
      '#screen-phone-control .list-row[data-nav="permissions"] .list-row__subtitle'
    );
  const phonePermsTitleEl = document.querySelector(
    '#screen-phone-control .list-row[data-nav="permissions"] .list-row__title'
  );

  if (phonePermsTitleEl) {
    phonePermsTitleEl.textContent = isEn
      ? "Review Required Permissions"
      : "مراجعة الأذونات المطلوبة";
  }
  if (phonePermsCountEl) {
    phonePermsCountEl.textContent = isEn
      ? `${grantedCount} of ${totalCount} permissions currently enabled`
      : `${grantedCount} من ${totalCount} أذونات مفعّلة حاليًا`;
  }

  syncPermissionModalUI();
}

if (permModalToggleBtn) {
  permModalToggleBtn.addEventListener("click", () => {
    if (!activePermissionKey || !PERMISSIONS_META[activePermissionKey]) return;

    const nextGranted = !appState.permissions[activePermissionKey];
    appState.permissions[activePermissionKey] = nextGranted;
    savePermissions(appState.permissions);
    syncPermissionsUI();
    closeOverlay("modal-permission-manage");

    showUiOnlyToast(
      nextGranted
        ? appState.lang === "en" ? "Permission granted (demo)" : "تم منح الإذن"
        : appState.lang === "en" ? "Permission revoked (demo)" : "تم إلغاء الإذن"
    );
  });
}

document.addEventListener("click", (e) => {
  const permBtn = e.target.closest("[data-perm-manage]");
  if (permBtn) {
    const key = permBtn.dataset.permManage;
    if (!PERMISSIONS_META[key]) return;
    activePermissionKey = key;
    syncPermissionModalUI();
    openOverlay("modal-permission-manage");
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncPermissionsUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-permission-manage");
  }
});

syncPermissionsUI();

/* =========================================================
   تشغيل أنماط بحث الويب الثلاثة + اختيار الحد الأقصى للنتائج
   ========================================================= */
const WEB_SEARCH_MODE_KEY = "mooni_web_search_mode";
const WEB_SEARCH_MAX_RESULTS_KEY = "mooni_web_search_max_results";
const VALID_WEB_SEARCH_MODES = ["fast", "deep", "lite"];
const VALID_WEB_MAX_RESULTS = [3, 5, 10];

const WEB_SEARCH_MODES_META = {
  fast: {
    titleAr: "البحث السريع الافتراضي",
    titleEn: "Default Fast Search",
    subAr: "توازن ممتاز بين السرعة ودقة المصادر",
    subEn: "Great balance between speed and source accuracy",
  },
  deep: {
    titleAr: "بحث عميق متعدد الصفحات",
    titleEn: "Deep Multi-Page Search",
    subAr: "يقارن عدة مراجع للتقارير والأسئلة التقنية",
    subEn: "Compares multiple references for reports and technical questions",
  },
  lite: {
    titleAr: "البحث المقتصد للبيانات",
    titleEn: "Data-Saver Search",
    subAr: "يجلب المقتطفات الأساسية فقط لتقليل استهلاك الباقة",
    subEn: "Fetches essential snippets only to reduce data usage",
  },
};

const WEB_RESULTS_OPTIONS_META = {
  3: {
    titleAr: "3 نتائج",
    titleEn: "3 results",
    tagAr: "سريع",
    tagEn: "Fast",
    descAr: "أسرع استجابة مع أقل استهلاك للبيانات.",
    descEn: "Fastest response with minimal data usage.",
  },
  5: {
    titleAr: "5 نتائج",
    titleEn: "5 results",
    tagAr: "افتراضي",
    tagEn: "Default",
    descAr: "توازن مناسب بين سرعة العرض وتنوّع المصادر.",
    descEn: "Balanced speed and source variety.",
  },
  10: {
    titleAr: "10 نتائج",
    titleEn: "10 results",
    tagAr: "شامل",
    tagEn: "Comprehensive",
    descAr: "تغطية أوسع لعدة مصادر للتقارير والمقارنات.",
    descEn: "Broader coverage across sources for reports and comparisons.",
  },
};

function readSavedWebSearchMode() {
  try {
    const saved = localStorage.getItem(WEB_SEARCH_MODE_KEY);
    return VALID_WEB_SEARCH_MODES.includes(saved) ? saved : "fast";
  } catch (_) {
    return "fast";
  }
}

function saveWebSearchMode(mode) {
  try {
    localStorage.setItem(WEB_SEARCH_MODE_KEY, mode);
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

function readSavedWebMaxResults() {
  try {
    const saved = Number(localStorage.getItem(WEB_SEARCH_MAX_RESULTS_KEY));
    return VALID_WEB_MAX_RESULTS.includes(saved) ? saved : 5;
  } catch (_) {
    return 5;
  }
}

function saveWebMaxResults(count) {
  try {
    localStorage.setItem(WEB_SEARCH_MAX_RESULTS_KEY, String(count));
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

appState.webSearch = {
  mode: readSavedWebSearchMode(),
  maxResults: readSavedWebMaxResults(),
};

function syncWebSearchUI() {
  const isEn = appState.lang === "en";
  const currentMode = appState.webSearch.mode;
  const currentMax = appState.webSearch.maxResults;

  // تحديث نصوص البطاقة العلوية وعناوين الأقسام داخل شاشة بحث الويب
  const heroTag = document.querySelector("#screen-web-search .hero-card .pill-tag");
  const heroTitle = document.querySelector("#screen-web-search .hero-card__title");
  const heroDesc = document.querySelector("#screen-web-search .hero-card__desc");
  const sectionLabels = document.querySelectorAll("#screen-web-search .section-label");

  if (heroTag) heroTag.textContent = isEn ? "Updated Sources" : "مصادر محدثة";
  if (heroTitle) {
    heroTitle.textContent = isEn
      ? "Live Internet Search"
      : "البحث المباشر على الإنترنت";
  }
  if (heroDesc) {
    heroDesc.textContent = isEn
      ? "Fetches recent information and cited sources for questions needing up-to-date data."
      : "يجلب معلومات حديثة ومصادر موثقة عند طرح أسئلة تحتاج بيانات آنية.";
  }
  if (sectionLabels[0]) {
    sectionLabels[0].textContent = isEn
      ? "Search Engine & Mode"
      : "محرك ونمط البحث";
  }
  if (sectionLabels[1]) {
    sectionLabels[1].textContent = isEn ? "Result Options" : "خيارات النتائج";
  }

  // تحديث أزرار أنماط بحث الويب الثلاثة
  document.querySelectorAll("[data-web-search-mode]").forEach((btn) => {
    const mode = btn.dataset.webSearchMode;
    const meta = WEB_SEARCH_MODES_META[mode];
    const isActive = mode === currentMode;

    btn.classList.toggle("is-selected", isActive);
    btn.setAttribute("aria-checked", String(isActive));

    if (meta) {
      const titleEl = btn.querySelector(".list-row__title");
      const subEl = btn.querySelector(".list-row__subtitle");
      if (titleEl) titleEl.textContent = isEn ? meta.titleEn : meta.titleAr;
      if (subEl) subEl.textContent = isEn ? meta.subEn : meta.subAr;
    }

    const badgeEl = btn.querySelector("[data-mode-badge]");
    const dotEl = btn.querySelector("[data-mode-dot]");
    if (badgeEl) {
      badgeEl.hidden = !isActive;
      badgeEl.textContent = isEn ? "Active" : "نشط";
    }
    if (dotEl) dotEl.hidden = isActive;
  });

  // تحديث صف الحد الأقصى للنتائج والملحوظة التجريبية
  const maxTitleEl = document.getElementById("web-max-results-title");
  const maxSubEl = document.getElementById("web-max-results-subtitle");
  const maxBadgeEl = document.getElementById("web-max-results-badge");
  const demoNoteEl = document.getElementById("web-search-demo-note");

  if (maxTitleEl) {
    maxTitleEl.textContent = isEn ? "Maximum Results" : "الحد الأقصى للنتائج";
  }
  if (maxSubEl) {
    maxSubEl.textContent = isEn
      ? "Number of sources reviewed in each search"
      : "عدد المصادر التي يراجعها المساعد في كل بحث";
  }
  if (maxBadgeEl) {
    const optMeta = WEB_RESULTS_OPTIONS_META[currentMax] || WEB_RESULTS_OPTIONS_META[5];
    maxBadgeEl.textContent = isEn ? optMeta.titleEn : optMeta.titleAr;
  }
  if (demoNoteEl) {
    demoNoteEl.textContent = isEn
      ? "Note: These are demo UI settings only. No real web search is active right now; your preferences are saved locally in this browser."
      : "ملحوظة: هذه إعدادات واجهة تجريبية فقط؛ لا يوجد بحث ويب حقيقي شغّال حاليًا، وتُحفظ اختياراتك محليًا في هذا المتصفح فقط.";
  }

  // تحديث نافذة اختيار الحد الأقصى للنتائج
  const modalTitle = document.getElementById("web-results-modal-title");
  const modalSub = document.getElementById("web-results-modal-subtitle");
  const modalNote = document.getElementById("web-results-modal-note");
  const closeBtn = document.getElementById("btn-close-web-results");

  if (modalTitle) {
    modalTitle.textContent = isEn ? "Maximum Results" : "الحد الأقصى للنتائج";
  }
  if (modalSub) {
    modalSub.textContent = isEn
      ? "Choose how many sources are reviewed per search"
      : "اختر عدد المصادر التي تُراجع في كل عملية بحث";
  }
  if (modalNote) {
    modalNote.textContent = isEn
      ? "Note: Demo UI settings only — no real web search is running."
      : "ملحوظة: هذه إعدادات واجهة تجريبية فقط ولا يتم إجراء بحث ويب حقيقي حاليًا.";
  }
  if (closeBtn) closeBtn.textContent = isEn ? "Close" : "إغلاق";

  document.querySelectorAll("[data-select-web-results]").forEach((btn) => {
    const count = Number(btn.dataset.selectWebResults);
    const isSelected = count === currentMax;
    const optMeta = WEB_RESULTS_OPTIONS_META[count];

    btn.classList.toggle("is-selected", isSelected);
    btn.setAttribute("aria-checked", String(isSelected));

    if (optMeta) {
      const titleEl = btn.querySelector(".policy-option__title");
      const tagEl = btn.querySelector(".pill-tag");
      const descEl = btn.querySelector(".policy-option__desc");
      if (titleEl) titleEl.textContent = isEn ? optMeta.titleEn : optMeta.titleAr;
      if (tagEl) tagEl.textContent = isEn ? optMeta.tagEn : optMeta.tagAr;
      if (descEl) descEl.textContent = isEn ? optMeta.descEn : optMeta.descAr;
    }
  });
}

document.addEventListener("click", (e) => {
  const modeBtn = e.target.closest("[data-web-search-mode]");
  if (modeBtn) {
    const nextMode = modeBtn.dataset.webSearchMode;
    if (!VALID_WEB_SEARCH_MODES.includes(nextMode)) return;

    appState.webSearch.mode = nextMode;
    saveWebSearchMode(nextMode);
    syncWebSearchUI();
    showUiOnlyToast(
      appState.lang === "en"
        ? "Search mode saved (demo)"
        : "تم حفظ نمط البحث (واجهة تجريبية)"
    );
    return;
  }

  const openResultsBtn = e.target.closest(
    '#btn-web-max-results, [data-action="open-web-max-results"]'
  );
  if (openResultsBtn) {
    syncWebSearchUI();
    openOverlay("modal-web-max-results");
    return;
  }

  const pickResultsBtn = e.target.closest("[data-select-web-results]");
  if (pickResultsBtn) {
    const nextCount = Number(pickResultsBtn.dataset.selectWebResults);
    if (!VALID_WEB_MAX_RESULTS.includes(nextCount)) return;

    appState.webSearch.maxResults = nextCount;
    saveWebMaxResults(nextCount);
    syncWebSearchUI();
    closeOverlay("modal-web-max-results");
    showUiOnlyToast(
      appState.lang === "en"
        ? `Max results set to ${nextCount} (demo)`
        : `تم ضبط الحد الأقصى إلى ${nextCount} نتائج`
    );
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncWebSearchUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-web-max-results");
  }
});

syncWebSearchUI();

/* =========================================================
   تشغيل أزرار شاشة الإضافات (تثبيت / إلغاء تثبيت + إضافة أداة جديدة)
   ========================================================= */
const EXTENSIONS_STORAGE_KEY = "mooni_extensions_state";
const INSTALLABLE_EXT_IDS = ["mcp", "quick-notes", "voice-transcribe"];

const INSTALLABLE_EXT_META = {
  mcp: {
    titleAr: "جسر الأدوات المحلي (MCP)",
    titleEn: "Local Tools Bridge (MCP)",
    subAr: "ربط أوامر وخدمات محلية مخصصة بأمان",
    subEn: "Securely connect custom local commands & services",
  },
  "quick-notes": {
    titleAr: "الملاحظات السريعة",
    titleEn: "Quick Notes",
    subAr: "حفظ الأفكار والملخصات في دفتر مرتب",
    subEn: "Save ideas and summaries in an organized notebook",
  },
  "voice-transcribe": {
    titleAr: "تفريغ التسجيلات الصوتية",
    titleEn: "Audio Transcription",
    subAr: "تحويل المقاطع الصوتية إلى نص عربي منسّق",
    subEn: "Convert audio clips into clean formatted text",
  },
};

function readSavedExtensionsState() {
  try {
    const raw = localStorage.getItem(EXTENSIONS_STORAGE_KEY);
    if (!raw) return { installedIds: [], customTools: [] };
    const parsed = JSON.parse(raw);

    const installedIds = Array.isArray(parsed.installedIds)
      ? parsed.installedIds.filter(
          (id, idx, arr) =>
            INSTALLABLE_EXT_IDS.includes(id) && arr.indexOf(id) === idx
        )
      : [];

    const customTools = Array.isArray(parsed.customTools)
      ? parsed.customTools
          .filter(
            (t) =>
              t &&
              typeof t.id === "string" &&
              typeof t.name === "string" &&
              t.name.trim()
          )
          .map((t) => ({
            id: t.id,
            name: t.name.trim(),
            desc: typeof t.desc === "string" ? t.desc.trim() : "",
          }))
      : [];

    return { installedIds, customTools };
  } catch (_) {
    return { installedIds: [], customTools: [] };
  }
}

function saveExtensionsState(state) {
  try {
    localStorage.setItem(EXTENSIONS_STORAGE_KEY, JSON.stringify(state));
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

appState.extensions = readSavedExtensionsState();
let addExtHasError = false;

const installedExtensionsCard = document.getElementById("installed-extensions-card");
const availableExtensionsCard = document.getElementById("available-extensions-card");
const availableExtensionsEmpty = document.getElementById("available-extensions-empty");
const installedExtensionsLabel = document.getElementById("installed-extensions-label");
const availableExtensionsLabel = document.getElementById("available-extensions-label");
const extensionsDemoNote = document.getElementById("extensions-demo-note");
const sidebarExtLabel = document.getElementById("sidebar-extensions-label");
const sidebarExtBadge = document.getElementById("sidebar-extensions-badge");

const builtInInstalledCount = installedExtensionsCard
  ? installedExtensionsCard.querySelectorAll(
      ":scope > .list-row:not([data-installable-ext]):not([data-custom-ext-row])"
    ).length
  : 4;

const addExtForm = document.getElementById("add-extension-form");
const extNameInput = document.getElementById("ext-name-input");
const extDescInput = document.getElementById("ext-desc-input");
const addExtFeedback = document.getElementById("add-ext-feedback");
const saveExtBtn = document.getElementById("btn-save-extension");
const closeAddExtBtn = document.getElementById("btn-close-add-extension");

function renderAddExtFeedback() {
  if (!addExtFeedback) return;
  if (!addExtHasError) {
    addExtFeedback.hidden = true;
    addExtFeedback.textContent = "";
    addExtFeedback.className = "provider-test-result";
    return;
  }

  const isEn = appState.lang === "en";
  addExtFeedback.textContent = isEn
    ? "Please enter a tool name before saving."
    : "يرجى إدخال اسم الأداة قبل الإضافة والحفظ.";
  addExtFeedback.className = "provider-test-result provider-test-result--error";
  addExtFeedback.hidden = false;
}

function createCustomExtRow(tool, isEn) {
  const row = document.createElement("div");
  row.className = "list-row list-row--static";
  row.dataset.customExtRow = "true";

  const icon = document.createElement("span");
  icon.className = "list-row__icon list-row__icon--purple";
  icon.innerHTML =
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
    '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>' +
    "</svg>";

  const content = document.createElement("span");
  content.className = "list-row__content";

  const title = document.createElement("span");
  title.className = "list-row__title ext-custom-title";
  title.textContent = tool.name;
  title.title = tool.name;

  const sub = document.createElement("span");
  sub.className = "list-row__subtitle";
  sub.textContent =
    tool.desc ||
    (isEn ? "Custom tool saved locally" : "أداة مخصصة محفوظة محليًا");

  content.append(title, sub);

  const delBtn = document.createElement("button");
  delBtn.type = "button";
  delBtn.className = "soft-btn soft-btn--danger";
  delBtn.dataset.deleteCustomExt = tool.id;
  delBtn.textContent = isEn ? "Delete" : "حذف";

  row.append(icon, content, delBtn);
  return row;
}

function syncExtensionsUI() {
  const isEn = appState.lang === "en";
  let availableCount = 0;

  // نقل صفوف الإضافات الثلاث بين «المثبّتة» و«المتاحة»
  INSTALLABLE_EXT_IDS.forEach((extId) => {
    const row = document.querySelector(`[data-installable-ext="${extId}"]`);
    if (!row) return;

    const isInstalled = appState.extensions.installedIds.includes(extId);
    const meta = INSTALLABLE_EXT_META[extId];

    if (meta) {
      const titleEl = row.querySelector(".list-row__title");
      const subEl = row.querySelector(".list-row__subtitle");
      if (titleEl) titleEl.textContent = isEn ? meta.titleEn : meta.titleAr;
      if (subEl) subEl.textContent = isEn ? meta.subEn : meta.subAr;
    }

    const actionBtn = row.querySelector("[data-ext-toggle]");
    if (actionBtn) {
      actionBtn.className = isInstalled ? "soft-btn soft-btn--danger" : "soft-btn";
      actionBtn.textContent = isInstalled
        ? isEn ? "Uninstall" : "إلغاء التثبيت"
        : isEn ? "Install" : "تثبيت";
    }

    if (isInstalled && installedExtensionsCard) {
      installedExtensionsCard.appendChild(row);
    } else if (availableExtensionsCard) {
      availableExtensionsCard.appendChild(row);
      availableCount += 1;
    }
  });

  // إعادة رسم الأدوات المخصصة المضافة داخل قسم «الإضافات المثبّتة»
  if (installedExtensionsCard) {
    installedExtensionsCard
      .querySelectorAll('[data-custom-ext-row="true"]')
      .forEach((el) => el.remove());

    appState.extensions.customTools.forEach((tool) => {
      installedExtensionsCard.appendChild(createCustomExtRow(tool, isEn));
    });
  }

  // إظهار رسالة لطيفة إذا تم تثبيت جميع الإضافات المتاحة
  if (availableExtensionsCard) availableExtensionsCard.hidden = availableCount === 0;
  if (availableExtensionsEmpty) {
    availableExtensionsEmpty.hidden = availableCount > 0;
    availableExtensionsEmpty.textContent = isEn
      ? "All available extensions are currently installed."
      : "كل الإضافات المتاحة مثبّتة حاليًا.";
  }

  // تحديث عداد الإضافات في الشريط الجانبي وفي عنوان القسم
  const totalInstalled =
    builtInInstalledCount +
    appState.extensions.installedIds.length +
    appState.extensions.customTools.length;

  if (sidebarExtBadge) sidebarExtBadge.textContent = String(totalInstalled);
  if (sidebarExtLabel) {
    sidebarExtLabel.textContent = isEn ? "Extensions" : "الإضافات";
  }

  if (installedExtensionsLabel) {
    installedExtensionsLabel.textContent = isEn
      ? `Installed Extensions (${totalInstalled})`
      : `الإضافات المثبّتة (${totalInstalled})`;
  }
  if (availableExtensionsLabel) {
    availableExtensionsLabel.textContent = isEn
      ? "Available Extensions"
      : "إضافات متاحة";
  }
  if (extensionsDemoNote) {
    extensionsDemoNote.textContent = isEn
      ? "Note: This is a demo UI only. No real tools are installed or executed; your extensions list is saved locally in this browser only."
      : "ملحوظة: هذه واجهة تجريبية فقط؛ لا يتم تثبيت أو تشغيل أدوات حقيقية على الجهاز، وتُحفظ قائمة الإضافات محليًا في هذا المتصفح فقط.";
  }

  // تحديث نصوص نافذة «إضافة أداة جديدة»
  const modalTitle = document.getElementById("add-ext-modal-title");
  const modalSub = document.getElementById("add-ext-modal-subtitle");
  const nameLabel = document.getElementById("ext-name-label");
  const descLabel = document.getElementById("ext-desc-label");
  const modalNote = document.getElementById("add-ext-demo-note");

  if (modalTitle) modalTitle.textContent = isEn ? "Add New Tool" : "إضافة أداة جديدة";
  if (modalSub) {
    modalSub.textContent = isEn
      ? "Add a custom tool to your installed extensions"
      : "أضف أداة مخصصة إلى قائمة الإضافات المثبّتة";
  }
  if (nameLabel) nameLabel.textContent = isEn ? "Tool Name" : "اسم الأداة";
  if (descLabel) descLabel.textContent = isEn ? "Tool Description" : "وصف الأداة";
  if (extNameInput) {
    extNameInput.placeholder = isEn ? "e.g. Document Translator" : "مثال: مترجم المستندات";
  }
  if (extDescInput) {
    extDescInput.placeholder = isEn
      ? "Short description of what this tool does (optional)"
      : "وصف مختصر لما تفعله الأداة (اختياري)";
  }
  if (modalNote) {
    modalNote.textContent = isEn
      ? "Note: This is a demo UI only. No real tool is installed or executed; only its name and description are saved locally in this browser."
      : "ملحوظة: هذه واجهة تجريبية فقط؛ لا يتم تثبيت أو تشغيل أي أداة فعلية، ويُحفظ اسم الأداة ووصفها محليًا في هذا المتصفح فقط.";
  }
  if (saveExtBtn) saveExtBtn.textContent = isEn ? "Add & Save" : "إضافة وحفظ";
  if (closeAddExtBtn) closeAddExtBtn.textContent = isEn ? "Close" : "إغلاق";

  renderAddExtFeedback();
}

function openAddExtensionModal() {
  addExtHasError = false;
  if (extNameInput) extNameInput.value = "";
  if (extDescInput) extDescInput.value = "";
  syncExtensionsUI();
  openOverlay("modal-add-extension");
  if (extNameInput) extNameInput.focus();
}

if (addExtForm) {
  addExtForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameVal = (extNameInput ? extNameInput.value : "").trim();
    const descVal = (extDescInput ? extDescInput.value : "").trim();

    if (!nameVal) {
      addExtHasError = true;
      renderAddExtFeedback();
      if (extNameInput) extNameInput.focus();
      return;
    }

    const newTool = {
      id: `ext_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: nameVal,
      desc: descVal,
    };

    appState.extensions.customTools.push(newTool);
    saveExtensionsState(appState.extensions);
    addExtHasError = false;
    syncExtensionsUI();
    closeOverlay("modal-add-extension");
    showUiOnlyToast(
      appState.lang === "en" ? "Custom tool added (demo)" : "تمت إضافة الأداة وحفظها"
    );
  });
}

document.addEventListener("click", (e) => {
  const toggleExtBtn = e.target.closest("[data-ext-toggle]");
  if (toggleExtBtn) {
    const extId = toggleExtBtn.dataset.extToggle;
    if (!INSTALLABLE_EXT_IDS.includes(extId)) return;

    const alreadyInstalled = appState.extensions.installedIds.includes(extId);
    if (alreadyInstalled) {
      appState.extensions.installedIds = appState.extensions.installedIds.filter(
        (id) => id !== extId
      );
    } else {
      appState.extensions.installedIds.push(extId);
    }

    saveExtensionsState(appState.extensions);
    syncExtensionsUI();
    showUiOnlyToast(
      alreadyInstalled
        ? appState.lang === "en" ? "Extension uninstalled (demo)" : "تم إلغاء تثبيت الإضافة"
        : appState.lang === "en" ? "Extension installed (demo)" : "تم تثبيت الإضافة"
    );
    return;
  }

  const openAddBtn = e.target.closest(
    '#btn-open-add-extension, [data-action="open-add-extension"]'
  );
  if (openAddBtn) {
    openAddExtensionModal();
    return;
  }

  const deleteCustomBtn = e.target.closest("[data-delete-custom-ext]");
  if (deleteCustomBtn) {
    const targetId = deleteCustomBtn.dataset.deleteCustomExt;
    appState.extensions.customTools = appState.extensions.customTools.filter(
      (tool) => tool.id !== targetId
    );
    saveExtensionsState(appState.extensions);
    syncExtensionsUI();
    showUiOnlyToast(
      appState.lang === "en" ? "Custom tool deleted" : "تم حذف الأداة المخصصة"
    );
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncExtensionsUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-add-extension");
  }
});

syncExtensionsUI();

/* =========================================================
   تشغيل أزرار شاشة إعدادات المكالمة (النبرات + السرعة + لغة الاستماع)
   ========================================================= */
const CALL_VOICE_STORAGE_KEY = "mooni_call_voice";
const CALL_SPEED_STORAGE_KEY = "mooni_call_speed";
const CALL_LISTEN_LANG_STORAGE_KEY = "mooni_call_listen_lang";

const VALID_CALL_VOICES = ["naseem", "ofoq", "sada", "siraj"];
const VALID_CALL_SPEEDS = ["0.75x", "1.0x", "1.25x", "1.5x"];
const VALID_CALL_LISTEN_LANGS = ["auto-ar", "ar", "en"];

const CALL_VOICES_META = {
  naseem: {
    nameAr: "نسيم",
    nameEn: "Naseem",
    descAr: "هادئ ومتزن",
    descEn: "Calm & balanced",
  },
  ofoq: {
    nameAr: "أفق",
    nameEn: "Ofoq",
    descAr: "واضح وعملي",
    descEn: "Clear & practical",
  },
  sada: {
    nameAr: "صدى",
    nameEn: "Sada",
    descAr: "دافئ وودود",
    descEn: "Warm & friendly",
  },
  siraj: {
    nameAr: "سراج",
    nameEn: "Siraj",
    descAr: "سريع ومباشر",
    descEn: "Fast & direct",
  },
};

const CALL_SPEEDS_META = {
  "0.75x": {
    tagAr: "أبطأ",
    tagEn: "Slower",
    descAr: "نطق هادئ وبطيء لمتابعة التفاصيل بوضوح.",
    descEn: "Calm, slower speech for following details clearly.",
  },
  "1.0x": {
    tagAr: "افتراضي",
    tagEn: "Default",
    descAr: "السرعة الطبيعية المتوازنة للمحادثة.",
    descEn: "Natural, balanced conversation pace.",
  },
  "1.25x": {
    tagAr: "سريع",
    tagEn: "Fast",
    descAr: "إيقاع أسرع قليلًا لإنجاز الردود بوقت أقل.",
    descEn: "Slightly brisker pace for quicker replies.",
  },
  "1.5x": {
    tagAr: "فائق",
    tagEn: "Rapid",
    descAr: "أقصى سرعة للملخصات والمراجعة السريعة.",
    descEn: "Fastest pace for summaries and quick reviews.",
  },
};

const CALL_LISTEN_LANGS_META = {
  "auto-ar": {
    labelAr: "تلقائي (عربي)",
    labelEn: "Auto (Arabic)",
    tagAr: "افتراضي",
    tagEn: "Default",
    descAr: "يتعرّف تلقائيًا على العربية مع دعم الكلمات الإنجليزية.",
    descEn: "Automatically detects Arabic with English phrase support.",
    rowSubAr: "التعرّف التلقائي على العربية والإنجليزية",
    rowSubEn: "Auto-detect Arabic and English",
  },
  ar: {
    labelAr: "العربية",
    labelEn: "Arabic",
    tagAr: "ثابت",
    tagEn: "Fixed",
    descAr: "التركيز على التعرّف الصوتي باللغة العربية فقط.",
    descEn: "Focuses speech recognition on Arabic only.",
    rowSubAr: "التعرّف الصوتي باللغة العربية فقط",
    rowSubEn: "Speech recognition in Arabic only",
  },
  en: {
    labelAr: "الإنجليزية",
    labelEn: "English",
    tagAr: "English",
    tagEn: "Fixed",
    descAr: "التركيز على التعرّف الصوتي باللغة الإنجليزية فقط.",
    descEn: "Focuses speech recognition on English only.",
    rowSubAr: "التعرّف الصوتي باللغة الإنجليزية فقط",
    rowSubEn: "Speech recognition in English only",
  },
};

function readCallSetting(key, validList, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return validList.includes(saved) ? saved : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveCallSetting(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

appState.callSettings = {
  voice: readCallSetting(CALL_VOICE_STORAGE_KEY, VALID_CALL_VOICES, "naseem"),
  speed: readCallSetting(CALL_SPEED_STORAGE_KEY, VALID_CALL_SPEEDS, "1.0x"),
  listenLang: readCallSetting(
    CALL_LISTEN_LANG_STORAGE_KEY,
    VALID_CALL_LISTEN_LANGS,
    "auto-ar"
  ),
};

function syncCallSettingsUI() {
  const isEn = appState.lang === "en";
  const { voice, speed, listenLang } = appState.callSettings;

  // عناوين الأقسام والملحوظة التجريبية في شاشة إعدادات المكالمة
  const voiceLabel = document.getElementById("call-voice-section-label");
  const controlsLabel = document.getElementById("call-controls-section-label");
  const demoNote = document.getElementById("call-settings-demo-note");

  if (voiceLabel) voiceLabel.textContent = isEn ? "Voice Tone" : "نبرة الصوت";
  if (controlsLabel) {
    controlsLabel.textContent = isEn
      ? "Listening & Speaking Controls"
      : "التحكم بالاستماع والتحدث";
  }
  if (demoNote) {
    demoNote.textContent = isEn
      ? "Note: These are demo UI settings only. No real voice call is active right now; your choices are saved locally in this browser."
      : "ملحوظة: هذه إعدادات واجهة تجريبية فقط؛ لا توجد مكالمة صوتية حقيقية شغّالة حاليًا، وتُحفظ اختياراتك محليًا في هذا المتصفح فقط.";
  }

  // تحديث بطاقات نبرات الصوت الأربعة
  document.querySelectorAll("[data-call-voice]").forEach((btn) => {
    const voiceId = btn.dataset.callVoice;
    const isSelected = voiceId === voice;
    const meta = CALL_VOICES_META[voiceId];

    btn.classList.toggle("is-selected", isSelected);
    btn.setAttribute("aria-checked", String(isSelected));

    if (meta) {
      const nameEl = btn.querySelector(".preset-card__name");
      const descEl = btn.querySelector(".preset-card__desc");
      if (nameEl) nameEl.textContent = isEn ? meta.nameEn : meta.nameAr;
      if (descEl) descEl.textContent = isEn ? meta.descEn : meta.descAr;
    }
  });

  // تحديث صف سرعة التحدث
  const speedTitle = document.getElementById("call-speed-title");
  const speedSub = document.getElementById("call-speed-subtitle");
  const speedBadge = document.getElementById("call-speed-badge");
  const speedMeta = CALL_SPEEDS_META[speed] || CALL_SPEEDS_META["1.0x"];

  if (speedTitle) speedTitle.textContent = isEn ? "Speaking Speed" : "سرعة التحدث";
  if (speedSub) {
    speedSub.textContent = isEn ? speedMeta.descEn : speedMeta.descAr;
  }
  if (speedBadge) speedBadge.textContent = speed;

  // تحديث صف لغة الاستماع
  const listenTitle = document.getElementById("call-listen-lang-title");
  const listenSub = document.getElementById("call-listen-lang-subtitle");
  const listenBadge = document.getElementById("call-listen-lang-badge");
  const listenMeta =
    CALL_LISTEN_LANGS_META[listenLang] || CALL_LISTEN_LANGS_META["auto-ar"];

  if (listenTitle) {
    listenTitle.textContent = isEn ? "Listening Language" : "لغة الاستماع";
  }
  if (listenSub) {
    listenSub.textContent = isEn ? listenMeta.rowSubEn : listenMeta.rowSubAr;
  }
  if (listenBadge) {
    listenBadge.textContent = isEn ? listenMeta.labelEn : listenMeta.labelAr;
  }

  // تحديث نافذة اختيار سرعة التحدث
  const speedModalTitle = document.getElementById("call-speed-modal-title");
  const speedModalSub = document.getElementById("call-speed-modal-subtitle");
  const speedModalNote = document.getElementById("call-speed-modal-note");
  const closeSpeedBtn = document.getElementById("btn-close-call-speed");

  if (speedModalTitle) {
    speedModalTitle.textContent = isEn ? "Speaking Speed" : "سرعة التحدث";
  }
  if (speedModalSub) {
    speedModalSub.textContent = isEn
      ? "Choose your preferred voice playback pace"
      : "اختر سرعة الرد الصوتي المناسبة لك";
  }
  if (speedModalNote) {
    speedModalNote.textContent = isEn
      ? "Note: Demo UI settings only — no real voice call is active."
      : "ملحوظة: هذه إعدادات واجهة تجريبية فقط ولا توجد مكالمة صوتية حقيقية شغّالة حاليًا.";
  }
  if (closeSpeedBtn) closeSpeedBtn.textContent = isEn ? "Close" : "إغلاق";

  document.querySelectorAll("[data-select-call-speed]").forEach((btn) => {
    const val = btn.dataset.selectCallSpeed;
    const isSelected = val === speed;
    const meta = CALL_SPEEDS_META[val];

    btn.classList.toggle("is-selected", isSelected);
    btn.setAttribute("aria-checked", String(isSelected));

    if (meta) {
      const tagEl = btn.querySelector(".pill-tag");
      const descEl = btn.querySelector(".policy-option__desc");
      if (tagEl) tagEl.textContent = isEn ? meta.tagEn : meta.tagAr;
      if (descEl) descEl.textContent = isEn ? meta.descEn : meta.descAr;
    }
  });

  // تحديث نافذة اختيار لغة الاستماع
  const langModalTitle = document.getElementById("call-listen-lang-modal-title");
  const langModalSub = document.getElementById("call-listen-lang-modal-subtitle");
  const langModalNote = document.getElementById("call-listen-lang-modal-note");
  const closeLangBtn = document.getElementById("btn-close-call-listen-lang");

  if (langModalTitle) {
    langModalTitle.textContent = isEn ? "Listening Language" : "لغة الاستماع";
  }
  if (langModalSub) {
    langModalSub.textContent = isEn
      ? "Choose the language recognized while speaking"
      : "اختر اللغة التي يتعرّف عليها المساعد أثناء التحدث";
  }
  if (langModalNote) {
    langModalNote.textContent = isEn
      ? "Note: Demo UI settings only — no real voice call is active."
      : "ملحوظة: هذه إعدادات واجهة تجريبية فقط ولا توجد مكالمة صوتية حقيقية شغّالة حاليًا.";
  }
  if (closeLangBtn) closeLangBtn.textContent = isEn ? "Close" : "إغلاق";

  document.querySelectorAll("[data-select-call-listen-lang]").forEach((btn) => {
    const val = btn.dataset.selectCallListenLang;
    const isSelected = val === listenLang;
    const meta = CALL_LISTEN_LANGS_META[val];

    btn.classList.toggle("is-selected", isSelected);
    btn.setAttribute("aria-checked", String(isSelected));

    if (meta) {
      const titleEl = btn.querySelector(".policy-option__title");
      const tagEl = btn.querySelector(".pill-tag");
      const descEl = btn.querySelector(".policy-option__desc");
      if (titleEl) titleEl.textContent = isEn ? meta.labelEn : meta.labelAr;
      if (tagEl) tagEl.textContent = isEn ? meta.tagEn : meta.tagAr;
      if (descEl) descEl.textContent = isEn ? meta.descEn : meta.descAr;
    }
  });
}

document.addEventListener("click", (e) => {
  const voiceBtn = e.target.closest("[data-call-voice]");
  if (voiceBtn) {
    const nextVoice = voiceBtn.dataset.callVoice;
    if (!VALID_CALL_VOICES.includes(nextVoice)) return;

    appState.callSettings.voice = nextVoice;
    saveCallSetting(CALL_VOICE_STORAGE_KEY, nextVoice);
    syncCallSettingsUI();
    showUiOnlyToast(
      appState.lang === "en"
        ? "Voice tone saved (demo)"
        : "تم حفظ نبرة الصوت (واجهة تجريبية)"
    );
    return;
  }

  const openSpeedBtn = e.target.closest(
    '#btn-call-speed, [data-action="open-call-speed"]'
  );
  if (openSpeedBtn) {
    syncCallSettingsUI();
    openOverlay("modal-call-speed");
    return;
  }

  const pickSpeedBtn = e.target.closest("[data-select-call-speed]");
  if (pickSpeedBtn) {
    const nextSpeed = pickSpeedBtn.dataset.selectCallSpeed;
    if (!VALID_CALL_SPEEDS.includes(nextSpeed)) return;

    appState.callSettings.speed = nextSpeed;
    saveCallSetting(CALL_SPEED_STORAGE_KEY, nextSpeed);
    syncCallSettingsUI();
    closeOverlay("modal-call-speed");
    showUiOnlyToast(
      appState.lang === "en"
        ? `Speaking speed set to ${nextSpeed} (demo)`
        : `تم ضبط سرعة التحدث إلى ${nextSpeed}`
    );
    return;
  }

  const openListenLangBtn = e.target.closest(
    '#btn-call-listen-lang, [data-action="open-call-listen-lang"]'
  );
  if (openListenLangBtn) {
    syncCallSettingsUI();
    openOverlay("modal-call-listen-lang");
    return;
  }

  const pickListenLangBtn = e.target.closest("[data-select-call-listen-lang]");
  if (pickListenLangBtn) {
    const nextLang = pickListenLangBtn.dataset.selectCallListenLang;
    if (!VALID_CALL_LISTEN_LANGS.includes(nextLang)) return;

    appState.callSettings.listenLang = nextLang;
    saveCallSetting(CALL_LISTEN_LANG_STORAGE_KEY, nextLang);
    syncCallSettingsUI();
    closeOverlay("modal-call-listen-lang");
    showUiOnlyToast(
      appState.lang === "en"
        ? "Listening language saved (demo)"
        : "تم حفظ لغة الاستماع (واجهة تجريبية)"
    );
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncCallSettingsUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-call-speed");
    closeOverlay("modal-call-listen-lang");
  }
});

syncCallSettingsUI();

/* =========================================================
   تشغيل أزرار شاشة الطرفية التجريبية (الأوامر الجاهزة + الإدخال + المسح)
   ========================================================= */
const terminalViewportEl = document.getElementById("terminal-viewport");
const terminalFormEl = document.getElementById("terminal-form");
const terminalInputEl = document.getElementById("terminal-input");
const terminalRunBtn = document.getElementById("btn-terminal-run");
const terminalClearBtn = document.getElementById("btn-terminal-clear");
const terminalTopSubEl = document.getElementById("terminal-top-sub");
const terminalStatusEl = document.getElementById("terminal-status-label");
const terminalTimeoutEl = document.getElementById("terminal-timeout-label");
const terminalDemoNoteEl = document.getElementById("terminal-demo-note");

const TERMINAL_PROMPT_TEXT = "agent@phone:~/workspace$";

function createTerminalCursorBlock() {
  const block = document.createElement("div");
  block.className = "term-block";
  block.dataset.termActivePrompt = "true";

  const cmdLine = document.createElement("div");
  cmdLine.className = "term-cmd";

  const promptSpan = document.createElement("span");
  promptSpan.className = "term-prompt";
  promptSpan.textContent = TERMINAL_PROMPT_TEXT;

  const cursorSpan = document.createElement("span");
  cursorSpan.className = "term-cursor";
  cursorSpan.setAttribute("aria-hidden", "true");

  cmdLine.append(promptSpan, " ", cursorSpan);
  block.appendChild(cmdLine);
  return block;
}

function getOrCreateActivePromptBlock() {
  if (!terminalViewportEl) return null;

  let activeBlock = terminalViewportEl.querySelector('[data-term-active-prompt="true"]');
  if (activeBlock) return activeBlock;

  const existingCursor = terminalViewportEl.querySelector(".term-cursor");
  if (existingCursor) {
    const parentBlock = existingCursor.closest(".term-block");
    if (parentBlock) {
      parentBlock.dataset.termActivePrompt = "true";
      return parentBlock;
    }
  }

  activeBlock = createTerminalCursorBlock();
  terminalViewportEl.appendChild(activeBlock);
  return activeBlock;
}

function getDemoCommandLines(rawCommand) {
  const normalized = rawCommand.trim().replace(/\s+/g, " ").toLowerCase();
  const isEn = appState.lang === "en";

  if (normalized === "ls -la" || normalized === "ls") {
    return [
      { text: "total 24", cls: "term-line--muted" },
      { text: "drwxr-xr-x  4 user staff   128 Dec 15 10:40 .", cls: "" },
      { text: "drwxr-xr-x  8 user staff   256 Dec 15 09:12 ..", cls: "" },
      { text: "-rw-r--r--  1 user staff  4312 Dec 15 10:41 daily-plan.md", cls: "" },
      { text: "-rw-r--r--  1 user staff  2840 Dec 15 10:41 summary-report.md", cls: "" },
      { text: "-rw-r--r--  1 user staff   614 Dec 15 10:41 tasks-config.json", cls: "" },
      {
        text: isEn
          ? "[DEMO] Simulated directory listing (no real filesystem read)."
          : "[تجريبي] عرض محاكى للملفات (دون قراءة فعلية للجهاز).",
        cls: "term-line--info",
      },
    ];
  }

  if (normalized === "git status") {
    return [
      { text: "On branch main", cls: "" },
      { text: "Your branch is up to date with 'origin/main'.", cls: "term-line--ok" },
      { text: "Changes not staged for commit:", cls: "" },
      { text: "  modified:   tasks-config.json", cls: "term-line--warn" },
      { text: "Untracked files:", cls: "" },
      { text: "  summary-report.md", cls: "term-line--warn" },
      {
        text: isEn
          ? "[DEMO] Simulated Git status output."
          : "[تجريبي] مخرجات محاكاة لحالة Git فقط.",
        cls: "term-line--info",
      },
    ];
  }

  if (normalized === "uptime") {
    const nowTime = new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    return [
      {
        text: ` ${nowTime} up 2 days,  4:18,  1 user,  load average: 0.24, 0.19, 0.15`,
        cls: "term-line--ok",
      },
      {
        text: isEn
          ? "[DEMO] Simulated uptime output (no real device query)."
          : "[تجريبي] وقت تشغيل محاكى (دون استعلام حقيقي من الجهاز).",
        cls: "term-line--info",
      },
    ];
  }

  if (normalized === "help") {
    return [
      {
        text: isEn
          ? "Available demo commands: ls -la, git status, uptime, clear, help"
          : "الأوامر التجريبية المتاحة: ls -la ، git status ، uptime ، clear ، help",
        cls: "term-line--info",
      },
    ];
  }

  return [
    {
      text: isEn
        ? `Command not recognized in this demo interface: "${rawCommand.trim()}"`
        : `أمر غير معروف في الواجهة التجريبية: "${rawCommand.trim()}"`,
      cls: "term-line--err",
    },
    {
      text: isEn
        ? "Try one of the supported demo commands: ls -la, git status, uptime, clear, help"
        : "جرّب أحد الأوامر التجريبية المتاحة: ls -la ، git status ، uptime ، clear ، help",
      cls: "term-line--muted",
    },
  ];
}

function clearTerminalOutput(showToast = false) {
  if (!terminalViewportEl) return;
  const isEn = appState.lang === "en";

  terminalViewportEl.innerHTML = "";

  const headerLine = document.createElement("div");
  headerLine.className = "term-line term-line--muted";
  headerLine.textContent = "# Local Agent Shell • Safe Demo Mode (No real commands executed)";

  const welcomeLine = document.createElement("div");
  welcomeLine.className = "term-line term-line--info";
  welcomeLine.textContent = isEn
    ? "# Terminal ready. Try: ls -la, git status, uptime, clear, or help"
    : "# الطرفية التجريبية جاهزة. جرّب: ls -la أو git status أو uptime أو clear أو help";

  terminalViewportEl.append(headerLine, welcomeLine, createTerminalCursorBlock());
  terminalViewportEl.scrollTop = terminalViewportEl.scrollHeight;

  if (showToast) {
    showUiOnlyToast(isEn ? "Terminal screen cleared" : "تم مسح شاشة الطرفية");
  }
}

function runTerminalCommand(rawText) {
  const cmd = (typeof rawText === "string" ? rawText : "").trim();
  if (!cmd || !terminalViewportEl) return;

  if (cmd.toLowerCase() === "clear") {
    clearTerminalOutput(false);
    if (terminalInputEl) terminalInputEl.value = "";
    return;
  }

  const activePrompt = getOrCreateActivePromptBlock();
  const block = document.createElement("div");
  block.className = "term-block";

  const cmdLine = document.createElement("div");
  cmdLine.className = "term-cmd";

  const promptSpan = document.createElement("span");
  promptSpan.className = "term-prompt";
  promptSpan.textContent = TERMINAL_PROMPT_TEXT;

  cmdLine.append(promptSpan, " ", cmd);
  block.appendChild(cmdLine);

  const outputLines = getDemoCommandLines(cmd);
  outputLines.forEach(({ text, cls }) => {
    const outEl = document.createElement("div");
    outEl.className = cls ? `term-out ${cls}` : "term-out";
    outEl.textContent = text;
    block.appendChild(outEl);
  });

  if (activePrompt) {
    terminalViewportEl.insertBefore(block, activePrompt);
  } else {
    terminalViewportEl.appendChild(block);
  }

  terminalViewportEl.scrollTop = terminalViewportEl.scrollHeight;

  if (terminalInputEl) {
    terminalInputEl.value = "";
  }
}

function syncTerminalUI() {
  const isEn = appState.lang === "en";

  if (terminalTopSubEl) {
    terminalTopSubEl.textContent = isEn
      ? "Local session • Safe demo mode"
      : "جلسة محلية • وضع القراءة الآمنة";
  }
  if (terminalStatusEl) {
    terminalStatusEl.textContent = isEn ? "Connected" : "متصل";
  }
  if (terminalTimeoutEl) {
    terminalTimeoutEl.textContent = isEn ? "Timeout: 15s" : "مهلة الأمر: 15ث";
  }
  if (terminalDemoNoteEl) {
    terminalDemoNoteEl.textContent = isEn
      ? "Note: This is a demo terminal for preview only; no real commands are executed on this or any device."
      : "ملحوظة: هذه طرفية تجريبية للعرض فقط؛ لا يتم تنفيذ أي أوامر حقيقية على هذا الجهاز أو أي جهاز آخر.";
  }
  if (terminalInputEl) {
    terminalInputEl.placeholder = isEn
      ? "Type a demo command (e.g. ls -la or help)..."
      : "اكتب أمرًا تجريبيًا (مثل: ls -la أو help)...";
  }
  if (terminalRunBtn) {
    terminalRunBtn.textContent = isEn ? "Run" : "تشغيل";
  }
  if (terminalClearBtn) {
    terminalClearBtn.setAttribute(
      "aria-label",
      isEn ? "Clear screen" : "مسح الشاشة"
    );
  }
}

if (terminalFormEl) {
  terminalFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    runTerminalCommand(terminalInputEl ? terminalInputEl.value : "");
    if (terminalInputEl) terminalInputEl.focus();
  });
}

document.addEventListener("click", (e) => {
  const chipBtn = e.target.closest("[data-term-cmd]");
  if (chipBtn) {
    runTerminalCommand(chipBtn.dataset.termCmd);
    return;
  }

  const clearBtn = e.target.closest(
    '#btn-terminal-clear, [data-action="terminal-clear"]'
  );
  if (clearBtn) {
    clearTerminalOutput(true);
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncTerminalUI();
  }
});

syncTerminalUI();

/* =========================================================
   تشغيل أزرار شاشتي تنفيذ المهمة وتفاصيل المهمة (الخطوات + الإيقاف + المعاينة والفروقات)
   ========================================================= */
const DEMO_TASK_STORAGE_KEY = "mooni_demo_task_state";
const VALID_STEP_STATUSES = ["done", "skipped", "active", "pending"];

const DEMO_TASK_STEPS_META = [
  {
    num: 1,
    titleAr: "1. قراءة بنية المجلد وفحص الملفات",
    titleEn: "1. Scan workspace folder & inspect files",
    descAr: "تمت قراءة 3 ملفات والتحقق من عدم وجود تعارضات.",
    descEn: "Read 3 workspace files and verified zero conflicts.",
    doneTimeAr: "00:06 ث",
    doneTimeEn: "00:06s",
  },
  {
    num: 2,
    titleAr: "2. استخراج الملخص وتنسيق العناصر",
    titleEn: "2. Extract summary & format items",
    descAr: "تم تجهيز مسودة التقرير باللغة العربية وترتيب الأولويات.",
    descEn: "Prepared the draft summary report and organized priorities.",
    doneTimeAr: "00:18 ث",
    doneTimeEn: "00:18s",
  },
  {
    num: 3,
    titleAr: "3. التحقق قبل حفظ التعديلات النهائية",
    titleEn: "3. Verify before saving final changes",
    descAr: "بانتظار مراجعة التغييرات وفق سياسة التأكيد النشطة.",
    descEn: "Awaiting review of pending edits under the active confirmation policy.",
    doneTimeAr: "00:34 ث",
    doneTimeEn: "00:34s",
  },
  {
    num: 4,
    titleAr: "4. كتابة الملخص النهائي وإغلاق المهمة",
    titleEn: "4. Write final summary & close task",
    descAr: "حفظ النتيجة وإشعارك فور اكتمال التنفيذ.",
    descEn: "Save the final report and notify you once finished.",
    doneTimeAr: "00:42 ث",
    doneTimeEn: "00:42s",
  },
];

const DEMO_TASK_FILES = {
  "daily-plan.md": {
    type: "preview",
    sizeAr: "قراءة • 4.2 كيلوبايت",
    sizeEn: "Read • 4.2 KB",
    contentAr:
      "# خطة اليوم — نسخة تجريبية\n\n" +
      "## الأولويات الأساسية\n" +
      "- [x] مراجعة ملفات المشروع وتنظيم المساحة\n" +
      "- [x] توليد ملخص التقدم اليومي\n" +
      "- [ ] تأكيد تحديث إعدادات المهام قبل الحفظ\n\n" +
      "## ملاحظات سريعة\n" +
      "• الالتزام بالقراءة قبل الكتابة في جميع الخطوات.\n" +
      "• عرض طلب موافقة واضح قبل أي تعديل.",
    contentEn:
      "# Daily Plan — Demo Preview\n\n" +
      "## Core Priorities\n" +
      "- [x] Review project files and organize workspace\n" +
      "- [x] Generate daily progress summary\n" +
      "- [ ] Confirm task config update before saving\n\n" +
      "## Quick Notes\n" +
      "- Enforce read-before-write on every step.\n" +
      "- Request explicit confirmation before edits.",
  },
  "summary-report.md": {
    type: "preview",
    sizeAr: "إنشاء جديد • 2.8 كيلوبايت",
    sizeEn: "New file • 2.8 KB",
    contentAr:
      "# تقرير الملخص السريع — تجريبي\n\n" +
      "• إجمالي الملفات المفحوصة: 3 ملفات\n" +
      "• التعارضات المكتشفة: 0\n" +
      "• سياسة الأمان المطبّقة: القراءة قبل الكتابة\n\n" +
      "## الخطوة التالية المقترحة\n" +
      "مراجعة الفروقات المقترحة في tasks-config.json ثم اعتماد الحفظ أو تخطي الخطوة.",
    contentEn:
      "# Quick Summary Report — Demo Preview\n\n" +
      "- Total inspected files: 3\n" +
      "- Conflicts detected: 0\n" +
      "- Safety policy applied: Read-before-write\n\n" +
      "## Recommended Next Step\n" +
      "Review proposed changes in tasks-config.json, then approve or skip the step.",
  },
  "tasks-config.json": {
    type: "diff",
    sizeAr: "فروقات قبل / بعد • 614 بايت",
    sizeEn: "Before / After Diff • 614 B",
    diffLines: [
      { kind: "meta", text: "--- before/tasks-config.json" },
      { kind: "meta", text: "+++ after/tasks-config.json" },
      { kind: "ctx", text: " {" },
      { kind: "ctx", text: '   "workspace": "~/workspace",' },
      { kind: "del", text: '-  "confirmPolicy": "skip",' },
      { kind: "add", text: '+  "confirmPolicy": "always_ask",' },
      { kind: "del", text: '-  "autoReport": false,' },
      { kind: "add", text: '+  "autoReport": true,' },
      { kind: "add", text: '+  "summaryFile": "summary-report.md",' },
      { kind: "ctx", text: '   "readBeforeWrite": true' },
      { kind: "ctx", text: " }" },
    ],
  },
};

function getDefaultDemoTaskState() {
  return {
    steps: ["done", "done", "active", "pending"],
    paused: false,
  };
}

function readSavedDemoTaskState() {
  const fallback = getDefaultDemoTaskState();
  try {
    const raw = localStorage.getItem(DEMO_TASK_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.steps) || parsed.steps.length !== 4) {
      return fallback;
    }
    const valid = parsed.steps.every((s) => VALID_STEP_STATUSES.includes(s));
    if (!valid) return fallback;

    const finished = parsed.steps.every((s) => s === "done" || s === "skipped");
    return {
      steps: parsed.steps.slice(),
      paused: finished ? false : Boolean(parsed.paused),
    };
  } catch (_) {
    return fallback;
  }
}

function saveDemoTaskState(state) {
  try {
    localStorage.setItem(DEMO_TASK_STORAGE_KEY, JSON.stringify(state));
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

appState.demoTask = readSavedDemoTaskState();
let activeTaskFileModal = null;

function isTaskFinished() {
  return appState.demoTask.steps.every((s) => s === "done" || s === "skipped");
}

function renderTaskStepsList() {
  const listEl = document.getElementById("task-steps-list");
  if (!listEl) return;

  const isEn = appState.lang === "en";
  const isPaused = Boolean(appState.demoTask.paused);
  listEl.innerHTML = "";

  DEMO_TASK_STEPS_META.forEach((meta, idx) => {
    const status = appState.demoTask.steps[idx] || "pending";
    const isActive = status === "active";

    const li = document.createElement("li");
    let stateClass = "step-card--pending";
    if (status === "done") stateClass = "step-card--done";
    else if (status === "skipped") stateClass = "step-card--skipped";
    else if (isActive) stateClass = isPaused ? "step-card--paused" : "step-card--active";
    li.className = `step-card glass-surface ${stateClass}`;

    const badge = document.createElement("span");
    badge.className = "step-card__badge";
    badge.setAttribute("aria-hidden", "true");
    if (status === "done") badge.textContent = "✓";
    else if (status === "skipped") badge.textContent = "↷";
    else if (isActive && isPaused) badge.textContent = "⏸";
    else badge.textContent = String(meta.num);

    const body = document.createElement("div");
    body.className = "step-card__body";

    const head = document.createElement("div");
    head.className = "step-card__head";

    const title = document.createElement("strong");
    title.className = "step-card__title";
    title.textContent = isEn ? meta.titleEn : meta.titleAr;

    const time = document.createElement("span");
    time.className = "step-card__time";
    if (status === "done") {
      time.textContent = isEn ? meta.doneTimeEn : meta.doneTimeAr;
    } else if (status === "skipped") {
      time.textContent = isEn ? "Skipped" : "متخطاة";
    } else if (isActive) {
      time.textContent = isPaused
        ? isEn ? "Paused" : "متوقفة مؤقتًا"
        : isEn ? "In progress" : "جارٍ الآن";
    } else {
      time.textContent = isEn ? "Pending" : "في الانتظار";
    }

    head.append(title, time);

    const desc = document.createElement("p");
    desc.className = "step-card__desc";
    if (status === "skipped") {
      desc.textContent = isEn
        ? "This step was skipped manually in the demo flow."
        : "تم تخطي هذه الخطوة يدويًا في العرض التجريبي.";
    } else if (isActive && isPaused) {
      desc.textContent = isEn
        ? "Task is paused. Tap “Resume” below to continue."
        : "المهمة متوقفة مؤقتًا. اضغط «استئناف» بالأسفل للمتابعة.";
    } else {
      desc.textContent = isEn ? meta.descEn : meta.descAr;
    }

    body.append(head, desc);

    if (isActive) {
      const actions = document.createElement("div");
      actions.className = "inline-approval";

      const approveBtn = document.createElement("button");
      approveBtn.type = "button";
      approveBtn.className = "primary-btn primary-btn--xs";
      approveBtn.dataset.action = "task-approve-step";
      approveBtn.disabled = isPaused;
      approveBtn.textContent = isEn ? "Approve & Continue" : "موافقة ومتابعة";

      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "soft-btn";
      skipBtn.dataset.action = "task-skip-step";
      skipBtn.disabled = isPaused;
      skipBtn.textContent = isEn ? "Skip Step" : "تخطي الخطوة";

      actions.append(approveBtn, skipBtn);
      body.appendChild(actions);
    }

    li.append(badge, body);
    listEl.appendChild(li);
  });
}

function renderTaskFileModal() {
  if (!activeTaskFileModal || !DEMO_TASK_FILES[activeTaskFileModal]) return;

  const isEn = appState.lang === "en";
  const fileName = activeTaskFileModal;
  const meta = DEMO_TASK_FILES[fileName];
  const isDiff = meta.type === "diff";

  const iconEl = document.getElementById("task-file-modal-icon");
  const titleEl = document.getElementById("task-file-modal-title");
  const subEl = document.getElementById("task-file-modal-subtitle");
  const badgeEl = document.getElementById("task-file-modal-badge");
  const infoEl = document.getElementById("task-file-modal-info");
  const viewerEl = document.getElementById("task-file-viewer");
  const noteEl = document.getElementById("task-file-modal-note");
  const closeBtn = document.getElementById("btn-close-task-file");

  if (iconEl) {
    iconEl.className = isDiff
      ? "task-file-modal__icon task-file-modal__icon--diff"
      : "task-file-modal__icon";
  }
  if (titleEl) titleEl.textContent = fileName;
  if (subEl) {
    subEl.textContent = isDiff
      ? isEn ? "Demo before/after diff preview" : "فروقات تجريبية قبل وبعد التعديل"
      : isEn ? "Demo file content preview" : "معاينة محتوى تجريبي للملف";
  }
  if (badgeEl) {
    badgeEl.className = isDiff
      ? "pill-tag pill-tag--amber"
      : "pill-tag pill-tag--blue";
    badgeEl.textContent = isDiff
      ? isEn ? "Before / After Diff" : "فروقات قبل / بعد"
      : isEn ? "Demo Preview" : "معاينة تجريبية";
  }
  if (infoEl) infoEl.textContent = isEn ? meta.sizeEn : meta.sizeAr;

  if (viewerEl) {
    viewerEl.innerHTML = "";
    if (isDiff) {
      viewerEl.setAttribute("dir", "ltr");
      const diffWrap = document.createElement("div");
      diffWrap.className = "task-file-diff";
      meta.diffLines.forEach((line) => {
        const row = document.createElement("div");
        row.className = `diff-line diff-line--${line.kind}`;
        row.textContent = line.text;
        diffWrap.appendChild(row);
      });
      viewerEl.appendChild(diffWrap);
    } else {
      viewerEl.setAttribute("dir", isEn ? "ltr" : "rtl");
      const pre = document.createElement("pre");
      pre.className = "task-file-pre";
      pre.textContent = isEn ? meta.contentEn : meta.contentAr;
      viewerEl.appendChild(pre);
    }
  }

  if (noteEl) {
    noteEl.textContent = isEn
      ? "Note: This is demo file content for preview only; no real files are read or modified on your phone."
      : "ملحوظة: هذا محتوى تجريبي للعرض فقط؛ لا يتم قراءة أو تعديل أي ملفات حقيقية على هاتفك.";
  }
  if (closeBtn) closeBtn.textContent = isEn ? "Close" : "إغلاق";
}

function syncTaskWorkflowUI() {
  const isEn = appState.lang === "en";
  const steps = appState.demoTask.steps;
  const total = steps.length;
  const doneCount = steps.filter((s) => s === "done").length;
  const skippedCount = steps.filter((s) => s === "skipped").length;
  const finishedCount = doneCount + skippedCount;
  const remainingCount = total - finishedCount;
  const activeIdx = steps.indexOf("active");
  const completed = isTaskFinished();
  const paused = !completed && Boolean(appState.demoTask.paused);
  const pct = Math.round((finishedCount / total) * 100);

  // تحديث بطاقة التقدم في #screen-task-run
  const statusBadge = document.getElementById("task-status-badge");
  const heroTitle = document.getElementById("task-hero-title");
  const heroDesc = document.getElementById("task-hero-desc");
  const progressBar = document.getElementById("task-progress-bar");
  const progressFill = document.getElementById("task-progress-fill");
  const topDetailsBtn = document.getElementById("btn-task-details-top");
  const stepsSectionLabel = document.getElementById("task-steps-section-label");
  const openDetailsBtn = document.getElementById("btn-task-open-details");
  const openTerminalBtn = document.getElementById("btn-task-open-terminal");
  const pauseBtn = document.getElementById("btn-task-pause");
  const runDemoNote = document.getElementById("task-run-demo-note");

  if (topDetailsBtn) topDetailsBtn.textContent = isEn ? "Details" : "التفاصيل";
  if (stepsSectionLabel) {
    stepsSectionLabel.textContent = isEn ? "Execution Steps" : "خطوات التنفيذ";
  }
  if (openDetailsBtn) {
    openDetailsBtn.textContent = isEn ? "Task Details" : "تفاصيل المهمة";
  }
  if (openTerminalBtn) {
    openTerminalBtn.textContent = isEn ? "Open Terminal" : "فتح الطرفية";
  }
  if (heroTitle) {
    heroTitle.textContent = isEn
      ? "Organize project files & generate quick report"
      : "تنظيم ملفات المشروع وتوليد تقرير سريع";
  }

  if (statusBadge) {
    if (completed) {
      statusBadge.className = "pill-tag pill-tag--green";
      statusBadge.textContent = isEn ? "Completed • 100%" : "مكتملة • 100%";
    } else if (paused) {
      statusBadge.className = "pill-tag pill-tag--amber";
      statusBadge.textContent = isEn ? `Paused • ${pct}%` : `متوقفة مؤقتًا • ${pct}%`;
    } else {
      statusBadge.className = "pill-tag pill-tag--blue";
      statusBadge.textContent = isEn ? `Running • ${pct}%` : `قيد التنفيذ • ${pct}%`;
    }
  }

  if (heroDesc) {
    if (completed) {
      heroDesc.textContent = isEn
        ? `All ${total} steps finished (${doneCount} completed, ${skippedCount} skipped)`
        : `انتهت جميع الخطوات (${doneCount} مكتملة، ${skippedCount} متخطاة)`;
    } else if (paused) {
      heroDesc.textContent = isEn
        ? `Paused at step ${activeIdx + 1} of ${total} • Tap Resume to continue`
        : `متوقفة مؤقتًا عند الخطوة ${activeIdx + 1} من ${total} • اضغط استئناف للمتابعة`;
    } else {
      heroDesc.textContent = isEn
        ? `Step ${activeIdx + 1} of ${total} • Elapsed 00:42s`
        : `الخطوة ${activeIdx + 1} من ${total} • الوقت المنقضي 00:42 ثانية`;
    }
  }

  if (progressBar) progressBar.setAttribute("aria-valuenow", String(pct));
  if (progressFill) progressFill.style.width = `${pct}%`;

  // رسالة اكتمال المهمة التجريبية
  const completeBanner = document.getElementById("task-complete-banner");
  const completeTitle = document.getElementById("task-complete-title");
  const completeDesc = document.getElementById("task-complete-desc");
  const resetBtn = document.getElementById("btn-task-reset");

  if (completeBanner) completeBanner.hidden = !completed;
  if (completeTitle) {
    completeTitle.textContent = isEn
      ? "Demo task completed!"
      : "اكتملت المهمة التجريبية بنجاح";
  }
  if (completeDesc) {
    completeDesc.textContent = isEn
      ? `${doneCount} step(s) approved and ${skippedCount} skipped. No real actions ran on your phone.`
      : `تم اعتماد ${doneCount} خطوات وتخطي ${skippedCount} خطوات. هذا عرض تجريبي بدون تنفيذ فعلي على الهاتف.`;
  }
  if (resetBtn) resetBtn.textContent = isEn ? "Restart Demo" : "إعادة التجربة";

  // زر إيقاف مؤقت / استئناف
  if (pauseBtn) {
    pauseBtn.disabled = completed;
    pauseBtn.setAttribute("aria-pressed", String(paused));
    if (paused) {
      pauseBtn.className = "primary-btn";
      pauseBtn.textContent = isEn ? "Resume" : "استئناف";
    } else {
      pauseBtn.className = "soft-btn soft-btn--danger";
      pauseBtn.textContent = isEn ? "Pause" : "إيقاف مؤقت";
    }
  }

  if (runDemoNote) {
    runDemoNote.textContent = isEn
      ? "Note: This is a demo task for preview only; no real commands run or files change on your phone. Progress is saved locally in this browser."
      : "ملحوظة: هذه مهمة تجريبية للعرض فقط؛ لا يتم تنفيذ أي أوامر أو تعديل ملفات حقيقية على هاتفك، وتُحفظ حالة المهمة محليًا في هذا المتصفح فقط.";
  }

  renderTaskStepsList();

  // تحديث شاشة تفاصيل المهمة (#screen-task-details)
  const stepsMetricLabel = document.getElementById("task-metric-steps-label");
  const stepsMetricVal = document.getElementById("task-details-steps-value");
  const stepsMetricSub = document.getElementById("task-details-steps-sub");
  const filesLabel = document.getElementById("task-files-section-label");
  const subDaily = document.getElementById("task-file-sub-daily");
  const subSummary = document.getElementById("task-file-sub-summary");
  const subConfig = document.getElementById("task-file-sub-config");
  const detailsDemoNote = document.getElementById("task-details-demo-note");

  if (stepsMetricLabel) stepsMetricLabel.textContent = isEn ? "Steps" : "الخطوات";
  if (stepsMetricVal) stepsMetricVal.textContent = `${finishedCount} / ${total}`;
  if (stepsMetricSub) {
    if (completed) {
      stepsMetricSub.textContent = isEn ? "All steps finished" : "اكتملت جميع الخطوات";
    } else if (paused) {
      stepsMetricSub.textContent = isEn ? "Paused" : "متوقفة مؤقتًا";
    } else {
      stepsMetricSub.textContent = isEn
        ? `${remainingCount} remaining`
        : `${remainingCount} متبقية`;
    }
  }

  if (filesLabel) {
    filesLabel.textContent = isEn ? "Affected Files (3)" : "الملفات المتأثرة (3)";
  }
  if (subDaily) {
    subDaily.textContent = isEn ? "Read • 4.2 KB" : "قراءة • 4.2 كيلوبايت";
  }
  if (subSummary) {
    subSummary.textContent = isEn ? "New file • 2.8 KB" : "إنشاء جديد • 2.8 كيلوبايت";
  }
  if (subConfig) {
    const step3Status = steps[2];
    if (step3Status === "done") {
      subConfig.textContent = isEn
        ? "Approved in demo • Simulated edit"
        : "تم الاعتماد تجريبيًا • تعديل محاكى";
    } else if (step3Status === "skipped") {
      subConfig.textContent = isEn
        ? "Skipped in demo • Unchanged"
        : "تم التخطي تجريبيًا • دون تعديل";
    } else {
      subConfig.textContent = isEn
        ? "Pending edit • Awaiting confirmation"
        : "تعديل معلق • بانتظار التأكيد";
    }
  }

  document.querySelectorAll("[data-task-file-action]").forEach((btn) => {
    const act = btn.dataset.taskFileAction;
    btn.textContent =
      act === "diff"
        ? isEn ? "Diff" : "الفروقات"
        : isEn ? "Preview" : "معاينة";
  });

  if (detailsDemoNote) {
    detailsDemoNote.textContent = isEn
      ? "Note: These are demo files and details for preview only; no real files or changes exist on your phone."
      : "ملحوظة: هذه ملفات وتفاصيل تجريبية للعرض فقط؛ لا توجد ملفات أو تعديلات حقيقية على الهاتف.";
  }

  if (activeTaskFileModal) renderTaskFileModal();
}

function advanceDemoTaskStep(outcome) {
  if (appState.demoTask.paused || isTaskFinished()) return;

  const activeIdx = appState.demoTask.steps.indexOf("active");
  if (activeIdx === -1) return;

  appState.demoTask.steps[activeIdx] = outcome;
  const nextIdx = activeIdx + 1;
  if (nextIdx < appState.demoTask.steps.length) {
    appState.demoTask.steps[nextIdx] = "active";
  } else {
    appState.demoTask.paused = false;
  }

  saveDemoTaskState(appState.demoTask);
  syncTaskWorkflowUI();

  const isEn = appState.lang === "en";
  if (isTaskFinished()) {
    showUiOnlyToast(
      isEn ? "Demo task completed!" : "اكتملت المهمة التجريبية بنجاح"
    );
  } else if (outcome === "skipped") {
    showUiOnlyToast(
      isEn ? "Step skipped — moved to next step" : "تم تخطي الخطوة والانتقال للتالية"
    );
  } else {
    showUiOnlyToast(
      isEn ? "Step approved — moved to next step" : "تمت الموافقة والانتقال للخطوة التالية"
    );
  }
}

document.addEventListener("click", (e) => {
  const approveBtn = e.target.closest('[data-action="task-approve-step"]');
  if (approveBtn) {
    advanceDemoTaskStep("done");
    return;
  }

  const skipBtn = e.target.closest('[data-action="task-skip-step"]');
  if (skipBtn) {
    advanceDemoTaskStep("skipped");
    return;
  }

  const pauseBtn = e.target.closest(
    '#btn-task-pause, [data-action="task-toggle-pause"]'
  );
  if (pauseBtn) {
    if (isTaskFinished()) return;
    appState.demoTask.paused = !appState.demoTask.paused;
    saveDemoTaskState(appState.demoTask);
    syncTaskWorkflowUI();
    showUiOnlyToast(
      appState.demoTask.paused
        ? appState.lang === "en" ? "Task paused (demo)" : "تم إيقاف المهمة مؤقتًا"
        : appState.lang === "en" ? "Task resumed (demo)" : "تم استئناف المهمة"
    );
    return;
  }

  const resetBtn = e.target.closest('#btn-task-reset, [data-action="task-reset"]');
  if (resetBtn) {
    appState.demoTask = getDefaultDemoTaskState();
    saveDemoTaskState(appState.demoTask);
    syncTaskWorkflowUI();
    showUiOnlyToast(
      appState.lang === "en" ? "Demo task reset" : "تمت إعادة المهمة التجريبية"
    );
    return;
  }

  const fileBtn = e.target.closest("[data-task-file]");
  if (fileBtn) {
    const fileName = fileBtn.dataset.taskFile;
    if (!DEMO_TASK_FILES[fileName]) return;
    activeTaskFileModal = fileName;
    renderTaskFileModal();
    openOverlay("modal-task-file");
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncTaskWorkflowUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-task-file");
  }
});

syncTaskWorkflowUI();

/* =========================================================
   تشغيل جميع مفاتيح التشغيل والإيقاف + مزامنة التحكم بالهاتف + الحفظ المحلي
   ========================================================= */
const TOGGLES_STORAGE_KEY = "mooni_toggle_settings";

const TOGGLE_SETTINGS_META = {
  phoneControl: {
    defaultVal: true,
    titleAr: "تفعيل التحكم بالهاتف",
    titleEn: "Phone Control",
  },
  saveChatsLocally: {
    defaultVal: true,
    titleAr: "حفظ المحادثات محليًا",
    titleEn: "Save Chats Locally",
  },
  streamReplies: {
    defaultVal: true,
    titleAr: "عرض الرد بشكل متتابع",
    titleEn: "Stream Replies",
    subAr: "إظهار النص فور توليده لتقليل الانتظار",
    subEn: "Show text as it generates to reduce wait time",
    syncRowText: true,
  },
  dataSaverMode: {
    defaultVal: true,
    titleAr: "وضع توفير البيانات والبطارية",
    titleEn: "Data & Battery Saver",
    subAr: "تفضيل النماذج الخفيفة للأسئلة القصيرة",
    subEn: "Prefer lighter models for short questions",
    syncRowText: true,
  },
  confirmSensitive: {
    defaultVal: true,
    titleAr: "تأكيد إلزامي للإجراءات الحساسة",
    titleEn: "Require Confirmation for Sensitive Actions",
    subAr: "إرسال الرسائل، الحذف، أو تعديل إعدادات النظام",
    subEn: "Sending messages, deleting items, or changing system settings",
    syncRowText: true,
  },
  highlightElement: {
    defaultVal: true,
    titleAr: "إبراز العنصر قبل النقر",
    titleEn: "Highlight Element Before Tap",
    subAr: "عرض إطار مرئي حول الزر المستهدف قبل التفاعل",
    subEn: "Show a visual frame around the target button before tapping",
    syncRowText: true,
  },
  webSearchEnabled: {
    defaultVal: true,
    titleAr: "تفعيل بحث الويب",
    titleEn: "Web Search",
  },
  showSources: {
    defaultVal: true,
    titleAr: "إظهار المصادر والروابط",
    titleEn: "Show Sources & Links",
    subAr: "إرفاق بطاقات المراجع أسفل الإجابة",
    subEn: "Attach reference cards below the answer",
    syncRowText: true,
  },
  conciseSearch: {
    defaultVal: false,
    titleAr: "الوضع المختصر",
    titleEn: "Concise Mode",
    subAr: "تلخيص النتيجة في نقاط مركزة ومباشرة",
    subEn: "Summarize results into short, direct bullet points",
    syncRowText: true,
  },
  extFileReader: {
    defaultVal: true,
    titleAr: "قارئ الملفات والمستندات",
    titleEn: "File & Document Reader",
    subAr: "تحليل ملفات PDF والنصوص والجداول محليًا",
    subEn: "Analyze PDFs, text files, and tables locally",
    syncRowText: true,
  },
  extCalendar: {
    defaultVal: true,
    titleAr: "التقويم والتذكيرات",
    titleEn: "Calendar & Reminders",
    subAr: "عرض المواعيد القادمة وتنظيم الجدول اليومي",
    subEn: "View upcoming events and organize your daily schedule",
    syncRowText: true,
  },
  extMessages: {
    defaultVal: false,
    titleAr: "الرسائل والتواصل",
    titleEn: "Messages & Communication",
    subAr: "تجهيز مسودات الردود مع تأكيد قبل الإرسال",
    subEn: "Prepare reply drafts with confirmation before sending",
    syncRowText: true,
  },
  extLinkSummary: {
    defaultVal: true,
    titleAr: "ملخّص الروابط والصفحات",
    titleEn: "Link & Page Summarizer",
    subAr: "استخراج النقاط المهمة من المقالات الطويلة",
    subEn: "Extract key takeaways from long articles",
    syncRowText: true,
  },
  callAutoInterrupt: {
    defaultVal: true,
    titleAr: "المقاطعة التلقائية",
    titleEn: "Auto Interrupt",
    subAr: "يتوقف المساعد فور بدئك بالتحدث",
    subEn: "Assistant pauses immediately when you start speaking",
    syncRowText: true,
  },
  callNoiseCancel: {
    defaultVal: true,
    titleAr: "عزل الضوضاء المحيطة",
    titleEn: "Background Noise Cancellation",
    subAr: "تحسين وضوح الصوت في الأماكن المزدحمة",
    subEn: "Improve voice clarity in noisy environments",
    syncRowText: true,
  },
  callSaveTranscript: {
    defaultVal: true,
    titleAr: "حفظ النص المكتوب بعد المكالمة",
    titleEn: "Save Transcript After Call",
    subAr: "إضافة ملخص نصي تلقائيًا للمحادثة",
    subEn: "Automatically add a text summary to the chat",
    syncRowText: true,
  },
};

function readSavedToggles() {
  const result = {};
  Object.entries(TOGGLE_SETTINGS_META).forEach(([key, meta]) => {
    result[key] = Boolean(meta.defaultVal);
  });

  try {
    const raw = localStorage.getItem(TOGGLES_STORAGE_KEY);
    if (!raw) return result;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      Object.keys(TOGGLE_SETTINGS_META).forEach((key) => {
        if (typeof parsed[key] === "boolean") {
          result[key] = parsed[key];
        }
      });
    }
  } catch (_) {
    // استخدام القيم الافتراضية عند تعذّر القراءة
  }

  return result;
}

function saveToggles(toggles) {
  try {
    localStorage.setItem(TOGGLES_STORAGE_KEY, JSON.stringify(toggles));
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

appState.toggles = readSavedToggles();

function syncPhoneControlIndicators() {
  const isEn = appState.lang === "en";
  const enabled = Boolean(appState.toggles.phoneControl);

  const sidebarPill = document.querySelector(
    '#drawer-sidebar [data-nav="phone-control"] .drawer-nav__pill'
  );
  if (sidebarPill) {
    sidebarPill.textContent = enabled
      ? isEn ? "On" : "مفعّل"
      : isEn ? "Off" : "متوقف";
    sidebarPill.classList.toggle("drawer-nav__pill--off", !enabled);
  }

  const heroPill = document.querySelector(
    "#screen-phone-control .hero-card .pill-tag"
  );
  if (heroPill) {
    heroPill.className = enabled ? "pill-tag pill-tag--amber" : "pill-tag";
    heroPill.textContent = enabled
      ? isEn ? "Active Interactive Protection" : "حماية تفاعلية نشطة"
      : isEn ? "Phone Control Off" : "التحكم بالهاتف متوقف";
  }

  const homeIndicator = document.querySelector(
    "#screen-home .status-strip .status-chip__indicator"
  );
  if (homeIndicator) {
    homeIndicator.classList.toggle("status-chip__indicator--off", !enabled);
  }
}

function syncToggleDemoNotes() {
  const isEn = appState.lang === "en";

  const plusNote = document.getElementById("plus-control-demo-note");
  const settingsNote = document.getElementById("settings-toggles-demo-note");
  const modelsNote = document.getElementById("models-toggles-demo-note");
  const phoneNote = document.getElementById("phone-control-demo-note");

  if (plusNote) {
    plusNote.textContent = isEn
      ? "Demo UI setting saved locally in this browser only."
      : "إعداد واجهة تجريبي يُحفظ محليًا في هذا المتصفح فقط.";
  }
  if (settingsNote) {
    settingsNote.textContent = isEn
      ? "Note: These are demo UI settings only; toggle states are saved locally in this browser with no real device changes."
      : "ملحوظة: هذه إعدادات واجهة تجريبية فقط؛ تُحفظ حالات المفاتيح محليًا في هذا المتصفح فقط دون أي تغيير فعلي على الجهاز.";
  }
  if (modelsNote) {
    modelsNote.textContent = isEn
      ? "Note: Response toggles above are demo UI settings saved locally in this browser only."
      : "ملحوظة: خيارات الاستجابة أعلاه إعدادات واجهة تجريبية تُحفظ محليًا في هذا المتصفح فقط.";
  }
  if (phoneNote) {
    phoneNote.textContent = isEn
      ? "Note: These are demo UI settings only; no real phone control occurs and toggle states are saved locally in this browser."
      : "ملحوظة: هذه إعدادات واجهة تجريبية فقط؛ لا يتم التحكم الفعلي في الهاتف وتُحفظ حالات المفاتيح محليًا في هذا المتصفح فقط.";
  }
}

function syncToggleSettingsUI() {
  const isEn = appState.lang === "en";

  Object.entries(TOGGLE_SETTINGS_META).forEach(([key, meta]) => {
    const val = Boolean(appState.toggles[key]);
    const inputs = document.querySelectorAll(
      `input[type="checkbox"][data-setting-toggle="${key}"]`
    );

    inputs.forEach((input) => {
      input.checked = val;

      const labelEl = input.closest("label.switch");
      if (labelEl) {
        labelEl.setAttribute("aria-label", isEn ? meta.titleEn : meta.titleAr);
      }

      if (meta.syncRowText) {
        const row = input.closest(".list-row");
        if (row) {
          const titleEl = row.querySelector(".list-row__title");
          const subEl = row.querySelector(".list-row__subtitle");
          if (titleEl) titleEl.textContent = isEn ? meta.titleEn : meta.titleAr;
          if (subEl && meta.subAr && meta.subEn) {
            subEl.textContent = isEn ? meta.subEn : meta.subAr;
          }
        }
      }
    });
  });

  syncPhoneControlIndicators();
  syncToggleDemoNotes();
}

document.addEventListener("change", (e) => {
  const input = e.target.closest('input[type="checkbox"][data-setting-toggle]');
  if (!input) return;

  const key = input.dataset.settingToggle;
  const meta = TOGGLE_SETTINGS_META[key];
  if (!meta) return;

  const nextVal = Boolean(input.checked);
  appState.toggles[key] = nextVal;
  saveToggles(appState.toggles);

  // مزامنة أي مفتاح مطابق لنفس الإعداد (مثل مفتاحَي تفعيل التحكم بالهاتف)
  document
    .querySelectorAll(`input[type="checkbox"][data-setting-toggle="${key}"]`)
    .forEach((el) => {
      el.checked = nextVal;
    });

  if (key === "phoneControl") {
    syncPhoneControlIndicators();
  }

  const isEn = appState.lang === "en";
  const label = isEn ? meta.titleEn : meta.titleAr;
  const stateText = isEn
    ? nextVal ? "Enabled" : "Disabled"
    : nextVal ? "تم التفعيل" : "تم الإيقاف";
  const demoTag = isEn ? "saved locally • demo" : "حفظ محلي • تجريبي";

  showUiOnlyToast(`${label}: ${stateText} (${demoTag})`);
});

document.addEventListener("click", (e) => {
  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncToggleSettingsUI();
  }
});

syncToggleSettingsUI();

/* =========================================================
   تشغيل خانة «بحث في المحادثات» + زر «نسخ النص» أثناء المكالمة
   ========================================================= */
const chatSearchInput = document.getElementById("sidebar-chat-search");
const clearChatSearchBtn = document.getElementById("btn-clear-chat-search");
const chatHistoryEmptyEl = document.getElementById("chat-history-empty");
const copyTranscriptBtn = document.getElementById("btn-copy-transcript");
let copyFeedbackTimerId = null;

function normalizeSearchText(str) {
  return (str || "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}

function filterSidebarHistory() {
  const rawQuery = chatSearchInput ? chatSearchInput.value : "";
  const query = normalizeSearchText(rawQuery);
  const items = document.querySelectorAll("#chat-history-list .history-item");

  if (clearChatSearchBtn) {
    clearChatSearchBtn.hidden = !rawQuery.length;
  }

  let visibleCount = 0;
  items.forEach((item) => {
    const titleEl = item.querySelector(".history-item__title");
    const metaEl = item.querySelector(".history-item__meta");
    const searchable = normalizeSearchText(
      `${titleEl ? titleEl.textContent : ""} ${metaEl ? metaEl.textContent : ""}`
    );
    const matches = !query || searchable.includes(query);
    item.hidden = !matches;
    if (matches) visibleCount += 1;
  });

  if (chatHistoryEmptyEl) {
    chatHistoryEmptyEl.hidden = !query || visibleCount > 0;
  }
}

function buildTranscriptPlainText() {
  const items = document.querySelectorAll(
    "#screen-call-transcript .transcript-feed .transcript-item"
  );
  const blocks = [];

  items.forEach((item) => {
    const speaker = (
      item.querySelector(".transcript-item__meta strong")?.textContent || ""
    ).trim();
    const timeOrLive = (
      item.querySelector(".transcript-item__meta span")?.textContent || ""
    ).trim();
    const body = (
      item.querySelector(".transcript-item__text")?.textContent || ""
    )
      .replace(/\s+/g, " ")
      .trim();

    if (!body) return;
    const header = speaker
      ? timeOrLive ? `${speaker} (${timeOrLive}):` : `${speaker}:`
      : "";
    blocks.push(header ? `${header}\n${body}` : body);
  });

  return blocks.join("\n\n");
}

async function copyTextToClipboard(text) {
  if (!text) return false;

  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      // المتابعة للمحاولة البديلة إذا لم تتوفر واجهة الحافظة الحديثة
    }
  }

  try {
    const tempArea = document.createElement("textarea");
    tempArea.value = text;
    tempArea.setAttribute("readonly", "");
    tempArea.style.position = "fixed";
    tempArea.style.top = "-9999px";
    tempArea.style.opacity = "0";
    document.body.appendChild(tempArea);
    tempArea.focus();
    tempArea.select();
    const copied = Boolean(document.execCommand && document.execCommand("copy"));
    document.body.removeChild(tempArea);
    return copied;
  } catch (_) {
    return false;
  }
}

function syncSearchAndCopyUI() {
  const isEn = appState.lang === "en";

  if (chatSearchInput) {
    chatSearchInput.setAttribute(
      "aria-label",
      isEn ? "Search chats" : "بحث في المحادثات"
    );
  }
  if (clearChatSearchBtn) {
    clearChatSearchBtn.setAttribute(
      "aria-label",
      isEn ? "Clear search" : "مسح البحث"
    );
  }
  if (chatHistoryEmptyEl) {
    chatHistoryEmptyEl.textContent = isEn
      ? "No matching chats found."
      : "لا توجد محادثات مطابقة لبحثك.";
  }
  if (copyTranscriptBtn) {
    copyTranscriptBtn.setAttribute(
      "aria-label",
      isEn ? "Copy transcript" : "نسخ النص"
    );
  }

  filterSidebarHistory();
}

if (chatSearchInput) {
  chatSearchInput.addEventListener("input", filterSidebarHistory);
}

if (clearChatSearchBtn) {
  clearChatSearchBtn.addEventListener("click", () => {
    if (chatSearchInput) {
      chatSearchInput.value = "";
      chatSearchInput.focus();
    }
    filterSidebarHistory();
  });
}

document.addEventListener("click", async (e) => {
  const copyBtn = e.target.closest(
    '#btn-copy-transcript, [data-action="copy-transcript"]'
  );
  if (copyBtn) {
    const isEn = appState.lang === "en";
    const transcriptText = buildTranscriptPlainText();
    const ok = await copyTextToClipboard(transcriptText);

    if (ok) {
      copyBtn.classList.add("is-active");
      clearTimeout(copyFeedbackTimerId);
      copyFeedbackTimerId = setTimeout(() => {
        copyBtn.classList.remove("is-active");
      }, 1200);
      showUiOnlyToast(
        isEn ? "Call transcript copied to clipboard" : "تم نسخ نص المكالمة إلى الحافظة"
      );
    } else {
      showUiOnlyToast(
        isEn
          ? "Automatic copy failed in this browser; please select and copy the text manually"
          : "تعذّر النسخ التلقائي في هذا المتصفح؛ يمكنك تحديد النص ونسخه يدويًا"
      );
    }
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncSearchAndCopyUI();
  }
});

syncSearchAndCopyUI();

/* =========================================================
   تشغيل شريط التنقل السفلي الثابت (4 تبويبات رئيسية)
   ========================================================= */
const BOTTOM_NAV_MAIN_SCREENS = ["home", "task-run", "phone-control", "settings"];

const BOTTOM_NAV_LABELS = {
  home: { ar: "المحادثة", en: "Chat" },
  "task-run": { ar: "المهام", en: "Tasks" },
  "phone-control": { ar: "الأجهزة", en: "Devices" },
  settings: { ar: "الإعدادات", en: "Settings" },
};

const appShellEl = document.getElementById("app-shell") || document.querySelector(".app-shell");
const bottomNavEl = document.getElementById("bottom-nav");

function getCurrentVisibleScreenId() {
  if (appState && typeof appState.currentScreen === "string" && appState.currentScreen) {
    return appState.currentScreen;
  }
  const activeScreen = document.querySelector(".screen.is-active, .screen:not([hidden])");
  if (activeScreen && activeScreen.id && activeScreen.id.startsWith("screen-")) {
    return activeScreen.id.slice("screen-".length);
  }
  return "home";
}

function syncBottomNavUI() {
  if (!bottomNavEl) return;

  const isEn = appState.lang === "en";
  const currentId = getCurrentVisibleScreenId();
  // تصميم «شات أولًا»: لا شريط تنقل سفلي؛ كل الشاشات خلف زر القائمة.
  const shouldShow = false;

  bottomNavEl.hidden = !shouldShow;
  bottomNavEl.setAttribute("aria-label", isEn ? "Main Navigation" : "التنقل الرئيسي");

  if (appShellEl) {
    appShellEl.classList.toggle("has-bottom-nav", shouldShow);
  }

  bottomNavEl.querySelectorAll("[data-bottom-tab]").forEach((btn) => {
    const tabScreen = btn.dataset.bottomTab;
    const isActive = shouldShow && tabScreen === currentId;
    const meta = BOTTOM_NAV_LABELS[tabScreen];

    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-current", isActive ? "page" : "false");

    const labelEl = btn.querySelector(".bottom-nav__label");
    if (labelEl && meta) {
      labelEl.textContent = isEn ? meta.en : meta.ar;
    }
  });
}

document.addEventListener("click", (e) => {
  const tabBtn = e.target.closest("[data-bottom-tab]");
  if (tabBtn) {
    const targetScreen = tabBtn.dataset.bottomTab;
    if (!BOTTOM_NAV_MAIN_SCREENS.includes(targetScreen)) return;
    if (getCurrentVisibleScreenId() !== targetScreen) {
      navigateTo(targetScreen);
    }
    syncBottomNavUI();
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncBottomNavUI();
  }
});

// مراقبة تغيّر الشاشة تلقائيًا عند التنقل من أي زر أو شريط جانبي أو زر رجوع
const screenVisibilityObserver = new MutationObserver(() => {
  syncBottomNavUI();
});

document.querySelectorAll(".screen").forEach((screenEl) => {
  screenVisibilityObserver.observe(screenEl, {
    attributes: true,
    attributeFilter: ["class", "hidden"],
  });
});

syncBottomNavUI();

/* =========================================================
   تنظيم القائمة الجانبية (6 أقسام) + تشغيل الشاشة المؤقتة الموحدة
   ========================================================= */
const COMING_SOON_SECTIONS = {
  agents: {
    titleAr: "الوكلاء",
    titleEn: "Agents",
    descAr:
      "هنا ستتمكن من إدارة الوكلاء المخصصين وإنشاء وكيل جديد وتحديد قدراته ونموذجه المفضل.",
    descEn:
      "Here you will manage custom agents, create new ones, and configure their preferred model and capabilities.",
    iconSvg:
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      '<rect x="4" y="8" width="16" height="12" rx="3"></rect>' +
      '<path d="M12 2v6"></path>' +
      '<circle cx="9" cy="14" r="1"></circle>' +
      '<circle cx="15" cy="14" r="1"></circle>' +
      "</svg>",
  },
  memory: {
    titleAr: "الذاكرة والملفات",
    titleEn: "Memory & Files",
    descAr:
      "هنا ستظهر الذاكرة المحفوظة للمساعد وملفات مساحة العمل لتتمكن من مراجعتها وتنظيمها بسهولة.",
    descEn:
      "Here you will browse and organize the assistant's saved memory and workspace files.",
    iconSvg:
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>' +
      "</svg>",
  },
  audit: {
    titleAr: "سجل التدقيق",
    titleEn: "Audit Log",
    descAr:
      "هنا سيظهر سجل الأنشطة والموافقات وزر الإيقاف الطارئ لمتابعة كل إجراء بأمان وشفافية.",
    descEn:
      "Here you will review the activity and approval log along with emergency stop controls.",
    iconSvg:
      '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>' +
      '<polyline points="14 2 14 8 20 8"></polyline>' +
      '<line x1="16" y1="13" x2="8" y2="13"></line>' +
      '<line x1="16" y1="17" x2="8" y2="17"></line>' +
      "</svg>",
  },
};

let activeComingSoonKey = "agents";
let comingSoonReturnScreen = "home";

function renderComingSoonScreen() {
  const isEn = appState.lang === "en";
  const meta =
    COMING_SOON_SECTIONS[activeComingSoonKey] || COMING_SOON_SECTIONS.agents;

  const topTitle = document.getElementById("coming-soon-top-title");
  const backBtn = document.getElementById("btn-coming-soon-back");
  const iconEl = document.getElementById("coming-soon-icon");
  const badgeEl = document.getElementById("coming-soon-badge");
  const headingEl = document.getElementById("coming-soon-heading");
  const descEl = document.getElementById("coming-soon-desc");
  const noteEl = document.getElementById("coming-soon-note");
  const returnBtn = document.getElementById("btn-coming-soon-return");

  const titleText = isEn ? meta.titleEn : meta.titleAr;
  if (topTitle) topTitle.textContent = titleText;
  if (backBtn) backBtn.setAttribute("aria-label", isEn ? "Back" : "رجوع");
  if (iconEl) iconEl.innerHTML = meta.iconSvg;
  if (badgeEl) {
    badgeEl.textContent = isEn ? "Coming Soon • Next Step" : "قريبًا • خطوة قادمة";
  }
  if (headingEl) headingEl.textContent = titleText;
  if (descEl) descEl.textContent = isEn ? meta.descEn : meta.descAr;
  if (noteEl) {
    noteEl.textContent = isEn
      ? "Note: This is a temporary placeholder screen. This section will be implemented in an upcoming step of the plan."
      : "ملحوظة: هذا القسم شاشة مؤقتة حاليًا وسيتم تفعيله بالكامل في خطوة قادمة من مخطط التطوير.";
  }
  if (returnBtn) returnBtn.textContent = isEn ? "Back" : "رجوع";
}

function syncSidebarSectionsUI() {
  const isEn = appState.lang === "en";

  const sectionTitles = {
    "drawer-label-chats": ["المحادثات", "Chats"],
    "drawer-label-agents": ["الوكلاء", "Agents"],
    "drawer-label-tools": ["الأدوات والإضافات", "Tools & Extensions"],
    "drawer-label-memory": ["الذاكرة والملفات", "Memory & Files"],
    "drawer-label-activity": ["النشاط والأمان", "Activity & Safety"],
    "drawer-label-support": ["الدعم", "Support"],
  };

  Object.entries(sectionTitles).forEach(([id, [ar, en]]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  });

  const itemTexts = {
    "drawer-item-agents": ["الوكلاء", "Agents"],
    "drawer-item-web-search": ["بحث الويب", "Web Search"],
    "drawer-item-memory": ["الذاكرة والملفات", "Memory & Files"],
    "drawer-item-permissions": ["الأذونات", "Permissions"],
    "drawer-item-audit": ["سجل التدقيق", "Audit Log"],
    "drawer-item-about": ["حول التطبيق", "About App"],
  };

  Object.entries(itemTexts).forEach(([id, [ar, en]]) => {
    const textEl = document.querySelector(`#${id} .drawer-nav__text`);
    if (textEl) textEl.textContent = isEn ? en : ar;
  });

  document.querySelectorAll("#drawer-sidebar [data-soon-pill]").forEach((pill) => {
    pill.textContent = isEn ? "Soon" : "قريبًا";
  });

  const engineLabel = document.getElementById("drawer-engine-label");
  const engineValue = document.getElementById("drawer-engine-value");
  if (engineLabel) {
    engineLabel.textContent = isEn ? "Engine Status" : "محرك التشغيل";
  }
  if (engineValue) {
    engineValue.textContent = isEn
      ? "Running — This phone"
      : "يعمل — هذا الهاتف";
  }

  renderComingSoonScreen();
}

document.addEventListener("click", (e) => {
  const soonBtn = e.target.closest("[data-coming-soon]");
  if (soonBtn) {
    const key = soonBtn.dataset.comingSoon;
    if (!COMING_SOON_SECTIONS[key]) return;

    const current = getCurrentVisibleScreenId();
    if (current && current !== "coming-soon") {
      comingSoonReturnScreen = current;
    }

    activeComingSoonKey = key;
    renderComingSoonScreen();
    closeOverlay("drawer-sidebar");
    navigateTo("coming-soon");
    syncBottomNavUI();
    return;
  }

  const backSoonBtn = e.target.closest('[data-action="coming-soon-back"]');
  if (backSoonBtn) {
    navigateTo(comingSoonReturnScreen || "home");
    syncBottomNavUI();
    return;
  }

  const langBtn = e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]');
  if (langBtn) {
    syncSidebarSectionsUI();
  }
});

syncSidebarSectionsUI();

/* =========================================================
   الخطوة 3: تطوير شاشة المحادثة الرئيسية
   (سطر الوكيل والنموذج + الاقتراحات + أزرار الردود + خيارات رسالة المستخدم)
   ========================================================= */
const MSG_RATINGS_STORAGE_KEY = "mooni_msg_ratings";

const CHAT_SUGGESTIONS_META = {
  "inspect-phone": {
    labelAr: "افحص هاتفي",
    labelEn: "Check my phone",
    promptAr: "افحص حالة هاتفي والإعدادات الأساسية الآن ووضح لي أي ملاحظات مهمة.",
    promptEn: "Inspect my phone status and core settings now and highlight any key notes.",
  },
  "web-search": {
    labelAr: "ابحث في الإنترنت",
    labelEn: "Search the web",
    promptAr: "ابحث في الإنترنت عن: ",
    promptEn: "Search the web for: ",
  },
  "analyze-files": {
    labelAr: "حلل ملفاتي",
    labelEn: "Analyze my files",
    promptAr: "حلّل ملفات مساحة العمل ولخّص لي أهم النقاط والتحديثات.",
    promptEn: "Analyze my workspace files and summarize the key points and updates.",
  },
};

function readSavedMsgRatings() {
  try {
    const raw = localStorage.getItem(MSG_RATINGS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch (_) {
    return {};
  }
}

function saveMsgRatings(map) {
  try {
    localStorage.setItem(MSG_RATINGS_STORAGE_KEY, JSON.stringify(map));
  } catch (_) {
    // تجاهل الخطأ إذا كان التخزين المحلي غير متاح
  }
}

appState.msgRatings = readSavedMsgRatings();
let activeUserMsgTarget = null;
let speakingMsgEl = null;
let speakingBtnEl = null;

function safeCopyText(text) {
  if (typeof copyTextToClipboard === "function") {
    return copyTextToClipboard(text);
  }
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  return Promise.resolve(false);
}

function getBubblePureText(msgEl) {
  if (!msgEl) return "";
  const bubble = msgEl.querySelector(".msg__bubble");
  return (bubble ? bubble.textContent : "").trim();
}

function getStableMsgRatingKey(msgEl) {
  const txt = getBubblePureText(msgEl).replace(/\s+/g, " ").slice(0, 90);
  const historyPrefix = appState.activeHistoryId ? `${appState.activeHistoryId}:` : "chat:";
  return `${historyPrefix}${txt}`;
}

function fillComposerAndFocus(text) {
  if (!chatInput) return;
  chatInput.value = text;
  chatInput.style.height = "auto";
  chatInput.style.height = `${Math.min(chatInput.scrollHeight, 112)}px`;
  chatInput.dispatchEvent(new Event("input", { bubbles: true }));
  chatInput.focus();
  if (typeof chatInput.setSelectionRange === "function") {
    chatInput.setSelectionRange(text.length, text.length);
  }
}

/* ---------- (1) سطر الوكيل + النموذج النشط + حالة الاتصال (محلي/سحابي) ---------- */
function detectActiveModelInfo() {
  const isEn = appState.lang === "en";
  let modelName = "";
  let combinedContext = "";

  const selectedCard =
    document.querySelector("#screen-models .model-card.is-selected") ||
    document.querySelector(".model-card.is-selected") ||
    document.querySelector('[data-model-id].is-selected, [data-select-model].is-selected');

  if (selectedCard) {
    const titleEl =
      selectedCard.querySelector(".model-card__title, .model-card__name, strong") ||
      selectedCard;
    modelName = (titleEl.textContent || "").replace(/\s+/g, " ").trim();
    combinedContext = `${selectedCard.textContent || ""} ${selectedCard.dataset.modelType || ""} ${selectedCard.dataset.modelId || ""}`;
  }

  if (!modelName) {
    const pill = document.querySelector("#screen-home .model-pill");
    if (pill) {
      const clone = pill.cloneNode(true);
      clone.querySelectorAll(".model-pill__thinking, svg").forEach((n) => n.remove());
      modelName = (clone.textContent || "").replace(/\s+/g, " ").trim();
      combinedContext += ` ${modelName}`;
    }
  }

  if (!modelName) {
    modelName = isEn ? "Pro 2.5" : "نموذج برو 2.5";
  }

  const localPattern = /(محلي|على الجهاز|بدون إنترنت|local|on-device|offline|1\.7b|0\.6b|qwen|gguf)/i;
  const isLocal = localPattern.test(`${modelName} ${combinedContext}`);

  return { modelName, isLocal };
}

function syncChatAgentStripUI() {
  const isEn = appState.lang === "en";
  const { modelName, isLocal } = detectActiveModelInfo();

  const stripEl = document.getElementById("chat-agent-strip");
  const dotEl = document.getElementById("chat-agent-dot");
  const agentEl = document.getElementById("chat-agent-name");
  const modelEl = document.getElementById("chat-active-model");
  const connEl = document.getElementById("chat-conn-badge");

  if (stripEl) {
    stripEl.setAttribute(
      "aria-label",
      isEn ? "Switch active model" : "تغيير النموذج النشط"
    );
  }
  if (agentEl) {
    agentEl.textContent = isEn ? "Main Assistant" : "المساعد الرئيسي";
  }
  if (modelEl) {
    modelEl.textContent = modelName;
  }
  if (dotEl) {
    dotEl.classList.toggle("chat-agent-strip__dot--local", isLocal);
  }
  if (connEl) {
    connEl.className = isLocal
      ? "pill-tag pill-tag--green chat-agent-strip__conn"
      : "pill-tag pill-tag--blue chat-agent-strip__conn";
    connEl.textContent = isLocal
      ? isEn ? "Local" : "محلي"
      : isEn ? "Cloud" : "سحابي";
  }
}

/* ---------- (2) أزرار الاقتراحات فوق خانة الكتابة ---------- */
function syncChatSuggestionsUI() {
  const isEn = appState.lang === "en";
  const barEl = document.getElementById("chat-suggestions-bar");
  const hintEl = document.getElementById("chat-demo-hint");

  if (barEl) {
    barEl.setAttribute("aria-label", isEn ? "Quick suggestions" : "اقتراحات سريعة");
  }
  if (hintEl) {
    hintEl.textContent = isEn
      ? "Note: Replies, regeneration, and summaries are demo-only previews."
      : "ملحوظة: الردود وإعادة التوليد والتلخيص تجريبية للعرض فقط.";
  }

  document.querySelectorAll("[data-chat-suggestion]").forEach((btn) => {
    const meta = CHAT_SUGGESTIONS_META[btn.dataset.chatSuggestion];
    if (!meta) return;
    const labelEl = btn.querySelector(".chat-suggestion-chip__label");
    if (labelEl) labelEl.textContent = isEn ? meta.labelEn : meta.labelAr;
  });
}

/* ---------- (3) أزرار التفاعل أسفل كل رد من المساعد ---------- */
function stopSpeechPlayback() {
  if (typeof window.speechSynthesis !== "undefined") {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }
  if (speakingBtnEl) {
    speakingBtnEl.classList.remove("is-active");
    speakingBtnEl.setAttribute("aria-pressed", "false");
    const lbl = speakingBtnEl.querySelector("[data-btn-label]");
    if (lbl) lbl.textContent = appState.lang === "en" ? "Read" : "قراءة";
  }
  speakingMsgEl = null;
  speakingBtnEl = null;
}

function syncAiActionBarLabels(barEl, msgEl) {
  if (!barEl || !msgEl) return;
  const isEn = appState.lang === "en";
  const ratingKey = getStableMsgRatingKey(msgEl);
  const savedRating = appState.msgRatings[ratingKey] || null;
  const isThisSpeaking = speakingMsgEl === msgEl;

  const map = {
    copy: [isEn ? "Copy" : "نسخ", isEn ? "Copy reply" : "نسخ الرد"],
    regenerate: [isEn ? "Regenerate" : "إعادة توليد", isEn ? "Regenerate demo reply" : "إعادة توليد رد تجريبي"],
    speak: [
      isThisSpeaking ? (isEn ? "Stop" : "إيقاف") : (isEn ? "Read" : "قراءة"),
      isEn ? "Read aloud" : "قراءة بصوت عالٍ",
    ],
    share: [isEn ? "Share" : "مشاركة", isEn ? "Share reply" : "مشاركة الرد"],
    like: ["", isEn ? "Like" : "إعجاب"],
    dislike: ["", isEn ? "Dislike" : "عدم إعجاب"],
    summarize: [isEn ? "Summarize" : "تلخيص", isEn ? "Summarize reply" : "تلخيص الرد"],
  };

  barEl.querySelectorAll("[data-ai-action]").forEach((btn) => {
    const act = btn.dataset.aiAction;
    const entry = map[act];
    if (!entry) return;
    btn.setAttribute("aria-label", entry[1]);
    btn.title = entry[1];
    const lbl = btn.querySelector("[data-btn-label]");
    if (lbl && entry[0]) lbl.textContent = entry[0];

    if (act === "like") {
      btn.classList.toggle("is-liked", savedRating === "up");
      btn.setAttribute("aria-pressed", String(savedRating === "up"));
    } else if (act === "dislike") {
      btn.classList.toggle("is-disliked", savedRating === "down");
      btn.setAttribute("aria-pressed", String(savedRating === "down"));
    } else if (act === "speak") {
      btn.classList.toggle("is-active", isThisSpeaking);
      btn.setAttribute("aria-pressed", String(isThisSpeaking));
    }
  });
}

function buildAiActionBar(msgEl) {
  const bar = document.createElement("div");
  bar.className = "ai-msg-actions";
  bar.innerHTML =
    '<button type="button" class="msg-action-btn" data-ai-action="copy">' +
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>' +
      '<span data-btn-label>نسخ</span>' +
    "</button>" +
    '<button type="button" class="msg-action-btn" data-ai-action="regenerate">' +
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>' +
      '<span data-btn-label>إعادة توليد</span>' +
    "</button>" +
    '<button type="button" class="msg-action-btn" data-ai-action="speak" aria-pressed="false">' +
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>' +
      '<span data-btn-label>قراءة</span>' +
    "</button>" +
    '<button type="button" class="msg-action-btn" data-ai-action="share">' +
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>' +
      '<span data-btn-label>مشاركة</span>' +
    "</button>" +
    '<button type="button" class="msg-action-btn msg-action-btn--icon" data-ai-action="like" aria-pressed="false">' +
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>' +
    "</button>" +
    '<button type="button" class="msg-action-btn msg-action-btn--icon" data-ai-action="dislike" aria-pressed="false">' +
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"></path></svg>' +
    "</button>" +
    '<button type="button" class="msg-action-btn" data-ai-action="summarize">' +
      '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="4" y1="12" x2="14" y2="12"></line><line x1="4" y1="18" x2="11" y2="18"></line></svg>' +
      '<span data-btn-label>تلخيص</span>' +
    "</button>";

  syncAiActionBarLabels(bar, msgEl);
  return bar;
}

function buildUserMsgOptionsRow() {
  const isEn = appState.lang === "en";
  const wrap = document.createElement("div");
  wrap.className = "user-msg-tools";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "user-msg-opt-btn";
  btn.dataset.action = "open-user-msg-options";
  btn.setAttribute("aria-label", isEn ? "Message options" : "خيارات الرسالة");
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="1.2"></circle>' +
      '<circle cx="19" cy="12" r="1.2"></circle>' +
      '<circle cx="5" cy="12" r="1.2"></circle>' +
    "</svg>" +
    `<span data-user-opt-label>${isEn ? "Options" : "خيارات"}</span>`;

  wrap.appendChild(btn);
  return wrap;
}

function enhanceChatMessage(msgEl) {
  if (!msgEl || !msgEl.classList || !msgEl.classList.contains("msg")) return;
  if (msgEl.dataset.enhanced === "true") return;
  msgEl.dataset.enhanced = "true";

  if (msgEl.classList.contains("msg--ai")) {
    msgEl.appendChild(buildAiActionBar(msgEl));
  } else if (msgEl.classList.contains("msg--user")) {
    msgEl.appendChild(buildUserMsgOptionsRow());
  }
}

function enhanceAllChatMessages() {
  if (!chatMessages) return;
  chatMessages.querySelectorAll(".msg").forEach(enhanceChatMessage);
}

function findPrecedingUserPrompt(aiMsgEl) {
  let prev = aiMsgEl ? aiMsgEl.previousElementSibling : null;
  while (prev) {
    if (prev.classList && prev.classList.contains("msg--user")) {
      return getBubblePureText(prev);
    }
    prev = prev.previousElementSibling;
  }
  return "";
}

function generateDemoRegenReply(userPrompt, variantIndex) {
  const isEn = appState.lang === "en";
  const topic = userPrompt
    ? userPrompt.slice(0, 70) + (userPrompt.length > 70 ? "..." : "")
    : "";

  if (isEn) {
    const variants = [
      `${topic ? `Updated take on "${topic}":\n` : ""}1. Start with the highest-impact step first.\n2. Keep every sensitive action behind a clear confirmation check.\n3. Review the output summary before closing the task.`,
      `${topic ? `Concise version for "${topic}":\n` : ""}• Identify the immediate goal and constraints.\n• Run a quick verification pass before making edits.\n• Keep a short checkpoint log for easy rollback.`,
      `${topic ? `Alternative breakdown for "${topic}":\n` : ""}• Step 1: Gather current status and context.\n• Step 2: Apply one small verifiable change at a time.\n• Step 3: Confirm results in the interface.`,
    ];
    return `${variants[variantIndex % variants.length]}\n\n(Note: Regenerated demo reply for preview only — not generated by a live model.)`;
  }

  const variants = [
    `${topic ? `صياغة بديلة بخصوص «${topic}»:\n` : ""}1. ابدأ بالخطوة الأعلى أولوية لتقليل التشتت.\n2. اجعل أي إجراء حساس يمر عبر تأكيد واضح قبل التنفيذ.\n3. راجع الملخص النهائي وتأكّد من النتيجة قبل الإنهاء.`,
    `${topic ? `رد مختصر ومباشر حول «${topic}»:\n` : ""}• تحديد الهدف الأساسي والخطوة الأولى بوضوح.\n• التحقق من الحالة الحالية قبل أي تعديل.\n• حفظ ملخص قصير لتسهيل المراجعة لاحقًا.`,
    `${topic ? `خطة سريعة مقترحة لـ «${topic}»:\n` : ""}• الخطوة 1: مراجعة البيانات والإعدادات الحالية.\n• الخطوة 2: تنفيذ تعديل واحد قابل للتحقق في كل مرة.\n• الخطوة 3: تأكيد النتيجة وحفظ التغييرات.`,
  ];
  return `${variants[variantIndex % variants.length]}\n\n(ملحوظة: هذا رد تجريبي مُعاد توليده للعرض فقط وليس ناتجًا عن نموذج حقيقي.)`;
}

function buildDemoSummaryText(sourceText) {
  const isEn = appState.lang === "en";
  const cleaned = sourceText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !/^\(?(ملحوظة|Note):/i.test(l));

  const picked = cleaned.slice(0, 3).map((line) => {
    const stripped = line.replace(/^([•\-*]|\d+\.)\s*/, "");
    return stripped.length > 110 ? `${stripped.slice(0, 107)}...` : stripped;
  });

  if (!picked.length) {
    picked.push(sourceText.slice(0, 110));
  }

  if (isEn) {
    return (
      "Quick Demo Summary:\n" +
      picked.map((p) => `• ${p}`).join("\n") +
      "\n\nNote: This is a demo summary for preview only, not generated by a real AI model."
    );
  }

  return (
    "ملخص سريع (تجريبي):\n" +
    picked.map((p) => `• ${p}`).join("\n") +
    "\n\nملحوظة: هذا تلخيص تجريبي للعرض فقط وليس ناتجًا عن نموذج ذكاء اصطناعي حقيقي."
  );
}

async function handleAiMessageAction(action, btn, msgEl) {
  const isEn = appState.lang === "en";
  const text = getBubblePureText(msgEl);
  if (!text) return;

  if (action === "copy") {
    const ok = await safeCopyText(text);
    showUiOnlyToast(
      ok
        ? isEn ? "Reply copied to clipboard" : "تم نسخ الرد إلى الحافظة"
        : isEn ? "Could not copy automatically" : "تعذّر النسخ التلقائي في هذا المتصفح"
    );
    return;
  }

  if (action === "regenerate") {
    if (speakingMsgEl === msgEl) stopSpeechPlayback();
    const nextVariant = Number(msgEl.dataset.regenCount || "0") + 1;
    msgEl.dataset.regenCount = String(nextVariant);

    const promptText = findPrecedingUserPrompt(msgEl);
    const newReply = generateDemoRegenReply(promptText, nextVariant - 1);
    const bubble = msgEl.querySelector(".msg__bubble");
    if (bubble) bubble.textContent = newReply;

    const metaEl = msgEl.querySelector(".msg__meta");
    if (metaEl) {
      const { modelName } = detectActiveModelInfo();
      metaEl.textContent = isEn
        ? `${modelName} • Regenerated (demo)`
        : `${modelName} • أُعيد توليده (تجريبي)`;
    }

    const barEl = msgEl.querySelector(".ai-msg-actions");
    syncAiActionBarLabels(barEl, msgEl);
    showUiOnlyToast(
      isEn ? "Generated a new demo reply" : "تم توليد رد تجريبي جديد"
    );
    return;
  }

  if (action === "speak") {
    if (
      typeof window.speechSynthesis === "undefined" ||
      typeof window.SpeechSynthesisUtterance === "undefined"
    ) {
      showUiOnlyToast(
        isEn
          ? "Voice playback is not supported in this browser"
          : "القراءة بصوت عالٍ غير مدعومة في هذا المتصفح"
      );
      return;
    }

    if (speakingMsgEl === msgEl) {
      stopSpeechPlayback();
      return;
    }

    stopSpeechPlayback();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = /[\u0600-\u06FF]/.test(text) ? "ar-SA" : "en-US";
    const speedVal = parseFloat(appState.callSettings && appState.callSettings.speed);
    if (Number.isFinite(speedVal) && speedVal >= 0.5 && speedVal <= 2) {
      utterance.rate = speedVal;
    }

    speakingMsgEl = msgEl;
    speakingBtnEl = btn;
    btn.classList.add("is-active");
    btn.setAttribute("aria-pressed", "true");
    const lbl = btn.querySelector("[data-btn-label]");
    if (lbl) lbl.textContent = isEn ? "Stop" : "إيقاف";

    utterance.onend = () => {
      if (speakingMsgEl === msgEl) stopSpeechPlayback();
    };
    utterance.onerror = () => {
      if (speakingMsgEl === msgEl) stopSpeechPlayback();
    };

    try {
      window.speechSynthesis.speak(utterance);
    } catch (_) {
      stopSpeechPlayback();
      showUiOnlyToast(
        isEn ? "Unable to start speech playback" : "تعذّر تشغيل القراءة الصوتية"
      );
    }
    return;
  }

  if (action === "share") {
    if (navigator.share && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "mooni", text });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    const ok = await safeCopyText(text);
    showUiOnlyToast(
      ok
        ? isEn ? "Copied reply for sharing" : "تم نسخ الرد لمشاركته"
        : isEn ? "Share unavailable in this browser" : "تعذّرت المشاركة في هذا المتصفح"
    );
    return;
  }

  if (action === "like" || action === "dislike") {
    const ratingKey = getStableMsgRatingKey(msgEl);
    const targetVal = action === "like" ? "up" : "down";
    const currentVal = appState.msgRatings[ratingKey] || null;

    if (currentVal === targetVal) {
      delete appState.msgRatings[ratingKey];
    } else {
      appState.msgRatings[ratingKey] = targetVal;
    }

    saveMsgRatings(appState.msgRatings);
    syncAiActionBarLabels(msgEl.querySelector(".ai-msg-actions"), msgEl);
    showUiOnlyToast(
      appState.msgRatings[ratingKey] === "up"
        ? isEn ? "Saved feedback: Liked" : "تم حفظ التقييم: إعجاب"
        : appState.msgRatings[ratingKey] === "down"
          ? isEn ? "Saved feedback: Disliked" : "تم حفظ التقييم: عدم إعجاب"
          : isEn ? "Feedback cleared" : "تم إلغاء التقييم"
    );
    return;
  }

  if (action === "summarize") {
    const summaryText = buildDemoSummaryText(text);
    const { modelName } = detectActiveModelInfo();
    const meta = isEn
      ? `${modelName} • Demo Summary`
      : `${modelName} • تلخيص تجريبي`;

    if (typeof appendMessage === "function") {
      appendMessage("ai", summaryText, meta);
    }
    if (chatMessages) {
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
    showUiOnlyToast(
      isEn ? "Demo summary added" : "تمت إضافة رسالة تلخيص تجريبية"
    );
  }
}

/* ---------- (4) خيارات رسالة المستخدم (ضغط مطوّل + زر خيارات) ---------- */
function syncUserMsgModalLabels() {
  const isEn = appState.lang === "en";
  const labels = {
    "user-msg-modal-title": ["خيارات الرسالة", "Message Options"],
    "uma-label-edit": ["تعديل", "Edit"],
    "uma-sub-edit": ["وضع النص في خانة الكتابة لتعديله", "Fill the input box to edit this message"],
    "uma-label-copy": ["نسخ", "Copy"],
    "uma-sub-copy": ["نسخ نص الرسالة إلى الحافظة", "Copy message text to clipboard"],
    "uma-label-resend": ["إعادة إرسال", "Resend"],
    "uma-sub-resend": ["إرسال الرسالة مرة أخرى الآن", "Send this message again now"],
    "uma-label-delete": ["حذف", "Delete"],
    "uma-sub-delete": ["إزالة هذه الرسالة من المحادثة", "Remove this message from chat"],
    "btn-close-user-msg-actions": ["إغلاق", "Close"],
  };

  Object.entries(labels).forEach(([id, [ar, en]]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  });

  document.querySelectorAll("[data-user-opt-label]").forEach((el) => {
    el.textContent = isEn ? "Options" : "خيارات";
  });
}

function openUserMsgOptionsModal(msgEl) {
  if (!msgEl) return;
  activeUserMsgTarget = msgEl;
  syncUserMsgModalLabels();

  const previewEl = document.getElementById("user-msg-modal-preview");
  if (previewEl) {
    previewEl.textContent = getBubblePureText(msgEl);
  }

  openOverlay("modal-user-msg-actions");
}

function resendUserMessageText(text) {
  if (!text) return;
  fillComposerAndFocus(text);

  const form = chatInput ? chatInput.closest("form") : null;
  const sendBtn =
    document.getElementById("btn-send") ||
    document.querySelector(
      '#screen-home [data-action="send"], #screen-home .composer__btn--send, #screen-home button[type="submit"]'
    );

  if (form && typeof form.requestSubmit === "function") {
    form.requestSubmit();
  } else if (sendBtn) {
    sendBtn.click();
  } else if (form) {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  }
}

// دعم الضغط المطوّل على فقاعة رسالة المستخدم (مع إلغاء عند التمرير)
let longPressTimerId = null;
let longPressStartX = 0;
let longPressStartY = 0;

function cancelUserMsgLongPress() {
  if (longPressTimerId) {
    clearTimeout(longPressTimerId);
    longPressTimerId = null;
  }
}

if (chatMessages) {
  chatMessages.addEventListener("pointerdown", (e) => {
    const bubble = e.target.closest(".msg--user .msg__bubble");
    if (!bubble) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const msgEl = bubble.closest(".msg--user");
    longPressStartX = e.clientX;
    longPressStartY = e.clientY;
    cancelUserMsgLongPress();

    longPressTimerId = setTimeout(() => {
      longPressTimerId = null;
      if (navigator.vibrate) {
        try { navigator.vibrate(15); } catch (_) {}
      }
      openUserMsgOptionsModal(msgEl);
    }, 480);
  });

  chatMessages.addEventListener("pointermove", (e) => {
    if (!longPressTimerId) return;
    if (
      Math.abs(e.clientX - longPressStartX) > 10 ||
      Math.abs(e.clientY - longPressStartY) > 10
    ) {
      cancelUserMsgLongPress();
    }
  });

  chatMessages.addEventListener("pointerup", cancelUserMsgLongPress);
  chatMessages.addEventListener("pointercancel", cancelUserMsgLongPress);
}

/* ---------- ربط الأحداث والمراقبة التلقائية ---------- */
function syncStep3ChatUI() {
  syncChatAgentStripUI();
  syncChatSuggestionsUI();
  syncUserMsgModalLabels();

  if (chatMessages) {
    chatMessages.querySelectorAll(".msg--ai").forEach((msgEl) => {
      const bar = msgEl.querySelector(".ai-msg-actions");
      if (bar) syncAiActionBarLabels(bar, msgEl);
    });
  }
}

document.addEventListener("click", (e) => {
  // اقتراحات فوق خانة الكتابة (تعبئة وتركيز بدون إرسال تلقائي)
  const suggBtn = e.target.closest("[data-chat-suggestion]");
  if (suggBtn) {
    const meta = CHAT_SUGGESTIONS_META[suggBtn.dataset.chatSuggestion];
    if (!meta) return;
    fillComposerAndFocus(appState.lang === "en" ? meta.promptEn : meta.promptAr);
    return;
  }

  // أزرار التفاعل أسفل رد المساعد
  const aiActionBtn = e.target.closest("[data-ai-action]");
  if (aiActionBtn) {
    const msgEl = aiActionBtn.closest(".msg--ai");
    if (msgEl) {
      handleAiMessageAction(aiActionBtn.dataset.aiAction, aiActionBtn, msgEl);
    }
    return;
  }

  // زر خيارات رسالة المستخدم
  const userOptBtn = e.target.closest('[data-action="open-user-msg-options"]');
  if (userOptBtn) {
    const msgEl = userOptBtn.closest(".msg--user");
    if (msgEl) openUserMsgOptionsModal(msgEl);
    return;
  }

  // تنفيذ خيار داخل نافذة خيارات رسالة المستخدم
  const userModalAction = e.target.closest("[data-user-msg-action]");
  if (userModalAction && activeUserMsgTarget) {
    const action = userModalAction.dataset.userMsgAction;
    const targetMsg = activeUserMsgTarget;
    const msgText = getBubblePureText(targetMsg);
    const isEn = appState.lang === "en";

    closeOverlay("modal-user-msg-actions");
    activeUserMsgTarget = null;

    if (action === "edit") {
      fillComposerAndFocus(msgText);
      showUiOnlyToast(
        isEn ? "Message placed in input to edit" : "تم وضع الرسالة في خانة الكتابة لتعديلها"
      );
    } else if (action === "copy") {
      safeCopyText(msgText).then((ok) => {
        showUiOnlyToast(
          ok
            ? isEn ? "Message copied" : "تم نسخ الرسالة"
            : isEn ? "Could not copy automatically" : "تعذّر النسخ التلقائي"
        );
      });
    } else if (action === "resend") {
      resendUserMessageText(msgText);
    } else if (action === "delete") {
      targetMsg.remove();
      if (chatMessages && chatMessages.querySelectorAll(".msg").length === 0) {
        if (welcomeState) welcomeState.hidden = false;
      }
      showUiOnlyToast(isEn ? "Message deleted" : "تم حذف الرسالة");
    }
    return;
  }

  // إيقاف القراءة الصوتية عند بدء محادثة جديدة
  if (e.target.closest('[data-action="new-chat"]')) {
    stopSpeechPlayback();
  }

  // تحديث سطر النموذج عند اختيار نموذج من شاشة النماذج أو شيت النماذج
  if (e.target.closest(".model-card, [data-select-model], [data-model], [data-model-id]")) {
    requestAnimationFrame(syncChatAgentStripUI);
  }

  // تحديث الترجمة عند تبديل اللغة
  if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
    syncStep3ChatUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-user-msg-actions");
  }
});

// مراقبة الرسائل الجديدة تلقائيًا لإضافة أزرار المساعد وخيارات المستخدم
if (chatMessages) {
  const chatMessagesObserver = new MutationObserver(() => {
    enhanceAllChatMessages();
  });
  chatMessagesObserver.observe(chatMessages, { childList: true });
}

// مراقبة تغيّر النموذج النشط تلقائيًا في شاشة النماذج والشريط العلوي
const modelSyncObserver = new MutationObserver(() => {
  syncChatAgentStripUI();
});

const modelsScreenEl = document.getElementById("screen-models");
if (modelsScreenEl) {
  modelSyncObserver.observe(modelsScreenEl, {
    subtree: true,
    attributes: true,
    attributeFilter: ["class"],
  });
}

const homeModelPillEl = document.querySelector("#screen-home .model-pill");
if (homeModelPillEl) {
  modelSyncObserver.observe(homeModelPillEl, {
    subtree: true,
    childList: true,
    characterData: true,
  });
}

enhanceAllChatMessages();
syncStep3ChatUI();

/* =========================================================
   الخطوة 4: قسم «الوكلاء» الكامل + معالج 5 خطوات + تفاصيل الوكيل + الحفظ وربطه بالمحادثة
   ========================================================= */
const AGENTS_STORAGE_KEY = "mooni_agents_list";
const ACTIVE_AGENT_STORAGE_KEY = "mooni_active_agent_id";

const AGENT_MODELS_CATALOG = [
  {
    id: "pro-2.5",
    nameAr: "نموذج برو 2.5",
    nameEn: "Pro 2.5",
    tagAr: "سحابي",
    tagEn: "Cloud",
    descAr: "أقوى أداء في التحليل والخطوات المعقدة.",
    descEn: "Best performance for deep reasoning and complex steps.",
  },
  {
    id: "flash-2.5",
    nameAr: "نموذج فلاش 2.5",
    nameEn: "Flash 2.5",
    tagAr: "سحابي سريع",
    tagEn: "Fast Cloud",
    descAr: "استجابة سريعة للمهام اليومية والملخصات.",
    descEn: "Fast responses for everyday tasks and summaries.",
  },
  {
    id: "local-1.7b",
    nameAr: "نموذج محلي 1.7B",
    nameEn: "Local 1.7B",
    tagAr: "محلي",
    tagEn: "Local",
    descAr: "يعمل على الجهاز بخصوصية كاملة وتوفير للبيانات.",
    descEn: "Runs on-device with full privacy and data savings.",
  },
  {
    id: "local-0.6b",
    nameAr: "نموذج محلي 0.6B",
    nameEn: "Local 0.6B",
    tagAr: "محلي خفيف",
    tagEn: "Light Local",
    descAr: "خفيف جدًا للأسئلة السريعة والأوامر القصيرة.",
    descEn: "Ultra-lightweight for quick answers and short prompts.",
  },
];

const AGENT_TOOLS_CATALOG = [
  {
    id: "files",
    nameAr: "قارئ الملفات",
    nameEn: "File Reader",
    descAr: "قراءة وتحليل المستندات",
    descEn: "Read & analyze documents",
  },
  {
    id: "web",
    nameAr: "بحث الويب",
    nameEn: "Web Search",
    descAr: "مصادر ومعلومات حديثة",
    descEn: "Up-to-date web sources",
  },
  {
    id: "calendar",
    nameAr: "التقويم والمهام",
    nameEn: "Calendar & Tasks",
    descAr: "تنظيم المواعيد والأولويات",
    descEn: "Organize schedules & tasks",
  },
  {
    id: "terminal",
    nameAr: "الطرفية التجريبية",
    nameEn: "Demo Terminal",
    descAr: "فحص أوامر ومخرجات محاكاة",
    descEn: "Simulated command output",
  },
  {
    id: "links",
    nameAr: "ملخص الروابط",
    nameEn: "Link Summarizer",
    descAr: "تلخيص الصفحات والمقالات",
    descEn: "Summarize articles & pages",
  },
  {
    id: "messages",
    nameAr: "مسودات الرسائل",
    nameEn: "Message Drafts",
    descAr: "صياغة ردود مع تأكيد مسبق",
    descEn: "Draft replies with approval",
  },
];

const AGENT_PERMS_CATALOG = [
  {
    id: "read_only",
    titleAr: "قراءة فقط",
    titleEn: "Read Only",
    tagAr: "آمن جدًا",
    tagEn: "Safest",
    tagCls: "pill-tag--green",
    descAr: "يكتفي بالقراءة والتحليل وتقديم الاقتراحات دون أي تعديل.",
    descEn: "Reads, analyzes, and suggests without making any changes.",
    hasWarn: false,
  },
  {
    id: "approve_first",
    titleAr: "موافقة قبل التنفيذ",
    titleEn: "Approve Before Execution",
    tagAr: "موصى به",
    tagEn: "Recommended",
    tagCls: "pill-tag--blue",
    descAr: "يعرض عليك كل خطوة حساسة أو تعديل وينتظر موافقتك قبل المتابعة.",
    descEn: "Shows every edit or sensitive step and waits for your approval.",
    hasWarn: false,
  },
  {
    id: "auto_limited",
    titleAr: "تلقائي ضمن حدود",
    titleEn: "Auto Within Limits",
    tagAr: "متوازن",
    tagEn: "Balanced",
    tagCls: "pill-tag--cyan",
    descAr: "ينفّذ الخطوات البسيطة تلقائيًا ويطلب التأكيد للإجراءات الحساسة فقط.",
    descEn: "Runs routine steps automatically and asks only for sensitive actions.",
    hasWarn: false,
  },
  {
    id: "advanced_warn",
    titleAr: "متقدم (صلاحيات موسّعة)",
    titleEn: "Advanced (Extended Access)",
    tagAr: "تحذير",
    tagEn: "Warning",
    tagCls: "pill-tag--amber",
    descAr: "يمنح الوكيل حرية أوسع في تشغيل الأدوات المتعددة ضمن المهام المركّبة.",
    descEn: "Grants broader freedom across multiple tools in complex workflows.",
    hasWarn: true,
  },
];

const AGENT_TONES_META = {
  practical: { ar: "عملي ومباشر", en: "Practical & direct" },
  friendly: { ar: "ودود ومتعاون", en: "Friendly & helpful" },
  analytical: { ar: "تحليلي ومفصّل", en: "Analytical & detailed" },
};

const AGENT_TEMPLATES_CATALOG = [
  {
    id: "tpl_sales",
    nameAr: "مساعد مبيعات",
    nameEn: "Sales Assistant",
    descAr: "يصيغ ردود العملاء، يجهّز عروض الأسعار، ويتابع الاستفسارات بلباقة.",
    descEn: "Drafts customer replies, prepares quotes, and follows up politely.",
    tone: "friendly",
    instructionsAr:
      "رد على استفسارات العملاء بأسلوب واضح وودود، واعرض الفوائد الأساسية بدقة، ولا تعتمد أي عرض سعر أو رسالة نهائية إلا بعد موافقة المستخدم.",
    instructionsEn:
      "Answer customer inquiries warmly and clearly, highlight core value accurately, and always ask for confirmation before sending final quotes or messages.",
    modelId: "flash-2.5",
    tools: ["messages", "links", "calendar"],
    permLevel: "approve_first",
  },
  {
    id: "tpl_researcher",
    nameAr: "باحث",
    nameEn: "Researcher",
    descAr: "يقارن المصادر ويلخّص التقارير التقنية والمقالات الطويلة بنقاط مركّزة.",
    descEn: "Compares sources and summarizes technical reports and long articles.",
    tone: "analytical",
    instructionsAr:
      "اجمع النقاط الجوهرية بموضوعية مع إبراز الفروقات والافتراضات، واذكر بوضوح ما هو مؤكد وما يحتاج إلى تحقق إضافي.",
    instructionsEn:
      "Extract key findings objectively, highlight trade-offs and assumptions, and clearly separate verified facts from items needing further checks.",
    modelId: "pro-2.5",
    tools: ["web", "files", "links"],
    permLevel: "read_only",
  },
  {
    id: "tpl_task_manager",
    nameAr: "مدير مهام",
    nameEn: "Task Manager",
    descAr: "يرتّب أولويات اليوم ويقسّم المشاريع الكبيرة إلى خطوات صغيرة واضحة.",
    descEn: "Prioritizes daily schedules and breaks big projects into clear steps.",
    tone: "practical",
    instructionsAr:
      "حوّل أي هدف عام إلى خطة عملية مرتبة بالأولوية والوقت التقديري، وراجع التقدم خطوة بخطوة مع الحفاظ على الإيجاز.",
    instructionsEn:
      "Turn broad goals into concise, prioritized action plans with time estimates, tracking progress one clear step at a time.",
    modelId: "local-1.7b",
    tools: ["calendar", "files", "terminal"],
    permLevel: "auto_limited",
  },
];

function getDefaultStarterAgents() {
  return [
    {
      id: "agent_main",
      builtInKey: "main",
      name: "المساعد الرئيسي",
      nameEn: "Main Assistant",
      desc: "مساعد شامل للمحادثة اليومية وتنظيم المهام مع تأكيد واضح قبل أي تعديل.",
      descEn: "All-purpose assistant for daily chat and task organization with clear approvals.",
      tone: "practical",
      instructions:
        "قدّم إجابات واضحة ومباشرة بدون تعقيد، والتزم بطلب الموافقة الصريحة قبل أي إجراء حساس أو تعديل مهم.",
      instructionsEn:
        "Provide clear, direct answers without jargon, and require explicit approval before any sensitive action or major edit.",
      modelId: "pro-2.5",
      tools: ["files", "web", "calendar"],
      permLevel: "approve_first",
      status: "active",
      demoMetrics: { tasks: 18, speed: "1.3s", approval: "100%" },
    },
    {
      id: "agent_researcher",
      builtInKey: "researcher",
      name: "باحث سريع",
      nameEn: "Quick Researcher",
      desc: "يلخّص المستندات والروابط ويقارن البدائل في نقاط مرتبة.",
      descEn: "Summarizes documents and links and compares options in clean bullet points.",
      tone: "analytical",
      instructions:
        "ركّز على التلخيص الدقيق والمقارنة الموضوعية في نقاط قصيرة مع توضيح الفروقات العملية.",
      instructionsEn:
        "Focus on accurate summaries and objective side-by-side comparisons in short practical points.",
      modelId: "flash-2.5",
      tools: ["web", "links"],
      permLevel: "read_only",
      status: "active",
      demoMetrics: { tasks: 9, speed: "0.9s", approval: "100%" },
    },
    {
      id: "agent_tasks",
      builtInKey: "tasks",
      name: "منظّم المهام",
      nameEn: "Task Organizer",
      desc: "يقسّم خطط العمل الأسبوعية ويجهّز قوائم متابعة محلية موفّرة للبيانات.",
      descEn: "Breaks down weekly plans into lightweight local checklists.",
      tone: "practical",
      instructions:
        "رتّب المهام حسب الأهمية والوقت المتاح، واقترح خطوات قصيرة قابلة للتنفيذ الفوري.",
      instructionsEn:
        "Prioritize tasks by impact and available time, proposing short actionable steps.",
      modelId: "local-1.7b",
      tools: ["calendar", "files"],
      permLevel: "auto_limited",
      status: "paused",
      demoMetrics: { tasks: 6, speed: "1.1s", approval: "96%" },
    },
  ];
}

function readSavedAgents() {
  try {
    const raw = localStorage.getItem(AGENTS_STORAGE_KEY);
    if (!raw) return getDefaultStarterAgents();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return getDefaultStarterAgents();
    }
    return parsed
      .filter((a) => a && typeof a.id === "string" && typeof a.name === "string" && a.name.trim())
      .map((a) => ({
        id: a.id,
        builtInKey: a.builtInKey || null,
        name: a.name.trim(),
        nameEn: typeof a.nameEn === "string" ? a.nameEn : "",
        desc: typeof a.desc === "string" ? a.desc : "",
        descEn: typeof a.descEn === "string" ? a.descEn : "",
        tone: AGENT_TONES_META[a.tone] ? a.tone : "practical",
        instructions: typeof a.instructions === "string" ? a.instructions : "",
        instructionsEn: typeof a.instructionsEn === "string" ? a.instructionsEn : "",
        modelId: AGENT_MODELS_CATALOG.some((m) => m.id === a.modelId) ? a.modelId : "pro-2.5",
        tools: Array.isArray(a.tools)
          ? a.tools.filter((tid) => AGENT_TOOLS_CATALOG.some((t) => t.id === tid))
          : [],
        permLevel: AGENT_PERMS_CATALOG.some((p) => p.id === a.permLevel)
          ? a.permLevel
          : "approve_first",
        status: a.status === "paused" ? "paused" : "active",
        demoMetrics:
          a.demoMetrics && typeof a.demoMetrics === "object"
            ? a.demoMetrics
            : { tasks: 4, speed: "1.2s", approval: "100%" },
      }));
  } catch (_) {
    return getDefaultStarterAgents();
  }
}

function saveAgentsList(list) {
  try {
    localStorage.setItem(AGENTS_STORAGE_KEY, JSON.stringify(list));
  } catch (_) {}
}

function readActiveAgentId(agentsList) {
  try {
    const saved = localStorage.getItem(ACTIVE_AGENT_STORAGE_KEY);
    if (saved && agentsList.some((a) => a.id === saved)) return saved;
  } catch (_) {}
  const firstActive = agentsList.find((a) => a.status === "active");
  return firstActive ? firstActive.id : agentsList[0] ? agentsList[0].id : null;
}

function saveActiveAgentId(id) {
  try {
    if (id) localStorage.setItem(ACTIVE_AGENT_STORAGE_KEY, id);
  } catch (_) {}
}

appState.agents = readSavedAgents();
appState.activeAgentId = readActiveAgentId(appState.agents);

let agentsFilterStatus = "all"; // all | active | paused
let agentsSearchQuery = "";
let activeAgentDetailsId = null;
let activeAgentMenuId = null;
let isSyncingChatAgentName = false;

// حالة معالج الإنشاء والتعديل (5 خطوات)
const agentWizardState = {
  editingId: null,
  step: 1,
  errorCode: null,
  draft: {
    name: "",
    desc: "",
    tone: "practical",
    instructions: "",
    modelId: "pro-2.5",
    tools: ["files"],
    permLevel: "approve_first",
  },
};

function getAgentDisplayName(agent) {
  if (!agent) return appState.lang === "en" ? "Main Assistant" : "المساعد الرئيسي";
  if (appState.lang === "en" && agent.nameEn) return agent.nameEn;
  return agent.name;
}

function getAgentDisplayDesc(agent) {
  if (!agent) return "";
  if (appState.lang === "en" && agent.descEn) return agent.descEn;
  return agent.desc || (appState.lang === "en" ? "Custom demo agent" : "وكيل تجريبي مخصص");
}

function getAgentDisplayInstructions(agent) {
  if (!agent) return "";
  if (appState.lang === "en" && agent.instructionsEn) return agent.instructionsEn;
  return (
    agent.instructions ||
    (appState.lang === "en"
      ? "No custom instructions added yet."
      : "لم تتم إضافة تعليمات مخصصة بعد.")
  );
}

function getModelMeta(modelId) {
  return (
    AGENT_MODELS_CATALOG.find((m) => m.id === modelId) || AGENT_MODELS_CATALOG[0]
  );
}

function getPermMeta(permId) {
  return (
    AGENT_PERMS_CATALOG.find((p) => p.id === permId) || AGENT_PERMS_CATALOG[1]
  );
}

function getActiveAgentObj() {
  return (
    appState.agents.find((a) => a.id === appState.activeAgentId) ||
    appState.agents[0] ||
    null
  );
}

/* ---------- ربط الوكيل الحالي بسطر المحادثة (#chat-agent-name) ---------- */
function syncActiveAgentInChatStrip() {
  const agentEl = document.getElementById("chat-agent-name");
  if (!agentEl) return;
  const activeAgent = getActiveAgentObj();
  const desiredName = getAgentDisplayName(activeAgent);
  if (agentEl.textContent !== desiredName) {
    isSyncingChatAgentName = true;
    agentEl.textContent = desiredName;
    isSyncingChatAgentName = false;
  }
}

function runAgentInChat(agentId) {
  const agent = appState.agents.find((a) => a.id === agentId);
  if (!agent) return;

  if (agent.status === "paused") {
    agent.status = "active";
    saveAgentsList(appState.agents);
  }

  appState.activeAgentId = agent.id;
  saveActiveAgentId(agent.id);
  syncActiveAgentInChatStrip();
  syncAgentsScreenUI();
  navigateTo("home");
  if (typeof syncBottomNavUI === "function") syncBottomNavUI();

  const isEn = appState.lang === "en";
  showUiOnlyToast(
    isEn
      ? `Switched to "${getAgentDisplayName(agent)}" (demo)`
      : `تم تشغيل الوكيل «${getAgentDisplayName(agent)}» في المحادثة (تجريبي)`
  );
}

/* ---------- (1) رسم شاشة الوكلاء الرئيسية + البحث + الفلتر + القوالب ---------- */
function renderAgentsCards() {
  const listEl = document.getElementById("agents-list");
  const emptyEl = document.getElementById("agents-empty-state");
  if (!listEl) return;

  const isEn = appState.lang === "en";
  const norm =
    typeof normalizeSearchText === "function"
      ? normalizeSearchText
      : (s) => (s || "").toLowerCase().trim();
  const q = norm(agentsSearchQuery);

  const filtered = appState.agents.filter((agent) => {
    if (agentsFilterStatus === "active" && agent.status !== "active") return false;
    if (agentsFilterStatus === "paused" && agent.status !== "paused") return false;
    if (!q) return true;
    const modelMeta = getModelMeta(agent.modelId);
    const haystack = norm(
      `${getAgentDisplayName(agent)} ${getAgentDisplayDesc(agent)} ${modelMeta.nameAr} ${modelMeta.nameEn}`
    );
    return haystack.includes(q);
  });

  listEl.innerHTML = "";

  filtered.forEach((agent) => {
    const isCurrent = agent.id === appState.activeAgentId;
    const isPaused = agent.status === "paused";
    const modelMeta = getModelMeta(agent.modelId);
    const toolsCount = agent.tools.length;

    const card = document.createElement("article");
    card.className = `agent-card glass-surface${isCurrent ? " agent-card--current" : ""}${isPaused ? " agent-card--paused" : ""}`;

    const top = document.createElement("div");
    top.className = "agent-card__top";

    const infoBtn = document.createElement("button");
    infoBtn.type = "button";
    infoBtn.className = "agent-card__info";
    infoBtn.dataset.openAgentDetails = agent.id;

    const titleRow = document.createElement("div");
    titleRow.className = "agent-card__title-row";

    const nameEl = document.createElement("strong");
    nameEl.className = "agent-card__name";
    nameEl.textContent = getAgentDisplayName(agent);

    const statusPill = document.createElement("span");
    statusPill.className = isPaused ? "pill-tag pill-tag--amber" : "pill-tag pill-tag--green";
    statusPill.textContent = isPaused
      ? isEn ? "Paused" : "موقوف"
      : isEn ? "Active" : "نشط";

    titleRow.append(nameEl, statusPill);

    if (isCurrent) {
      const currentPill = document.createElement("span");
      currentPill.className = "pill-tag pill-tag--blue";
      currentPill.textContent = isEn ? "In Chat" : "في المحادثة";
      titleRow.appendChild(currentPill);
    }

    const descEl = document.createElement("p");
    descEl.className = "agent-card__desc";
    descEl.textContent = getAgentDisplayDesc(agent);

    infoBtn.append(titleRow, descEl);

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "icon-btn icon-btn--sm";
    menuBtn.dataset.openAgentMenu = agent.id;
    menuBtn.setAttribute("aria-label", isEn ? "Agent options" : "خيارات الوكيل");
    menuBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' +
      '<circle cx="12" cy="5" r="1"></circle>' +
      '<circle cx="12" cy="12" r="1"></circle>' +
      '<circle cx="12" cy="19" r="1"></circle>' +
      "</svg>";

    top.append(infoBtn, menuBtn);

    const metaRow = document.createElement("div");
    metaRow.className = "agent-card__meta";

    const modelPill = document.createElement("span");
    modelPill.className = "pill-tag";
    modelPill.textContent = isEn ? modelMeta.nameEn : modelMeta.nameAr;

    const toolsPill = document.createElement("span");
    toolsPill.className = "pill-tag pill-tag--cyan";
    toolsPill.textContent = isEn
      ? `${toolsCount} ${toolsCount === 1 ? "tool" : "tools"}`
      : `${toolsCount} أدوات`;

    metaRow.append(modelPill, toolsPill);

    const actions = document.createElement("div");
    actions.className = "agent-card__actions";

    const runBtn = document.createElement("button");
    runBtn.type = "button";
    runBtn.className = "primary-btn primary-btn--xs";
    runBtn.dataset.runAgent = agent.id;
    runBtn.textContent = isEn ? "Run / Open Chat" : "تشغيل / فتح محادثة";

    const detailsBtn = document.createElement("button");
    detailsBtn.type = "button";
    detailsBtn.className = "soft-btn";
    detailsBtn.dataset.openAgentDetails = agent.id;
    detailsBtn.textContent = isEn ? "Details" : "التفاصيل";

    actions.append(runBtn, detailsBtn);
    card.append(top, metaRow, actions);
    listEl.appendChild(card);
  });

  if (emptyEl) {
    emptyEl.hidden = filtered.length > 0;
    emptyEl.textContent = isEn
      ? "No agents match your current search or filter."
      : "لا يوجد وكلاء مطابقون للبحث أو الفلتر الحالي.";
  }
}

function renderAgentTemplates() {
  const container = document.getElementById("agents-templates-list");
  if (!container) return;

  const isEn = appState.lang === "en";
  container.innerHTML = "";

  AGENT_TEMPLATES_CATALOG.forEach((tpl) => {
    const modelMeta = getModelMeta(tpl.modelId);
    const card = document.createElement("div");
    card.className = "agent-template-card glass-surface";

    const info = document.createElement("div");
    info.className = "agent-template-card__info";

    const name = document.createElement("strong");
    name.className = "agent-template-card__name";
    name.textContent = isEn ? tpl.nameEn : tpl.nameAr;

    const desc = document.createElement("span");
    desc.className = "agent-template-card__desc";
    desc.textContent = isEn ? tpl.descEn : tpl.descAr;

    const meta = document.createElement("span");
    meta.className = "agent-template-card__meta";
    meta.textContent = isEn
      ? `${modelMeta.nameEn} • ${tpl.tools.length} tools`
      : `${modelMeta.nameAr} • ${tpl.tools.length} أدوات`;

    info.append(name, desc, meta);

    const useBtn = document.createElement("button");
    useBtn.type = "button";
    useBtn.className = "soft-btn";
    useBtn.dataset.useAgentTemplate = tpl.id;
    useBtn.textContent = isEn ? "Use" : "استخدام";

    card.append(info, useBtn);
    container.appendChild(card);
  });
}

function syncAgentsScreenUI() {
  const isEn = appState.lang === "en";

  const sidebarBadge = document.getElementById("sidebar-agents-badge");
  if (sidebarBadge) sidebarBadge.textContent = String(appState.agents.length);

  const topTitle = document.getElementById("agents-top-title");
  const createTopBtn = document.getElementById("btn-agents-create-top");
  const searchInput = document.getElementById("agents-search-input");
  const clearSearchBtn = document.getElementById("btn-clear-agents-search");
  const listLabel = document.getElementById("agents-list-label");
  const tplLabel = document.getElementById("agents-templates-label");
  const tplNote = document.getElementById("agents-templates-note");
  const demoNote = document.getElementById("agents-demo-note");

  if (topTitle) topTitle.textContent = isEn ? "Agents" : "الوكلاء";
  if (createTopBtn) {
    createTopBtn.textContent = isEn ? "+ New Agent" : "+ إنشاء وكيل";
  }
  if (searchInput) {
    searchInput.placeholder = isEn ? "Search agents..." : "بحث في الوكلاء...";
    searchInput.setAttribute("aria-label", isEn ? "Search agents" : "بحث في الوكلاء");
  }
  if (clearSearchBtn) clearSearchBtn.hidden = !agentsSearchQuery.length;

  const filterLabels = {
    all: isEn ? `All (${appState.agents.length})` : `الكل (${appState.agents.length})`,
    active: isEn
      ? `Active (${appState.agents.filter((a) => a.status === "active").length})`
      : `نشط (${appState.agents.filter((a) => a.status === "active").length})`,
    paused: isEn
      ? `Paused (${appState.agents.filter((a) => a.status === "paused").length})`
      : `موقوف (${appState.agents.filter((a) => a.status === "paused").length})`,
  };

  document.querySelectorAll("[data-agents-filter]").forEach((btn) => {
    const val = btn.dataset.agentsFilter;
    const isActive = val === agentsFilterStatus;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
    if (filterLabels[val]) btn.textContent = filterLabels[val];
  });

  if (listLabel) listLabel.textContent = isEn ? "Your Agents" : "الوكلاء المتاحون";
  if (tplLabel) tplLabel.textContent = isEn ? "Ready Templates" : "مكتبة قوالب جاهزة";
  if (tplNote) {
    tplNote.textContent = isEn
      ? "Demo note: Ready templates pre-fill the 5-step agent wizard so you can review and customize before saving."
      : "ملحوظة تجريبية: القوالب الجاهزة تملأ خطوات إنشاء الوكيل تلقائيًا لتسهيل التجربة ويمكنك تعديلها قبل الحفظ.";
  }
  if (demoNote) {
    demoNote.textContent = isEn
      ? "Note: This is a demo Agents UI. Settings are saved locally in this browser only — agents do not execute real phone tasks yet."
      : "ملحوظة: هذه واجهة تجريبية للوكلاء؛ تُحفظ الإعدادات محليًا في هذا المتصفح فقط ولا ينفّذ الوكلاء أي مهام حقيقية على الهاتف بعد.";
  }

  renderAgentsCards();
  renderAgentTemplates();
  syncActiveAgentInChatStrip();
}

/* ---------- (2) معالج إنشاء / تعديل الوكيل (5 خطوات) ---------- */
function openAgentWizard(options = {}) {
  const isEn = appState.lang === "en";
  agentWizardState.step = 1;
  agentWizardState.errorCode = null;

  if (options.editAgentId) {
    const target = appState.agents.find((a) => a.id === options.editAgentId);
    if (!target) return;
    agentWizardState.editingId = target.id;
    agentWizardState.draft = {
      name: getAgentDisplayName(target),
      desc: getAgentDisplayDesc(target),
      tone: target.tone,
      instructions: getAgentDisplayInstructions(target),
      modelId: target.modelId,
      tools: target.tools.slice(),
      permLevel: target.permLevel,
    };
  } else if (options.templateId) {
    const tpl = AGENT_TEMPLATES_CATALOG.find((t) => t.id === options.templateId);
    agentWizardState.editingId = null;
    agentWizardState.draft = tpl
      ? {
          name: isEn ? tpl.nameEn : tpl.nameAr,
          desc: isEn ? tpl.descEn : tpl.descAr,
          tone: tpl.tone,
          instructions: isEn ? tpl.instructionsEn : tpl.instructionsAr,
          modelId: tpl.modelId,
          tools: tpl.tools.slice(),
          permLevel: tpl.permLevel,
        }
      : {
          name: "",
          desc: "",
          tone: "practical",
          instructions: "",
          modelId: "pro-2.5",
          tools: ["files"],
          permLevel: "approve_first",
        };
  } else {
    agentWizardState.editingId = null;
    agentWizardState.draft = {
      name: "",
      desc: "",
      tone: "practical",
      instructions: "",
      modelId: "pro-2.5",
      tools: ["files"],
      permLevel: "approve_first",
    };
  }

  const nameInput = document.getElementById("wiz-name-input");
  const descInput = document.getElementById("wiz-desc-input");
  const instInput = document.getElementById("wiz-instructions-input");
  if (nameInput) nameInput.value = agentWizardState.draft.name;
  if (descInput) descInput.value = agentWizardState.draft.desc;
  if (instInput) instInput.value = agentWizardState.draft.instructions;

  renderAgentWizardUI();
  navigateTo("agent-wizard");
  if (typeof syncBottomNavUI === "function") syncBottomNavUI();
  if (nameInput) nameInput.focus();
}

function renderAgentWizardUI() {
  const isEn = appState.lang === "en";
  const step = agentWizardState.step;
  const draft = agentWizardState.draft;
  const isEditing = Boolean(agentWizardState.editingId);

  const stepNamesAr = ["الهوية", "الشخصية والتعليمات", "النموذج", "الأدوات", "الأذونات"];
  const stepNamesEn = ["Identity", "Personality & Instructions", "Model", "Tools", "Permissions"];

  const topTitle = document.getElementById("wizard-top-title");
  const stepCounter = document.getElementById("wizard-step-counter");
  const progressBar = document.getElementById("wizard-progress-bar");
  const progressFill = document.getElementById("wizard-progress-fill");

  if (topTitle) {
    topTitle.textContent = isEditing
      ? isEn ? "Edit Agent" : "تعديل الوكيل"
      : isEn ? "Create New Agent" : "إنشاء وكيل جديد";
  }
  if (stepCounter) {
    stepCounter.textContent = isEn
      ? `Step ${step} of 5 • ${stepNamesEn[step - 1]}`
      : `الخطوة ${step} من 5 • ${stepNamesAr[step - 1]}`;
  }

  const pct = step * 20;
  if (progressBar) progressBar.setAttribute("aria-valuenow", String(pct));
  if (progressFill) progressFill.style.width = `${pct}%`;

  document.querySelectorAll("[data-wiz-dot]").forEach((dot) => {
    const n = Number(dot.dataset.wizDot);
    dot.classList.toggle("is-current", n === step);
    dot.classList.toggle("is-done", n < step);
    dot.textContent = n < step ? "✓" : String(n);
  });

  document.querySelectorAll("[data-wizard-panel]").forEach((panel) => {
    panel.hidden = Number(panel.dataset.wizardPanel) !== step;
  });

  // عناوين وحقول الخطوتين 1 و2
  const textMap = {
    "wiz-step1-heading": ["1. هوية الوكيل", "1. Agent Identity"],
    "wiz-name-label": ["اسم الوكيل *", "Agent Name *"],
    "wiz-desc-label": ["وصف مختصر", "Short Description"],
    "wiz-step2-heading": ["2. الشخصية والتعليمات", "2. Personality & Instructions"],
    "wiz-tone-label": ["أسلوب التحدث", "Communication Tone"],
    "wiz-instructions-label": ["التعليمات والتوجيهات", "System Instructions"],
    "wiz-step3-heading": ["3. اختيار النموذج", "3. Choose Model"],
    "wiz-step4-heading": ["4. الأدوات المسموحة", "4. Allowed Tools"],
    "wiz-step5-heading": ["5. مستوى الأذونات", "5. Permission Level"],
    "wiz-demo-note": [
      "ملحوظة: إعدادات الوكيل تُحفظ محليًا في المتصفح للعرض التجريبي فقط، ولا يتم تشغيل مهام حقيقية على الجهاز بعد.",
      "Note: Agent settings are saved locally in this browser for demo preview only — no real device tasks run yet.",
    ],
  };

  Object.entries(textMap).forEach(([id, [ar, en]]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  });

  const nameInput = document.getElementById("wiz-name-input");
  const descInput = document.getElementById("wiz-desc-input");
  const instInput = document.getElementById("wiz-instructions-input");
  if (nameInput) nameInput.placeholder = isEn ? "e.g. Sales Assistant" : "مثال: مساعد المبيعات";
  if (descInput) {
    descInput.placeholder = isEn
      ? "Briefly describe what this agent helps you with..."
      : "اشرح باختصار دور هذا الوكيل وما يساعدك فيه...";
  }
  if (instInput) {
    instInput.placeholder = isEn
      ? "Write rules and behavior guidelines for this agent..."
      : "اكتب القواعد التي يلتزم بها الوكيل عند الرد وتنفيذ الخطوات...";
  }

  // أزرار الأسلوب (الخطوة 2)
  document.querySelectorAll("[data-wiz-tone]").forEach((btn) => {
    const val = btn.dataset.wizTone;
    const isSel = val === draft.tone;
    btn.classList.toggle("is-selected", isSel);
    btn.setAttribute("aria-checked", String(isSel));
    const lbl = btn.querySelector(".segmented-control__label");
    if (lbl && AGENT_TONES_META[val]) {
      lbl.textContent = isEn ? AGENT_TONES_META[val].en : AGENT_TONES_META[val].ar;
    }
  });

  // خيارات النماذج (الخطوة 3)
  const modelsGroup = document.getElementById("wiz-models-group");
  if (modelsGroup) {
    modelsGroup.innerHTML = "";
    AGENT_MODELS_CATALOG.forEach((m) => {
      const isSel = m.id === draft.modelId;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `policy-option${isSel ? " is-selected" : ""}`;
      btn.dataset.wizModel = m.id;
      btn.setAttribute("aria-checked", String(isSel));
      btn.innerHTML =
        '<span class="policy-option__radio" aria-hidden="true"></span>' +
        '<span class="policy-option__body">' +
          '<span class="policy-option__top">' +
            `<strong class="policy-option__title">${isEn ? m.nameEn : m.nameAr}</strong>` +
            `<span class="pill-tag ${m.id.startsWith("local") ? "pill-tag--green" : "pill-tag--blue"}">${isEn ? m.tagEn : m.tagAr}</span>` +
          "</span>" +
          `<span class="policy-option__desc">${isEn ? m.descEn : m.descAr}</span>` +
        "</span>";
      modelsGroup.appendChild(btn);
    });
  }

  // خيارات الأدوات (الخطوة 4)
  const toolsListEl = document.getElementById("wiz-tools-list");
  const toolsCountEl = document.getElementById("wiz-tools-count");
  if (toolsCountEl) {
    const cnt = draft.tools.length;
    toolsCountEl.textContent = isEn
      ? `${cnt} ${cnt === 1 ? "tool" : "tools"}`
      : `${cnt} أدوات`;
  }
  if (toolsListEl) {
    toolsListEl.innerHTML = "";
    AGENT_TOOLS_CATALOG.forEach((t) => {
      const isSel = draft.tools.includes(t.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `wizard-tool-card${isSel ? " is-selected" : ""}`;
      btn.dataset.wizTool = t.id;
      btn.setAttribute("aria-pressed", String(isSel));
      btn.innerHTML =
        `<span class="wizard-tool-card__check" aria-hidden="true">${isSel ? "✓" : ""}</span>` +
        '<span class="wizard-tool-card__body">' +
          `<span class="wizard-tool-card__title">${isEn ? t.nameEn : t.nameAr}</span>` +
          `<span class="wizard-tool-card__desc">${isEn ? t.descEn : t.descAr}</span>` +
        "</span>";
      toolsListEl.appendChild(btn);
    });
  }

  // خيارات الأذونات الأربعة (الخطوة 5)
  const permsGroup = document.getElementById("wiz-perms-group");
  const permWarnEl = document.getElementById("wiz-perm-warning");
  if (permsGroup) {
    permsGroup.innerHTML = "";
    AGENT_PERMS_CATALOG.forEach((p) => {
      const isSel = p.id === draft.permLevel;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `policy-option${isSel ? " is-selected" : ""}`;
      btn.dataset.wizPerm = p.id;
      btn.setAttribute("aria-checked", String(isSel));
      btn.innerHTML =
        '<span class="policy-option__radio" aria-hidden="true"></span>' +
        '<span class="policy-option__body">' +
          '<span class="policy-option__top">' +
            `<strong class="policy-option__title">${isEn ? p.titleEn : p.titleAr}</strong>` +
            `<span class="pill-tag ${p.tagCls}">${isEn ? p.tagEn : p.tagAr}</span>` +
          "</span>" +
          `<span class="policy-option__desc">${isEn ? p.descEn : p.descAr}</span>` +
        "</span>";
      permsGroup.appendChild(btn);
    });
  }
  if (permWarnEl) {
    const isAdv = draft.permLevel === "advanced_warn";
    permWarnEl.hidden = !isAdv;
    permWarnEl.textContent = isEn
      ? "Warning: Advanced permission level allows wider autonomous actions. Use with caution when real execution is enabled later."
      : "تحذير: مستوى الأذونات المتقدم يمنح الوكيل حرية أوسع في التنفيذ. يُنصح باستخدامه بحذر عند تفعيل التنفيذ الفعلي مستقبلًا.";
  }

  // رسالة الخطأ
  const feedbackEl = document.getElementById("wiz-feedback");
  if (feedbackEl) {
    if (agentWizardState.errorCode === "missing-name") {
      feedbackEl.hidden = false;
      feedbackEl.className = "provider-test-result provider-test-result--error";
      feedbackEl.textContent = isEn
        ? "Please enter an agent name before continuing."
        : "يرجى إدخال اسم الوكيل قبل المتابعة.";
    } else {
      feedbackEl.hidden = true;
      feedbackEl.textContent = "";
    }
  }

  // أزرار التنقل والحفظ
  const prevBtn = document.getElementById("btn-wiz-prev");
  const nextBtn = document.getElementById("btn-wiz-next");
  const saveBtn = document.getElementById("btn-wiz-save");
  const saveRunBtn = document.getElementById("btn-wiz-save-run");

  if (prevBtn) {
    prevBtn.hidden = step <= 1;
    prevBtn.textContent = isEn ? "Previous" : "السابق";
  }
  if (nextBtn) {
    nextBtn.hidden = step >= 5;
    nextBtn.textContent = isEn ? "Next" : "التالي";
  }
  if (saveBtn) {
    saveBtn.hidden = step < 5;
    saveBtn.textContent = isEn ? "Save" : "حفظ";
  }
  if (saveRunBtn) {
    saveRunBtn.hidden = step < 5;
    saveRunBtn.textContent = isEn ? "Save & Run" : "حفظ وتشغيل";
  }
}

function commitAgentWizard(runAfterSave) {
  const nameVal = (agentWizardState.draft.name || "").trim();
  if (!nameVal) {
    agentWizardState.step = 1;
    agentWizardState.errorCode = "missing-name";
    renderAgentWizardUI();
    return;
  }

  const isEn = appState.lang === "en";
  let savedId = null;

  if (agentWizardState.editingId) {
    const idx = appState.agents.findIndex((a) => a.id === agentWizardState.editingId);
    if (idx !== -1) {
      const existing = appState.agents[idx];
      appState.agents[idx] = {
        ...existing,
        name: nameVal,
        nameEn: "",
        desc: (agentWizardState.draft.desc || "").trim(),
        descEn: "",
        tone: agentWizardState.draft.tone,
        instructions: (agentWizardState.draft.instructions || "").trim(),
        instructionsEn: "",
        modelId: agentWizardState.draft.modelId,
        tools: agentWizardState.draft.tools.slice(),
        permLevel: agentWizardState.draft.permLevel,
      };
      savedId = existing.id;
    }
  } else {
    const newAgent = {
      id: `agent_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      builtInKey: null,
      name: nameVal,
      nameEn: "",
      desc: (agentWizardState.draft.desc || "").trim(),
      descEn: "",
      tone: agentWizardState.draft.tone,
      instructions: (agentWizardState.draft.instructions || "").trim(),
      instructionsEn: "",
      modelId: agentWizardState.draft.modelId,
      tools: agentWizardState.draft.tools.slice(),
      permLevel: agentWizardState.draft.permLevel,
      status: "active",
      demoMetrics: { tasks: 0, speed: "—", approval: "100%" },
    };
    appState.agents.unshift(newAgent);
    savedId = newAgent.id;
  }

  saveAgentsList(appState.agents);
  syncAgentsScreenUI();

  if (runAfterSave && savedId) {
    runAgentInChat(savedId);
  } else {
    navigateTo("agents");
    if (typeof syncBottomNavUI === "function") syncBottomNavUI();
    showUiOnlyToast(
      agentWizardState.editingId
        ? isEn ? "Agent updated (demo)" : "تم تحديث الوكيل وحفظه"
        : isEn ? "Agent created and saved (demo)" : "تم إنشاء الوكيل وحفظه"
    );
  }
}

/* ---------- (3) شاشة تفاصيل الوكيل ---------- */
function renderAgentDetailsScreen() {
  const agent = appState.agents.find((a) => a.id === activeAgentDetailsId);
  if (!agent) return;

  const isEn = appState.lang === "en";
  const isPaused = agent.status === "paused";
  const isCurrent = agent.id === appState.activeAgentId;
  const modelMeta = getModelMeta(agent.modelId);
  const permMeta = getPermMeta(agent.permLevel);
  const toneMeta = AGENT_TONES_META[agent.tone] || AGENT_TONES_META.practical;

  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };

  setTxt("agent-details-top-title", isEn ? "Agent Details" : "تفاصيل الوكيل");
  setTxt("btn-agent-details-edit", isEn ? "Edit" : "تعديل");
  setTxt("ad-name", getAgentDisplayName(agent));
  setTxt("ad-desc", getAgentDisplayDesc(agent));
  setTxt("ad-model-pill", isEn ? modelMeta.nameEn : modelMeta.nameAr);
  setTxt("ad-tone-pill", isEn ? toneMeta.en : toneMeta.ar);

  const statusBadge = document.getElementById("ad-status-badge");
  if (statusBadge) {
    statusBadge.className = isPaused ? "pill-tag pill-tag--amber" : "pill-tag pill-tag--green";
    statusBadge.textContent = isPaused
      ? isEn ? "Paused" : "موقوف"
      : isEn ? "Active" : "نشط";
  }

  const activeChatBadge = document.getElementById("ad-active-chat-badge");
  if (activeChatBadge) {
    activeChatBadge.hidden = !isCurrent;
    activeChatBadge.textContent = isEn
      ? "Current Chat Agent"
      : "الوكيل الحالي في المحادثة";
  }

  setTxt("btn-ad-run", isEn ? "Run / Open Chat" : "تشغيل / فتح محادثة");
  const toggleBtn = document.getElementById("btn-ad-toggle-status");
  if (toggleBtn) {
    toggleBtn.className = isPaused ? "soft-btn" : "soft-btn soft-btn--danger";
    toggleBtn.textContent = isPaused
      ? isEn ? "Enable" : "تفعيل"
      : isEn ? "Disable" : "تعطيل";
  }

  setTxt("ad-instructions-label", isEn ? "Instructions" : "التعليمات");
  setTxt("ad-instructions-text", getAgentDisplayInstructions(agent));

  setTxt(
    "ad-tools-label",
    isEn
      ? `Allowed Tools (${agent.tools.length})`
      : `الأدوات المسموحة (${agent.tools.length})`
  );

  const toolsContainer = document.getElementById("ad-tools-list");
  if (toolsContainer) {
    toolsContainer.innerHTML = "";
    if (agent.tools.length === 0) {
      const noneEl = document.createElement("span");
      noneEl.className = "agent-template-card__meta";
      noneEl.textContent = isEn ? "No tools enabled." : "لا توجد أدوات مفعّلة لهذا الوكيل.";
      toolsContainer.appendChild(noneEl);
    } else {
      agent.tools.forEach((tid) => {
        const meta = AGENT_TOOLS_CATALOG.find((t) => t.id === tid);
        if (!meta) return;
        const chip = document.createElement("span");
        chip.className = "pill-tag pill-tag--cyan";
        chip.textContent = isEn ? meta.nameEn : meta.nameAr;
        toolsContainer.appendChild(chip);
      });
    }
  }

  setTxt("ad-perm-label", isEn ? "Permissions" : "الأذونات");
  const permBadge = document.getElementById("ad-perm-badge");
  if (permBadge) {
    permBadge.className = `pill-tag ${permMeta.tagCls}`;
    permBadge.textContent = isEn ? permMeta.titleEn : permMeta.titleAr;
  }
  setTxt("ad-perm-desc", isEn ? permMeta.descEn : permMeta.descAr);

  const permWarn = document.getElementById("ad-perm-warning");
  if (permWarn) {
    permWarn.hidden = !permMeta.hasWarn;
    permWarn.textContent = isEn
      ? "Warning: Extended permissions enabled for this agent."
      : "تحذير: هذا الوكيل مضبوط على مستوى أذونات متقدم وموسّع.";
  }

  setTxt("ad-perf-label", isEn ? "Demo Performance" : "الأداء التجريبي");
  setTxt("ad-metric-tasks-label", isEn ? "Demo Tasks" : "مهام تجريبية");
  setTxt("ad-metric-speed-label", isEn ? "Avg Reply" : "متوسط الاستجابة");
  setTxt("ad-metric-approval-label", isEn ? "Approval Rate" : "الالتزام بالتأكيد");
  setTxt("ad-metric-tasks-val", String(agent.demoMetrics?.tasks ?? 0));
  setTxt("ad-metric-speed-val", String(agent.demoMetrics?.speed ?? "—"));
  setTxt("ad-metric-approval-val", String(agent.demoMetrics?.approval ?? "100%"));
  setTxt(
    "ad-demo-note",
    isEn
      ? "Note: Performance stats and agent details above are demo previews only — no real phone tasks run yet."
      : "ملحوظة: أرقام الأداء وتفاصيل الوكيل أعلاه تجريبية للعرض فقط؛ لا ينفّذ الوكيل مهام حقيقية على الهاتف بعد."
  );
}

function openAgentDetails(agentId) {
  if (!appState.agents.some((a) => a.id === agentId)) return;
  activeAgentDetailsId = agentId;
  renderAgentDetailsScreen();
  navigateTo("agent-details");
  if (typeof syncBottomNavUI === "function") syncBottomNavUI();
}

/* ---------- قائمة خيارات البطاقة (⋮) ---------- */
function syncAgentMenuModalUI() {
  const agent = appState.agents.find((a) => a.id === activeAgentMenuId);
  if (!agent) return;
  const isEn = appState.lang === "en";
  const isPaused = agent.status === "paused";

  const map = {
    "agent-menu-modal-title": ["خيارات الوكيل", "Agent Options"],
    "am-label-details": ["عرض التفاصيل", "View Details"],
    "am-sub-details": ["الاطلاع على التعليمات والأدوات والأداء التجريبي", "Inspect instructions, tools & demo stats"],
    "am-label-edit": ["تعديل", "Edit"],
    "am-sub-edit": ["تعديل إعدادات الوكيل عبر الخطوات الخمس", "Edit agent settings across the 5 steps"],
    "am-label-duplicate": ["نسخ", "Duplicate"],
    "am-sub-duplicate": ["إنشاء نسخة مطابقة يمكن تخصيصها", "Create a copy you can customize"],
    "am-label-toggle": [
      isPaused ? "تفعيل" : "تعطيل",
      isPaused ? "Enable" : "Disable",
    ],
    "am-sub-toggle": ["تغيير حالة الوكيل بين نشط وموقوف", "Switch agent between active and paused"],
    "am-label-delete": ["حذف", "Delete"],
    "am-sub-delete": ["إزالة هذا الوكيل من القائمة نهائيًا", "Permanently remove this agent"],
    "btn-close-agent-menu": ["إغلاق", "Close"],
  };

  Object.entries(map).forEach(([id, [ar, en]]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  });

  const subEl = document.getElementById("agent-menu-modal-subtitle");
  if (subEl) subEl.textContent = getAgentDisplayName(agent);
}

function toggleAgentStatus(agentId) {
  const agent = appState.agents.find((a) => a.id === agentId);
  if (!agent) return;
  const isEn = appState.lang === "en";
  agent.status = agent.status === "paused" ? "active" : "paused";
  saveAgentsList(appState.agents);
  syncAgentsScreenUI();
  if (activeAgentDetailsId === agentId) renderAgentDetailsScreen();
  showUiOnlyToast(
    agent.status === "paused"
      ? isEn ? "Agent paused" : "تم تعطيل الوكيل"
      : isEn ? "Agent enabled" : "تم تفعيل الوكيل"
  );
}

function duplicateAgent(agentId) {
  const source = appState.agents.find((a) => a.id === agentId);
  if (!source) return;
  const isEn = appState.lang === "en";
  const baseName = getAgentDisplayName(source);
  const copyObj = {
    ...source,
    id: `agent_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    builtInKey: null,
    name: isEn ? `${baseName} (Copy)` : `${baseName} (نسخة)`,
    nameEn: "",
    desc: getAgentDisplayDesc(source),
    descEn: "",
    instructions: getAgentDisplayInstructions(source),
    instructionsEn: "",
    tools: source.tools.slice(),
    demoMetrics: { tasks: 0, speed: "—", approval: "100%" },
  };
  appState.agents.unshift(copyObj);
  saveAgentsList(appState.agents);
  syncAgentsScreenUI();
  showUiOnlyToast(isEn ? "Agent duplicated" : "تم نسخ الوكيل بنجاح");
}

function deleteAgent(agentId) {
  const isEn = appState.lang === "en";
  if (appState.agents.length <= 1) {
    showUiOnlyToast(
      isEn ? "At least one agent must remain" : "يجب بقاء وكيل واحد على الأقل"
    );
    return;
  }

  appState.agents = appState.agents.filter((a) => a.id !== agentId);
  if (appState.activeAgentId === agentId) {
    const nextActive =
      appState.agents.find((a) => a.status === "active") || appState.agents[0];
    appState.activeAgentId = nextActive ? nextActive.id : null;
    saveActiveAgentId(appState.activeAgentId);
  }
  saveAgentsList(appState.agents);
  syncAgentsScreenUI();
  showUiOnlyToast(isEn ? "Agent deleted" : "تم حذف الوكيل");
}

/* ---------- ربط الأحداث والمدخلات ---------- */
const agentsSearchInputEl = document.getElementById("agents-search-input");
const clearAgentsSearchEl = document.getElementById("btn-clear-agents-search");

if (agentsSearchInputEl) {
  agentsSearchInputEl.addEventListener("input", () => {
    agentsSearchQuery = agentsSearchInputEl.value;
    if (clearAgentsSearchEl) clearAgentsSearchEl.hidden = !agentsSearchQuery.length;
    renderAgentsCards();
  });
}

if (clearAgentsSearchEl) {
  clearAgentsSearchEl.addEventListener("click", () => {
    agentsSearchQuery = "";
    if (agentsSearchInputEl) {
      agentsSearchInputEl.value = "";
      agentsSearchInputEl.focus();
    }
    clearAgentsSearchEl.hidden = true;
    renderAgentsCards();
  });
}

const wizNameInputEl = document.getElementById("wiz-name-input");
const wizDescInputEl = document.getElementById("wiz-desc-input");
const wizInstInputEl = document.getElementById("wiz-instructions-input");

if (wizNameInputEl) {
  wizNameInputEl.addEventListener("input", () => {
    agentWizardState.draft.name = wizNameInputEl.value;
    if (agentWizardState.errorCode === "missing-name" && wizNameInputEl.value.trim()) {
      agentWizardState.errorCode = null;
      const fb = document.getElementById("wiz-feedback");
      if (fb) fb.hidden = true;
    }
  });
}

if (wizDescInputEl) {
  wizDescInputEl.addEventListener("input", () => {
    agentWizardState.draft.desc = wizDescInputEl.value;
  });
}

if (wizInstInputEl) {
  wizInstInputEl.addEventListener("input", () => {
    agentWizardState.draft.instructions = wizInstInputEl.value;
  });
}

document.addEventListener("click", (e) => {
  // فلاتر شاشة الوكلاء
  const filterBtn = e.target.closest("[data-agents-filter]");
  if (filterBtn) {
    agentsFilterStatus = filterBtn.dataset.agentsFilter;
    syncAgentsScreenUI();
    return;
  }

  // فتح معالج إنشاء وكيل جديد
  if (e.target.closest('[data-action="open-agent-wizard"]')) {
    openAgentWizard();
    return;
  }

  // استخدام قالب جاهز
  const tplBtn = e.target.closest("[data-use-agent-template]");
  if (tplBtn) {
    openAgentWizard({ templateId: tplBtn.dataset.useAgentTemplate });
    return;
  }

  // تشغيل وكيل وفتح المحادثة
  const runBtn = e.target.closest("[data-run-agent]");
  if (runBtn) {
    runAgentInChat(runBtn.dataset.runAgent);
    return;
  }

  // فتح تفاصيل الوكيل
  const detailsBtn = e.target.closest("[data-open-agent-details]");
  if (detailsBtn) {
    openAgentDetails(detailsBtn.dataset.openAgentDetails);
    return;
  }

  // فتح قائمة خيارات البطاقة (⋮)
  const menuBtn = e.target.closest("[data-open-agent-menu]");
  if (menuBtn) {
    activeAgentMenuId = menuBtn.dataset.openAgentMenu;
    syncAgentMenuModalUI();
    openOverlay("modal-agent-card-menu");
    return;
  }

  // تنفيذ خيار من قائمة ⋮
  const menuActBtn = e.target.closest("[data-agent-menu-action]");
  if (menuActBtn && activeAgentMenuId) {
    const act = menuActBtn.dataset.agentMenuAction;
    const targetId = activeAgentMenuId;
    closeOverlay("modal-agent-card-menu");
    activeAgentMenuId = null;

    if (act === "details") openAgentDetails(targetId);
    else if (act === "edit") openAgentWizard({ editAgentId: targetId });
    else if (act === "duplicate") duplicateAgent(targetId);
    else if (act === "toggle") toggleAgentStatus(targetId);
    else if (act === "delete") deleteAgent(targetId);
    return;
  }

  // أزرار شاشة تفاصيل الوكيل
  if (e.target.closest('[data-action="agent-details-run"]') && activeAgentDetailsId) {
    runAgentInChat(activeAgentDetailsId);
    return;
  }
  if (e.target.closest('[data-action="agent-details-edit"]') && activeAgentDetailsId) {
    openAgentWizard({ editAgentId: activeAgentDetailsId });
    return;
  }
  if (e.target.closest('[data-action="agent-details-toggle"]') && activeAgentDetailsId) {
    toggleAgentStatus(activeAgentDetailsId);
    return;
  }

  // أزرار معالج إنشاء الوكيل (5 خطوات)
  if (e.target.closest('[data-action="close-agent-wizard"]')) {
    navigateTo("agents");
    if (typeof syncBottomNavUI === "function") syncBottomNavUI();
    return;
  }
  if (e.target.closest('[data-action="wizard-prev"]')) {
    if (agentWizardState.step > 1) {
      agentWizardState.step -= 1;
      agentWizardState.errorCode = null;
      renderAgentWizardUI();
    }
    return;
  }
  if (e.target.closest('[data-action="wizard-next"]')) {
    if (agentWizardState.step === 1 && !(agentWizardState.draft.name || "").trim()) {
      agentWizardState.errorCode = "missing-name";
      renderAgentWizardUI();
      if (wizNameInputEl) wizNameInputEl.focus();
      return;
    }
    if (agentWizardState.step < 5) {
      agentWizardState.step += 1;
      agentWizardState.errorCode = null;
      renderAgentWizardUI();
    }
    return;
  }
  if (e.target.closest('[data-action="wizard-save"]')) {
    commitAgentWizard(false);
    return;
  }
  if (e.target.closest('[data-action="wizard-save-run"]')) {
    commitAgentWizard(true);
    return;
  }

  const toneBtn = e.target.closest("[data-wiz-tone]");
  if (toneBtn) {
    agentWizardState.draft.tone = toneBtn.dataset.wizTone;
    renderAgentWizardUI();
    return;
  }

  const wizModelBtn = e.target.closest("[data-wiz-model]");
  if (wizModelBtn) {
    agentWizardState.draft.modelId = wizModelBtn.dataset.wizModel;
    renderAgentWizardUI();
    return;
  }

  const wizToolBtn = e.target.closest("[data-wiz-tool]");
  if (wizToolBtn) {
    const tid = wizToolBtn.dataset.wizTool;
    const exists = agentWizardState.draft.tools.includes(tid);
    agentWizardState.draft.tools = exists
      ? agentWizardState.draft.tools.filter((id) => id !== tid)
      : [...agentWizardState.draft.tools, tid];
    renderAgentWizardUI();
    return;
  }

  const wizPermBtn = e.target.closest("[data-wiz-perm]");
  if (wizPermBtn) {
    agentWizardState.draft.permLevel = wizPermBtn.dataset.wizPerm;
    renderAgentWizardUI();
    return;
  }

  // مزامنة الترجمة عند تبديل اللغة
  if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
    syncAgentsScreenUI();
    renderAgentWizardUI();
    if (activeAgentDetailsId) renderAgentDetailsScreen();
    if (activeAgentMenuId) syncAgentMenuModalUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-agent-card-menu");
  }
});

// الحفاظ على اسم الوكيل النشط في سطر المحادثة حتى عند تحديث النموذج أو اللغة
const chatAgentNameEl = document.getElementById("chat-agent-name");
if (chatAgentNameEl) {
  const agentNameGuardObserver = new MutationObserver(() => {
    if (isSyncingChatAgentName) return;
    syncActiveAgentInChatStrip();
  });
  agentNameGuardObserver.observe(chatAgentNameEl, {
    childList: true,
    characterData: true,
    subtree: true,
  });
}

syncAgentsScreenUI();

/* =========================================================
   الخطوة 5: مركز المهام (4 تبويبات) + الجدولة + تفاصيل المهمة + بطاقات المحادثة
   ========================================================= */
const TASKS_HUB_STORAGE_KEY = "mooni_tasks_hub_v5";

function getFormattedNowClock(isEn) {
  try {
    return new Date().toLocaleTimeString(isEn ? "en-US" : "ar-EG", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch (_) {
    return "10:30";
  }
}

function getDefaultHubTasks() {
  return [
    {
      id: "ht_apr_1",
      category: "approval",
      outcome: null,
      paused: false,
      progress: 0,
      titleAr: "تحديث ملف إعدادات المهام",
      titleEn: "Update task configuration file",
      actionDescAr: "تعديل قيمة سياسة التأكيد وتفعيل الملخص التلقائي داخل tasks-config.json.",
      actionDescEn: "Modify confirmation policy and enable auto-summary inside tasks-config.json.",
      agentNameAr: "المساعد الرئيسي",
      agentNameEn: "Main Assistant",
      modelAr: "نموذج برو 2.5",
      modelEn: "Pro 2.5",
      deviceAr: "هذا الهاتف",
      deviceEn: "This phone",
      startedAt: "10:18",
      endedAt: "",
      demoCostAr: "$0.004 (تجريبي)",
      demoCostEn: "$0.004 (demo)",
      steps: [
        { ar: "قراءة النسخة الحالية من tasks-config.json", en: "Read current tasks-config.json", done: true },
        { ar: "مراجعة الفروقات المقترحة مع المستخدم", en: "Review proposed diff with user", done: false },
        { ar: "كتابة التحديث وحفظ نسخة احتياطية", en: "Write update & save backup", done: false },
        { ar: "التحقق من سلامة صيغة JSON", en: "Validate JSON syntax", done: false },
      ],
      outputs: [
        { name: "tasks-config.json", sizeAr: "614 بايت", sizeEn: "614 B" },
        { name: "config-diff.txt", sizeAr: "1.1 كيلوبايت", sizeEn: "1.1 KB" },
      ],
      errors: [],
      linkedPromptAr: "عايز أحدث ملف إعدادات المهام tasks-config.json مع مراجعة الفروقات قبل الحفظ.",
      linkedPromptEn: "Update tasks-config.json and review the diff before saving.",
      linkedReplyAr: "جهّزت التعديل المقترح لملف tasks-config.json وأوقفت التنفيذ لحين موافقتك على التغيير.\n\n(ملحوظة: مهمة ورد تجريبيان للعرض فقط.)",
      linkedReplyEn: "Prepared the proposed edit for tasks-config.json and paused until you approve.\n\n(Note: Demo task & reply for preview only.)",
    },
    {
      id: "ht_apr_2",
      category: "approval",
      outcome: null,
      paused: false,
      progress: 0,
      titleAr: "تجهيز مسودة رد على 3 إشعارات",
      titleEn: "Draft replies for 3 notifications",
      actionDescAr: "قراءة ملخص التنبيهات الواردة وتجهيز مسودات ردود مختصرة دون إرسال تلقائي.",
      actionDescEn: "Read incoming alerts summary and prepare short reply drafts without auto-sending.",
      agentNameAr: "باحث سريع",
      agentNameEn: "Quick Researcher",
      modelAr: "نموذج فلاش 2.5",
      modelEn: "Flash 2.5",
      deviceAr: "هذا الهاتف",
      deviceEn: "This phone",
      startedAt: "10:24",
      endedAt: "",
      demoCostAr: "$0.002 (تجريبي)",
      demoCostEn: "$0.002 (demo)",
      steps: [
        { ar: "فحص قائمة التنبيهات غير المقروءة", en: "Inspect unread notifications", done: true },
        { ar: "طلب موافقة الوصول لتلخيص الرسائل", en: "Request approval to summarize messages", done: false },
        { ar: "توليد 3 مسودات ردود قصيرة", en: "Generate 3 short reply drafts", done: false },
      ],
      outputs: [
        { name: "reply-drafts.md", sizeAr: "1.8 كيلوبايت", sizeEn: "1.8 KB" },
      ],
      errors: [],
      linkedPromptAr: "لخّص آخر 3 إشعارات وجهّز مسودات ردود مختصرة.",
      linkedPromptEn: "Summarize my last 3 notifications and draft short replies.",
      linkedReplyAr: "تم رصد 3 إشعارات جاهزة للتلخيص وبانتظار موافقتك للمتابعة.\n\n(ملحوظة: مهمة تجريبية للعرض فقط.)",
      linkedReplyEn: "Found 3 alerts ready to summarize and awaiting your approval.\n\n(Note: Demo task for preview only.)",
    },
    {
      id: "ht_run_1",
      category: "running",
      outcome: null,
      paused: false,
      progress: 50,
      titleAr: "فحص وتنظيم ملفات مساحة العمل",
      titleEn: "Scan & organize workspace files",
      actionDescAr: "تحليل بنية الملفات الحالية وإنشاء تقرير ملخص بالتعديلات.",
      actionDescEn: "Analyze current workspace structure and build a summary report.",
      agentNameAr: "المساعد الرئيسي",
      agentNameEn: "Main Assistant",
      modelAr: "نموذج برو 2.5",
      modelEn: "Pro 2.5",
      deviceAr: "هذا الهاتف",
      deviceEn: "This phone",
      startedAt: "10:20",
      endedAt: "",
      demoCostAr: "$0.005 (تجريبي)",
      demoCostEn: "$0.005 (demo)",
      steps: [
        { ar: "قراءة قائمة الملفات في ~/workspace", en: "List files in ~/workspace", done: true },
        { ar: "فحص التكرارات والحجم", en: "Check duplicates and sizes", done: true },
        { ar: "إنشاء تقرير summary-report.md", en: "Generate summary-report.md", done: false },
        { ar: "التحقق النهائي وحفظ النتائج", en: "Final verification & save", done: false },
      ],
      outputs: [
        { name: "summary-report.md", sizeAr: "2.8 كيلوبايت", sizeEn: "2.8 KB" },
        { name: "daily-plan.md", sizeAr: "4.2 كيلوبايت", sizeEn: "4.2 KB" },
      ],
      errors: [],
      linkedPromptAr: "افحص ملفات مساحة العمل وأنشئ تقرير ملخص مرتب.",
      linkedPromptEn: "Inspect workspace files and generate an organized summary report.",
      linkedReplyAr: "جارٍ فحص الملفات وتجهيز التقرير التجريبي خطوة بخطوة.\n\n(ملحوظة: تقدم تجريبي للعرض فقط.)",
      linkedReplyEn: "Scanning files and preparing the demo report step by step.\n\n(Note: Demo progress for preview only.)",
    },
    {
      id: "ht_sch_1",
      category: "scheduled",
      outcome: null,
      paused: false,
      progress: 0,
      titleAr: "ملخص أولويات الصباح اليومي",
      titleEn: "Daily morning priorities digest",
      actionDescAr: "تجميع أهم المهام والمواعيد في قائمة مختصرة كل صباح.",
      actionDescEn: "Compile top tasks and events into a short list every morning.",
      agentNameAr: "منظّم المهام",
      agentNameEn: "Task Organizer",
      modelAr: "نموذج محلي 1.7B",
      modelEn: "Local 1.7B",
      deviceAr: "هذا الهاتف",
      deviceEn: "This phone",
      scheduleTime: "08:30",
      scheduleRepeat: "daily",
      startedAt: "08:30",
      endedAt: "",
      demoCostAr: "مجاني • محلي (تجريبي)",
      demoCostEn: "Free • Local (demo)",
      steps: [
        { ar: "قراءة المهام المفتوحة", en: "Read open tasks", done: false },
        { ar: "ترتيب الأولويات في ملخص واحد", en: "Sort priorities into one brief", done: false },
      ],
      outputs: [{ name: "morning-brief.md", sizeAr: "1.4 كيلوبايت", sizeEn: "1.4 KB" }],
      errors: [],
      linkedPromptAr: "جهّز لي ملخص أولويات الصباح يوميًا الساعة 08:30.",
      linkedPromptEn: "Prepare my daily morning priority brief at 08:30.",
      linkedReplyAr: "تم حفظ الجدولة التجريبية بنجاح.\n\n(ملحوظة: جدولة تجريبية لا تنفذ تلقائيًا بعد.)",
      linkedReplyEn: "Demo schedule saved successfully.\n\n(Note: Demo schedule only — no automatic execution yet.)",
    },
    {
      id: "ht_sch_2",
      category: "scheduled",
      outcome: null,
      paused: false,
      progress: 0,
      titleAr: "مراجعة أسبوعية لحالة الأذونات",
      titleEn: "Weekly permissions health check",
      actionDescAr: "التأكد من تفعيل سياسة التأكيد ومراجعة الأذونات الممنوحة.",
      actionDescEn: "Verify confirmation policies and review granted permissions.",
      agentNameAr: "المساعد الرئيسي",
      agentNameEn: "Main Assistant",
      modelAr: "نموذج فلاش 2.5",
      modelEn: "Flash 2.5",
      deviceAr: "هذا الهاتف",
      deviceEn: "This phone",
      scheduleTime: "18:00",
      scheduleRepeat: "weekly",
      startedAt: "18:00",
      endedAt: "",
      demoCostAr: "$0.001 (تجريبي)",
      demoCostEn: "$0.001 (demo)",
      steps: [
        { ar: "مراجعة قائمة الأذونات الخمسة", en: "Review the 5 permissions", done: false },
        { ar: "إنشاء تقرير حالة الأمان", en: "Create safety status report", done: false },
      ],
      outputs: [{ name: "safety-check.txt", sizeAr: "920 بايت", sizeEn: "920 B" }],
      errors: [],
      linkedPromptAr: "اعمل فحص أسبوعي لحالة الأذونات وسياسة الأمان.",
      linkedPromptEn: "Run a weekly permissions and safety policy check.",
      linkedReplyAr: "تمت جدولة الفحص الأسبوعي تجريبيًا.\n\n(ملحوظة: واجهة تجريبية فقط.)",
      linkedReplyEn: "Weekly check scheduled in demo mode.\n\n(Note: Demo UI only.)",
    },
    {
      id: "ht_fin_1",
      category: "finished",
      outcome: "completed",
      paused: false,
      progress: 100,
      titleAr: "مقارنة النماذج المحلية والسحابية",
      titleEn: "Compare local & cloud models",
      actionDescAr: "إعداد جدول مقارنة بين استهلاك البيانات والسرعة للنماذج المتاحة.",
      actionDescEn: "Build a comparison of data usage and speed across available models.",
      agentNameAr: "باحث سريع",
      agentNameEn: "Quick Researcher",
      modelAr: "نموذج فلاش 2.5",
      modelEn: "Flash 2.5",
      deviceAr: "هذا الهاتف",
      deviceEn: "This phone",
      startedAt: "09:10",
      endedAt: "09:11",
      demoCostAr: "$0.003 (تجريبي)",
      demoCostEn: "$0.003 (demo)",
      steps: [
        { ar: "جمع بيانات النماذج الأربعة", en: "Gather specs for 4 models", done: true },
        { ar: "مقارنة الاستهلاك والسرعة", en: "Compare data usage & speed", done: true },
        { ar: "حفظ جدول المقارنة", en: "Save comparison table", done: true },
      ],
      outputs: [{ name: "models-comparison.md", sizeAr: "3.1 كيلوبايت", sizeEn: "3.1 KB" }],
      errors: [],
      linkedPromptAr: "قارن لي بين النماذج المحلية والسحابية من ناحية السرعة وتوفير البيانات.",
      linkedPromptEn: "Compare local vs cloud models in speed and data savings.",
      linkedReplyAr: "اكتملت المقارنة: النماذج المحلية توفر البيانات والخصوصية، والسحابية أقوى للمهام المعقدة.\n\n(ملحوظة: مهمة تجريبية مكتملة.)",
      linkedReplyEn: "Comparison done: Local models save data & privacy; cloud models handle complex reasoning.\n\n(Note: Completed demo task.)",
    },
    {
      id: "ht_fin_2",
      category: "finished",
      outcome: "rejected",
      paused: false,
      progress: 25,
      titleAr: "تنظيف الملفات المؤقتة تلقائيًا",
      titleEn: "Auto-clean temporary files",
      actionDescAr: "حذف ملفات مؤقتة قديمة داخل مجلد التجارب — تم رفض الإجراء من المستخدم.",
      actionDescEn: "Delete old temp files in scratch folder — rejected by user.",
      agentNameAr: "منظّم المهام",
      agentNameEn: "Task Organizer",
      modelAr: "نموذج محلي 0.6B",
      modelEn: "Local 0.6B",
      deviceAr: "هذا الهاتف",
      deviceEn: "This phone",
      startedAt: "08:45",
      endedAt: "08:46",
      demoCostAr: "مجاني • محلي (تجريبي)",
      demoCostEn: "Free • Local (demo)",
      steps: [
        { ar: "حصر الملفات المؤقتة", en: "Scan temporary files", done: true },
        { ar: "طلب موافقة الحذف", en: "Request deletion approval", done: false, failed: true },
      ],
      outputs: [],
      errors: [
        {
          ar: "تم رفض الإجراء من المستخدم قبل خطوة الحذف.",
          en: "Action was rejected by the user before the delete step.",
        },
      ],
      linkedPromptAr: "افحص الملفات المؤقتة قبل أي حذف.",
      linkedPromptEn: "Scan temp files before any deletion.",
      linkedReplyAr: "تم إيقاف التنظيف بناءً على رفضك ولم يتم حذف أي ملف.\n\n(ملحوظة: عرض تجريبي.)",
      linkedReplyEn: "Cleanup stopped after your rejection; no files were deleted.\n\n(Note: Demo preview.)",
    },
  ];
}

function readSavedHubTasks() {
  try {
    const raw = localStorage.getItem(TASKS_HUB_STORAGE_KEY);
    if (!raw) return getDefaultHubTasks();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return getDefaultHubTasks();
    return parsed;
  } catch (_) {
    return getDefaultHubTasks();
  }
}

function saveHubTasks(list) {
  try {
    localStorage.setItem(TASKS_HUB_STORAGE_KEY, JSON.stringify(list));
  } catch (_) {}
}

appState.hubTasks = readSavedHubTasks();
let activeHubTasksTab = "approval"; // approval | running | scheduled | finished
let activeHubTaskDetailsId = null;
let draftScheduleRepeat = "daily";

function getHubTaskText(task, fieldBase) {
  const isEn = appState.lang === "en";
  if (isEn && task[`${fieldBase}En`]) return task[`${fieldBase}En`];
  return task[`${fieldBase}Ar`] || task[`${fieldBase}En`] || "";
}

function getRepeatLabel(repeatCode, isEn) {
  const map = {
    daily: isEn ? "Daily" : "يومي",
    weekly: isEn ? "Weekly" : "أسبوعي",
    once: isEn ? "Once" : "مرة واحدة",
  };
  return map[repeatCode] || map.daily;
}

function getCurrentRunningStepText(task, isEn) {
  const steps = Array.isArray(task.steps) ? task.steps : [];
  const nextStep = steps.find((s) => !s.done);
  if (!nextStep) return isEn ? "Wrapping up final step..." : "جارٍ إنهاء الخطوة الأخيرة...";
  return isEn ? nextStep.en || nextStep.ar : nextStep.ar || nextStep.en;
}

function renderTasksHubUI() {
  const isEn = appState.lang === "en";
  const listEl = document.getElementById("tasks-hub-list");
  const emptyEl = document.getElementById("tasks-hub-empty");
  if (!listEl) return;

  const counts = {
    approval: appState.hubTasks.filter((t) => t.category === "approval").length,
    running: appState.hubTasks.filter((t) => t.category === "running").length,
    scheduled: appState.hubTasks.filter((t) => t.category === "scheduled").length,
    finished: appState.hubTasks.filter((t) => t.category === "finished").length,
  };

  const tabLabels = {
    approval: isEn ? "Needs Approval" : "تحتاج موافقة",
    running: isEn ? "Running" : "جارية",
    scheduled: isEn ? "Scheduled" : "مجدولة",
    finished: isEn ? "Finished" : "منتهية",
  };

  document.querySelectorAll("[data-tasks-tab]").forEach((btn) => {
    const tab = btn.dataset.tasksTab;
    const isActive = tab === activeHubTasksTab;
    btn.classList.toggle("is-active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
    const lbl = btn.querySelector("[data-tab-label]");
    if (lbl && tabLabels[tab]) lbl.textContent = tabLabels[tab];
  });

  ["approval", "running", "scheduled", "finished"].forEach((k) => {
    const el = document.getElementById(`tasks-count-${k}`);
    if (el) el.textContent = String(counts[k]);
  });

  const schedBar = document.getElementById("tasks-scheduled-bar");
  const schedHint = document.getElementById("tasks-scheduled-hint");
  const openSchedBtn = document.getElementById("btn-open-schedule-task");
  const demoNote = document.getElementById("tasks-hub-demo-note");
  const legacySummary = document.getElementById("task-legacy-summary");

  if (schedBar) schedBar.hidden = activeHubTasksTab !== "scheduled";
  if (schedHint) {
    schedHint.textContent = isEn
      ? "Scheduled tasks saved locally"
      : "المهام المجدولة المحفوظة محليًا";
  }
  if (openSchedBtn) {
    openSchedBtn.textContent = isEn ? "+ Schedule Task" : "+ مهمة مجدولة";
  }
  if (demoNote) {
    demoNote.textContent = isEn
      ? "Note: These are demo tasks, approvals, and schedules saved in this browser only — no real phone tasks execute yet."
      : "ملحوظة: هذه مهام وموافقات وجدولة تجريبية للعرض فقط؛ تُحفظ في هذا المتصفح ولا يتم تنفيذ أي مهام حقيقية على الهاتف بعد.";
  }
  if (legacySummary) {
    legacySummary.textContent = isEn
      ? "Quick Interactive Walkthrough (Step-by-Step Demo)"
      : "معاينة المهمة التفاعلية السريعة (خطوة بخطوة)";
  }

  const visibleTasks = appState.hubTasks.filter((t) => t.category === activeHubTasksTab);
  listEl.innerHTML = "";

  visibleTasks.forEach((task) => {
    const card = document.createElement("article");
    card.className = `hub-task-card glass-surface${task.category === "approval" ? " hub-task-card--approval" : ""}`;

    const top = document.createElement("div");
    top.className = "hub-task-card__top";

    const title = document.createElement("h3");
    title.className = "hub-task-card__title";
    title.textContent = getHubTaskText(task, "title");

    const badge = document.createElement("span");
    if (task.category === "approval") {
      badge.className = "pill-tag pill-tag--amber";
      badge.textContent = isEn ? "Awaiting Approval" : "بانتظار الموافقة";
    } else if (task.category === "running") {
      badge.className = task.paused ? "pill-tag pill-tag--amber" : "pill-tag pill-tag--blue";
      badge.textContent = task.paused
        ? isEn ? `Paused • ${task.progress}%` : `متوقفة • ${task.progress}%`
        : isEn ? `Running • ${task.progress}%` : `جارية • ${task.progress}%`;
    } else if (task.category === "scheduled") {
      badge.className = "pill-tag pill-tag--cyan";
      badge.textContent = `${task.scheduleTime || "09:00"} • ${getRepeatLabel(task.scheduleRepeat, isEn)}`;
    } else {
      if (task.outcome === "rejected") {
        badge.className = "pill-tag pill-tag--amber";
        badge.textContent = isEn ? "Rejected" : "مرفوضة";
      } else if (task.outcome === "cancelled") {
        badge.className = "pill-tag";
        badge.textContent = isEn ? "Cancelled" : "ملغاة";
      } else {
        badge.className = "pill-tag pill-tag--green";
        badge.textContent = isEn ? "Completed" : "مكتملة";
      }
    }

    top.append(title, badge);

    const desc = document.createElement("p");
    desc.className = "hub-task-card__desc";
    desc.textContent = getHubTaskText(task, "actionDesc");

    const meta = document.createElement("div");
    meta.className = "hub-task-card__meta";

    const agentPill = document.createElement("span");
    agentPill.className = "pill-tag";
    agentPill.textContent = isEn
      ? `Agent: ${getHubTaskText(task, "agentName")}`
      : `الوكيل: ${getHubTaskText(task, "agentName")}`;

    const devPill = document.createElement("span");
    devPill.className = "pill-tag";
    devPill.textContent = isEn
      ? `Device: ${getHubTaskText(task, "device")}`
      : `الجهاز: ${getHubTaskText(task, "device")}`;

    meta.append(agentPill, devPill);
    card.append(top, desc, meta);

    if (task.category === "running") {
      const stepTxt = document.createElement("div");
      stepTxt.className = "hub-task-card__step";
      stepTxt.textContent = isEn
        ? `Current step: ${getCurrentRunningStepText(task, true)}`
        : `الخطوة الحالية: ${getCurrentRunningStepText(task, false)}`;

      const bar = document.createElement("div");
      bar.className = "progress-bar";
      bar.setAttribute("role", "progressbar");
      bar.setAttribute("aria-valuenow", String(task.progress));
      bar.setAttribute("aria-valuemin", "0");
      bar.setAttribute("aria-valuemax", "100");
      const fill = document.createElement("span");
      fill.className = "progress-bar__fill";
      fill.style.width = `${task.progress}%`;
      bar.appendChild(fill);

      card.append(stepTxt, bar);
    }

    const actions = document.createElement("div");
    actions.className = "hub-task-card__actions";

    if (task.category === "approval") {
      const allowBtn = document.createElement("button");
      allowBtn.type = "button";
      allowBtn.className = "primary-btn primary-btn--xs";
      allowBtn.dataset.hubTaskAllow = task.id;
      allowBtn.textContent = isEn ? "Allow" : "سماح";

      const rejectBtn = document.createElement("button");
      rejectBtn.type = "button";
      rejectBtn.className = "soft-btn soft-btn--danger";
      rejectBtn.dataset.hubTaskReject = task.id;
      rejectBtn.textContent = isEn ? "Reject" : "رفض";

      const detBtn = document.createElement("button");
      detBtn.type = "button";
      detBtn.className = "soft-btn";
      detBtn.dataset.hubTaskDetails = task.id;
      detBtn.textContent = isEn ? "Details" : "التفاصيل";

      actions.append(allowBtn, rejectBtn, detBtn);
    } else if (task.category === "running") {
      const pauseBtn = document.createElement("button");
      pauseBtn.type = "button";
      pauseBtn.className = task.paused ? "primary-btn primary-btn--xs" : "soft-btn";
      pauseBtn.dataset.hubTaskPause = task.id;
      pauseBtn.textContent = task.paused
        ? isEn ? "Resume" : "استئناف"
        : isEn ? "Pause" : "إيقاف مؤقت";

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "soft-btn soft-btn--danger";
      cancelBtn.dataset.hubTaskCancel = task.id;
      cancelBtn.textContent = isEn ? "Cancel" : "إلغاء";

      const detBtn = document.createElement("button");
      detBtn.type = "button";
      detBtn.className = "soft-btn";
      detBtn.dataset.hubTaskDetails = task.id;
      detBtn.textContent = isEn ? "Details" : "التفاصيل";

      actions.append(pauseBtn, cancelBtn, detBtn);
    } else if (task.category === "scheduled") {
      const detBtn = document.createElement("button");
      detBtn.type = "button";
      detBtn.className = "soft-btn";
      detBtn.dataset.hubTaskDetails = task.id;
      detBtn.textContent = isEn ? "Details" : "التفاصيل";

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "soft-btn soft-btn--danger";
      delBtn.dataset.hubTaskDelete = task.id;
      delBtn.textContent = isEn ? "Delete" : "حذف";

      actions.append(detBtn, delBtn);
    } else {
      const detBtn = document.createElement("button");
      detBtn.type = "button";
      detBtn.className = "primary-btn primary-btn--xs";
      detBtn.dataset.hubTaskDetails = task.id;
      detBtn.textContent = isEn ? "View Details" : "عرض التفاصيل";

      actions.append(detBtn);
    }

    card.appendChild(actions);
    listEl.appendChild(card);
  });

  if (emptyEl) {
    emptyEl.hidden = visibleTasks.length > 0;
    emptyEl.textContent = isEn
      ? "No tasks in this tab right now."
      : "لا توجد مهام في هذا القسم حاليًا.";
  }
}

/* ---------- التقدم التجريبي التلقائي للمهام الجارية ---------- */
setInterval(() => {
  let changed = false;
  let completedTitle = null;
  const isEn = appState.lang === "en";

  appState.hubTasks.forEach((task) => {
    if (task.category !== "running" || task.paused) return;

    task.progress = Math.min(100, (Number(task.progress) || 0) + 15);
    const steps = Array.isArray(task.steps) ? task.steps : [];
    const doneTarget = Math.min(
      steps.length,
      Math.floor((task.progress / 100) * steps.length)
    );
    steps.forEach((s, idx) => {
      if (idx < doneTarget) s.done = true;
    });

    if (task.progress >= 100) {
      steps.forEach((s) => { s.done = true; });
      task.category = "finished";
      task.outcome = "completed";
      task.paused = false;
      task.endedAt = getFormattedNowClock(isEn);
      completedTitle = getHubTaskText(task, "title");
    }
    changed = true;
  });

  if (changed) {
    saveHubTasks(appState.hubTasks);
    renderTasksHubUI();
    if (activeHubTaskDetailsId) renderHubTaskDetailsScreen();
    if (completedTitle) {
      showUiOnlyToast(
        isEn
          ? `Demo task finished: ${completedTitle}`
          : `اكتملت المهمة التجريبية: ${completedTitle}`
      );
    }
  }
}, 2000);

/* ---------- شاشة تفاصيل المهمة + فتح المحادثة + تصدير .txt ---------- */
function renderHubTaskDetailsScreen() {
  const task = appState.hubTasks.find((t) => t.id === activeHubTaskDetailsId);
  if (!task) return;

  const isEn = appState.lang === "en";
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt("htd-top-title", isEn ? "Task Details" : "تفاصيل المهمة");
  setTxt("btn-htd-export-top", isEn ? "Export" : "تصدير");
  setTxt("htd-title", getHubTaskText(task, "title"));
  setTxt("htd-desc", getHubTaskText(task, "actionDesc"));
  setTxt("btn-htd-open-chat", isEn ? "Open Linked Chat" : "فتح المحادثة المرتبطة");
  setTxt("btn-htd-export", isEn ? "Export Results (.txt)" : "تصدير النتائج (.txt)");
  setTxt("htd-meta-label", isEn ? "Execution Info" : "معلومات التشغيل");
  setTxt("htd-steps-label", isEn ? "Completed & Remaining Steps" : "الخطوات المنتهية والمتبقية");
  setTxt("htd-outputs-label", isEn ? "Output Files" : "ملفات الإخراج");
  setTxt("htd-errors-label", isEn ? "Error Log" : "سجل الأخطاء");
  setTxt(
    "htd-demo-note",
    isEn
      ? "Note: All task details, output files, and costs above are demo previews only — no real phone tasks execute yet."
      : "ملحوظة: جميع تفاصيل المهمة وملفات الإخراج والتكلفة أعلاه تجريبية للعرض فقط؛ لا يتم تنفيذ أي مهام حقيقية على الهاتف بعد."
  );

  const statusBadge = document.getElementById("htd-status-badge");
  const progBadge = document.getElementById("htd-progress-badge");
  if (statusBadge) {
    if (task.category === "approval") {
      statusBadge.className = "pill-tag pill-tag--amber";
      statusBadge.textContent = isEn ? "Needs Approval" : "تحتاج موافقة";
    } else if (task.category === "running") {
      statusBadge.className = task.paused ? "pill-tag pill-tag--amber" : "pill-tag pill-tag--blue";
      statusBadge.textContent = task.paused
        ? isEn ? "Paused" : "متوقفة مؤقتًا"
        : isEn ? "Running" : "جارية";
    } else if (task.category === "scheduled") {
      statusBadge.className = "pill-tag pill-tag--cyan";
      statusBadge.textContent = isEn ? "Scheduled" : "مجدولة";
    } else if (task.outcome === "rejected") {
      statusBadge.className = "pill-tag pill-tag--amber";
      statusBadge.textContent = isEn ? "Rejected" : "مرفوضة";
    } else if (task.outcome === "cancelled") {
      statusBadge.className = "pill-tag";
      statusBadge.textContent = isEn ? "Cancelled" : "ملغاة";
    } else {
      statusBadge.className = "pill-tag pill-tag--green";
      statusBadge.textContent = isEn ? "Completed" : "مكتملة";
    }
  }
  if (progBadge) {
    progBadge.textContent =
      task.category === "scheduled"
        ? `${task.scheduleTime || "09:00"} • ${getRepeatLabel(task.scheduleRepeat, isEn)}`
        : `${task.progress || 0}%`;
  }

  const metaGrid = document.getElementById("htd-meta-grid");
  if (metaGrid) {
    const endDisplay = task.endedAt
      ? task.endedAt
      : task.category === "scheduled"
        ? isEn ? "Pending schedule" : "حسب الجدولة"
        : isEn ? "In progress" : "لم تنتهِ بعد";
    const items = [
      [isEn ? "Agent" : "الوكيل", getHubTaskText(task, "agentName")],
      [isEn ? "Model" : "النموذج", getHubTaskText(task, "model")],
      [isEn ? "Device" : "الجهاز", getHubTaskText(task, "device")],
      [isEn ? "Start Time" : "البداية", task.startedAt || "—"],
      [isEn ? "End Time" : "النهاية", endDisplay],
      [isEn ? "Demo Cost" : "التكلفة التجريبية", getHubTaskText(task, "demoCost")],
    ];
    metaGrid.innerHTML = "";
    items.forEach(([lbl, val]) => {
      const box = document.createElement("div");
      box.className = "htd-meta-item glass-surface";
      box.innerHTML =
        `<span class="htd-meta-item__label">${lbl}</span>` +
        `<strong class="htd-meta-item__val">${val}</strong>`;
      metaGrid.appendChild(box);
    });
  }

  const stepsList = document.getElementById("htd-steps-list");
  if (stepsList) {
    stepsList.innerHTML = "";
    const steps = Array.isArray(task.steps) ? task.steps : [];
    let firstPendingMarked = false;
    steps.forEach((step, idx) => {
      const li = document.createElement("li");
      li.className = "htd-step-item glass-surface";

      let dotCls = "htd-step-dot";
      let dotTxt = String(idx + 1);
      let stateLabel = isEn ? "Remaining" : "متبقية";

      if (step.done) {
        dotCls += " htd-step-dot--done";
        dotTxt = "✓";
        stateLabel = isEn ? "Done" : "منتهية";
      } else if (step.failed) {
        dotCls += " htd-step-dot--failed";
        dotTxt = "✕";
        stateLabel = isEn ? "Stopped" : "متوقفة";
      } else if (!firstPendingMarked && task.category === "running") {
        firstPendingMarked = true;
        dotCls += " htd-step-dot--active";
        stateLabel = task.paused
          ? isEn ? "Paused" : "متوقفة"
          : isEn ? "Current" : "حالية";
      }

      const left = document.createElement("div");
      left.className = "htd-step-item__left";
      const dot = document.createElement("span");
      dot.className = dotCls;
      dot.textContent = dotTxt;
      const txt = document.createElement("span");
      txt.className = "htd-step-item__text";
      txt.textContent = isEn ? step.en || step.ar : step.ar || step.en;
      left.append(dot, txt);

      const pill = document.createElement("span");
      pill.className = "pill-tag";
      pill.textContent = stateLabel;

      li.append(left, pill);
      stepsList.appendChild(li);
    });
  }

  const outputsList = document.getElementById("htd-outputs-list");
  if (outputsList) {
    outputsList.innerHTML = "";
    const outputs = Array.isArray(task.outputs) ? task.outputs : [];
    if (outputs.length === 0) {
      const emptyRow = document.createElement("div");
      emptyRow.className = "list-row list-row--static";
      emptyRow.innerHTML = `<span class="list-row__subtitle">${isEn ? "No output files generated yet." : "لا توجد ملفات إخراج لهذه المهمة."}</span>`;
      outputsList.appendChild(emptyRow);
    } else {
      outputs.forEach((f) => {
        const row = document.createElement("div");
        row.className = "list-row list-row--static";
        row.innerHTML =
          '<span class="list-row__content">' +
            `<span class="list-row__title mono-inline">${f.name}</span>` +
            `<span class="list-row__subtitle">${isEn ? f.sizeEn || f.sizeAr : f.sizeAr}</span>` +
          "</span>" +
          `<span class="pill-tag pill-tag--cyan">${isEn ? "Demo File" : "ملف تجريبي"}</span>`;
        outputsList.appendChild(row);
      });
    }
  }

  const errorsBox = document.getElementById("htd-errors-box");
  if (errorsBox) {
    errorsBox.innerHTML = "";
    const errors = Array.isArray(task.errors) ? task.errors : [];
    if (errors.length === 0) {
      errorsBox.textContent = isEn
        ? "No errors recorded."
        : "لا توجد أخطاء مسجلة في هذه المهمة.";
    } else {
      const ul = document.createElement("ul");
      ul.className = "htd-errors-list";
      errors.forEach((err) => {
        const li = document.createElement("li");
        li.textContent = isEn ? err.en || err.ar : err.ar || err.en;
        ul.appendChild(li);
      });
      errorsBox.appendChild(ul);
    }
  }
}

function exportHubTaskAsTxt(task) {
  if (!task) return;
  const isEn = appState.lang === "en";
  const lines = [
    isEn ? "=== mooni — Demo Task Export ===" : "=== mooni — تقرير نتائج مهمة (تجريبي) ===",
    `${isEn ? "Title" : "العنوان"}: ${getHubTaskText(task, "title")}`,
    `${isEn ? "Description" : "الوصف"}: ${getHubTaskText(task, "actionDesc")}`,
    `${isEn ? "Agent" : "الوكيل"}: ${getHubTaskText(task, "agentName")}`,
    `${isEn ? "Model" : "النموذج"}: ${getHubTaskText(task, "model")}`,
    `${isEn ? "Device" : "الجهاز"}: ${getHubTaskText(task, "device")}`,
    `${isEn ? "Start" : "البداية"}: ${task.startedAt || "-"}`,
    `${isEn ? "End" : "النهاية"}: ${task.endedAt || "-"}`,
    `${isEn ? "Demo Cost" : "التكلفة التجريبية"}: ${getHubTaskText(task, "demoCost")}`,
    "",
    isEn ? "--- Steps ---" : "--- الخطوات ---",
    ...(task.steps || []).map(
      (s, i) => `${i + 1}. [${s.done ? "x" : " "}] ${isEn ? s.en || s.ar : s.ar || s.en}`
    ),
    "",
    isEn ? "--- Output Files ---" : "--- ملفات الإخراج ---",
    ...((task.outputs && task.outputs.length)
      ? task.outputs.map((f) => `- ${f.name} (${isEn ? f.sizeEn || f.sizeAr : f.sizeAr})`)
      : [isEn ? "None" : "لا يوجد"]),
    "",
    isEn ? "--- Error Log ---" : "--- سجل الأخطاء ---",
    ...((task.errors && task.errors.length)
      ? task.errors.map((e) => `- ${isEn ? e.en || e.ar : e.ar || e.en}`)
      : [isEn ? "No errors" : "لا توجد أخطاء"]),
    "",
    isEn
      ? "Note: Demo export generated locally in browser; no real phone tasks executed."
      : "ملحوظة: هذا ملف تصدير تجريبي من المتصفح ولا يعكس تنفيذًا حقيقيًا على الهاتف.",
  ];

  try {
    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mooni-task-${task.id}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showUiOnlyToast(
      isEn ? "Task results exported as .txt" : "تم تصدير نتائج المهمة كملف نصي (.txt)"
    );
  } catch (_) {
    showUiOnlyToast(
      isEn ? "Could not export file in this browser" : "تعذّر تنزيل الملف في هذا المتصفح"
    );
  }
}

function openLinkedChatForTask(task) {
  if (!task) return;
  const isEn = appState.lang === "en";
  navigateTo("home");
  if (typeof syncBottomNavUI === "function") syncBottomNavUI();

  if (welcomeState) welcomeState.hidden = true;
  if (chatMessages) chatMessages.innerHTML = "";

  const promptTxt = getHubTaskText(task, "linkedPrompt") || getHubTaskText(task, "title");
  const replyTxt = getHubTaskText(task, "linkedReply") || getHubTaskText(task, "actionDesc");
  const agentTxt = getHubTaskText(task, "agentName");

  if (typeof appendMessage === "function") {
    appendMessage("user", promptTxt, isEn ? "You • Linked Task" : "أنت • محادثة المهمة");
    appendMessage("ai", replyTxt, `${agentTxt} • ${getHubTaskText(task, "model")}`);
  }
  showUiOnlyToast(
    isEn ? "Opened linked task conversation" : "تم فتح المحادثة المرتبطة بالمهمة"
  );
}

/* ---------- نافذة إنشاء مهمة مجدولة ---------- */
function syncScheduleModalUI() {
  const isEn = appState.lang === "en";
  const map = {
    "sched-modal-title": ["إنشاء مهمة مجدولة", "Create Scheduled Task"],
    "sched-modal-subtitle": [
      "حدد العنوان والوكيل ووقت التشغيل والتكرار",
      "Set title, agent, run time, and repeat schedule",
    ],
    "sched-title-label": ["عنوان المهمة *", "Task Title *"],
    "sched-agent-label": ["الوكيل", "Agent"],
    "sched-time-label": ["الوقت", "Time"],
    "sched-repeat-label": ["التكرار", "Repeat"],
    "sched-demo-note": [
      "ملحوظة: هذه جدولة تجريبية تُحفظ في المتصفح فقط ولا يتم تشغيل أي مهمة تلقائية حقيقية على الهاتف بعد.",
      "Note: Demo schedule saved in this browser only — no automatic task executes on your phone yet.",
    ],
    "btn-save-schedule-task": ["حفظ الجدولة", "Save Schedule"],
    "btn-close-schedule-task": ["إغلاق", "Close"],
  };

  Object.entries(map).forEach(([id, [ar, en]]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  });

  const titleInput = document.getElementById("sched-title-input");
  if (titleInput) {
    titleInput.placeholder = isEn
      ? "e.g. Daily morning tasks digest"
      : "مثال: ملخص مهام الصباح اليومي";
  }

  document.querySelectorAll("[data-sched-repeat]").forEach((btn) => {
    const val = btn.dataset.schedRepeat;
    const isSel = val === draftScheduleRepeat;
    btn.classList.toggle("is-selected", isSel);
    btn.setAttribute("aria-checked", String(isSel));
    const lbl = btn.querySelector(".segmented-control__label");
    if (lbl) lbl.textContent = getRepeatLabel(val, isEn);
  });

  const selectEl = document.getElementById("sched-agent-select");
  if (selectEl) {
    const prevVal = selectEl.value;
    selectEl.innerHTML = "";
    const agentsList =
      Array.isArray(appState.agents) && appState.agents.length
        ? appState.agents
        : [{ id: "agent_main", name: "المساعد الرئيسي", nameEn: "Main Assistant" }];

    agentsList.forEach((ag) => {
      const opt = document.createElement("option");
      opt.value = ag.id;
      opt.textContent =
        typeof getAgentDisplayName === "function"
          ? getAgentDisplayName(ag)
          : isEn && ag.nameEn ? ag.nameEn : ag.name;
      selectEl.appendChild(opt);
    });
    if (prevVal && agentsList.some((a) => a.id === prevVal)) {
      selectEl.value = prevVal;
    }
  }
}

function openScheduleTaskModal() {
  draftScheduleRepeat = "daily";
  const titleInput = document.getElementById("sched-title-input");
  const timeInput = document.getElementById("sched-time-input");
  const fb = document.getElementById("sched-feedback");
  if (titleInput) titleInput.value = "";
  if (timeInput) timeInput.value = "09:00";
  if (fb) {
    fb.hidden = true;
    fb.textContent = "";
  }
  syncScheduleModalUI();
  openOverlay("modal-schedule-task");
  if (titleInput) titleInput.focus();
}

const scheduleTaskForm = document.getElementById("schedule-task-form");
if (scheduleTaskForm) {
  scheduleTaskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const isEn = appState.lang === "en";
    const titleInput = document.getElementById("sched-title-input");
    const agentSelect = document.getElementById("sched-agent-select");
    const timeInput = document.getElementById("sched-time-input");
    const fb = document.getElementById("sched-feedback");

    const titleVal = (titleInput ? titleInput.value : "").trim();
    if (!titleVal) {
      if (fb) {
        fb.hidden = false;
        fb.className = "provider-test-result provider-test-result--error";
        fb.textContent = isEn
          ? "Please enter a task title first."
          : "يرجى إدخال عنوان المهمة أولًا.";
      }
      if (titleInput) titleInput.focus();
      return;
    }

    const chosenAgent =
      (appState.agents || []).find((a) => a.id === (agentSelect ? agentSelect.value : "")) ||
      null;
    const modelMeta =
      chosenAgent && typeof getModelMeta === "function"
        ? getModelMeta(chosenAgent.modelId)
        : { nameAr: "نموذج برو 2.5", nameEn: "Pro 2.5" };
    const timeVal = (timeInput && timeInput.value) || "09:00";

    const newTask = {
      id: `ht_sch_${Date.now()}`,
      category: "scheduled",
      outcome: null,
      paused: false,
      progress: 0,
      titleAr: titleVal,
      titleEn: titleVal,
      actionDescAr: `مهمة مجدولة (${getRepeatLabel(draftScheduleRepeat, false)}) عند الساعة ${timeVal}.`,
      actionDescEn: `Scheduled task (${getRepeatLabel(draftScheduleRepeat, true)}) at ${timeVal}.`,
      agentNameAr: chosenAgent ? chosenAgent.name : "المساعد الرئيسي",
      agentNameEn: chosenAgent ? chosenAgent.nameEn || chosenAgent.name : "Main Assistant",
      modelAr: modelMeta.nameAr,
      modelEn: modelMeta.nameEn,
      deviceAr: "هذا الهاتف",
      deviceEn: "This phone",
      scheduleTime: timeVal,
      scheduleRepeat: draftScheduleRepeat,
      startedAt: timeVal,
      endedAt: "",
      demoCostAr: "$0.002 (تقديري تجريبي)",
      demoCostEn: "$0.002 (demo estimate)",
      steps: [
        { ar: "تجهيز سياق المهمة عند الوقت المحدد", en: "Prepare context at scheduled time", done: false },
        { ar: "إنشاء ملخص النتيجة وحفظه", en: "Create & save result summary", done: false },
      ],
      outputs: [{ name: "scheduled-summary.md", sizeAr: "1.2 كيلوبايت", sizeEn: "1.2 KB" }],
      errors: [],
      linkedPromptAr: `جدول المهمة: ${titleVal}`,
      linkedPromptEn: `Scheduled task: ${titleVal}`,
      linkedReplyAr: `تم حفظ المهمة المجدولة «${titleVal}» بنجاح.\n\n(ملحوظة: جدولة تجريبية فقط.)`,
      linkedReplyEn: `Saved scheduled task "${titleVal}".\n\n(Note: Demo schedule only.)`,
    };

    appState.hubTasks.unshift(newTask);
    saveHubTasks(appState.hubTasks);
    activeHubTasksTab = "scheduled";
    renderTasksHubUI();
    closeOverlay("modal-schedule-task");
    showUiOnlyToast(
      isEn ? "Scheduled task saved (demo)" : "تم حفظ المهمة المجدولة (تجريبي)"
    );
  });
}

/* ---------- (6) بطاقة تنفيذ قابلة للطي + بطاقة موافقة داخل المحادثة ---------- */
function syncChatExecAndApprovalCardLabels(msgEl) {
  const isEn = appState.lang === "en";
  const execCard = msgEl.querySelector(".chat-exec-card");
  const apprCard = msgEl.querySelector(".chat-approval-card");

  if (execCard) {
    const state = execCard.dataset.execState || "waiting"; // waiting | done | rejected | stopped
    const titleEl = execCard.querySelector(".chat-exec-card__title");
    const subEl = execCard.querySelector(".chat-exec-card__sub");
    const stopBtn = execCard.querySelector(".chat-exec-card__stop");
    const noteEl = execCard.querySelector(".chat-exec-card__note");
    const lastStepState = execCard.querySelector('[data-exec-step-4-status]');

    if (state === "done") {
      if (titleEl) titleEl.textContent = isEn ? "4 of 4 steps • Completed (demo)" : "4 من 4 خطوات • مكتمل (تجريبي)";
      if (subEl) subEl.textContent = isEn ? "Elapsed 00:16 • Tap for tool details" : "الوقت 00:16 • اضغط لتفاصيل الأدوات";
      if (stopBtn) { stopBtn.disabled = true; stopBtn.textContent = isEn ? "Done" : "اكتمل"; }
      if (lastStepState) lastStepState.textContent = isEn ? "Done • 2s" : "تم • 2ث";
    } else if (state === "rejected") {
      if (titleEl) titleEl.textContent = isEn ? "3 of 4 steps • Rejected (demo)" : "3 من 4 خطوات • تم الرفض (تجريبي)";
      if (subEl) subEl.textContent = isEn ? "Elapsed 00:14 • Tap for tool details" : "الوقت 00:14 • اضغط لتفاصيل الأدوات";
      if (stopBtn) { stopBtn.disabled = true; stopBtn.textContent = isEn ? "Stopped" : "متوقف"; }
      if (lastStepState) lastStepState.textContent = isEn ? "Rejected" : "مرفوض";
    } else if (state === "stopped") {
      if (titleEl) titleEl.textContent = isEn ? "3 of 4 steps • Stopped (demo)" : "3 من 4 خطوات • تم الإيقاف (تجريبي)";
      if (subEl) subEl.textContent = isEn ? "Elapsed 00:14 • Tap for tool details" : "الوقت 00:14 • اضغط لتفاصيل الأدوات";
      if (stopBtn) { stopBtn.disabled = true; stopBtn.textContent = isEn ? "Stopped" : "متوقف"; }
      if (lastStepState) lastStepState.textContent = isEn ? "Stopped" : "أُوقف";
    } else {
      if (titleEl) titleEl.textContent = isEn ? "3 of 4 steps • Awaiting approval" : "3 من 4 خطوات • بانتظار الموافقة";
      if (subEl) subEl.textContent = isEn ? "Elapsed 00:14 • Tap for tool details" : "الوقت 00:14 • اضغط لتفاصيل الأدوات";
      if (stopBtn) { stopBtn.disabled = false; stopBtn.textContent = isEn ? "Stop" : "إيقاف"; }
      if (lastStepState) lastStepState.textContent = isEn ? "Waiting" : "بانتظار الموافقة";
    }

    if (noteEl) {
      noteEl.textContent = isEn
        ? "Demo execution log — no real tools ran on your phone."
        : "سجل خطوات تجريبي للعرض فقط — لم تُنفّذ أدوات حقيقية على الهاتف.";
    }
  }

  if (apprCard) {
    const decision = apprCard.dataset.approvalDecision || "pending";
    const titleEl = apprCard.querySelector(".chat-approval-card__title");
    const descEl = apprCard.querySelector(".chat-approval-card__desc");
    const allowBtn = apprCard.querySelector('[data-chat-appr="allow"]');
    const rejectBtn = apprCard.querySelector('[data-chat-appr="reject"]');
    const resEl = apprCard.querySelector(".chat-approval-card__result");

    if (titleEl) {
      titleEl.textContent = isEn ? "Action Approval Required (Demo)" : "طلب موافقة قبل التنفيذ (تجريبي)";
    }
    if (descEl) {
      descEl.textContent = isEn
        ? "Apply the proposed final step in workspace preview? No real phone change occurs."
        : "هل تسمح بتطبيق الخطوة الأخيرة المقترحة في العرض التجريبي؟ لا يحدث أي تعديل حقيقي على الهاتف.";
    }
    if (allowBtn) allowBtn.textContent = isEn ? "Allow" : "سماح";
    if (rejectBtn) rejectBtn.textContent = isEn ? "Reject" : "رفض";

    if (resEl) {
      if (decision === "approved") {
        resEl.hidden = false;
        resEl.textContent = isEn ? "✓ Approved — demo step completed." : "✓ تم السماح — اكتملت الخطوة التجريبية.";
      } else if (decision === "rejected") {
        resEl.hidden = false;
        resEl.textContent = isEn ? "✕ Rejected — no action taken (demo)." : "✕ تم الرفض — لم يُنفّذ الإجراء (تجريبي).";
      } else if (decision === "stopped") {
        resEl.hidden = false;
        resEl.textContent = isEn ? "■ Stopped manually before approval." : "■ تم إيقاف التنفيذ يدويًا قبل الموافقة.";
      } else {
        resEl.hidden = true;
      }
    }
  }
}

function attachChatTaskCards(msgEl) {
  if (!msgEl || !msgEl.classList || !msgEl.classList.contains("msg--ai")) return;
  if (msgEl.dataset.chatTaskCardsAttached === "true") return;

  const metaText = (msgEl.querySelector(".msg__meta")?.textContent || "").toLowerCase();
  if (metaText.includes("تلخيص") || metaText.includes("summary")) {
    msgEl.dataset.chatTaskCardsAttached = "true";
    return;
  }

  msgEl.dataset.chatTaskCardsAttached = "true";
  const bubble = msgEl.querySelector(".msg__bubble");
  if (!bubble) return;

  // (أ) بطاقة التنفيذ القابلة للطي قبل رد المساعد
  const execCard = document.createElement("div");
  execCard.className = "chat-exec-card";
  execCard.dataset.execState = "waiting";
  execCard.innerHTML =
    '<div class="chat-exec-card__head">' +
      '<button type="button" class="chat-exec-card__toggle" data-action="toggle-chat-exec" aria-expanded="false">' +
        '<span class="chat-exec-card__dot" aria-hidden="true"></span>' +
        '<span class="chat-exec-card__summary">' +
          '<span class="chat-exec-card__title">3 من 4 خطوات • بانتظار الموافقة</span>' +
          '<span class="chat-exec-card__sub">الوقت 00:14 • اضغط لتفاصيل الأدوات</span>' +
        "</span>" +
        '<span class="chat-exec-card__chevron" aria-hidden="true">▾</span>' +
      "</button>" +
      '<button type="button" class="chat-exec-card__stop" data-action="stop-chat-exec">إيقاف</button>' +
    "</div>" +
    '<div class="chat-exec-card__body" hidden>' +
      '<div class="chat-exec-tool-row"><span class="chat-exec-tool-row__name">✓ 1. File Reader</span><span>00:04</span></div>' +
      '<div class="chat-exec-tool-row"><span class="chat-exec-tool-row__name">✓ 2. Context Check</span><span>00:05</span></div>' +
      '<div class="chat-exec-tool-row"><span class="chat-exec-tool-row__name">✓ 3. Draft Plan</span><span>00:05</span></div>' +
      '<div class="chat-exec-tool-row"><span class="chat-exec-tool-row__name">• 4. Apply Action</span><span data-exec-step-4-status>بانتظار الموافقة</span></div>' +
      '<div class="chat-exec-card__note"></div>' +
    "</div>";

  msgEl.insertBefore(execCard, bubble);

  // (ب) بطاقة الموافقة داخل الرد (بعد الفقاعة وقبل أزرار النسخ/التقييم)
  const apprCard = document.createElement("div");
  apprCard.className = "chat-approval-card";
  apprCard.dataset.approvalDecision = "pending";
  apprCard.innerHTML =
    '<div class="chat-approval-card__head">' +
      '<span class="chat-approval-card__title">طلب موافقة قبل التنفيذ (تجريبي)</span>' +
    "</div>" +
    '<p class="chat-approval-card__desc"></p>' +
    '<div class="chat-approval-card__actions">' +
      '<button type="button" class="primary-btn primary-btn--xs" data-chat-appr="allow">سماح</button>' +
      '<button type="button" class="soft-btn soft-btn--danger" data-chat-appr="reject">رفض</button>' +
    "</div>" +
    '<div class="chat-approval-card__result" hidden></div>';

  const aiBar = msgEl.querySelector(".ai-msg-actions");
  if (aiBar) {
    msgEl.insertBefore(apprCard, aiBar);
  } else {
    msgEl.appendChild(apprCard);
  }

  syncChatExecAndApprovalCardLabels(msgEl);
}

function attachAllChatTaskCards() {
  if (!chatMessages) return;
  chatMessages.querySelectorAll(".msg--ai").forEach(attachChatTaskCards);
}

/* ---------- ربط أحداث الخطوة 5 ---------- */
document.addEventListener("click", (e) => {
  const isEn = appState.lang === "en";

  // التبديل بين التبويبات الفرعية الأربعة في شاشة المهام
  const tabBtn = e.target.closest("[data-tasks-tab]");
  if (tabBtn) {
    activeHubTasksTab = tabBtn.dataset.tasksTab;
    renderTasksHubUI();
    return;
  }

  // سماح على بطاقة «تحتاج موافقة» → نقلها إلى «جارية» ثم «منتهية» بتقدم تجريبي
  const allowBtn = e.target.closest("[data-hub-task-allow]");
  if (allowBtn) {
    const task = appState.hubTasks.find((t) => t.id === allowBtn.dataset.hubTaskAllow);
    if (!task) return;
    task.category = "running";
    task.paused = false;
    task.progress = Math.max(25, Number(task.progress) || 25);
    task.startedAt = getFormattedNowClock(isEn);
    saveHubTasks(appState.hubTasks);
    activeHubTasksTab = "running";
    renderTasksHubUI();
    showUiOnlyToast(
      isEn
        ? "Approved — moved to Running (demo progress)"
        : "تم السماح — انتقلت المهمة إلى «جارية» بتقدم تجريبي"
    );
    return;
  }

  // رفض على بطاقة «تحتاج موافقة» → نقلها إلى «منتهية» بحالة مرفوضة
  const rejectBtn = e.target.closest("[data-hub-task-reject]");
  if (rejectBtn) {
    const task = appState.hubTasks.find((t) => t.id === rejectBtn.dataset.hubTaskReject);
    if (!task) return;
    task.category = "finished";
    task.outcome = "rejected";
    task.paused = false;
    task.endedAt = getFormattedNowClock(isEn);
    const pendingStep = (task.steps || []).find((s) => !s.done);
    if (pendingStep) pendingStep.failed = true;
    task.errors = [
      ...(task.errors || []),
      {
        ar: "تم رفض الإجراء من المستخدم ولم يتم التنفيذ.",
        en: "Action rejected by user; execution aborted.",
      },
    ];
    saveHubTasks(appState.hubTasks);
    renderTasksHubUI();
    showUiOnlyToast(
      isEn ? "Task rejected and moved to Finished" : "تم رفض المهمة ونقلها إلى «منتهية»"
    );
    return;
  }

  // إيقاف مؤقت / استئناف لمهمة جارية
  const pauseBtn = e.target.closest("[data-hub-task-pause]");
  if (pauseBtn) {
    const task = appState.hubTasks.find((t) => t.id === pauseBtn.dataset.hubTaskPause);
    if (!task || task.category !== "running") return;
    task.paused = !task.paused;
    saveHubTasks(appState.hubTasks);
    renderTasksHubUI();
    showUiOnlyToast(
      task.paused
        ? isEn ? "Task paused (demo)" : "تم إيقاف المهمة مؤقتًا"
        : isEn ? "Task resumed (demo)" : "تم استئناف المهمة"
    );
    return;
  }

  // إلغاء مهمة جارية
  const cancelBtn = e.target.closest("[data-hub-task-cancel]");
  if (cancelBtn) {
    const task = appState.hubTasks.find((t) => t.id === cancelBtn.dataset.hubTaskCancel);
    if (!task || task.category !== "running") return;
    task.category = "finished";
    task.outcome = "cancelled";
    task.paused = false;
    task.endedAt = getFormattedNowClock(isEn);
    task.errors = [
      ...(task.errors || []),
      {
        ar: "تم إلغاء المهمة يدويًا أثناء التشغيل.",
        en: "Task was cancelled manually while running.",
      },
    ];
    saveHubTasks(appState.hubTasks);
    renderTasksHubUI();
    showUiOnlyToast(
      isEn ? "Task cancelled and moved to Finished" : "تم إلغاء المهمة ونقلها إلى «منتهية»"
    );
    return;
  }

  // حذف مهمة مجدولة
  const delSchedBtn = e.target.closest("[data-hub-task-delete]");
  if (delSchedBtn) {
    const targetId = delSchedBtn.dataset.hubTaskDelete;
    appState.hubTasks = appState.hubTasks.filter((t) => t.id !== targetId);
    saveHubTasks(appState.hubTasks);
    renderTasksHubUI();
    showUiOnlyToast(isEn ? "Scheduled task deleted" : "تم حذف المهمة المجدولة");
    return;
  }

  // فتح نافذة إنشاء مهمة مجدولة + اختيار التكرار
  if (e.target.closest('[data-action="open-schedule-task"]')) {
    openScheduleTaskModal();
    return;
  }
  const repBtn = e.target.closest("[data-sched-repeat]");
  if (repBtn) {
    draftScheduleRepeat = repBtn.dataset.schedRepeat;
    syncScheduleModalUI();
    return;
  }

  // فتح شاشة تفاصيل المهمة
  const detBtn = e.target.closest("[data-hub-task-details]");
  if (detBtn) {
    activeHubTaskDetailsId = detBtn.dataset.hubTaskDetails;
    renderHubTaskDetailsScreen();
    navigateTo("hub-task-details");
    if (typeof syncBottomNavUI === "function") syncBottomNavUI();
    return;
  }

  // تصدير النتائج أو فتح المحادثة المرتبطة من شاشة التفاصيل
  if (e.target.closest('[data-action="htd-export-txt"]') && activeHubTaskDetailsId) {
    const task = appState.hubTasks.find((t) => t.id === activeHubTaskDetailsId);
    exportHubTaskAsTxt(task);
    return;
  }
  if (e.target.closest('[data-action="htd-open-chat"]') && activeHubTaskDetailsId) {
    const task = appState.hubTasks.find((t) => t.id === activeHubTaskDetailsId);
    openLinkedChatForTask(task);
    return;
  }

  // طي / فتح تفاصيل الأدوات في بطاقة التنفيذ داخل المحادثة
  const toggleExecBtn = e.target.closest('[data-action="toggle-chat-exec"]');
  if (toggleExecBtn) {
    const card = toggleExecBtn.closest(".chat-exec-card");
    if (!card) return;
    const body = card.querySelector(".chat-exec-card__body");
    const expanded = !card.classList.contains("is-expanded");
    card.classList.toggle("is-expanded", expanded);
    toggleExecBtn.setAttribute("aria-expanded", String(expanded));
    if (body) body.hidden = !expanded;
    return;
  }

  // زر إيقاف في بطاقة التنفيذ داخل المحادثة
  const stopExecBtn = e.target.closest('[data-action="stop-chat-exec"]');
  if (stopExecBtn) {
    const msgEl = stopExecBtn.closest(".msg--ai");
    const execCard = stopExecBtn.closest(".chat-exec-card");
    if (!msgEl || !execCard) return;

    execCard.dataset.execState = "stopped";
    execCard.classList.remove("chat-exec-card--done");
    execCard.classList.add("chat-exec-card--stopped");

    const apprCard = msgEl.querySelector(".chat-approval-card");
    if (apprCard && apprCard.dataset.approvalDecision === "pending") {
      apprCard.dataset.approvalDecision = "stopped";
      apprCard.classList.add("chat-approval-card--rejected");
      const actRow = apprCard.querySelector(".chat-approval-card__actions");
      if (actRow) actRow.hidden = true;
    }

    syncChatExecAndApprovalCardLabels(msgEl);
    showUiOnlyToast(isEn ? "Execution stopped (demo)" : "تم إيقاف خطوات التنفيذ (تجريبي)");
    return;
  }

  // سماح / رفض في بطاقة الموافقة داخل المحادثة
  const chatApprBtn = e.target.closest("[data-chat-appr]");
  if (chatApprBtn) {
    const choice = chatApprBtn.dataset.chatAppr; // allow | reject
    const msgEl = chatApprBtn.closest(".msg--ai");
    const apprCard = chatApprBtn.closest(".chat-approval-card");
    const execCard = msgEl ? msgEl.querySelector(".chat-exec-card") : null;
    if (!msgEl || !apprCard) return;

    const actRow = apprCard.querySelector(".chat-approval-card__actions");
    if (actRow) actRow.hidden = true;

    if (choice === "allow") {
      apprCard.dataset.approvalDecision = "approved";
      apprCard.classList.add("chat-approval-card--approved");
      if (execCard) {
        execCard.dataset.execState = "done";
        execCard.classList.add("chat-exec-card--done");
      }
      showUiOnlyToast(
        isEn ? "Approved — demo step completed" : "تم السماح — اكتملت الخطوة التجريبية"
      );
    } else {
      apprCard.dataset.approvalDecision = "rejected";
      apprCard.classList.add("chat-approval-card--rejected");
      if (execCard) {
        execCard.dataset.execState = "rejected";
        execCard.classList.add("chat-exec-card--stopped");
      }
      showUiOnlyToast(
        isEn ? "Rejected — no action executed" : "تم الرفض — لم يُنفّذ الإجراء"
      );
    }

    syncChatExecAndApprovalCardLabels(msgEl);
    return;
  }

  // مزامنة الترجمة عند تبديل اللغة
  if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
    renderTasksHubUI();
    syncScheduleModalUI();
    if (activeHubTaskDetailsId) renderHubTaskDetailsScreen();
    if (chatMessages) {
      chatMessages.querySelectorAll(".msg--ai").forEach(syncChatExecAndApprovalCardLabels);
    }
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-schedule-task");
  }
});

if (chatMessages) {
  const chatTaskCardsObserver = new MutationObserver(() => {
    attachAllChatTaskCards();
  });
  chatTaskCardsObserver.observe(chatMessages, { childList: true });
}

renderTasksHubUI();
attachAllChatTaskCards();

/* =========================================================
   الخطوة 6: شاشة الأجهزة (هذا الهاتف + أجهزة بعيدة + تفاصيل الجهاز + الجلسات النشطة)
   ========================================================= */
const DEVICES_HUB_STORAGE_KEY = "mooni_devices_hub_v6";

function getDefaultDevicesHubState() {
  return {
    localEngineRunning: true,
    localFiles: [
      { id: "lf_1", name: "daily-plan.md", sizeText: "4.2 KB", source: "local" },
      { id: "lf_2", name: "summary-report.md", sizeText: "2.8 KB", source: "local" },
      { id: "lf_3", name: "tasks-config.json", sizeText: "614 B", source: "local" },
    ],
    remoteDevices: [
      {
        id: "rem_laptop_1",
        name: "كمبيوتر العمل",
        nameEn: "Work Laptop",
        type: "computer",
        method: "ssh",
        host: "192.168.1.42",
        user: "dev",
        port: "22",
        pairCode: "",
        connected: true,
        latency: "18 ms",
        netTypeAr: "شبكة محلية (Wi-Fi)",
        netTypeEn: "Local Wi-Fi",
        files: [
          { id: "rf_1", name: "project-build.log", sizeText: "14.6 KB", source: "remote" },
          { id: "rf_2", name: "deploy-notes.md", sizeText: "3.1 KB", source: "remote" },
        ],
        demoTasks: [
          { titleAr: "مراجعة سجل البناء (تجريبي)", titleEn: "Inspect build log (demo)", status: "done" },
          { titleAr: "فحص مساحة القرص (تجريبي)", titleEn: "Check disk usage (demo)", status: "running" },
        ],
      },
      {
        id: "rem_server_1",
        name: "خادم التجارب السحابي",
        nameEn: "Sandbox Server",
        type: "server",
        method: "code",
        host: "sandbox.mooni.local",
        user: "agent",
        port: "2222",
        pairCode: "MOONI-7391",
        connected: false,
        latency: "—",
        netTypeAr: "نفق مشفّر (تجريبي)",
        netTypeEn: "Encrypted Tunnel (demo)",
        files: [
          { id: "rf_3", name: "docker-compose.yml", sizeText: "1.9 KB", source: "remote" },
        ],
        demoTasks: [
          { titleAr: "تجهيز حاوية الاختبار (تجريبي)", titleEn: "Prepare test container (demo)", status: "done" },
        ],
      },
    ],
    activeSessions: [
      {
        id: "sess_local_1",
        deviceId: "local_phone",
        scope: "local",
        titleAr: "جلسة المحرك المحلي",
        titleEn: "Local Engine Session",
        deviceNameAr: "هذا الهاتف",
        deviceNameEn: "This Phone",
        channel: "Local IPC",
        startedAt: "10:05",
      },
      {
        id: "sess_rem_1",
        deviceId: "rem_laptop_1",
        scope: "remote",
        titleAr: "جلسة SSH تجريبية",
        titleEn: "Demo SSH Session",
        deviceNameAr: "كمبيوتر العمل",
        deviceNameEn: "Work Laptop",
        channel: "SSH • 192.168.1.42",
        startedAt: "10:19",
      },
    ],
  };
}

function readSavedDevicesHub() {
  const fallback = getDefaultDevicesHubState();
  try {
    const raw = localStorage.getItem(DEVICES_HUB_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fallback;
    return {
      localEngineRunning:
        typeof parsed.localEngineRunning === "boolean"
          ? parsed.localEngineRunning
          : fallback.localEngineRunning,
      localFiles: Array.isArray(parsed.localFiles) ? parsed.localFiles : fallback.localFiles,
      remoteDevices: Array.isArray(parsed.remoteDevices)
        ? parsed.remoteDevices
        : fallback.remoteDevices,
      activeSessions: Array.isArray(parsed.activeSessions)
        ? parsed.activeSessions
        : fallback.activeSessions,
    };
  } catch (_) {
    return fallback;
  }
}

function saveDevicesHub(state) {
  try {
    localStorage.setItem(DEVICES_HUB_STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

appState.devicesHub = readSavedDevicesHub();
let localEngineCheckVisible = false;
let activeDeviceDetailsId = "local_phone";
let activeDeviceDetailsTab = "terminal"; // terminal | files | tasks
let activeDeviceMenuId = null;
const deviceTerminalLogs = {};

const linkDeviceModalState = {
  editingId: null,
  type: "computer", // computer | server
  method: "qr", // qr | ssh | code
  qrToken: "QR-MOONI-8421",
  errorCode: null,
};

function generateDemoPairCode(prefix) {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${num}`;
}

function getRemoteDeviceDisplayName(dev) {
  if (!dev) return "";
  if (appState.lang === "en" && dev.nameEn) return dev.nameEn;
  return dev.name;
}

function getDeviceMethodLabel(method, isEn) {
  if (method === "ssh") return "SSH";
  if (method === "code") return isEn ? "Manual Code" : "كود يدوي";
  return "QR";
}

function getDeviceTypeLabel(type, isEn) {
  return type === "server"
    ? isEn ? "Server" : "خادم"
    : isEn ? "Computer" : "كمبيوتر";
}

function getDeviceEndpoint(dev) {
  if (!dev) return "local://this-phone";
  if (dev.method === "ssh") {
    return `${dev.user || "user"}@${dev.host || "192.168.1.10"}:${dev.port || "22"}`;
  }
  if (dev.method === "code") {
    return dev.pairCode || "MOONI-0000";
  }
  return dev.pairCode || "QR-MOONI-8421";
}

/* ---------- مزامنة مؤشر محرك التشغيل في القائمة الجانبية ---------- */
function syncSidebarEngineStatusFromDevices() {
  const isEn = appState.lang === "en";
  const running = Boolean(appState.devicesHub.localEngineRunning);
  const box = document.getElementById("drawer-engine-status");
  const valEl = document.getElementById("drawer-engine-value");

  if (box) box.classList.toggle("drawer-engine-status--stopped", !running);
  if (valEl) {
    valEl.textContent = running
      ? isEn ? "Running — This phone" : "يعمل — هذا الهاتف"
      : isEn ? "Stopped — This phone" : "متوقف — هذا الهاتف";
  }
}

/* ---------- (1) + (2) + (4) رسم شاشة الأجهزة الرئيسية ---------- */
function renderLocalEngineCheckBox() {
  const box = document.getElementById("dev-local-check-result");
  if (!box) return;
  if (!localEngineCheckVisible) {
    box.hidden = true;
    return;
  }

  const isEn = appState.lang === "en";
  const running = Boolean(appState.devicesHub.localEngineRunning);
  const permsObj = appState.permissions || {};
  const permKeys = Object.keys(permsObj);
  const grantedCnt = permKeys.filter((k) => permsObj[k]).length;
  const totalCnt = permKeys.length || 5;

  box.hidden = false;
  box.textContent = isEn
    ? `Diagnostic check (demo): Local engine is ${running ? "Running" : "Stopped"} • ${grantedCnt}/${totalCnt} phone permissions marked granted • Browser storage OK. No real phone service is queried.`
    : `نتيجة الفحص (تجريبي): المحرك المحلي ${running ? "يعمل" : "متوقف"} • أذونات الهاتف المفعّلة ${grantedCnt} من ${totalCnt} • التخزين المحلي سليم. لم يتم فحص خدمات هاتف حقيقية.`;
}

function renderRemoteDevicesCards() {
  const listEl = document.getElementById("remote-devices-list");
  const emptyEl = document.getElementById("remote-devices-empty");
  if (!listEl) return;

  const isEn = appState.lang === "en";
  listEl.innerHTML = "";

  appState.devicesHub.remoteDevices.forEach((dev) => {
    const isConn = Boolean(dev.connected);
    const card = document.createElement("article");
    card.className = `device-card device-card--remote glass-surface${isConn ? "" : " device-card--offline"}`;

    const iconSvg =
      dev.type === "server"
        ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="7" rx="2"></rect><rect x="2" y="14" width="20" height="7" rx="2"></rect><line x1="6" y1="6.5" x2="6.01" y2="6.5"></line><line x1="6" y1="17.5" x2="6.01" y2="17.5"></line></svg>'
        : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>';

    const top = document.createElement("div");
    top.className = "device-card__top";

    const headInfo = document.createElement("div");
    headInfo.className = "device-card__head-info";
    headInfo.innerHTML =
      `<span class="device-card__icon device-card__icon--remote" aria-hidden="true">${iconSvg}</span>` +
      '<div class="device-card__titles">' +
        '<div class="device-card__title-row">' +
          `<strong class="device-card__name">${getRemoteDeviceDisplayName(dev)}</strong>` +
          `<span class="device-scope-badge device-scope-badge--remote">${isEn ? "Remote" : "تنفيذ بعيد"}</span>` +
        "</div>" +
        `<span class="device-card__sub mono-inline" dir="ltr">${getDeviceEndpoint(dev)}</span>` +
      "</div>";

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "icon-btn icon-btn--sm";
    menuBtn.dataset.openDeviceMenu = dev.id;
    menuBtn.setAttribute("aria-label", isEn ? "Device options" : "خيارات الجهاز");
    menuBtn.innerHTML =
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">' +
      '<circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="19" r="1"></circle>' +
      "</svg>";

    top.append(headInfo, menuBtn);

    const meta = document.createElement("div");
    meta.className = "device-card__meta";

    const statusPill = document.createElement("span");
    statusPill.className = isConn ? "pill-tag pill-tag--green" : "pill-tag pill-tag--amber";
    statusPill.textContent = isConn
      ? isEn ? "Connected" : "متصل"
      : isEn ? "Disconnected" : "غير متصل";

    const typePill = document.createElement("span");
    typePill.className = "pill-tag";
    typePill.textContent = getDeviceTypeLabel(dev.type, isEn);

    const methodPill = document.createElement("span");
    methodPill.className = "pill-tag pill-tag--purple";
    methodPill.textContent = getDeviceMethodLabel(dev.method, isEn);

    meta.append(statusPill, typePill, methodPill);

    const actions = document.createElement("div");
    actions.className = "device-card__actions";

    const detBtn = document.createElement("button");
    detBtn.type = "button";
    detBtn.className = "primary-btn primary-btn--xs";
    detBtn.dataset.openDeviceDetails = dev.id;
    detBtn.textContent = isEn ? "Device Details" : "تفاصيل الجهاز";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = isConn ? "soft-btn soft-btn--danger" : "soft-btn";
    toggleBtn.dataset.toggleRemoteConn = dev.id;
    toggleBtn.textContent = isConn
      ? isEn ? "Disconnect" : "قطع اتصال"
      : isEn ? "Reconnect" : "إعادة اتصال";

    actions.append(detBtn, toggleBtn);
    card.append(top, meta, actions);
    listEl.appendChild(card);
  });

  if (emptyEl) {
    emptyEl.hidden = appState.devicesHub.remoteDevices.length > 0;
    emptyEl.textContent = isEn
      ? "No remote devices linked yet. Tap “+ Link Device” to add a demo computer or server."
      : "لا توجد أجهزة بعيدة مربوطة حاليًا. اضغط «+ ربط جهاز» لإضافة كمبيوتر أو خادم تجريبي.";
  }
}

function renderActiveSessionsList() {
  const listEl = document.getElementById("active-sessions-list");
  const emptyEl = document.getElementById("active-sessions-empty");
  if (!listEl) return;

  const isEn = appState.lang === "en";
  listEl.innerHTML = "";

  appState.devicesHub.activeSessions.forEach((sess) => {
    const isLocal = sess.scope === "local";
    const row = document.createElement("div");
    row.className = `session-card glass-surface ${isLocal ? "session-card--local" : "session-card--remote"}`;

    const info = document.createElement("div");
    info.className = "session-card__info";

    const titleText = isEn ? sess.titleEn || sess.titleAr : sess.titleAr;
    const devText = isEn ? sess.deviceNameEn || sess.deviceNameAr : sess.deviceNameAr;

    info.innerHTML =
      '<div class="session-card__top">' +
        `<strong class="session-card__title">${titleText}</strong>` +
        `<span class="device-scope-badge ${isLocal ? "device-scope-badge--local" : "device-scope-badge--remote"}">${isLocal ? (isEn ? "Local" : "محلي") : (isEn ? "Remote" : "بعيد")}</span>` +
      "</div>" +
      `<span class="session-card__sub">${devText} • ${sess.channel} • ${isEn ? "Since" : "منذ"} ${sess.startedAt}</span>`;

    const endBtn = document.createElement("button");
    endBtn.type = "button";
    endBtn.className = "soft-btn soft-btn--danger";
    endBtn.dataset.endActiveSession = sess.id;
    endBtn.textContent = isEn ? "End" : "إنهاء";

    row.append(info, endBtn);
    listEl.appendChild(row);
  });

  if (emptyEl) {
    emptyEl.hidden = appState.devicesHub.activeSessions.length > 0;
    emptyEl.textContent = isEn
      ? "No active sessions right now."
      : "لا توجد جلسات نشطة حاليًا.";
  }
}

function syncDevicesHubUI() {
  const isEn = appState.lang === "en";
  const running = Boolean(appState.devicesHub.localEngineRunning);

  const screenTitle = document.querySelector("#screen-phone-control .top-bar__title");
  if (screenTitle) screenTitle.textContent = isEn ? "Devices" : "الأجهزة";

  const setTxt = (id, ar, en) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  };

  setTxt("dev-local-section-label", "التنفيذ المحلي", "Local Execution");
  setTxt("dev-local-name", "هذا الهاتف", "This Phone");
  setTxt("dev-local-scope", "تنفيذ محلي", "Local");
  setTxt("dev-local-sub", "محرك التشغيل المحلي على هذا الجهاز", "On-device local execution engine");
  setTxt("btn-local-engine-start", "تشغيل", "Start");
  setTxt("btn-local-engine-stop", "إيقاف", "Stop");
  setTxt("btn-local-engine-check", "فحص المحرك", "Check Engine");
  setTxt("btn-local-device-details", "التفاصيل", "Details");
  setTxt(
    "dev-local-perm-note",
    "ملحوظة: التحكم الحقيقي في هذا الهاتف يحتاج منح أذونات الهاتف (إمكانية الوصول والظهور فوق التطبيقات)؛ الحالة الحالية تجريبية للعرض فقط.",
    "Note: Real control on this phone requires granting phone permissions (Accessibility & Overlay); current engine controls are demo previews only."
  );

  const statusPill = document.getElementById("dev-local-status-pill");
  const startBtn = document.getElementById("btn-local-engine-start");
  const stopBtn = document.getElementById("btn-local-engine-stop");
  if (statusPill) {
    statusPill.className = running ? "pill-tag pill-tag--green" : "pill-tag pill-tag--amber";
    statusPill.textContent = running
      ? isEn ? "Running" : "يعمل"
      : isEn ? "Stopped" : "متوقف";
  }
  if (startBtn) startBtn.disabled = running;
  if (stopBtn) stopBtn.disabled = !running;

  setTxt("dev-remote-section-label", "أجهزة بعيدة", "Remote Devices");
  setTxt("btn-open-link-device", "+ ربط جهاز", "+ Link Device");
  setTxt(
    "dev-sessions-section-label",
    `جلسات نشطة (${appState.devicesHub.activeSessions.length})`,
    `Active Sessions (${appState.devicesHub.activeSessions.length})`
  );
  setTxt(
    "devices-hub-demo-note",
    "ملحوظة: ربط الأجهزة البعيدة وفحص المحرك والجلسات النشطة تجريبية للعرض فقط؛ تُحفظ محليًا في هذا المتصفح ولا يتم إنشاء أي اتصال شبكة أو SSH حقيقي.",
    "Note: Remote device linking, engine diagnostics, and active sessions are demo previews saved in this browser only — no real network or SSH connection is made."
  );
  setTxt(
    "phone-control-legacy-summary",
    "إعدادات التحكم بالهاتف والأذونات والفحص المتقدم",
    "Phone Control, Permissions & Advanced Inspection"
  );

  renderLocalEngineCheckBox();
  renderRemoteDevicesCards();
  renderActiveSessionsList();
  syncSidebarEngineStatusFromDevices();
}

/* ---------- (3) شاشة تفاصيل الجهاز (طرفية / ملفات / مهام + شبكة + رفع/تنزيل) ---------- */
function getDeviceById(deviceId) {
  if (deviceId === "local_phone") {
    return {
      id: "local_phone",
      isLocal: true,
      name: "هذا الهاتف",
      nameEn: "This Phone",
      connected: Boolean(appState.devicesHub.localEngineRunning),
      endpoint: "local://this-phone",
      latency: appState.devicesHub.localEngineRunning ? "1 ms" : "—",
      netTypeAr: "محلي مباشر (بدون إنترنت)",
      netTypeEn: "Direct Local (Offline)",
      files: appState.devicesHub.localFiles,
    };
  }
  const rem = appState.devicesHub.remoteDevices.find((d) => d.id === deviceId);
  if (!rem) return null;
  return {
    ...rem,
    isLocal: false,
    endpoint: getDeviceEndpoint(rem),
  };
}

function getOrInitDeviceTerminalLog(device) {
  if (!deviceTerminalLogs[device.id]) {
    deviceTerminalLogs[device.id] = [
      `# Demo Shell (${device.endpoint}) — No real commands executed`,
      device.connected
        ? "✓ Session ready. Try: status, ls, ping, clear"
        : "! Device disconnected. Tap Reconnect above to resume demo session.",
    ];
  }
  return deviceTerminalLogs[device.id];
}

function renderDeviceDetailsScreen() {
  const dev = getDeviceById(activeDeviceDetailsId);
  if (!dev) return;

  const isEn = appState.lang === "en";
  const isLocal = dev.isLocal;
  const isConn = Boolean(dev.connected);
  const displayName = isEn ? dev.nameEn || dev.name : dev.name;

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt("dd-top-title", isEn ? "Device Details" : "تفاصيل الجهاز");
  setTxt("dd-top-sub", isLocal ? (isEn ? "Local Execution" : "تنفيذ محلي") : (isEn ? "Remote Execution" : "تنفيذ بعيد"));

  const scopeBadge = document.getElementById("dd-scope-badge");
  if (scopeBadge) {
    scopeBadge.className = `device-scope-badge ${isLocal ? "device-scope-badge--local" : "device-scope-badge--remote"}`;
    scopeBadge.textContent = isLocal ? (isEn ? "Local" : "محلي") : (isEn ? "Remote" : "بعيد");
  }

  const heroCard = document.getElementById("dd-hero-card");
  if (heroCard) {
    heroCard.classList.toggle("dd-hero--local", isLocal);
    heroCard.classList.toggle("dd-hero--remote", !isLocal);
  }

  const connPill = document.getElementById("dd-conn-pill");
  if (connPill) {
    connPill.className = isConn ? "pill-tag pill-tag--green" : "pill-tag pill-tag--amber";
    connPill.textContent = isLocal
      ? isConn ? (isEn ? "Engine Running" : "المحرك يعمل") : (isEn ? "Engine Stopped" : "المحرك متوقف")
      : isConn ? (isEn ? "Connected" : "متصل") : (isEn ? "Disconnected" : "غير متصل");
  }

  setTxt("dd-endpoint", dev.endpoint);
  setTxt("dd-name", displayName);
  setTxt("btn-dd-reconnect", isEn ? "Reconnect" : "إعادة اتصال");
  setTxt("btn-dd-end-session", isEn ? "End Session" : "إنهاء جلسة");

  const netGrid = document.getElementById("dd-net-grid");
  if (netGrid) {
    const netItems = [
      [isEn ? "Network" : "الشبكة", isEn ? dev.netTypeEn || "Demo Net" : dev.netTypeAr || "شبكة تجريبية"],
      [isEn ? "Latency" : "الاستجابة", isConn ? dev.latency || "16 ms" : "—"],
      [isEn ? "Mode" : "النطاق", isLocal ? (isEn ? "Local" : "محلي") : (isEn ? "Remote" : "بعيد")],
    ];
    netGrid.innerHTML = "";
    netItems.forEach(([l, v]) => {
      const box = document.createElement("div");
      box.className = "dd-net-item";
      box.innerHTML = `<span class="dd-net-item__label">${l}</span><strong class="dd-net-item__val">${v}</strong>`;
      netGrid.appendChild(box);
    });
  }

  // التبويبات الثلاثة
  setTxt("dd-tab-btn-terminal", isEn ? "Terminal" : "طرفية");
  setTxt("dd-tab-btn-files", isEn ? "Files" : "ملفات");
  setTxt("dd-tab-btn-tasks", isEn ? "Tasks" : "مهام");

  document.querySelectorAll("[data-dd-tab]").forEach((btn) => {
    const isAct = btn.dataset.ddTab === activeDeviceDetailsTab;
    btn.classList.toggle("is-active", isAct);
    btn.setAttribute("aria-selected", String(isAct));
  });

  document.querySelectorAll("[data-dd-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.ddPanel !== activeDeviceDetailsTab;
  });

  // محتوى تبويب الطرفية
  const termOut = document.getElementById("dd-terminal-output");
  const termInput = document.getElementById("dd-terminal-input");
  const termRunBtn = document.getElementById("btn-dd-term-run");
  if (termOut) {
    const lines = getOrInitDeviceTerminalLog(dev);
    termOut.innerHTML = "";
    lines.forEach((line) => {
      const d = document.createElement("div");
      d.textContent = line;
      termOut.appendChild(d);
    });
    termOut.scrollTop = termOut.scrollHeight;
  }
  if (termInput) {
    termInput.placeholder = isEn
      ? "Type a demo command (status / ls / ping)..."
      : "اكتب أمرًا تجريبيًا (status / ls / ping)...";
  }
  if (termRunBtn) termRunBtn.textContent = isEn ? "Run" : "تشغيل";

  // محتوى تبويب الملفات (رفع وتنزيل تجريبي)
  setTxt("dd-files-hint", isEn ? "Demo files on this device" : "ملفات تجريبية على هذا الجهاز");
  setTxt("btn-dd-upload-file", isEn ? "Demo Upload" : "رفع ملف تجريبي");

  const filesList = document.getElementById("dd-files-list");
  if (filesList) {
    filesList.innerHTML = "";
    const files = Array.isArray(dev.files) ? dev.files : [];
    if (files.length === 0) {
      filesList.innerHTML = `<div class="list-row list-row--static"><span class="list-row__subtitle">${isEn ? "No demo files yet." : "لا توجد ملفات تجريبية بعد."}</span></div>`;
    } else {
      files.forEach((f) => {
        const row = document.createElement("div");
        row.className = "list-row list-row--static";
        row.innerHTML =
          '<span class="list-row__content">' +
            `<span class="list-row__title mono-inline">${f.name}</span>` +
            `<span class="list-row__subtitle">${f.sizeText} • ${isEn ? "Demo file" : "ملف تجريبي"}</span>` +
          "</span>" +
          '<div class="dd-file-actions">' +
            `<button type="button" class="soft-btn" data-dd-download-file="${f.id}">${isEn ? "Download" : "تنزيل"}</button>` +
          "</div>";
        filesList.appendChild(row);
      });
    }
  }

  // محتوى تبويب المهام
  const tasksList = document.getElementById("dd-tasks-list");
  const tasksEmpty = document.getElementById("dd-tasks-empty");
  if (tasksList) {
    tasksList.innerHTML = "";
    const items = isLocal
      ? (appState.hubTasks || []).slice(0, 4).map((t) => ({
          title: isEn ? t.titleEn || t.titleAr : t.titleAr,
          status: t.category === "finished" ? (isEn ? "Finished" : "منتهية") : t.category === "running" ? (isEn ? "Running" : "جارية") : (isEn ? "Pending" : "معلقة"),
        }))
      : (dev.demoTasks || []).map((t) => ({
          title: isEn ? t.titleEn || t.titleAr : t.titleAr,
          status: t.status === "done" ? (isEn ? "Completed" : "مكتملة") : (isEn ? "Running" : "جارية"),
        }));

    items.forEach((it) => {
      const card = document.createElement("div");
      card.className = "hub-task-card glass-surface";
      card.innerHTML =
        '<div class="hub-task-card__top">' +
          `<strong class="hub-task-card__title">${it.title}</strong>` +
          `<span class="pill-tag pill-tag--blue">${it.status}</span>` +
        "</div>";
      tasksList.appendChild(card);
    });

    if (tasksEmpty) {
      tasksEmpty.hidden = items.length > 0;
      tasksEmpty.textContent = isEn
        ? "No tasks recorded on this device."
        : "لا توجد مهام مسجلة على هذا الجهاز حاليًا.";
    }
  }

  setTxt(
    "dd-demo-note",
    isEn
      ? "Note: Terminal, files, and upload/download actions above are demo previews only — no real remote connection or file transfer occurs."
      : "ملحوظة: الطرفية والملفات وعمليات الرفع والتنزيل أعلاه تجريبية للعرض فقط؛ لا يتم الاتصال الفعلي بالجهاز أو نقل ملفات عبر الشبكة."
  );
}

function runDeviceDetailsCommand(rawCmd) {
  const cmd = (rawCmd || "").trim();
  const dev = getDeviceById(activeDeviceDetailsId);
  if (!cmd || !dev) return;

  const isEn = appState.lang === "en";
  const log = getOrInitDeviceTerminalLog(dev);
  const lower = cmd.toLowerCase();

  if (lower === "clear") {
    deviceTerminalLogs[dev.id] = [
      `# Demo Shell (${dev.endpoint}) cleared`,
    ];
    renderDeviceDetailsScreen();
    return;
  }

  log.push(`$ ${cmd}`);
  if (!dev.connected) {
    log.push(isEn ? "[DEMO] Device is offline — tap Reconnect first." : "[تجريبي] الجهاز غير متصل — اضغط إعادة اتصال أولًا.");
  } else if (lower === "status") {
    log.push(`[DEMO] ${dev.endpoint} • status=OK • scope=${dev.isLocal ? "local" : "remote"}`);
  } else if (lower === "ls") {
    const names = (dev.files || []).map((f) => f.name).join("  ");
    log.push(names || "(empty)");
  } else if (lower === "ping") {
    log.push(`[DEMO] pong from ${dev.endpoint} time=${dev.latency || "14 ms"}`);
  } else {
    log.push(
      isEn
        ? `[DEMO] Command "${cmd}" not recognized in demo shell (try: status, ls, ping, clear)`
        : `[تجريبي] الأمر "${cmd}" غير معروف في الطرفية التجريبية (جرّب: status / ls / ping / clear)`
    );
  }

  renderDeviceDetailsScreen();
}

function triggerDemoFileDownload(fileObj, deviceName) {
  const isEn = appState.lang === "en";
  const content =
    (isEn ? `=== Demo File Download from ${deviceName} ===\n` : `=== تنزيل ملف تجريبي من ${deviceName} ===\n`) +
    `File: ${fileObj.name}\nSize: ${fileObj.sizeText}\n\n` +
    (isEn
      ? "Note: This is a demo preview file generated locally in the browser."
      : "ملحوظة: هذا ملف معاينة تجريبي تم توليده محليًا داخل المتصفح.");

  try {
    const blob = new Blob(["\uFEFF" + content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileObj.name.endsWith(".txt") ? fileObj.name : `${fileObj.name}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showUiOnlyToast(
      isEn ? `Downloaded demo file: ${fileObj.name}` : `تم تنزيل الملف التجريبي: ${fileObj.name}`
    );
  } catch (_) {
    showUiOnlyToast(isEn ? "Download unavailable in this browser" : "تعذّر التنزيل في هذا المتصفح");
  }
}

/* ---------- نافذة ربط / تعديل جهاز بعيد ---------- */
function syncLinkDeviceModalUI() {
  const isEn = appState.lang === "en";
  const isEdit = Boolean(linkDeviceModalState.editingId);
  const setTxt = (id, ar, en) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  };

  setTxt("ld-modal-title", isEdit ? "تعديل الجهاز البعيد" : "ربط جهاز بعيد", isEdit ? "Edit Remote Device" : "Link Remote Device");
  setTxt("ld-modal-subtitle", "أضف كمبيوتر أو خادم بطريقة الربط المناسبة", "Add a computer or server using your preferred method");
  setTxt("ld-name-label", "اسم الجهاز *", "Device Name *");
  setTxt("ld-type-label", "نوع الجهاز", "Device Type");
  setTxt("ld-method-label", "طريقة الربط", "Link Method");
  setTxt("ld-qr-title", "رمز اقتران تجريبي سريع", "Quick Demo Pairing QR");
  setTxt("ld-qr-desc", "امسح الرمز من تطبيق الوكيل على الجهاز البعيد (محاكاة فقط).", "Scan from the remote agent companion (demo simulation only).");
  setTxt("ld-ssh-host-label", "عنوان الخادم / IP *", "Host / IP Address *");
  setTxt("ld-ssh-user-label", "اسم المستخدم", "Username");
  setTxt("ld-ssh-port-label", "المنفذ", "Port");
  setTxt("ld-code-label", "كود الربط اليدوي *", "Manual Pairing Code *");
  setTxt("btn-ld-gen-code", "توليد", "Generate");
  setTxt(
    "ld-demo-note",
    "ملحوظة: هذا ربط تجريبي يُحفظ محليًا في هذا المتصفح فقط ولا يتم فتح اتصال SSH أو شبكة حقيقي.",
    "Note: Demo device link saved in this browser only — no real SSH or network connection is opened."
  );
  setTxt("btn-ld-save", isEdit ? "حفظ التعديلات" : "ربط وحفظ", isEdit ? "Save Changes" : "Link & Save");
  setTxt("btn-ld-close", "إغلاق", "Close");

  const qrTokenEl = document.getElementById("ld-qr-token");
  if (qrTokenEl) qrTokenEl.textContent = linkDeviceModalState.qrToken;

  document.querySelectorAll("[data-ld-type]").forEach((btn) => {
    const val = btn.dataset.ldType;
    const sel = val === linkDeviceModalState.type;
    btn.classList.toggle("is-selected", sel);
    btn.setAttribute("aria-checked", String(sel));
    const lbl = btn.querySelector(".segmented-control__label");
    if (lbl) lbl.textContent = getDeviceTypeLabel(val, isEn);
  });

  document.querySelectorAll("[data-ld-method]").forEach((btn) => {
    const val = btn.dataset.ldMethod;
    const sel = val === linkDeviceModalState.method;
    btn.classList.toggle("is-selected", sel);
    btn.setAttribute("aria-checked", String(sel));
    const lbl = btn.querySelector(".segmented-control__label");
    if (lbl) lbl.textContent = getDeviceMethodLabel(val, isEn);
  });

  const boxQr = document.getElementById("ld-box-qr");
  const boxSsh = document.getElementById("ld-box-ssh");
  const boxCode = document.getElementById("ld-box-code");
  if (boxQr) boxQr.hidden = linkDeviceModalState.method !== "qr";
  if (boxSsh) boxSsh.hidden = linkDeviceModalState.method !== "ssh";
  if (boxCode) boxCode.hidden = linkDeviceModalState.method !== "code";

  const fb = document.getElementById("ld-feedback");
  if (fb) {
    if (!linkDeviceModalState.errorCode) {
      fb.hidden = true;
      fb.textContent = "";
    } else {
      const msgs = {
        name: isEn ? "Please enter a device name." : "يرجى إدخال اسم الجهاز أولًا.",
        ssh: isEn ? "Please enter a host or IP address for SSH." : "يرجى إدخال عنوان الخادم أو IP للربط عبر SSH.",
        code: isEn ? "Please enter or generate a manual pairing code." : "يرجى إدخال أو توليد كود الربط اليدوي.",
      };
      fb.hidden = false;
      fb.className = "provider-test-result provider-test-result--error";
      fb.textContent = msgs[linkDeviceModalState.errorCode] || "";
    }
  }
}

function openLinkDeviceModal(editDeviceId = null) {
  linkDeviceModalState.editingId = editDeviceId;
  linkDeviceModalState.errorCode = null;

  const nameIn = document.getElementById("ld-name-input");
  const hostIn = document.getElementById("ld-ssh-host-input");
  const userIn = document.getElementById("ld-ssh-user-input");
  const portIn = document.getElementById("ld-ssh-port-input");
  const codeIn = document.getElementById("ld-code-input");

  const existing = editDeviceId
    ? appState.devicesHub.remoteDevices.find((d) => d.id === editDeviceId)
    : null;

  if (existing) {
    linkDeviceModalState.type = existing.type || "computer";
    linkDeviceModalState.method = existing.method || "ssh";
    linkDeviceModalState.qrToken = existing.method === "qr" && existing.pairCode ? existing.pairCode : generateDemoPairCode("QR-MOONI");
    if (nameIn) nameIn.value = getRemoteDeviceDisplayName(existing);
    if (hostIn) hostIn.value = existing.host || "";
    if (userIn) userIn.value = existing.user || "dev";
    if (portIn) portIn.value = existing.port || "22";
    if (codeIn) codeIn.value = existing.pairCode || generateDemoPairCode("MOONI");
  } else {
    linkDeviceModalState.type = "computer";
    linkDeviceModalState.method = "qr";
    linkDeviceModalState.qrToken = generateDemoPairCode("QR-MOONI");
    if (nameIn) nameIn.value = "";
    if (hostIn) hostIn.value = "";
    if (userIn) userIn.value = "dev";
    if (portIn) portIn.value = "22";
    if (codeIn) codeIn.value = generateDemoPairCode("MOONI");
  }

  syncLinkDeviceModalUI();
  openOverlay("modal-link-device");
  if (nameIn) nameIn.focus();
}

function syncDeviceMenuModalUI() {
  const dev = appState.devicesHub.remoteDevices.find((d) => d.id === activeDeviceMenuId);
  if (!dev) return;
  const isEn = appState.lang === "en";
  const isConn = Boolean(dev.connected);
  const setTxt = (id, ar, en) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  };

  setTxt("dm-modal-title", "خيارات الجهاز", "Device Options");
  const sub = document.getElementById("dm-modal-subtitle");
  if (sub) sub.textContent = getRemoteDeviceDisplayName(dev);
  setTxt("dm-label-details", "عرض التفاصيل", "View Details");
  setTxt("dm-sub-details", "فتح الطرفية والملفات والمهام وحالة الشبكة", "Open terminal, files, tasks & network status");
  setTxt("dm-label-edit", "تعديل", "Edit");
  setTxt("dm-sub-edit", "تعديل اسم الجهاز أو طريقة الربط", "Edit device name or link method");
  setTxt("dm-label-toggle", isConn ? "قطع اتصال" : "إعادة اتصال", isConn ? "Disconnect" : "Reconnect");
  setTxt("dm-sub-toggle", "تغيير حالة اتصال الجهاز البعيد", "Toggle remote device connection state");
  setTxt("dm-label-delete", "حذف", "Delete");
  setTxt("dm-sub-delete", "إزالة هذا الجهاز من القائمة نهائيًا", "Remove this device permanently");
  setTxt("btn-dm-close", "إغلاق", "Close");
}

function ensureSessionForDevice(deviceId) {
  const isEn = appState.lang === "en";
  const exists = appState.devicesHub.activeSessions.some((s) => s.deviceId === deviceId);
  if (exists) return;

  const nowStr =
    typeof getFormattedNowClock === "function" ? getFormattedNowClock(isEn) : "10:30";

  if (deviceId === "local_phone") {
    appState.devicesHub.activeSessions.unshift({
      id: `sess_local_${Date.now()}`,
      deviceId: "local_phone",
      scope: "local",
      titleAr: "جلسة المحرك المحلي",
      titleEn: "Local Engine Session",
      deviceNameAr: "هذا الهاتف",
      deviceNameEn: "This Phone",
      channel: "Local IPC",
      startedAt: nowStr,
    });
  } else {
    const dev = appState.devicesHub.remoteDevices.find((d) => d.id === deviceId);
    if (!dev) return;
    appState.devicesHub.activeSessions.unshift({
      id: `sess_rem_${Date.now()}`,
      deviceId: dev.id,
      scope: "remote",
      titleAr: `جلسة ${getDeviceMethodLabel(dev.method, false)} تجريبية`,
      titleEn: `Demo ${getDeviceMethodLabel(dev.method, true)} Session`,
      deviceNameAr: dev.name,
      deviceNameEn: dev.nameEn || dev.name,
      channel: `${getDeviceMethodLabel(dev.method, true)} • ${getDeviceEndpoint(dev)}`,
      startedAt: nowStr,
    });
  }
}

function removeSessionsForDevice(deviceId) {
  appState.devicesHub.activeSessions = appState.devicesHub.activeSessions.filter(
    (s) => s.deviceId !== deviceId
  );
}

/* ---------- ربط النماذج والأحداث للخطوة 6 ---------- */
const linkDeviceFormEl = document.getElementById("link-device-form");
if (linkDeviceFormEl) {
  linkDeviceFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const isEn = appState.lang === "en";
    const nameVal = (document.getElementById("ld-name-input")?.value || "").trim();
    const hostVal = (document.getElementById("ld-ssh-host-input")?.value || "").trim();
    const userVal = (document.getElementById("ld-ssh-user-input")?.value || "").trim() || "dev";
    const portVal = (document.getElementById("ld-ssh-port-input")?.value || "").trim() || "22";
    const codeVal = (document.getElementById("ld-code-input")?.value || "").trim();

    if (!nameVal) {
      linkDeviceModalState.errorCode = "name";
      syncLinkDeviceModalUI();
      return;
    }
    if (linkDeviceModalState.method === "ssh" && !hostVal) {
      linkDeviceModalState.errorCode = "ssh";
      syncLinkDeviceModalUI();
      return;
    }
    if (linkDeviceModalState.method === "code" && !codeVal) {
      linkDeviceModalState.errorCode = "code";
      syncLinkDeviceModalUI();
      return;
    }

    const pairToken =
      linkDeviceModalState.method === "qr"
        ? linkDeviceModalState.qrToken
        : linkDeviceModalState.method === "code"
          ? codeVal
          : "";

    if (linkDeviceModalState.editingId) {
      const target = appState.devicesHub.remoteDevices.find(
        (d) => d.id === linkDeviceModalState.editingId
      );
      if (target) {
        target.name = nameVal;
        target.nameEn = "";
        target.type = linkDeviceModalState.type;
        target.method = linkDeviceModalState.method;
        target.host = hostVal || target.host || "remote.local";
        target.user = userVal;
        target.port = portVal;
        target.pairCode = pairToken;
      }
      showUiOnlyToast(isEn ? "Device updated (demo)" : "تم تحديث بيانات الجهاز");
    } else {
      const newDev = {
        id: `rem_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        name: nameVal,
        nameEn: "",
        type: linkDeviceModalState.type,
        method: linkDeviceModalState.method,
        host: hostVal || "remote.mooni.local",
        user: userVal,
        port: portVal,
        pairCode: pairToken,
        connected: true,
        latency: "21 ms",
        netTypeAr: "شبكة بعيدة (تجريبية)",
        netTypeEn: "Remote Network (demo)",
        files: [{ id: `rf_${Date.now()}`, name: "welcome-remote.txt", sizeText: "512 B", source: "remote" }],
        demoTasks: [{ titleAr: "فحص الاتصال المبدئي (تجريبي)", titleEn: "Initial connection check (demo)", status: "done" }],
      };
      appState.devicesHub.remoteDevices.unshift(newDev);
      ensureSessionForDevice(newDev.id);
      showUiOnlyToast(isEn ? "Remote device linked (demo)" : "تم ربط الجهاز البعيد وحفظه (تجريبي)");
    }

    saveDevicesHub(appState.devicesHub);
    syncDevicesHubUI();
    closeOverlay("modal-link-device");
  });
}

const ddTerminalFormEl = document.getElementById("dd-terminal-form");
if (ddTerminalFormEl) {
  ddTerminalFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const inp = document.getElementById("dd-terminal-input");
    if (!inp) return;
    runDeviceDetailsCommand(inp.value);
    inp.value = "";
    inp.focus();
  });
}

const ddUploadInputEl = document.getElementById("dd-upload-file-input");
if (ddUploadInputEl) {
  ddUploadInputEl.addEventListener("change", () => {
    const file = ddUploadInputEl.files && ddUploadInputEl.files[0];
    if (!file) return;
    const isEn = appState.lang === "en";
    const sizeText =
      typeof formatModelFileSize === "function"
        ? formatModelFileSize(file.size, isEn)
        : `${Math.max(1, Math.round(file.size / 1024))} KB`;

    const newFile = {
      id: `up_${Date.now()}`,
      name: file.name,
      sizeText,
      source: activeDeviceDetailsId === "local_phone" ? "local" : "remote",
    };

    if (activeDeviceDetailsId === "local_phone") {
      appState.devicesHub.localFiles.unshift(newFile);
    } else {
      const rem = appState.devicesHub.remoteDevices.find((d) => d.id === activeDeviceDetailsId);
      if (rem) {
        rem.files = [newFile, ...(rem.files || [])];
      }
    }

    ddUploadInputEl.value = "";
    saveDevicesHub(appState.devicesHub);
    renderDeviceDetailsScreen();
    showUiOnlyToast(
      isEn
        ? `Demo upload recorded: ${file.name} (not sent over network)`
        : `تم تسجيل رفع تجريبي للملف: ${file.name} (دون نقل حقيقي)`
    );
  });
}

document.addEventListener("click", (e) => {
  const isEn = appState.lang === "en";

  // أزرار محرك «هذا الهاتف» (تشغيل / إيقاف / فحص)
  if (e.target.closest('[data-action="local-engine-start"]')) {
    appState.devicesHub.localEngineRunning = true;
    ensureSessionForDevice("local_phone");
    saveDevicesHub(appState.devicesHub);
    syncDevicesHubUI();
    showUiOnlyToast(isEn ? "Local engine started (demo)" : "تم تشغيل المحرك المحلي (تجريبي)");
    return;
  }

  if (e.target.closest('[data-action="local-engine-stop"]')) {
    appState.devicesHub.localEngineRunning = false;
    removeSessionsForDevice("local_phone");
    saveDevicesHub(appState.devicesHub);
    syncDevicesHubUI();
    showUiOnlyToast(isEn ? "Local engine stopped (demo)" : "تم إيقاف المحرك المحلي (تجريبي)");
    return;
  }

  if (e.target.closest('[data-action="local-engine-check"]')) {
    localEngineCheckVisible = true;
    renderLocalEngineCheckBox();
    showUiOnlyToast(isEn ? "Local engine check complete (demo)" : "اكتمل فحص المحرك المحلي (تجريبي)");
    return;
  }

  // فتح نافذة ربط جهاز + اختيار النوع والطريقة وتوليد الكود
  if (e.target.closest('[data-action="open-link-device"]')) {
    openLinkDeviceModal(null);
    return;
  }

  const ldTypeBtn = e.target.closest("[data-ld-type]");
  if (ldTypeBtn) {
    linkDeviceModalState.type = ldTypeBtn.dataset.ldType;
    syncLinkDeviceModalUI();
    return;
  }

  const ldMethodBtn = e.target.closest("[data-ld-method]");
  if (ldMethodBtn) {
    linkDeviceModalState.method = ldMethodBtn.dataset.ldMethod;
    linkDeviceModalState.errorCode = null;
    syncLinkDeviceModalUI();
    return;
  }

  if (e.target.closest('[data-action="ld-gen-code"]')) {
    const codeIn = document.getElementById("ld-code-input");
    if (codeIn) codeIn.value = generateDemoPairCode("MOONI");
    return;
  }

  // قطع / إعادة اتصال سريع من بطاقة جهاز بعيد
  const toggleRemBtn = e.target.closest("[data-toggle-remote-conn]");
  if (toggleRemBtn) {
    const dev = appState.devicesHub.remoteDevices.find(
      (d) => d.id === toggleRemBtn.dataset.toggleRemoteConn
    );
    if (!dev) return;
    dev.connected = !dev.connected;
    dev.latency = dev.connected ? "19 ms" : "—";
    if (dev.connected) ensureSessionForDevice(dev.id);
    else removeSessionsForDevice(dev.id);
    saveDevicesHub(appState.devicesHub);
    syncDevicesHubUI();
    showUiOnlyToast(
      dev.connected
        ? isEn ? "Reconnected to remote device (demo)" : "تمت إعادة الاتصال بالجهاز البعيد (تجريبي)"
        : isEn ? "Disconnected remote device (demo)" : "تم قطع الاتصال بالجهاز البعيد"
    );
    return;
  }

  // قائمة ⋮ للجهاز البعيد
  const devMenuBtn = e.target.closest("[data-open-device-menu]");
  if (devMenuBtn) {
    activeDeviceMenuId = devMenuBtn.dataset.openDeviceMenu;
    syncDeviceMenuModalUI();
    openOverlay("modal-device-card-menu");
    return;
  }

  const devMenuAct = e.target.closest("[data-device-menu-action]");
  if (devMenuAct && activeDeviceMenuId) {
    const act = devMenuAct.dataset.deviceMenuAction;
    const targetId = activeDeviceMenuId;
    closeOverlay("modal-device-card-menu");
    activeDeviceMenuId = null;

    const dev = appState.devicesHub.remoteDevices.find((d) => d.id === targetId);
    if (act === "details" && dev) {
      activeDeviceDetailsId = targetId;
      activeDeviceDetailsTab = "terminal";
      renderDeviceDetailsScreen();
      navigateTo("device-details");
      if (typeof syncBottomNavUI === "function") syncBottomNavUI();
    } else if (act === "edit" && dev) {
      openLinkDeviceModal(targetId);
    } else if (act === "toggle-conn" && dev) {
      dev.connected = !dev.connected;
      dev.latency = dev.connected ? "19 ms" : "—";
      if (dev.connected) ensureSessionForDevice(dev.id);
      else removeSessionsForDevice(dev.id);
      saveDevicesHub(appState.devicesHub);
      syncDevicesHubUI();
      showUiOnlyToast(
        dev.connected
          ? isEn ? "Device reconnected (demo)" : "تمت إعادة اتصال الجهاز"
          : isEn ? "Device disconnected" : "تم قطع اتصال الجهاز"
      );
    } else if (act === "delete") {
      appState.devicesHub.remoteDevices = appState.devicesHub.remoteDevices.filter(
        (d) => d.id !== targetId
      );
      removeSessionsForDevice(targetId);
      saveDevicesHub(appState.devicesHub);
      syncDevicesHubUI();
      showUiOnlyToast(isEn ? "Remote device deleted" : "تم حذف الجهاز البعيد");
    }
    return;
  }

  // إنهاء جلسة نشطة من القائمة
  const endSessBtn = e.target.closest("[data-end-active-session]");
  if (endSessBtn) {
    const sessId = endSessBtn.dataset.endActiveSession;
    const sess = appState.devicesHub.activeSessions.find((s) => s.id === sessId);
    appState.devicesHub.activeSessions = appState.devicesHub.activeSessions.filter(
      (s) => s.id !== sessId
    );
    if (sess) {
      if (sess.deviceId === "local_phone") {
        appState.devicesHub.localEngineRunning = false;
      } else {
        const rem = appState.devicesHub.remoteDevices.find((d) => d.id === sess.deviceId);
        if (rem) {
          rem.connected = false;
          rem.latency = "—";
        }
      }
    }
    saveDevicesHub(appState.devicesHub);
    syncDevicesHubUI();
    showUiOnlyToast(isEn ? "Session ended (demo)" : "تم إنهاء الجلسة");
    return;
  }

  // فتح شاشة تفاصيل جهاز (محلي أو بعيد)
  const openDetBtn = e.target.closest("[data-open-device-details]");
  if (openDetBtn) {
    activeDeviceDetailsId = openDetBtn.dataset.openDeviceDetails;
    activeDeviceDetailsTab = "terminal";
    renderDeviceDetailsScreen();
    navigateTo("device-details");
    if (typeof syncBottomNavUI === "function") syncBottomNavUI();
    return;
  }

  // تبويبات وأزرار شاشة تفاصيل الجهاز
  const ddTabBtn = e.target.closest("[data-dd-tab]");
  if (ddTabBtn) {
    activeDeviceDetailsTab = ddTabBtn.dataset.ddTab;
    renderDeviceDetailsScreen();
    return;
  }

  if (e.target.closest('[data-action="dd-reconnect"]')) {
    if (activeDeviceDetailsId === "local_phone") {
      appState.devicesHub.localEngineRunning = true;
      ensureSessionForDevice("local_phone");
    } else {
      const rem = appState.devicesHub.remoteDevices.find((d) => d.id === activeDeviceDetailsId);
      if (rem) {
        rem.connected = true;
        rem.latency = "16 ms";
        ensureSessionForDevice(rem.id);
      }
    }
    saveDevicesHub(appState.devicesHub);
    syncDevicesHubUI();
    renderDeviceDetailsScreen();
    showUiOnlyToast(isEn ? "Reconnected (demo)" : "تمت إعادة الاتصال (تجريبي)");
    return;
  }

  if (e.target.closest('[data-action="dd-end-session"]')) {
    if (activeDeviceDetailsId === "local_phone") {
      appState.devicesHub.localEngineRunning = false;
    } else {
      const rem = appState.devicesHub.remoteDevices.find((d) => d.id === activeDeviceDetailsId);
      if (rem) {
        rem.connected = false;
        rem.latency = "—";
      }
    }
    removeSessionsForDevice(activeDeviceDetailsId);
    saveDevicesHub(appState.devicesHub);
    syncDevicesHubUI();
    renderDeviceDetailsScreen();
    showUiOnlyToast(isEn ? "Device session ended" : "تم إنهاء جلسة الجهاز");
    return;
  }

  const ddCmdChip = e.target.closest("[data-dd-cmd]");
  if (ddCmdChip) {
    runDeviceDetailsCommand(ddCmdChip.dataset.ddCmd);
    return;
  }

  if (e.target.closest('[data-action="dd-upload-file"]')) {
    if (ddUploadInputEl) ddUploadInputEl.click();
    return;
  }

  const ddDownBtn = e.target.closest("[data-dd-download-file]");
  if (ddDownBtn) {
    const dev = getDeviceById(activeDeviceDetailsId);
    const fileObj = (dev && dev.files || []).find((f) => f.id === ddDownBtn.dataset.ddDownloadFile);
    if (dev && fileObj) {
      triggerDemoFileDownload(fileObj, isEn ? dev.nameEn || dev.name : dev.name);
    }
    return;
  }

  // مزامنة الترجمة عند تبديل اللغة
  if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
    syncDevicesHubUI();
    syncLinkDeviceModalUI();
    if (activeDeviceMenuId) syncDeviceMenuModalUI();
    if (activeDeviceDetailsId) renderDeviceDetailsScreen();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-link-device");
    closeOverlay("modal-device-card-menu");
  }
});

syncDevicesHubUI();

/* =========================================================
   الخطوة 7: النافذة السفلية المطوّرة لاختيار النموذج + إعدادات متقدمة + نموذج احتياطي
   ========================================================= */
const MODEL_PICKER_STORAGE_KEY = "mooni_model_picker_v7";

const BASE_MODEL_PICKER_CATALOG = [
  {
    id: "pro-2.5",
    provider: "cloud",
    categories: ["cloud", "image", "audio"],
    hasCost: true,
    nameAr: "نموذج برو 2.5",
    nameEn: "Pro 2.5",
    capsAr: "تحليل عميق، برمجة، فهم صور وصوت وسياق طويل.",
    capsEn: "Deep reasoning, coding, image & audio understanding, long context.",
    speedAr: "متوسطة • ~1.4 ث",
    speedEn: "Medium • ~1.4s",
    costAr: "سحابي • $0.005 / رسالة (تجريبي)",
    costEn: "Cloud • $0.005 / msg (demo)",
  },
  {
    id: "flash-2.5",
    provider: "cloud",
    categories: ["cloud", "image", "audio"],
    hasCost: true,
    nameAr: "نموذج فلاش 2.5",
    nameEn: "Flash 2.5",
    capsAr: "ردود يومية سريعة، تلخيص، وقراءة صور وصوتيات.",
    capsEn: "Fast daily replies, summaries, and image/audio input.",
    speedAr: "سريعة جدًا • ~0.7 ث",
    speedEn: "Very Fast • ~0.7s",
    costAr: "سحابي • $0.001 / رسالة (تجريبي)",
    costEn: "Cloud • $0.001 / msg (demo)",
  },
  {
    id: "local-1.7b",
    provider: "local",
    categories: ["local"],
    hasCost: false,
    nameAr: "نموذج محلي 1.7B",
    nameEn: "Local 1.7B",
    capsAr: "يعمل على الجهاز بدون إنترنت للمحادثة وتنظيم المهام.",
    capsEn: "Runs offline on-device for private chat and task planning.",
    speedAr: "سريعة محليًا • ~1.1 ث",
    speedEn: "Fast local • ~1.1s",
    costAr: "مجاني • بدون باقة (محلي)",
    costEn: "Free • Offline (Local)",
  },
  {
    id: "local-0.6b",
    provider: "local",
    categories: ["local"],
    hasCost: false,
    nameAr: "نموذج محلي 0.6B",
    nameEn: "Local 0.6B",
    capsAr: "خفيف جدًا للأسئلة القصيرة وتوفير البطارية والبيانات.",
    capsEn: "Ultra-light for quick prompts with minimal battery usage.",
    speedAr: "فائقة محليًا • ~0.5 ث",
    speedEn: "Ultra-fast local • ~0.5s",
    costAr: "مجاني • بدون باقة (محلي)",
    costEn: "Free • Offline (Local)",
  },
  {
    id: "cloud-image-studio",
    provider: "cloud",
    categories: ["cloud", "image"],
    hasCost: true,
    nameAr: "استوديو الصور (تجريبي)",
    nameEn: "Image Studio (Demo)",
    capsAr: "توليد وتعديل الصور من الوصف النصي بدقة عالية.",
    capsEn: "Generate and edit images directly from text descriptions.",
    speedAr: "متوسطة • ~2.8 ث",
    speedEn: "Medium • ~2.8s",
    costAr: "سحابي • $0.02 / صورة (تجريبي)",
    costEn: "Cloud • $0.02 / image (demo)",
  },
  {
    id: "cloud-voice-live",
    provider: "cloud",
    categories: ["cloud", "audio"],
    hasCost: true,
    nameAr: "الصوت المباشر (تجريبي)",
    nameEn: "Voice Live (Demo)",
    capsAr: "محادثة صوتية فورية وتفريغ صوتي منخفض التأخير.",
    capsEn: "Low-latency live voice chat and speech transcription.",
    speedAr: "فورية • ~0.4 ث",
    speedEn: "Instant • ~0.4s",
    costAr: "سحابي • $0.01 / دقيقة (تجريبي)",
    costEn: "Cloud • $0.01 / min (demo)",
  },
  {
    id: "custom-gateway",
    provider: "custom",
    categories: ["custom", "cloud"],
    hasCost: true,
    nameAr: "نموذج البوابة المخصصة",
    nameEn: "Custom Gateway Model",
    capsAr: "يعمل عبر بوابة النماذج الإضافية أو خادمك المخصص.",
    capsEn: "Runs via your additional models gateway or custom endpoint.",
    speedAr: "حسب المزوّد • ~1.2 ث",
    speedEn: "Provider-dependent • ~1.2s",
    costAr: "مخصص • حسب تسعير البوابة (تجريبي)",
    costEn: "Custom • Gateway pricing (demo)",
  },
];

function getDefaultModelPickerState() {
  return {
    selectedModelId: "pro-2.5",
    temperature: 0.7,
    maxTokens: 2048,
    instructions: "",
    fallbackEnabled: true,
    fallbackModelId: "local-1.7b",
    fallbackRules: {
      onError: true,
      onRateLimit: true,
      notifyBefore: true,
    },
  };
}

function readSavedModelPickerState() {
  const def = getDefaultModelPickerState();
  try {
    const raw = localStorage.getItem(MODEL_PICKER_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return def;
    const temp = Number(parsed.temperature);
    const tokens = Number(parsed.maxTokens);
    return {
      selectedModelId:
        typeof parsed.selectedModelId === "string" && parsed.selectedModelId
          ? parsed.selectedModelId
          : def.selectedModelId,
      temperature: Number.isFinite(temp)
        ? Math.min(2, Math.max(0, temp))
        : def.temperature,
      maxTokens: Number.isFinite(tokens)
        ? Math.min(8192, Math.max(256, tokens))
        : def.maxTokens,
      instructions:
        typeof parsed.instructions === "string" ? parsed.instructions : "",
      fallbackEnabled:
        typeof parsed.fallbackEnabled === "boolean"
          ? parsed.fallbackEnabled
          : def.fallbackEnabled,
      fallbackModelId:
        typeof parsed.fallbackModelId === "string" && parsed.fallbackModelId
          ? parsed.fallbackModelId
          : def.fallbackModelId,
      fallbackRules: {
        onError:
          parsed.fallbackRules && typeof parsed.fallbackRules.onError === "boolean"
            ? parsed.fallbackRules.onError
            : true,
        onRateLimit:
          parsed.fallbackRules && typeof parsed.fallbackRules.onRateLimit === "boolean"
            ? parsed.fallbackRules.onRateLimit
            : true,
        notifyBefore:
          parsed.fallbackRules && typeof parsed.fallbackRules.notifyBefore === "boolean"
            ? parsed.fallbackRules.notifyBefore
            : true,
      },
    };
  } catch (_) {
    return def;
  }
}

function saveModelPickerState(state) {
  try {
    localStorage.setItem(MODEL_PICKER_STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function getAllPickerModels() {
  const isEn = appState.lang === "en";
  const gw = appState.extraGateway;

  const list = BASE_MODEL_PICKER_CATALOG.map((item) => {
    if (item.id === "custom-gateway" && gw && gw.connected && gw.name) {
      return {
        ...item,
        nameAr: `مخصص: ${gw.name}`,
        nameEn: `Custom: ${gw.name}`,
      };
    }
    return item;
  });

  const imported = Array.isArray(appState.importedLocalModels)
    ? appState.importedLocalModels
    : [];
  imported.forEach((imp) => {
    const sizeTxt =
      typeof formatModelFileSize === "function"
        ? formatModelFileSize(imp.sizeBytes, isEn)
        : "";
    list.push({
      id: `imp_${imp.id}`,
      provider: "custom",
      categories: ["local", "custom"],
      hasCost: false,
      nameAr: imp.name,
      nameEn: imp.name,
      capsAr: `نموذج مستورد محليًا (${sizeTxt || "ملف محلي"}) — معاينة تجريبية.`,
      capsEn: `Locally imported model (${sizeTxt || "local file"}) — demo preview.`,
      speedAr: "محلي • حسب الجهاز",
      speedEn: "Local • Device-dependent",
      costAr: "مجاني • ملف مستورد (محلي)",
      costEn: "Free • Imported file (Local)",
    });
  });

  return list;
}

function getPickerModelById(id) {
  const all = getAllPickerModels();
  return all.find((m) => m.id === id) || all[0];
}

appState.modelPicker = readSavedModelPickerState();
let activeMpTab = "models"; // models | advanced | fallback
let mpProviderFilter = "all"; // all | local | cloud | custom
let mpCategoryFilter = "all"; // all | local | cloud | custom | image | audio
let mpSearchQuery = "";
let isSyncingPickerModelName = false;

function getMpTagMeta(tag, isEn) {
  const map = {
    local: { label: isEn ? "Local" : "محلي", cls: "pill-tag--green" },
    cloud: { label: isEn ? "Cloud" : "سحابي", cls: "pill-tag--blue" },
    custom: { label: isEn ? "Custom" : "مخصص", cls: "pill-tag--purple" },
    image: { label: isEn ? "Image" : "صورة", cls: "pill-tag--amber" },
    audio: { label: isEn ? "Audio" : "صوت", cls: "pill-tag--cyan" },
  };
  return map[tag] || { label: tag, cls: "" };
}

function updateHomeModelPillSafely(displayName) {
  const pill = document.querySelector("#screen-home .model-pill");
  if (!pill) return;

  const explicitTarget = pill.querySelector(
    ".model-pill__name, .model-pill__title, #home-model-name"
  );
  if (explicitTarget) {
    explicitTarget.textContent = displayName;
    return;
  }

  const candidateSpan = Array.from(pill.children).find(
    (ch) =>
      ch.tagName === "SPAN" &&
      !ch.classList.contains("model-pill__thinking") &&
      !ch.classList.contains("status-dot") &&
      !ch.querySelector("svg")
  );
  if (candidateSpan) {
    candidateSpan.textContent = displayName;
    return;
  }

  const textNode = Array.from(pill.childNodes).find(
    (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim().length > 0
  );
  if (textNode) {
    textNode.textContent = ` ${displayName} `;
  }
}

function syncSelectedModelToModelsScreen(selected) {
  const modelsScreen = document.getElementById("screen-models");
  if (!modelsScreen) return;

  const isEn = appState.lang === "en";
  const matchPatterns = {
    "pro-2.5": /(برو\s*2\.5|pro\s*2\.5)/i,
    "flash-2.5": /(فلاش\s*2\.5|flash\s*2\.5)/i,
    "local-1.7b": /1\.7b/i,
    "local-0.6b": /0\.6b/i,
  };

  const pattern = matchPatterns[selected.id] || null;
  const cards = modelsScreen.querySelectorAll(".model-card");
  if (cards.length > 0) {
    cards.forEach((card) => {
      const txt = `${card.textContent || ""} ${card.dataset.modelId || ""} ${card.dataset.model || ""}`;
      const isMatch = Boolean(pattern && pattern.test(txt));
      card.classList.toggle("is-selected", isMatch);
      if (card.hasAttribute("aria-checked")) {
        card.setAttribute("aria-checked", String(isMatch));
      }
    });
  }

  const bodyEl = modelsScreen.querySelector(".screen-body");
  if (!bodyEl) return;

  let banner = document.getElementById("mp-models-screen-sync-card");
  if (!banner) {
    banner = document.createElement("div");
    banner.id = "mp-models-screen-sync-card";
    banner.className = "mp-sync-banner glass-surface";
    bodyEl.insertBefore(banner, bodyEl.firstChild);
  }

  const fbModel = getPickerModelById(appState.modelPicker.fallbackModelId);
  const selName = isEn ? selected.nameEn : selected.nameAr;
  const fbText = appState.modelPicker.fallbackEnabled
    ? isEn
      ? `Fallback: ${fbModel.nameEn}`
      : `الاحتياطي: ${fbModel.nameAr}`
    : isEn ? "Fallback: Off" : "الاحتياطي: متوقف";

  banner.innerHTML =
    '<div class="mp-sync-banner__info">' +
      `<span class="mp-sync-banner__label">${isEn ? "Active Model in Chat" : "النموذج النشط في المحادثة"}</span>` +
      `<strong class="mp-sync-banner__title">${selName}</strong>` +
      `<span class="mp-sync-banner__sub">${isEn ? "Temp" : "الحرارة"} ${appState.modelPicker.temperature.toFixed(1)} • ${isEn ? "Max" : "الحد"} ${appState.modelPicker.maxTokens} • ${fbText}</span>` +
    "</div>" +
    `<button type="button" class="soft-btn" data-action="open-model-picker">${isEn ? "Quick Switch" : "تبديل سريع"}</button>`;
}

let chatStripSyncTimerId = null;

function applyChatStripModelOnly() {
  const isEn = appState.lang === "en";
  const selected = getPickerModelById(appState.modelPicker.selectedModelId);
  const displayName = isEn ? selected.nameEn : selected.nameAr;
  const isLocal =
    selected.categories.includes("local") && selected.provider !== "cloud";
  const isCustom =
    selected.provider === "custom" && !selected.categories.includes("local");

  const modelEl = document.getElementById("chat-active-model");
  const dotEl = document.getElementById("chat-agent-dot");
  const connEl = document.getElementById("chat-conn-badge");

  if (modelEl && modelEl.textContent !== displayName) {
    modelEl.textContent = displayName;
  }
  if (dotEl) {
    dotEl.classList.toggle("chat-agent-strip__dot--local", isLocal);
  }
  if (connEl) {
    const nextCls = isLocal
      ? "pill-tag pill-tag--green chat-agent-strip__conn"
      : isCustom
        ? "pill-tag pill-tag--purple chat-agent-strip__conn"
        : "pill-tag pill-tag--blue chat-agent-strip__conn";
    const nextTxt = isLocal
      ? isEn ? "Local" : "محلي"
      : isCustom
        ? isEn ? "Custom" : "مخصص"
        : isEn ? "Cloud" : "سحابي";
    if (connEl.className !== nextCls) connEl.className = nextCls;
    if (connEl.textContent !== nextTxt) connEl.textContent = nextTxt;
  }
}

function syncModelPickerAcrossApp() {
  const isEn = appState.lang === "en";
  const selected = getPickerModelById(appState.modelPicker.selectedModelId);
  const displayName = isEn ? selected.nameEn : selected.nameAr;

  applyChatStripModelOnly();
  updateHomeModelPillSafely(displayName);
  syncSelectedModelToModelsScreen(selected);

  // تثبيت اسم النموذج والشارة بعد انتهاء مراقب الخطوة 3 مرة واحدة بدون أي مراقب جديد
  clearTimeout(chatStripSyncTimerId);
  chatStripSyncTimerId = setTimeout(applyChatStripModelOnly, 0);
}

/* ---------- رسم محتوى النافذة السفلية (التبويبات الثلاثة) ---------- */
function renderMpModelCards() {
  const listEl = document.getElementById("mp-cards-list");
  const emptyEl = document.getElementById("mp-empty-state");
  if (!listEl) return;

  const isEn = appState.lang === "en";
  const norm =
    typeof normalizeSearchText === "function"
      ? normalizeSearchText
      : (s) => (s || "").toLowerCase().trim();
  const q = norm(mpSearchQuery);

  const allModels = getAllPickerModels();
  const filtered = allModels.filter((m) => {
    if (mpProviderFilter !== "all") {
      const matchesProv =
        m.provider === mpProviderFilter ||
        (mpProviderFilter === "local" && m.categories.includes("local"));
      if (!matchesProv) return false;
    }
    if (mpCategoryFilter !== "all" && !m.categories.includes(mpCategoryFilter)) {
      return false;
    }
    if (!q) return true;
    const hay = norm(
      `${m.nameAr} ${m.nameEn} ${m.capsAr} ${m.capsEn} ${m.costAr} ${m.costEn} ${m.categories.join(" ")}`
    );
    return hay.includes(q);
  });

  listEl.innerHTML = "";

  filtered.forEach((m) => {
    const isSel = m.id === appState.modelPicker.selectedModelId;
    const card = document.createElement("article");
    card.className = `mp-model-card${isSel ? " is-selected" : ""}`;

    const tagsHtml = m.categories
      .map((cat) => {
        const meta = getMpTagMeta(cat, isEn);
        return `<span class="pill-tag ${meta.cls}">${meta.label}</span>`;
      })
      .join("");

    card.innerHTML =
      '<div class="mp-model-card__top">' +
        '<div class="mp-model-card__title-wrap">' +
          `<strong class="mp-model-card__name">${isEn ? m.nameEn : m.nameAr}</strong>` +
          `<div class="mp-model-card__tags">${tagsHtml}</div>` +
        "</div>" +
        `<button type="button" class="${isSel ? "soft-btn" : "primary-btn primary-btn--xs"} mp-select-btn" data-mp-select="${m.id}">` +
          `${isSel ? (isEn ? "Selected" : "مختار") : (isEn ? "Select" : "اختيار")}` +
        "</button>" +
      "</div>" +
      `<p class="mp-model-card__caps">${isEn ? m.capsEn : m.capsAr}</p>` +
      '<div class="mp-model-card__stats">' +
        '<div class="mp-stat-pill">' +
          `<span class="mp-stat-pill__label">${isEn ? "Speed" : "السرعة"}</span>` +
          `<span class="mp-stat-pill__val">${isEn ? m.speedEn : m.speedAr}</span>` +
        "</div>" +
        '<div class="mp-stat-pill">' +
          `<span class="mp-stat-pill__label">${isEn ? "Demo Cost" : "التكلفة التجريبية"}</span>` +
          `<span class="mp-stat-pill__val">${isEn ? m.costEn : m.costAr}</span>` +
        "</div>" +
      "</div>";

    listEl.appendChild(card);
  });

  if (emptyEl) {
    emptyEl.hidden = filtered.length > 0;
    emptyEl.textContent = isEn
      ? "No models match your search or selected filters."
      : "لا توجد نماذج مطابقة للبحث أو الفلتر الحالي.";
  }
}

function renderMpFallbackSection() {
  const isEn = appState.lang === "en";
  const allModels = getAllPickerModels();
  const selectEl = document.getElementById("mp-fallback-select");
  const enabledInput = document.getElementById("mp-fallback-enabled");
  const metaEl = document.getElementById("mp-fb-selected-meta");
  const warnEl = document.getElementById("mp-fallback-warning");

  if (enabledInput) {
    enabledInput.checked = Boolean(appState.modelPicker.fallbackEnabled);
  }

  if (selectEl) {
    selectEl.innerHTML = "";
    allModels.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.id;
      const scopeTag =
        m.provider === "cloud"
          ? isEn ? "Cloud" : "سحابي"
          : m.provider === "custom"
            ? isEn ? "Custom" : "مخصص"
            : isEn ? "Local" : "محلي";
      opt.textContent = `${isEn ? m.nameEn : m.nameAr} (${scopeTag})`;
      selectEl.appendChild(opt);
    });
    if (allModels.some((m) => m.id === appState.modelPicker.fallbackModelId)) {
      selectEl.value = appState.modelPicker.fallbackModelId;
    } else if (allModels[0]) {
      appState.modelPicker.fallbackModelId = allModels[0].id;
      selectEl.value = allModels[0].id;
    }
    selectEl.disabled = !appState.modelPicker.fallbackEnabled;
  }

  const fbModel = getPickerModelById(appState.modelPicker.fallbackModelId);
  const isSameAsPrimary = fbModel.id === appState.modelPicker.selectedModelId;
  const isCloudOrPaid =
    appState.modelPicker.fallbackEnabled &&
    (fbModel.provider === "cloud" ||
      fbModel.categories.includes("cloud") ||
      fbModel.hasCost);

  if (metaEl) {
    metaEl.textContent = appState.modelPicker.fallbackEnabled
      ? isEn
        ? `${fbModel.capsEn} • ${fbModel.costEn}${isSameAsPrimary ? " (Note: Same as primary model)" : ""}`
        : `${fbModel.capsAr} • ${fbModel.costAr}${isSameAsPrimary ? " (ملحوظة: مطابق للنموذج الأساسي)" : ""}`
      : isEn
        ? "Fallback switching is currently turned off."
        : "التبديل التلقائي للنموذج الاحتياطي متوقف حاليًا.";
  }

  if (warnEl) {
    warnEl.hidden = !isCloudOrPaid;
    warnEl.textContent = isEn
      ? `Warning: The selected fallback model (${fbModel.nameEn}) is cloud-based or has estimated usage cost (${fbModel.costEn}). Switch to a Local model if you want zero data or cost fallback. (Demo UI only)`
      : `تنبيه: النموذج الاحتياطي المختار (${fbModel.nameAr}) سحابي أو يترتب عليه تكلفة استخدام تقديرية (${fbModel.costAr}). اختر نموذجًا محليًا إذا كنت تفضّل بديلًا مجانيًا بدون باقة. (إعداد تجريبي فقط)`;
  }

  document.querySelectorAll("[data-mp-rule]").forEach((cb) => {
    const key = cb.dataset.mpRule;
    cb.checked = Boolean(appState.modelPicker.fallbackRules[key]);
    cb.disabled = !appState.modelPicker.fallbackEnabled;
  });
}

function renderModelPickerSheetUI() {
  const isEn = appState.lang === "en";
  const setTxt = (id, ar, en) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  };

  setTxt("mp-sheet-title", "اختيار النموذج", "Select Model");
  setTxt(
    "mp-sheet-subtitle",
    "اختر النموذج المناسب أو اضبط الإعدادات والبديل الاحتياطي",
    "Choose a model or configure advanced and fallback settings"
  );
  setTxt("btn-mp-open-models-screen", "شاشة النماذج", "Models Screen");
  setTxt("mp-tab-models", "النماذج", "Models");
  setTxt("mp-tab-advanced", "إعدادات متقدمة", "Advanced");
  setTxt("mp-tab-fallback", "نموذج احتياطي", "Fallback");

  document.querySelectorAll("[data-mp-tab]").forEach((btn) => {
    const isAct = btn.dataset.mpTab === activeMpTab;
    btn.classList.toggle("is-active", isAct);
    btn.setAttribute("aria-selected", String(isAct));
  });
  document.querySelectorAll("[data-mp-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.mpPanel !== activeMpTab;
  });

  const searchEl = document.getElementById("mp-search-input");
  const clearBtn = document.getElementById("btn-clear-mp-search");
  if (searchEl) {
    searchEl.placeholder = isEn
      ? "Search models or capabilities..."
      : "بحث عن نموذج أو قدرة...";
    searchEl.setAttribute("aria-label", isEn ? "Search models" : "بحث في النماذج");
  }
  if (clearBtn) clearBtn.hidden = !mpSearchQuery.length;

  setTxt("mp-provider-filter-label", "المزوّد", "Provider");
  setTxt("mp-category-filter-label", "التصنيف", "Category");

  const provLabels = {
    all: isEn ? "All" : "الكل",
    local: isEn ? "Local" : "محلي",
    cloud: isEn ? "Cloud" : "سحابي",
    custom: isEn ? "Custom" : "مخصص",
  };
  document.querySelectorAll("[data-mp-provider]").forEach((btn) => {
    const val = btn.dataset.mpProvider;
    const act = val === mpProviderFilter;
    btn.classList.toggle("is-active", act);
    btn.setAttribute("aria-selected", String(act));
    if (provLabels[val]) btn.textContent = provLabels[val];
  });

  const catLabels = {
    all: isEn ? "All" : "الكل",
    local: isEn ? "Local" : "محلي",
    cloud: isEn ? "Cloud" : "سحابي",
    custom: isEn ? "Custom" : "مخصص",
    image: isEn ? "Image" : "صورة",
    audio: isEn ? "Audio" : "صوت",
  };
  document.querySelectorAll("[data-mp-category]").forEach((btn) => {
    const val = btn.dataset.mpCategory;
    const act = val === mpCategoryFilter;
    btn.classList.toggle("is-active", act);
    btn.setAttribute("aria-selected", String(act));
    if (catLabels[val]) btn.textContent = catLabels[val];
  });

  setTxt(
    "mp-models-demo-note",
    "ملحوظة: سرعات وتكاليف النماذج أعلاه تقديرات تجريبية للعرض فقط؛ اختيارك يُحفظ محليًا في هذا المتصفح دون استدعاء نماذج حقيقية.",
    "Note: Model speeds and costs above are demo estimates only; your selection is saved locally in this browser without calling live models."
  );

  setTxt("mp-temp-label", "درجة الحرارة (الإبداع)", "Temperature (Creativity)");
  setTxt("mp-temp-hint-low", "دقيق ومنضبط (0.0)", "Precise (0.0)");
  setTxt("mp-temp-hint-high", "إبداعي ومتنوع (2.0)", "Creative (2.0)");
  setTxt("mp-tokens-label", "الحد الأقصى لطول الرد (رموز)", "Max Output Length (Tokens)");
  setTxt("mp-tokens-hint-low", "مختصر (256)", "Short (256)");
  setTxt("mp-tokens-hint-high", "مفصّل (8192)", "Detailed (8192)");
  setTxt("mp-inst-label", "تعليمات عامة للنموذج", "Model Instructions");
  setTxt("btn-mp-save-advanced", "حفظ الإعدادات", "Save Settings");
  setTxt("btn-mp-reset-advanced", "افتراضي", "Reset");
  setTxt(
    "mp-advanced-demo-note",
    "ملحوظة: تُحفظ إعدادات الحرارة والحد الأقصى والتعليمات محليًا في هذا المتصفح للعرض التجريبي فقط.",
    "Note: Temperature, max tokens, and instructions are saved locally in this browser for demo preview only."
  );

  const tempRange = document.getElementById("mp-temp-range");
  const tempVal = document.getElementById("mp-temp-val");
  const tokRange = document.getElementById("mp-max-tokens-range");
  const tokVal = document.getElementById("mp-max-tokens-val");
  const instInput = document.getElementById("mp-instructions-input");

  if (tempRange) tempRange.value = String(appState.modelPicker.temperature);
  if (tempVal) tempVal.textContent = Number(appState.modelPicker.temperature).toFixed(1);
  if (tokRange) tokRange.value = String(appState.modelPicker.maxTokens);
  if (tokVal) tokVal.textContent = String(appState.modelPicker.maxTokens);
  if (instInput) {
    instInput.placeholder = isEn
      ? "e.g. Reply concisely with clear practical steps..."
      : "مثال: أجب بإيجاز ووضوح باللغة العربية مع خطوات عملية...";
    if (document.activeElement !== instInput) {
      instInput.value = appState.modelPicker.instructions || "";
    }
  }

  setTxt("mp-fb-toggle-title", "تفعيل النموذج الاحتياطي", "Enable Fallback Model");
  setTxt(
    "mp-fb-toggle-sub",
    "تشغيل نموذج بديل تلقائيًا إذا تعذّر عمل النموذج الأساسي",
    "Automatically switch to a backup model if the primary model fails"
  );
  setTxt("mp-fb-select-label", "النموذج البديل عند الفشل", "Fallback Model");
  setTxt("mp-fb-rules-label", "قواعد التبديل التلقائي", "Fallback Switching Rules");
  setTxt(
    "mp-rule-text-onError",
    "التبديل عند فشل الاتصال أو انتهاء المهلة",
    "Switch on connection failure or request timeout"
  );
  setTxt(
    "mp-rule-text-onRateLimit",
    "التبديل عند تجاوز الحد المسموح أو الضغط العالي",
    "Switch on rate limits or high server load"
  );
  setTxt(
    "mp-rule-text-notifyBefore",
    "عرض إشعار للمستخدم قبل استخدام النموذج الاحتياطي",
    "Notify the user before switching to the fallback model"
  );
  setTxt("btn-mp-save-fallback", "حفظ إعدادات البديل", "Save Fallback Settings");
  setTxt(
    "mp-fallback-demo-note",
    "ملحوظة: قواعد النموذج الاحتياطي وتنبيه التكلفة تجريبية للعرض فقط؛ تُحفظ في المتصفح دون إجراء اتصالات حقيقية.",
    "Note: Fallback rules and cost warnings are demo previews saved in this browser only — no live model calls occur."
  );

  renderMpModelCards();
  renderMpFallbackSection();
}

function openModelPickerSheet(initialTab = "models") {
  activeMpTab = initialTab;
  renderModelPickerSheetUI();
  openOverlay("sheet-model-picker");
}

/* ---------- ربط المدخلات والأحداث للخطوة 7 ---------- */
const mpSearchInputEl = document.getElementById("mp-search-input");
const mpClearSearchBtn = document.getElementById("btn-clear-mp-search");
const mpTempRangeEl = document.getElementById("mp-temp-range");
const mpTokensRangeEl = document.getElementById("mp-max-tokens-range");
const mpFbEnabledEl = document.getElementById("mp-fallback-enabled");
const mpFbSelectEl = document.getElementById("mp-fallback-select");

if (mpSearchInputEl) {
  mpSearchInputEl.addEventListener("input", () => {
    mpSearchQuery = mpSearchInputEl.value;
    if (mpClearSearchBtn) mpClearSearchBtn.hidden = !mpSearchQuery.length;
    renderMpModelCards();
  });
}

if (mpClearSearchBtn) {
  mpClearSearchBtn.addEventListener("click", () => {
    mpSearchQuery = "";
    if (mpSearchInputEl) {
      mpSearchInputEl.value = "";
      mpSearchInputEl.focus();
    }
    mpClearSearchBtn.hidden = true;
    renderMpModelCards();
  });
}

if (mpTempRangeEl) {
  mpTempRangeEl.addEventListener("input", () => {
    const val = Number(mpTempRangeEl.value);
    const out = document.getElementById("mp-temp-val");
    if (out) out.textContent = val.toFixed(1);
  });
}

if (mpTokensRangeEl) {
  mpTokensRangeEl.addEventListener("input", () => {
    const out = document.getElementById("mp-max-tokens-val");
    if (out) out.textContent = mpTokensRangeEl.value;
  });
}

if (mpFbEnabledEl) {
  mpFbEnabledEl.addEventListener("change", () => {
    appState.modelPicker.fallbackEnabled = Boolean(mpFbEnabledEl.checked);
    saveModelPickerState(appState.modelPicker);
    renderMpFallbackSection();
    syncModelPickerAcrossApp();
  });
}

if (mpFbSelectEl) {
  mpFbSelectEl.addEventListener("change", () => {
    appState.modelPicker.fallbackModelId = mpFbSelectEl.value;
    saveModelPickerState(appState.modelPicker);
    renderMpFallbackSection();
    syncModelPickerAcrossApp();
  });
}

document.addEventListener("change", (e) => {
  const ruleCb = e.target.closest("[data-mp-rule]");
  if (!ruleCb) return;
  const key = ruleCb.dataset.mpRule;
  appState.modelPicker.fallbackRules[key] = Boolean(ruleCb.checked);
  saveModelPickerState(appState.modelPicker);
});

// فتح النافذة السفلية عند الضغط على اسم النموذج العلوي في المحادثة (.model-pill)
document.addEventListener(
  "click",
  (e) => {
    const homePill = e.target.closest("#screen-home .model-pill");
    if (!homePill) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    openModelPickerSheet("models");
  },
  true
);

document.addEventListener("click", (e) => {
  const isEn = appState.lang === "en";

  if (e.target.closest('[data-action="open-model-picker"]')) {
    openModelPickerSheet("models");
    return;
  }

  const mpTabBtn = e.target.closest("[data-mp-tab]");
  if (mpTabBtn) {
    activeMpTab = mpTabBtn.dataset.mpTab;
    renderModelPickerSheetUI();
    return;
  }

  const provBtn = e.target.closest("[data-mp-provider]");
  if (provBtn) {
    mpProviderFilter = provBtn.dataset.mpProvider;
    renderModelPickerSheetUI();
    return;
  }

  const catBtn = e.target.closest("[data-mp-category]");
  if (catBtn) {
    mpCategoryFilter = catBtn.dataset.mpCategory;
    renderModelPickerSheetUI();
    return;
  }

  // اختيار نموذج من النافذة السفلية ← تحديث المحادثة وشاشة النماذج فورًا
  const selectBtn = e.target.closest("[data-mp-select]");
  if (selectBtn) {
    const modelId = selectBtn.dataset.mpSelect;
    const chosen = getPickerModelById(modelId);
    appState.modelPicker.selectedModelId = chosen.id;
    saveModelPickerState(appState.modelPicker);
    syncModelPickerAcrossApp();
    renderModelPickerSheetUI();
    closeOverlay("sheet-model-picker");
    showUiOnlyToast(
      isEn
        ? `Selected model: ${chosen.nameEn} (demo)`
        : `تم اختيار النموذج: ${chosen.nameAr} (تجريبي)`
    );
    return;
  }

  // حفظ الإعدادات المتقدمة
  if (e.target.closest('[data-action="mp-save-advanced"]')) {
    const tempVal = Number(document.getElementById("mp-temp-range")?.value);
    const tokVal = Number(document.getElementById("mp-max-tokens-range")?.value);
    const instVal = (
      document.getElementById("mp-instructions-input")?.value || ""
    ).trim();

    appState.modelPicker.temperature = Number.isFinite(tempVal) ? tempVal : 0.7;
    appState.modelPicker.maxTokens = Number.isFinite(tokVal) ? tokVal : 2048;
    appState.modelPicker.instructions = instVal;
    saveModelPickerState(appState.modelPicker);
    syncModelPickerAcrossApp();
    showUiOnlyToast(
      isEn
        ? "Advanced model settings saved (demo)"
        : "تم حفظ إعدادات النموذج المتقدمة"
    );
    return;
  }

  // إعادة الإعدادات المتقدمة للافتراضي
  if (e.target.closest('[data-action="mp-reset-advanced"]')) {
    appState.modelPicker.temperature = 0.7;
    appState.modelPicker.maxTokens = 2048;
    appState.modelPicker.instructions = "";
    saveModelPickerState(appState.modelPicker);
    const instEl = document.getElementById("mp-instructions-input");
    if (instEl) instEl.value = "";
    renderModelPickerSheetUI();
    syncModelPickerAcrossApp();
    showUiOnlyToast(
      isEn
        ? "Reset to default model settings"
        : "تمت إعادة إعدادات النموذج للافتراضي"
    );
    return;
  }

  // حفظ إعدادات النموذج الاحتياطي
  if (e.target.closest('[data-action="mp-save-fallback"]')) {
    saveModelPickerState(appState.modelPicker);
    syncModelPickerAcrossApp();
    showUiOnlyToast(
      isEn
        ? "Fallback model settings saved (demo)"
        : "تم حفظ إعدادات النموذج الاحتياطي"
    );
    return;
  }

  // مزامنة عكسية إذا اختار المستخدم بطاقة من شاشة النماذج (#screen-models) مباشرة
  const screenModelCard = e.target.closest("#screen-models .model-card");
  if (screenModelCard) {
    const txt = `${screenModelCard.textContent || ""} ${screenModelCard.dataset.modelId || ""}`;
    let matchedId = null;
    if (/(برو\s*2\.5|pro\s*2\.5)/i.test(txt)) matchedId = "pro-2.5";
    else if (/(فلاش\s*2\.5|flash\s*2\.5)/i.test(txt)) matchedId = "flash-2.5";
    else if (/1\.7b/i.test(txt)) matchedId = "local-1.7b";
    else if (/0\.6b/i.test(txt)) matchedId = "local-0.6b";

    if (matchedId) {
      appState.modelPicker.selectedModelId = matchedId;
      saveModelPickerState(appState.modelPicker);
      requestAnimationFrame(() => {
        syncModelPickerAcrossApp();
      });
    }
    return;
  }

  // مزامنة الترجمة عند تبديل اللغة
  if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
    syncModelPickerAcrossApp();
    renderModelPickerSheetUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("sheet-model-picker");
  }
});

syncModelPickerAcrossApp();

/* =========================================================
   الخطوة 8: مجموعات الأدوات الأربعة + متجر الإضافات + صفحة التفاصيل والأذونات الفردية
   ========================================================= */
const TOOLS_HUB_STORAGE_KEY = "mooni_tools_hub_v8";

const TOOL_GROUPS_META = [
  { id: "phone", titleAr: "أدوات الهاتف", titleEn: "Phone Tools", badgeCls: "pill-tag--green" },
  { id: "system", titleAr: "النظام", titleEn: "System", badgeCls: "pill-tag--blue" },
  { id: "internet", titleAr: "الإنترنت", titleEn: "Internet", badgeCls: "pill-tag--cyan" },
  { id: "connections", titleAr: "الاتصالات", titleEn: "Integrations", badgeCls: "pill-tag--purple" },
];

const TOOLS_CATALOG = [
  // 1. أدوات الهاتف
  {
    id: "phone_screen_read", group: "phone", version: "1.4.0",
    nameAr: "قراءة الشاشة", nameEn: "Screen Reader",
    devAr: "فريق mooni • محلي", devEn: "mooni Core • Local",
    descAr: "قراءة عناصر الشاشة الحالية ونصوصها لفهم السياق قبل تنفيذ أي خطوة.",
    descEn: "Reads current screen elements and text to understand context before acting.",
    defaultInstalled: true, defaultEnabled: true,
    perms: [
      { id: "p_a11y", nameAr: "خدمة إمكانية الوصول", nameEn: "Accessibility Service" },
      { id: "p_screen", nameAr: "قراءة محتوى النافذة النشطة", nameEn: "Read Active Window" },
    ],
    changelog: [
      { ver: "v1.4.0", ar: "تحسين قراءة القوائم الطويلة وتقليل استهلاك البطارية.", en: "Improved long-list reading and reduced battery usage." },
      { ver: "v1.2.0", ar: "دعم أفضل للنصوص العربية واتجاه RTL.", en: "Better Arabic text and RTL layout support." },
    ],
  },
  {
    id: "phone_open_apps", group: "phone", version: "1.2.1",
    nameAr: "فتح التطبيقات", nameEn: "Open Apps",
    devAr: "فريق mooni • محلي", devEn: "mooni Core • Local",
    descAr: "تشغيل التطبيقات المثبّتة على الهاتف والانتقال السريع بينها عند الطلب.",
    descEn: "Launches installed phone apps and switches between them on request.",
    defaultInstalled: true, defaultEnabled: true,
    perms: [
      { id: "p_launch", nameAr: "الاستعلام عن التطبيقات وفتحها", nameEn: "Query & Launch Apps" },
    ],
    changelog: [
      { ver: "v1.2.1", ar: "إضافة تحقق من وجود التطبيق قبل الفتح.", en: "Added app existence check before launching." },
    ],
  },
  {
    id: "phone_tap_type", group: "phone", version: "1.3.0",
    nameAr: "لمس وكتابة", nameEn: "Tap & Type",
    devAr: "فريق mooni • محلي", devEn: "mooni Core • Local",
    descAr: "النقر على الأزرار وكتابة النصوص داخل حقول التطبيقات مع تأكيد مسبق.",
    descEn: "Taps buttons and types into app fields with prior confirmation.",
    defaultInstalled: true, defaultEnabled: false,
    perms: [
      { id: "p_gesture", nameAr: "تنفيذ إيماءات اللمس", nameEn: "Perform Touch Gestures" },
      { id: "p_input", nameAr: "إدخال النص في الحقول", nameEn: "Type Text into Fields" },
    ],
    changelog: [
      { ver: "v1.3.0", ar: "إضافة إبراز بصري للعنصر قبل النقر.", en: "Added visual highlight before tapping elements." },
    ],
  },
  {
    id: "phone_notifications", group: "phone", version: "1.1.0",
    nameAr: "إشعارات", nameEn: "Notifications",
    devAr: "فريق mooni • محلي", devEn: "mooni Core • Local",
    descAr: "قراءة التنبيهات الواردة لتلخيصها وتجهيز ردود مقترحة دون إرسال تلقائي.",
    descEn: "Reads incoming alerts to summarize them and draft replies without auto-sending.",
    defaultInstalled: false, defaultEnabled: false,
    perms: [
      { id: "p_notif_read", nameAr: "الوصول للإشعارات الواردة", nameEn: "Read Incoming Notifications" },
    ],
    changelog: [
      { ver: "v1.1.0", ar: "دعم تجميع الإشعارات حسب التطبيق.", en: "Added grouping notifications by app." },
    ],
  },

  // 2. النظام
  {
    id: "sys_files", group: "system", version: "2.0.0",
    nameAr: "ملفات", nameEn: "Files",
    devAr: "فريق mooni • محلي", devEn: "mooni Core • Local",
    descAr: "تصفح وقراءة وتنظيم ملفات مساحة العمل مع القراءة قبل الكتابة.",
    descEn: "Browse, read, and organize workspace files with read-before-write safety.",
    defaultInstalled: true, defaultEnabled: true,
    perms: [
      { id: "p_fs_read", nameAr: "قراءة ملفات مساحة العمل", nameEn: "Read Workspace Files" },
      { id: "p_fs_write", nameAr: "تعديل وإنشاء الملفات", nameEn: "Modify & Create Files" },
    ],
    changelog: [
      { ver: "v2.0.0", ar: "إضافة معاينة الفروقات قبل حفظ أي تعديل.", en: "Added diff preview before saving edits." },
    ],
  },
  {
    id: "sys_terminal", group: "system", version: "1.5.0",
    nameAr: "طرفية", nameEn: "Terminal",
    devAr: "فريق mooni • محلي", devEn: "mooni Core • Local",
    descAr: "تشغيل أوامر سطر الأوامر داخل بيئة معزولة بمهلة زمنية محددة.",
    descEn: "Runs shell commands inside a bounded environment with timeout limits.",
    defaultInstalled: true, defaultEnabled: true,
    perms: [
      { id: "p_shell_exec", nameAr: "تنفيذ أوامر الطرفية", nameEn: "Execute Shell Commands" },
      { id: "p_shell_env", nameAr: "قراءة متغيرات الجلسة", nameEn: "Read Session Environment" },
    ],
    changelog: [
      { ver: "v1.5.0", ar: "تفعيل مهلة 15 ثانية ووضع القراءة الآمنة.", en: "Enabled 15s timeout and safe read mode." },
    ],
  },
  {
    id: "sys_python", group: "system", version: "1.0.2",
    nameAr: "بايثون", nameEn: "Python",
    devAr: "مجتمع mooni • مفتوح المصدر", devEn: "mooni Community • Open Source",
    descAr: "تنفيذ سكربتات بايثون خفيفة للحسابات وتحليل الجداول والبيانات.",
    descEn: "Runs lightweight Python scripts for calculations and data analysis.",
    defaultInstalled: false, defaultEnabled: false,
    perms: [
      { id: "p_py_run", nameAr: "تشغيل مفسّر بايثون المحلي", nameEn: "Run Local Python Runtime" },
      { id: "p_py_tmp", nameAr: "كتابة ملفات مؤقتة للنتائج", nameEn: "Write Temporary Output Files" },
    ],
    changelog: [
      { ver: "v1.0.2", ar: "دعم تنسيق الجداول وتصدير CSV.", en: "Added table formatting and CSV export." },
    ],
  },

  // 3. الإنترنت
  {
    id: "net_search", group: "internet", version: "1.6.0",
    nameAr: "بحث", nameEn: "Web Search",
    devAr: "فريق mooni • سحابي", devEn: "mooni Core • Cloud",
    descAr: "البحث في الإنترنت عن معلومات حديثة مع إرفاق المصادر والروابط.",
    descEn: "Searches the web for recent information with cited links.",
    defaultInstalled: true, defaultEnabled: true,
    perms: [
      { id: "p_net_query", nameAr: "إرسال استعلامات البحث عبر الإنترنت", nameEn: "Send Web Search Queries" },
    ],
    changelog: [
      { ver: "v1.6.0", ar: "إضافة نمط البحث المقتصد لبيانات الهاتف.", en: "Added data-saver search mode." },
    ],
  },
  {
    id: "net_open_sites", group: "internet", version: "1.1.4",
    nameAr: "فتح مواقع", nameEn: "Open Websites",
    devAr: "فريق mooni • سحابي", devEn: "mooni Core • Cloud",
    descAr: "فتح الروابط وصفحات الويب ومعاينة محتواها النصي بأمان.",
    descEn: "Opens web URLs and safely previews their text content.",
    defaultInstalled: true, defaultEnabled: false,
    perms: [
      { id: "p_http_get", nameAr: "جلب صفحات الويب (HTTP/HTTPS)", nameEn: "Fetch Web Pages (HTTP/HTTPS)" },
    ],
    changelog: [
      { ver: "v1.1.4", ar: "حظر الروابط غير الآمنة تلقائيًا.", en: "Blocked unsafe URL schemes automatically." },
    ],
  },
  {
    id: "net_extract", group: "internet", version: "1.2.0",
    nameAr: "استخراج", nameEn: "Web Extract",
    devAr: "مجتمع mooni • سحابي", devEn: "mooni Community • Cloud",
    descAr: "استخراج الجداول والنقاط الرئيسية من المقالات والصفحات الطويلة.",
    descEn: "Extracts tables and structured key points from long web pages.",
    defaultInstalled: false, defaultEnabled: false,
    perms: [
      { id: "p_dom_parse", nameAr: "قراءة وتحليل بنية الصفحة", nameEn: "Parse Page Structure" },
      { id: "p_net_dl", nameAr: "استهلاك بيانات الشبكة للاستخراج", nameEn: "Use Network Data for Extraction" },
    ],
    changelog: [
      { ver: "v1.2.0", ar: "تنظيف القوائم والإعلانات قبل التلخيص.", en: "Strips navigation clutter before summarizing." },
    ],
  },

  // 4. الاتصالات
  {
    id: "conn_mcp", group: "connections", version: "1.3.2",
    nameAr: "MCP", nameEn: "MCP Bridge",
    devAr: "بروتوكول مفتوح • محلي/سحابي", devEn: "Open Protocol • Local/Cloud",
    descAr: "ربط خوادم وأدوات Model Context Protocol المحلية أو البعيدة بأمان.",
    descEn: "Connects local or remote Model Context Protocol tool servers securely.",
    defaultInstalled: false, defaultEnabled: false,
    perms: [
      { id: "p_mcp_conn", nameAr: "الاتصال بخوادم MCP المصرّح بها", nameEn: "Connect to Approved MCP Servers" },
      { id: "p_mcp_call", nameAr: "استدعاء أدوات خارجية عبر MCP", nameEn: "Invoke External MCP Tools" },
    ],
    changelog: [
      { ver: "v1.3.2", ar: "دعم قوائم الأدوات الديناميكية وفحص الاتصال.", en: "Added dynamic tool discovery and health check." },
    ],
  },
  {
    id: "conn_email", group: "connections", version: "1.0.5",
    nameAr: "بريد", nameEn: "Email",
    devAr: "تكاملات mooni", devEn: "mooni Integrations",
    descAr: "تلخيص الرسائل الواردة وتجهيز مسودات الردود مع تأكيد قبل الإرسال.",
    descEn: "Summarizes inbox messages and drafts replies with send confirmation.",
    defaultInstalled: false, defaultEnabled: false,
    perms: [
      { id: "p_mail_read", nameAr: "قراءة رسائل البريد", nameEn: "Read Email Messages" },
      { id: "p_mail_send", nameAr: "إنشاء وإرسال الرسائل", nameEn: "Draft & Send Emails" },
    ],
    changelog: [
      { ver: "v1.0.5", ar: "إلزام وضع المسودة قبل الإرسال النهائي.", en: "Enforced draft mode before final send." },
    ],
  },
  {
    id: "conn_calendar", group: "connections", version: "1.2.0",
    nameAr: "تقويم", nameEn: "Calendar",
    devAr: "تكاملات mooni", devEn: "mooni Integrations",
    descAr: "عرض المواعيد القادمة واقتراح أوقات فراغ وتنظيم التذكيرات اليومية.",
    descEn: "Views upcoming events, finds free slots, and organizes daily reminders.",
    defaultInstalled: true, defaultEnabled: true,
    perms: [
      { id: "p_cal_read", nameAr: "قراءة المواعيد والتقويم", nameEn: "Read Calendar Events" },
      { id: "p_cal_write", nameAr: "إضافة وتعديل التذكيرات", nameEn: "Add & Edit Reminders" },
    ],
    changelog: [
      { ver: "v1.2.0", ar: "إضافة تنبيه تعارض المواعيد.", en: "Added schedule conflict detection." },
    ],
  },
  {
    id: "conn_cloud_storage", group: "connections", version: "1.1.0",
    nameAr: "تخزين سحابي", nameEn: "Cloud Storage",
    devAr: "تكاملات mooni", devEn: "mooni Integrations",
    descAr: "الوصول لمستنداتك السحابية ومزامنة تقارير المهام عند الطلب.",
    descEn: "Accesses your cloud documents and syncs task reports on demand.",
    defaultInstalled: false, defaultEnabled: false,
    perms: [
      { id: "p_cloud_read", nameAr: "قراءة ملفات التخزين السحابي", nameEn: "Read Cloud Drive Files" },
      { id: "p_cloud_upload", nameAr: "رفع ملفات جديدة للسحابة", nameEn: "Upload Files to Cloud" },
    ],
    changelog: [
      { ver: "v1.1.0", ar: "تحسين تحديد المجلدات المسموح بالوصول لها.", en: "Improved scoped folder access." },
    ],
  },
];

function buildDefaultToolsHubState() {
  const states = {};
  TOOLS_CATALOG.forEach((t) => {
    states[t.id] = {
      installed: Boolean(t.defaultInstalled),
      enabled: Boolean(t.defaultInstalled && t.defaultEnabled),
      grantedPerms: {}, // ممنوع منح أي إذن تلقائيًا
      allowedAgents: ["agent_main"],
    };
  });
  return states;
}

function readSavedToolsHubState() {
  const defaults = buildDefaultToolsHubState();
  try {
    const raw = localStorage.getItem(TOOLS_HUB_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaults;
    TOOLS_CATALOG.forEach((t) => {
      const saved = parsed[t.id];
      if (saved && typeof saved === "object") {
        defaults[t.id] = {
          installed: Boolean(saved.installed),
          enabled: Boolean(saved.installed && saved.enabled),
          grantedPerms:
            saved.grantedPerms && typeof saved.grantedPerms === "object"
              ? saved.grantedPerms
              : {},
          allowedAgents: Array.isArray(saved.allowedAgents)
            ? saved.allowedAgents
            : ["agent_main"],
        };
      }
    });
  } catch (_) {}
  return defaults;
}

function saveToolsHubState(stateMap) {
  try {
    localStorage.setItem(TOOLS_HUB_STORAGE_KEY, JSON.stringify(stateMap));
  } catch (_) {}
}

appState.toolsHub = readSavedToolsHubState();
let activeToolsHubTab = "groups"; // groups | store
let storeSearchQuery = "";
let activeToolDetailsId = TOOLS_CATALOG[0].id;

function getToolById(id) {
  return TOOLS_CATALOG.find((t) => t.id === id) || TOOLS_CATALOG[0];
}

function getToolGrantedCount(tool, state) {
  return tool.perms.filter((p) => Boolean(state.grantedPerms[p.id])).length;
}

function buildToolCardElement(tool, isEn, showGroupBadge) {
  const st = appState.toolsHub[tool.id];
  const groupMeta = TOOL_GROUPS_META.find((g) => g.id === tool.group);
  const grantedCnt = getToolGrantedCount(tool, st);
  const totalPerms = tool.perms.length;

  const card = document.createElement("article");
  card.className = "tool-item-card glass-surface";

  let statusCls = "pill-tag";
  let statusTxt = isEn ? "Not Installed" : "غير مثبّتة";
  if (st.installed && st.enabled) {
    statusCls = "pill-tag pill-tag--green";
    statusTxt = isEn ? "Active" : "مفعّلة";
  } else if (st.installed) {
    statusCls = "pill-tag pill-tag--amber";
    statusTxt = isEn ? "Disabled" : "معطّلة";
  }

  const top = document.createElement("div");
  top.className = "tool-item-card__top";

  const infoBtn = document.createElement("button");
  infoBtn.type = "button";
  infoBtn.className = "tool-item-card__info";
  infoBtn.dataset.openToolDetails = tool.id;
  infoBtn.innerHTML =
    `<strong class="tool-item-card__name">${isEn ? tool.nameEn : tool.nameAr}</strong>` +
    `<span class="tool-item-card__desc">${isEn ? tool.descEn : tool.descAr}</span>`;

  const statusPill = document.createElement("span");
  statusPill.className = statusCls;
  statusPill.textContent = statusTxt;

  top.append(infoBtn, statusPill);

  const meta = document.createElement("div");
  meta.className = "tool-item-card__meta";

  if (showGroupBadge && groupMeta) {
    const grp = document.createElement("span");
    grp.className = `pill-tag ${groupMeta.badgeCls}`;
    grp.textContent = isEn ? groupMeta.titleEn : groupMeta.titleAr;
    meta.appendChild(grp);
  }

  const permsPill = document.createElement("span");
  permsPill.className = grantedCnt > 0 ? "pill-tag pill-tag--cyan" : "pill-tag";
  permsPill.textContent = isEn
    ? `Permissions: ${grantedCnt}/${totalPerms}`
    : `الأذونات: ${grantedCnt}/${totalPerms}`;

  const devPill = document.createElement("span");
  devPill.className = "pill-tag";
  devPill.textContent = isEn ? tool.devEn : tool.devAr;

  meta.append(permsPill, devPill);

  const actions = document.createElement("div");
  actions.className = "tool-item-card__actions";

  const detBtn = document.createElement("button");
  detBtn.type = "button";
  detBtn.className = "soft-btn";
  detBtn.dataset.openToolDetails = tool.id;
  detBtn.textContent = isEn ? "Details & Permissions" : "التفاصيل والأذونات";

  const actBtn = document.createElement("button");
  actBtn.type = "button";
  if (!st.installed) {
    actBtn.className = "primary-btn primary-btn--xs";
    actBtn.dataset.toolQuickInstall = tool.id;
    actBtn.textContent = isEn ? "Install" : "تثبيت";
  } else {
    actBtn.className = st.enabled ? "soft-btn soft-btn--danger" : "primary-btn primary-btn--xs";
    actBtn.dataset.toolQuickToggle = tool.id;
    actBtn.textContent = st.enabled
      ? isEn ? "Disable" : "تعطيل"
      : isEn ? "Enable" : "تفعيل";
  }

  actions.append(detBtn, actBtn);
  card.append(top, meta, actions);
  return card;
}

function renderToolsHubUI() {
  const isEn = appState.lang === "en";
  const setTxt = (id, ar, en) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  };

  setTxt("plus-tools-label", "أدوات", "Tools");
  setTxt("tools-rule-title", "قاعدة الأمان: الأذونات منفصلة عن التثبيت", "Safety Rule: Permissions Are Separate from Install");
  setTxt(
    "tools-rule-text",
    "تثبيت أي أداة أو إضافة لا يمنحها أي صلاحية تلقائيًا — كل إذن يتطلب موافقة فردية منفصلة من صفحة التفاصيل.",
    "Installing a tool never grants permissions automatically — each permission requires individual approval on its details page."
  );
  setTxt("tools-tab-groups", "مجموعات الأدوات", "Tool Groups");
  setTxt("tools-tab-store", "متجر الإضافات", "Extensions Store");
  setTxt(
    "tools-hub-demo-note",
    "ملحوظة: مجموعات الأدوات ومتجر الإضافات والأذونات الفردية تجريبية للعرض فقط؛ تُحفظ محليًا في هذا المتصفح ولا يتم تشغيل أدوات حقيقية على الهاتف بعد.",
    "Note: Tool groups, store items, and individual permissions are demo previews saved locally in this browser — no real device tools run yet."
  );
  setTxt(
    "extensions-legacy-summary",
    "الإضافات الكلاسيكية والأدوات المخصصة",
    "Classic Extensions & Custom Tools"
  );

  document.querySelectorAll("[data-tools-tab]").forEach((btn) => {
    const act = btn.dataset.toolsTab === activeToolsHubTab;
    btn.classList.toggle("is-active", act);
    btn.setAttribute("aria-selected", String(act));
  });
  document.querySelectorAll("[data-tools-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.toolsPanel !== activeToolsHubTab;
  });

  // التبويب 1: 4 مجموعات أدوات
  const groupsContainer = document.getElementById("tools-groups-container");
  if (groupsContainer) {
    groupsContainer.innerHTML = "";
    TOOL_GROUPS_META.forEach((grp) => {
      const items = TOOLS_CATALOG.filter((t) => t.group === grp.id);
      const block = document.createElement("div");
      block.className = "tools-group-block";

      const head = document.createElement("div");
      head.className = "tools-group-head";
      head.innerHTML =
        `<div class="section-label">${isEn ? grp.titleEn : grp.titleAr}</div>` +
        `<span class="pill-tag ${grp.badgeCls}">${items.length}</span>`;

      block.appendChild(head);
      items.forEach((tool) => {
        block.appendChild(buildToolCardElement(tool, isEn, false));
      });
      groupsContainer.appendChild(block);
    });
  }

  // التبويب 2: متجر الإضافات
  const searchEl = document.getElementById("store-search-input");
  const clearBtn = document.getElementById("btn-clear-store-search");
  if (searchEl) {
    searchEl.placeholder = isEn
      ? "Search extensions & tools store..."
      : "ابحث في متجر الإضافات والأدوات...";
  }
  if (clearBtn) clearBtn.hidden = !storeSearchQuery.length;

  const storeList = document.getElementById("store-cards-list");
  const storeEmpty = document.getElementById("store-empty-state");
  if (storeList) {
    const norm =
      typeof normalizeSearchText === "function"
        ? normalizeSearchText
        : (s) => (s || "").toLowerCase().trim();
    const q = norm(storeSearchQuery);

    const matched = TOOLS_CATALOG.filter((t) => {
      if (!q) return true;
      const grp = TOOL_GROUPS_META.find((g) => g.id === t.group);
      const hay = norm(
        `${t.nameAr} ${t.nameEn} ${t.descAr} ${t.descEn} ${t.devAr} ${t.devEn} ${grp ? grp.titleAr + " " + grp.titleEn : ""}`
      );
      return hay.includes(q);
    });

    storeList.innerHTML = "";
    matched.forEach((tool) => {
      storeList.appendChild(buildToolCardElement(tool, isEn, true));
    });

    if (storeEmpty) {
      storeEmpty.hidden = matched.length > 0;
      storeEmpty.textContent = isEn
        ? "No matching tools or extensions found."
        : "لا توجد أدوات أو إضافات مطابقة لبحثك.";
    }
  }
}

/* ---------- شاشة تفاصيل الأداة / الإضافة ---------- */
function renderToolDetailsScreen() {
  const tool = getToolById(activeToolDetailsId);
  const st = appState.toolsHub[tool.id];
  const groupMeta = TOOL_GROUPS_META.find((g) => g.id === tool.group);
  const isEn = appState.lang === "en";

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  setTxt("td-top-title", isEn ? "Tool Details" : "تفاصيل الأداة");
  setTxt("td-name", isEn ? tool.nameEn : tool.nameAr);
  setTxt("td-version-badge", `v${tool.version}`);
  setTxt(
    "td-dev-line",
    isEn ? `Developer / Source: ${tool.devEn}` : `المطوّر / المصدر: ${tool.devAr}`
  );
  setTxt("td-func-label", isEn ? "Function" : "الوظيفة");
  setTxt("td-func-text", isEn ? tool.descEn : tool.descAr);
  setTxt("td-perms-label", isEn ? "Required Permissions" : "الأذونات المطلوبة");
  setTxt(
    "td-perms-rule",
    isEn
      ? "Each permission must be approved individually; installing never auto-grants any permission."
      : "كل إذن يُمنح أو يُلغى بموافقة فردية منفصلة؛ التثبيت لا يمنح أي إذن تلقائيًا."
  );
  setTxt("td-agents-label", isEn ? "Allowed Agents" : "الوكلاء المسموح لهم");
  setTxt("td-changelog-label", isEn ? "Changelog" : "سجل التغييرات");
  setTxt(
    "td-demo-note",
    isEn
      ? "Note: Tool installation, individual permissions, and allowed agents are demo previews saved in this browser only."
      : "ملحوظة: تثبيت الأداة ومنح أذوناتها الفردية وتخصيص الوكلاء تجريبي للعرض فقط؛ تُحفظ الاختيارات في المتصفح دون تشغيل فعلي على الهاتف."
  );

  const grpBadge = document.getElementById("td-group-badge");
  if (grpBadge && groupMeta) {
    grpBadge.className = `pill-tag ${groupMeta.badgeCls}`;
    grpBadge.textContent = isEn ? groupMeta.titleEn : groupMeta.titleAr;
  }

  const statusBadge = document.getElementById("td-status-badge");
  if (statusBadge) {
    if (!st.installed) {
      statusBadge.className = "pill-tag";
      statusBadge.textContent = isEn ? "Not Installed" : "غير مثبّتة";
    } else if (st.enabled) {
      statusBadge.className = "pill-tag pill-tag--green";
      statusBadge.textContent = isEn ? "Installed • Active" : "مثبّتة • مفعّلة";
    } else {
      statusBadge.className = "pill-tag pill-tag--amber";
      statusBadge.textContent = isEn ? "Installed • Disabled" : "مثبّتة • معطّلة";
    }
  }

  const installBtn = document.getElementById("btn-td-install");
  const enableBtn = document.getElementById("btn-td-enable");
  if (installBtn) {
    installBtn.className = st.installed ? "soft-btn soft-btn--danger" : "primary-btn";
    installBtn.textContent = st.installed
      ? isEn ? "Uninstall" : "إلغاء التثبيت"
      : isEn ? "Install" : "تثبيت";
  }
  if (enableBtn) {
    enableBtn.hidden = !st.installed;
    enableBtn.className = st.enabled ? "soft-btn" : "primary-btn";
    enableBtn.textContent = st.enabled
      ? isEn ? "Disable" : "تعطيل"
      : isEn ? "Enable" : "تفعيل";
  }

  // الأذونات المطلوبة — كل إذن بزر موافقة فردي لوحده
  const permsList = document.getElementById("td-perms-list");
  if (permsList) {
    permsList.innerHTML = "";
    tool.perms.forEach((p) => {
      const granted = Boolean(st.grantedPerms[p.id]);
      const row = document.createElement("div");
      row.className = "list-row list-row--static";
      row.innerHTML =
        '<span class="list-row__content">' +
          `<span class="list-row__title">${isEn ? p.nameEn : p.nameAr}</span>` +
          `<span class="list-row__subtitle">${granted ? (isEn ? "Approved individually" : "ممنوح بموافقة فردية") : (isEn ? "Not granted — requires individual approval" : "غير ممنوح — يتطلب موافقة فردية")}</span>` +
        "</span>" +
        `<button type="button" class="${granted ? "soft-btn soft-btn--danger" : "primary-btn primary-btn--xs"}" data-td-perm-toggle="${p.id}">` +
          `${granted ? (isEn ? "Revoke" : "إلغاء") : (isEn ? "Approve" : "موافقة")}` +
        "</button>";
      permsList.appendChild(row);
    });
  }

  // الوكلاء المسموح لهم
  const agentsListEl = document.getElementById("td-agents-list");
  if (agentsListEl) {
    agentsListEl.innerHTML = "";
    const agents =
      Array.isArray(appState.agents) && appState.agents.length
        ? appState.agents
        : [{ id: "agent_main", name: "المساعد الرئيسي", nameEn: "Main Assistant" }];

    agents.forEach((ag) => {
      const allowed = st.allowedAgents.includes(ag.id);
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `td-agent-chip${allowed ? " is-allowed" : ""}`;
      chip.dataset.tdAgentToggle = ag.id;
      chip.setAttribute("aria-pressed", String(allowed));
      const agName =
        typeof getAgentDisplayName === "function"
          ? getAgentDisplayName(ag)
          : isEn && ag.nameEn ? ag.nameEn : ag.name;
      chip.textContent = `${allowed ? "✓ " : "+ "}${agName}`;
      agentsListEl.appendChild(chip);
    });
  }

  // سجل التغييرات
  const chList = document.getElementById("td-changelog-list");
  if (chList) {
    chList.innerHTML = "";
    tool.changelog.forEach((entry) => {
      const li = document.createElement("li");
      li.className = "td-changelog-item";
      li.innerHTML =
        `<span class="td-changelog-item__ver" dir="ltr">${entry.ver}</span>` +
        `<span class="td-changelog-item__note">${isEn ? entry.en : entry.ar}</span>`;
      chList.appendChild(li);
    });
  }
}

/* ---------- ربط المدخلات والأحداث للخطوة 8 ---------- */
const storeSearchInputEl = document.getElementById("store-search-input");
const clearStoreSearchBtn = document.getElementById("btn-clear-store-search");

if (storeSearchInputEl) {
  storeSearchInputEl.addEventListener("input", () => {
    storeSearchQuery = storeSearchInputEl.value;
    if (clearStoreSearchBtn) clearStoreSearchBtn.hidden = !storeSearchQuery.length;
    renderToolsHubUI();
  });
}

if (clearStoreSearchBtn) {
  clearStoreSearchBtn.addEventListener("click", () => {
    storeSearchQuery = "";
    if (storeSearchInputEl) {
      storeSearchInputEl.value = "";
      storeSearchInputEl.focus();
    }
    clearStoreSearchBtn.hidden = true;
    renderToolsHubUI();
  });
}

document.addEventListener("click", (e) => {
  const isEn = appState.lang === "en";

  const tabBtn = e.target.closest("[data-tools-tab]");
  if (tabBtn) {
    activeToolsHubTab = tabBtn.dataset.toolsTab;
    renderToolsHubUI();
    return;
  }

  // فتح صفحة تفاصيل أداة/إضافة
  const openDetBtn = e.target.closest("[data-open-tool-details]");
  if (openDetBtn) {
    activeToolDetailsId = openDetBtn.dataset.openToolDetails;
    renderToolDetailsScreen();
    navigateTo("tool-details");
    if (typeof syncBottomNavUI === "function") syncBottomNavUI();
    return;
  }

  // تثبيت سريع (لا يمنح أي إذن تلقائيًا)
  const quickInstBtn = e.target.closest("[data-tool-quick-install]");
  if (quickInstBtn) {
    const id = quickInstBtn.dataset.toolQuickInstall;
    const st = appState.toolsHub[id];
    if (!st) return;
    st.installed = true;
    st.enabled = true;
    saveToolsHubState(appState.toolsHub);
    renderToolsHubUI();
    showUiOnlyToast(
      isEn
        ? "Installed (demo) — permissions remain off until approved individually"
        : "تم التثبيت (تجريبي) — الأذونات تبقى مغلقة حتى توافق على كل إذن لوحده"
    );
    return;
  }

  // تفعيل / تعطيل سريع
  const quickToggleBtn = e.target.closest("[data-tool-quick-toggle]");
  if (quickToggleBtn) {
    const id = quickToggleBtn.dataset.toolQuickToggle;
    const st = appState.toolsHub[id];
    if (!st || !st.installed) return;
    st.enabled = !st.enabled;
    saveToolsHubState(appState.toolsHub);
    renderToolsHubUI();
    showUiOnlyToast(
      st.enabled
        ? isEn ? "Tool enabled (demo)" : "تم تفعيل الأداة (تجريبي)"
        : isEn ? "Tool disabled (demo)" : "تم تعطيل الأداة"
    );
    return;
  }

  // أزرار صفحة تفاصيل الأداة (تثبيت / إلغاء تثبيت / تفعيل / تعطيل)
  if (e.target.closest('[data-action="td-toggle-install"]')) {
    const st = appState.toolsHub[activeToolDetailsId];
    if (!st) return;
    if (st.installed) {
      st.installed = false;
      st.enabled = false;
      st.grantedPerms = {};
      showUiOnlyToast(isEn ? "Tool uninstalled & permissions cleared" : "تم إلغاء التثبيت وإلغاء الأذونات");
    } else {
      st.installed = true;
      st.enabled = true;
      showUiOnlyToast(
        isEn
          ? "Installed (demo) — approve each permission individually below"
          : "تم التثبيت (تجريبي) — وافق على كل إذن بالأسفل على حدة"
      );
    }
    saveToolsHubState(appState.toolsHub);
    renderToolDetailsScreen();
    renderToolsHubUI();
    return;
  }

  if (e.target.closest('[data-action="td-toggle-enable"]')) {
    const st = appState.toolsHub[activeToolDetailsId];
    if (!st || !st.installed) return;
    st.enabled = !st.enabled;
    saveToolsHubState(appState.toolsHub);
    renderToolDetailsScreen();
    renderToolsHubUI();
    showUiOnlyToast(
      st.enabled
        ? isEn ? "Tool enabled (demo)" : "تم تفعيل الأداة"
        : isEn ? "Tool disabled (demo)" : "تم تعطيل الأداة"
    );
    return;
  }

  // موافقة / إلغاء فردي لإذن واحد فقط
  const permBtn = e.target.closest("[data-td-perm-toggle]");
  if (permBtn) {
    const permId = permBtn.dataset.tdPermToggle;
    const st = appState.toolsHub[activeToolDetailsId];
    if (!st) return;
    const nextVal = !st.grantedPerms[permId];
    st.grantedPerms[permId] = nextVal;
    saveToolsHubState(appState.toolsHub);
    renderToolDetailsScreen();
    renderToolsHubUI();
    showUiOnlyToast(
      nextVal
        ? isEn ? "Permission approved individually (demo)" : "تمت الموافقة على هذا الإذن (تجريبي)"
        : isEn ? "Permission revoked" : "تم إلغاء هذا الإذن"
    );
    return;
  }

  // تبديل الوكلاء المسموح لهم
  const agentBtn = e.target.closest("[data-td-agent-toggle]");
  if (agentBtn) {
    const agId = agentBtn.dataset.tdAgentToggle;
    const st = appState.toolsHub[activeToolDetailsId];
    if (!st) return;
    if (st.allowedAgents.includes(agId)) {
      st.allowedAgents = st.allowedAgents.filter((id) => id !== agId);
    } else {
      st.allowedAgents.push(agId);
    }
    saveToolsHubState(appState.toolsHub);
    renderToolDetailsScreen();
    return;
  }

  // مزامنة الترجمة عند تبديل اللغة
  if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
    renderToolsHubUI();
    renderToolDetailsScreen();
  }
});

renderToolsHubUI();

/* =========================================================
   الخطوة 9: تنظيم الإعدادات في 11 مجموعة + الشاشات التجريبية (الاستخدام/الاشتراك/الإشعارات)
   ========================================================= */
const SETTINGS_V9_STORAGE_KEY = "mooni_settings_v9";

function getDefaultSettingsV9State() {
  return {
    notifApprovals: true,
    notifCompleted: true,
    notifAutoSchedule: false,
    usageMessages: 38,
    usageTokensK: 42.6,
    usageCost: 0.14,
    subscriptionPlan: "free_demo", // free_demo | plus_demo
  };
}

function readSavedSettingsV9State() {
  const def = getDefaultSettingsV9State();
  try {
    const raw = localStorage.getItem(SETTINGS_V9_STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    if (!p || typeof p !== "object") return def;
    return {
      notifApprovals: typeof p.notifApprovals === "boolean" ? p.notifApprovals : def.notifApprovals,
      notifCompleted: typeof p.notifCompleted === "boolean" ? p.notifCompleted : def.notifCompleted,
      notifAutoSchedule: typeof p.notifAutoSchedule === "boolean" ? p.notifAutoSchedule : def.notifAutoSchedule,
      usageMessages: Number.isFinite(Number(p.usageMessages)) ? Number(p.usageMessages) : def.usageMessages,
      usageTokensK: Number.isFinite(Number(p.usageTokensK)) ? Number(p.usageTokensK) : def.usageTokensK,
      usageCost: Number.isFinite(Number(p.usageCost)) ? Number(p.usageCost) : def.usageCost,
      subscriptionPlan: p.subscriptionPlan === "plus_demo" ? "plus_demo" : "free_demo",
    };
  } catch (_) {
    return def;
  }
}

function saveSettingsV9State(st) {
  try {
    localStorage.setItem(SETTINGS_V9_STORAGE_KEY, JSON.stringify(st));
  } catch (_) {}
}

appState.settingsV9 = readSavedSettingsV9State();

function syncSettingsV9UI() {
  const isEn = appState.lang === "en";
  const st = appState.settingsV9;
  const setTxt = (id, ar, en) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  };

  // 1. عناوين المجموعات الـ 11 بالترتيب المطلوب
  setTxt("sg-label-account", "الحساب", "Account");
  setTxt("sg-label-models", "النماذج والمزوّدون", "Models & Providers");
  setTxt("sg-label-agent-tools", "الوكيل والأدوات", "Agent & Tools");
  setTxt("sg-label-security", "الأمان والخصوصية", "Security & Privacy");
  setTxt("sg-label-memory", "الذاكرة والملفات", "Memory & Files");
  setTxt("sg-label-appearance", "المظهر", "Appearance");
  setTxt("sg-label-language", "اللغة وإمكانية الوصول", "Language & Accessibility");
  setTxt("sg-label-notifications", "الإشعارات والأتمتة", "Notifications & Automation");
  setTxt("sg-label-usage", "الاستخدام والتكلفة", "Usage & Cost");
  setTxt("sg-label-subscription", "الاشتراك", "Subscription");
  setTxt("sg-label-about", "حول التطبيق", "About App");

  // مزامنة شارات العناصر داخل الإعدادات
  setTxt("settings-account-title", "حساب المستخدم والوضع", "User Account & Mode");
  setTxt("settings-account-badge", "إدارة", "Manage");

  const mpTemp =
    appState.modelPicker && Number.isFinite(Number(appState.modelPicker.temperature))
      ? Number(appState.modelPicker.temperature).toFixed(1)
      : "0.7";
  setTxt("settings-mp-row-title", "اختيار النموذج والبديل الاحتياطي", "Model Picker & Fallback");
  setTxt(
    "settings-mp-row-sub",
    "الحرارة، الحد الأقصى، وقواعد النموذج الاحتياطي",
    "Temperature, max tokens, and fallback rules"
  );
  setTxt("settings-mp-row-badge", mpTemp, mpTemp);

  const agentsCnt = Array.isArray(appState.agents) ? appState.agents.length : 3;
  setTxt("settings-agents-row-title", "الوكلاء وإنشاء وكيل", "Agents & Agent Builder");
  setTxt(
    "settings-agents-row-sub",
    "إدارة الوكلاء والقوالب الجاهزة وتحديد النموذج",
    "Manage agents, templates, and active model"
  );
  setTxt("settings-agents-row-badge", String(agentsCnt), String(agentsCnt));

  setTxt("settings-tools-row-title", "الأدوات والإضافات", "Tools & Extensions");
  setTxt(
    "settings-tools-row-sub",
    "4 مجموعات أدوات ومتجر الإضافات والأذونات الفردية",
    "4 tool groups, extensions store & individual permissions"
  );

  setTxt("settings-memory-row-title", "الذاكرة والملفات", "Memory & Files");
  setTxt(
    "settings-memory-row-sub",
    "استعراض الذاكرة المحفوظة وملفات مساحة العمل",
    "Browse saved memory and workspace files"
  );
  setTxt("settings-memory-row-badge", "معاينة", "Preview");

  const activeNotifCnt = [st.notifApprovals, st.notifCompleted, st.notifAutoSchedule].filter(Boolean).length;
  setTxt("settings-notif-row-title", "الإشعارات والأتمتة", "Notifications & Automation");
  setTxt(
    "settings-notif-row-sub",
    "تنبيهات الموافقات، ملخصات المهام، وقواعد الأتمتة التجريبية",
    "Approval alerts, task summaries & demo automation rules"
  );
  setTxt(
    "settings-notif-row-badge",
    `${activeNotifCnt}/3 • تجريبي`,
    `${activeNotifCnt}/3 • Demo`
  );

  const costStr = `$${Number(st.usageCost || 0).toFixed(2)}`;
  setTxt("settings-usage-row-title", "الاستخدام والتكلفة", "Usage & Cost");
  setTxt(
    "settings-usage-row-sub",
    "عداد الرسائل والرموز والتكلفة التقديرية التجريبية",
    "Demo message, token & estimated cost counters"
  );
  setTxt("settings-usage-row-badge", costStr, costStr);

  const isPlusDemo = st.subscriptionPlan === "plus_demo";
  setTxt("settings-sub-row-title", "الاشتراك والخطة", "Subscription & Plan");
  setTxt(
    "settings-sub-row-sub",
    "باقة تجريبية • بدون دفع حقيقي أو بطاقة",
    "Demo plan • No real payment or card"
  );
  setTxt(
    "settings-sub-row-badge",
    isPlusDemo ? "معاينة • تجريبي" : "مجانية • تجريبي",
    isPlusDemo ? "Preview • Demo" : "Free • Demo"
  );

  // 2. شاشة الإشعارات والأتمتة
  setTxt("snotif-top-title", "الإشعارات والأتمتة", "Notifications & Automation");
  setTxt("snotif-badge", "واجهة تجريبية", "Demo UI");
  setTxt("snotif-heading", "تنبيهات المهام وقواعد الأتمتة", "Task Alerts & Automation Rules");
  setTxt(
    "snotif-desc",
    "تحكّم في التنبيهات التجريبية للموافقات والمهام المجدولة. لا يتم إرسال إشعارات نظام أو أتمتة حقيقية على الهاتف.",
    "Configure demo alerts for approvals and scheduled tasks. No real system notifications or phone automation run."
  );
  setTxt("snotif-list-label", "خيارات التنبيه والأتمتة", "Alert & Automation Options");
  setTxt("snotif-opt-approvals-title", "تنبيه عند طلب موافقة مهمة", "Alert when a task needs approval");
  setTxt(
    "snotif-opt-approvals-sub",
    "إظهار إشعار تجريبي عند وجود إجراء بانتظار قرارك",
    "Show a demo alert when an action awaits your decision"
  );
  setTxt("snotif-opt-completed-title", "ملخص عند اكتمال المهمة", "Summary when a task finishes");
  setTxt(
    "snotif-opt-completed-sub",
    "تنبيه مختصر بعد انتهاء الخطوات التجريبية",
    "Short notice after demo steps finish"
  );
  setTxt("snotif-opt-auto-title", "أتمتة المهام المجدولة (محاكاة)", "Scheduled task automation (demo)");
  setTxt(
    "snotif-opt-auto-sub",
    "تجهيز معاينة المهام المجدولة دون تنفيذ تلقائي على الهاتف",
    "Prepare scheduled task previews without auto-running on the phone"
  );
  setTxt(
    "snotif-demo-note",
    "ملحوظة: هذه إعدادات واجهة تجريبية فقط؛ تُحفظ محليًا في هذا المتصفح ولا يتم إرسال إشعارات حقيقية أو تشغيل أتمتة فعلية على الهاتف.",
    "Note: Demo UI settings only; saved locally in this browser with no real notifications or phone automation."
  );

  const swApp = document.getElementById("snotif-sw-approvals");
  const swComp = document.getElementById("snotif-sw-completed");
  const swAuto = document.getElementById("snotif-sw-auto");
  if (swApp) swApp.checked = Boolean(st.notifApprovals);
  if (swComp) swComp.checked = Boolean(st.notifCompleted);
  if (swAuto) swAuto.checked = Boolean(st.notifAutoSchedule);

  // 3. شاشة الاستخدام والتكلفة
  setTxt("susage-top-title", "الاستخدام والتكلفة", "Usage & Cost");
  setTxt("btn-susage-reset", "تصفير", "Reset");
  setTxt("susage-badge", "تقدير تجريبي", "Demo Estimate");
  setTxt("susage-heading", "ملخص الاستهلاك التجريبي", "Demo Usage Summary");
  setTxt(
    "susage-desc",
    "أرقام استهلاك وتكلفة تقديرية للعرض فقط؛ لا يتم احتساب رسوم أو فوترة حقيقية.",
    "Estimated usage and cost figures for display only; no real billing or charges apply."
  );
  setTxt("susage-m-msgs-label", "الرسائل", "Messages");
  setTxt("susage-m-msgs-sub", "هذا الشهر (تجريبي)", "This month (demo)");
  setTxt("susage-m-tokens-label", "الرموز", "Tokens");
  setTxt("susage-m-tokens-sub", "تقديري (تجريبي)", "Estimated (demo)");
  setTxt("susage-m-cost-label", "التكلفة", "Cost");
  setTxt("susage-m-cost-sub", "محاكاة فقط", "Demo only");
  setTxt("susage-breakdown-label", "توزيع الاستهلاك التجريبي", "Demo Usage Breakdown");
  setTxt("susage-row-local-title", "النماذج المحلية على الجهاز", "On-Device Local Models");
  setTxt(
    "susage-row-local-sub",
    "بدون استهلاك باقة إنترنت أو تكلفة",
    "Zero internet data usage or cost"
  );
  setTxt("susage-row-cloud-title", "النماذج السحابية (تقديري)", "Cloud Models (Estimated)");
  setTxt(
    "susage-row-cloud-sub",
    "محاكاة تقديرية للعرض في الواجهة",
    "Estimated UI simulation only"
  );
  setTxt(
    "susage-demo-note",
    "ملحوظة: هذه أرقام استخدام وتكلفة تجريبية محفوظة في هذا المتصفح للعرض فقط ولا تمثّل فاتورة أو استهلاكًا حقيقيًا.",
    "Note: Demo usage and cost figures saved in this browser for display only — not a real bill."
  );

  setTxt("susage-m-msgs-val", String(st.usageMessages), String(st.usageMessages));
  const tokStr = `${Number(st.usageTokensK || 0).toFixed(1)}k`;
  setTxt("susage-m-tokens-val", tokStr, tokStr);
  setTxt("susage-m-cost-val", costStr, costStr);
  setTxt("susage-row-cloud-val", costStr, costStr);

  // 4. شاشة الاشتراك
  setTxt("ssub-top-title", "الاشتراك", "Subscription");
  setTxt("ssub-badge", "باقة تجريبية • لا يوجد دفع حقيقي", "Demo Plan • No Real Payment");
  setTxt(
    "ssub-current-plan-title",
    isPlusDemo ? "الباقة الحالية: معاينة متقدمة (تجريبية)" : "الباقة الحالية: تجريبية مجانية",
    isPlusDemo ? "Current Plan: Advanced Preview (Demo)" : "Current Plan: Free Demo"
  );
  setTxt(
    "ssub-current-plan-desc",
    "لا يوجد دفع حقيقي ولا يتم إدخال أو خصم أي بطاقة بنكية. تبديل الباقات هنا عرض تجريبي محفوظ في المتصفح فقط.",
    "There is no real payment and no bank card is entered or charged. Plan switching here is a local demo preview only."
  );
  setTxt("ssub-plans-label", "الباقات التجريبية المتاحة", "Available Demo Plans");
  setTxt("ssub-plan-free-title", "تجريبية مجانية", "Free Demo");
  setTxt(
    "ssub-plan-free-desc",
    "استعراض المحادثة والنماذج المحلية والأدوات الأساسية بدون أي رسوم.",
    "Explore chat, local models, and core tools with zero charges."
  );
  setTxt("ssub-plan-plus-title", "معاينة متقدمة (تجريبية)", "Advanced Preview (Demo)");
  setTxt("ssub-plan-plus-tag", "معاينة فقط • بدون بطاقة", "Preview Only • No Card");
  setTxt(
    "ssub-plan-plus-desc",
    "معاينة خيارات النماذج الإضافية والوكلاء والجدولة دون أي دفع حقيقي.",
    "Preview extra models, agents, and scheduling with no real payment."
  );
  setTxt(
    "ssub-no-payment-note",
    "تنبيه صريح: هذه شاشة اشتراك تجريبية فقط؛ لا يوجد دفع حقيقي ولا بطاقة بنكية أو بوابة دفع مفعّلة في التطبيق، ويُحفظ اختيارك محليًا في هذا المتصفح فقط.",
    "Explicit notice: Demo subscription screen only — no real payment, card, or billing gateway exists in this app; selection is saved locally in this browser."
  );

  document.querySelectorAll("[data-ssub-plan]").forEach((btn) => {
    const sel = btn.dataset.ssubPlan === st.subscriptionPlan;
    btn.classList.toggle("is-selected", sel);
    btn.setAttribute("aria-checked", String(sel));
  });
}

document.addEventListener("change", (e) => {
  const st = appState.settingsV9;
  const isEn = appState.lang === "en";
  if (e.target && e.target.id === "snotif-sw-approvals") {
    st.notifApprovals = Boolean(e.target.checked);
    saveSettingsV9State(st);
    syncSettingsV9UI();
    showUiOnlyToast(isEn ? "Saved approval alert setting (demo)" : "تم حفظ إعداد تنبيه الموافقات (تجريبي)");
  } else if (e.target && e.target.id === "snotif-sw-completed") {
    st.notifCompleted = Boolean(e.target.checked);
    saveSettingsV9State(st);
    syncSettingsV9UI();
    showUiOnlyToast(isEn ? "Saved completion alert setting (demo)" : "تم حفظ إعداد ملخص الاكتمال (تجريبي)");
  } else if (e.target && e.target.id === "snotif-sw-auto") {
    st.notifAutoSchedule = Boolean(e.target.checked);
    saveSettingsV9State(st);
    syncSettingsV9UI();
    showUiOnlyToast(isEn ? "Saved scheduled automation setting (demo)" : "تم حفظ إعداد أتمتة المجدولة (تجريبي)");
  }
});

document.addEventListener("click", (e) => {
  const isEn = appState.lang === "en";

  const openSubBtn = e.target.closest("[data-open-settings-sub]");
  if (openSubBtn) {
    const key = openSubBtn.dataset.openSettingsSub;
    syncSettingsV9UI();
    navigateTo(`settings-${key}`);
    if (typeof syncBottomNavUI === "function") syncBottomNavUI();
    return;
  }

  if (e.target.closest('[data-action="susage-reset"]')) {
    appState.settingsV9.usageMessages = 0;
    appState.settingsV9.usageTokensK = 0;
    appState.settingsV9.usageCost = 0;
    saveSettingsV9State(appState.settingsV9);
    syncSettingsV9UI();
    showUiOnlyToast(isEn ? "Demo usage counters reset" : "تم تصفير عدادات الاستخدام التجريبية");
    return;
  }

  const planBtn = e.target.closest("[data-ssub-plan]");
  if (planBtn) {
    appState.settingsV9.subscriptionPlan = planBtn.dataset.ssubPlan;
    saveSettingsV9State(appState.settingsV9);
    syncSettingsV9UI();
    showUiOnlyToast(
      isEn
        ? "Demo plan updated — no real payment or card used"
        : "تم تحديث الباقة التجريبية — لا يوجد دفع حقيقي أو بطاقة"
    );
    return;
  }

  if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"], [data-action="toggle-theme"]')) {
    syncSettingsV9UI();
  }
});

syncSettingsV9UI();

/* =========================================================
   الخطوة 10: تفعيل «الذاكرة والملفات» (الذاكرة + الملفات + قاعدة المعرفة)
   ========================================================= */
const MEMORY_FILES_STORAGE_KEY = "mooni_memory_files_v10";

const MF_MEMORY_CATS = [
  { id: "persistent", ar: "ذكريات دائمة", en: "Persistent Memories", cls: "pill-tag--blue" },
  { id: "preferences", ar: "تفضيلات", en: "Preferences", cls: "pill-tag--green" },
  { id: "projects", ar: "معلومات مشاريع", en: "Project Info", cls: "pill-tag--purple" },
  { id: "agents", ar: "تعليمات وكلاء", en: "Agent Instructions", cls: "pill-tag--cyan" },
];

const MF_FILE_CATS = [
  { id: "all", ar: "الكل", en: "All" },
  { id: "images", ar: "صور", en: "Images" },
  { id: "docs", ar: "مستندات", en: "Documents" },
  { id: "code", ar: "كود", en: "Code" },
  { id: "project", ar: "ملفات مشاريع", en: "Project Files" },
];

const SPARE_PARTS_KB_DOCS = [
  {
    id: "kb_catalogs",
    titleAr: "كتالوجات قطع الغيار (مجلد محل قطع الغيار — تجريبي)",
    titleEn: "Spare Parts Catalogs (Auto Parts Shop — Demo)",
    descAr: "فهرس تجريبي لأرقام القطع وتوافقها مع المركبات الخفيفة.",
    descEn: "Demo catalog index for part numbers and light-vehicle compatibility.",
    entriesAr: [
      "• كتالوج الفلاتر والزيوت (SP-FLT-101): فلتر زيت محرك، فلتر هواء، فلتر مكيف — متوافق مع عدة موديلات.",
      "• كتالوج الفرامل والتعليق (SP-BRK-204): تيل فرامل أمامي، مساعدات خلفية، ذراع توازن.",
    ],
    entriesEn: [
      "• Filters & Oils Catalog (SP-FLT-101): Oil filter, air filter, cabin filter — multi-model fitment.",
      "• Brakes & Suspension Catalog (SP-BRK-204): Front brake pads, rear shocks, stabilizer link.",
    ],
  },
  {
    id: "kb_prices",
    titleAr: "قائمة الأسعار التجريبية (محل قطع الغيار)",
    titleEn: "Demo Price List (Auto Parts Shop)",
    descAr: "أسعار استرشادية تجريبية للعرض فقط وليست تسعيرًا فعليًا.",
    descEn: "Indicative demo prices for display only — not live pricing.",
    entriesAr: [
      "• طقم تيل فرامل أمامي (تجريبي): 420 ج.م / $12 (سعر تجريبي)",
      "• فلتر هواء أصلي/بديل (تجريبي): 180 ج.م / $5 (سعر تجريبي)",
    ],
    entriesEn: [
      "• Front Brake Pad Set (demo): $12 / 420 EGP (demo price)",
      "• Air Filter (demo): $5 / 180 EGP (demo price)",
    ],
  },
  {
    id: "kb_inventory",
    titleAr: "حالة المخزون التجريبية (محل قطع الغيار)",
    titleEn: "Demo Inventory Status (Auto Parts Shop)",
    descAr: "أرصدة مخزون محاكاة للبحث والاختبار داخل قاعدة المعرفة.",
    descEn: "Simulated stock counts for search and lookup testing.",
    entriesAr: [
      "• المخزن الرئيسي: 24 وحدة من طقم التيل • 60 وحدة من فلاتر الزيت.",
      "• تنبيه مخزون منخفض (تجريبي): 3 وحدات فقط من حساس الحرارة.",
    ],
    entriesEn: [
      "• Main Shelf: 24 brake pad sets • 60 oil filters in stock.",
      "• Low-stock alert (demo): Only 3 temperature sensors remaining.",
    ],
  },
];

function getDefaultMemoryFilesState() {
  return {
    memoryDisabled: false,
    temporaryChat: false,
    memories: [
      {
        id: "mem_1",
        category: "persistent",
        title: "تفضيل الشرح الواضح والخطوات العملية",
        body: "أفضّل الإجابات المباشرة والخطوات المرتبة بدون حشو.",
      },
      {
        id: "mem_2",
        category: "preferences",
        title: "الواجهة والحفظ المحلي",
        body: "الاعتماد على حفظ التفضيلات محليًا في المتصفح مع واجهة واضحة باللغتين.",
      },
      {
        id: "mem_3",
        category: "projects",
        title: "مشروع mooni التجريبي",
        body: "تطوير واجهة مساعد ذكي متكاملة بالمحادثة والوكلاء والمهام والأجهزة والإعدادات.",
      },
      {
        id: "mem_4",
        category: "agents",
        title: "قاعدة التأكيد قبل الإجراءات الحساسة",
        body: "التأكيد على عرض ملخص واضح قبل أي إجراء تعديل أو إرسال في العروض التجريبية.",
      },
    ],
    files: [
      { id: "f_1", name: "mooni-ui-sketch.png", category: "images", sizeText: "420 KB (تجريبي)" },
      { id: "f_2", name: "spare-parts-catalog-demo.pdf", category: "docs", sizeText: "1.2 MB (تجريبي)" },
      { id: "f_3", name: "agent-workflow.js", category: "code", sizeText: "6.4 KB (تجريبي)" },
      { id: "f_4", name: "shop-project-roadmap.md", category: "project", sizeText: "3.8 KB (تجريبي)" },
    ],
  };
}

function readSavedMemoryFilesState() {
  const def = getDefaultMemoryFilesState();
  try {
    const raw = localStorage.getItem(MEMORY_FILES_STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    if (!p || typeof p !== "object") return def;
    return {
      memoryDisabled: Boolean(p.memoryDisabled),
      temporaryChat: Boolean(p.temporaryChat),
      memories: Array.isArray(p.memories) ? p.memories : def.memories,
      files: Array.isArray(p.files) ? p.files : def.files,
    };
  } catch (_) {
    return def;
  }
}

function saveMemoryFilesState(st) {
  try {
    localStorage.setItem(MEMORY_FILES_STORAGE_KEY, JSON.stringify(st));
  } catch (_) {}
}

appState.memoryFiles = readSavedMemoryFilesState();
let activeMfTab = "memory"; // memory | files | kb
let mfMemSearch = "";
let mfFilesSearch = "";
let mfFileCatFilter = "all";
let mfKbSearch = "";
let editingMemoryId = null;

function inferFileCategoryFromName(fileName, fallbackCat) {
  if (fallbackCat && fallbackCat !== "all") return fallbackCat;
  const lower = (fileName || "").toLowerCase();
  if (/\.(png|jpg|jpeg|webp|gif|svg)$/.test(lower)) return "images";
  if (/\.(js|ts|jsx|tsx|py|html|css|json|sh)$/.test(lower)) return "code";
  if (/(project|plan|roadmap|sprint)/.test(lower)) return "project";
  return "docs";
}

function getFileCatLabel(cat, isEn) {
  const found = MF_FILE_CATS.find((c) => c.id === cat);
  return found ? (isEn ? found.en : found.ar) : (isEn ? "Document" : "مستند");
}

function syncMemoryBadges() {
  const isEn = appState.lang === "en";
  const st = appState.memoryFiles;
  const sideBadge = document.getElementById("sidebar-memory-badge");
  const setBadge = document.getElementById("settings-memory-row-badge");

  if (sideBadge) sideBadge.textContent = String(st.memories.length);
  if (setBadge) {
    setBadge.className = st.memoryDisabled ? "pill-tag pill-tag--amber" : "pill-tag pill-tag--purple";
    setBadge.textContent = st.memoryDisabled
      ? isEn ? "Off" : "متوقف"
      : `${st.memories.length} • ${isEn ? "Active" : "نشط"}`;
  }
}

function renderMfMemoryTab() {
  const isEn = appState.lang === "en";
  const st = appState.memoryFiles;
  const sectionsEl = document.getElementById("mf-memory-sections");
  const emptyEl = document.getElementById("mf-mem-empty");
  if (!sectionsEl) return;

  const disSw = document.getElementById("mf-sw-disable-memory");
  const tmpSw = document.getElementById("mf-sw-temp-chat");
  if (disSw) disSw.checked = Boolean(st.memoryDisabled);
  if (tmpSw) tmpSw.checked = Boolean(st.temporaryChat);

  const norm =
    typeof normalizeSearchText === "function"
      ? normalizeSearchText
      : (s) => (s || "").toLowerCase().trim();
  const q = norm(mfMemSearch);

  sectionsEl.innerHTML = "";
  let totalVisible = 0;

  MF_MEMORY_CATS.forEach((cat) => {
    const items = st.memories.filter((m) => {
      if (m.category !== cat.id) return false;
      if (!q) return true;
      return norm(`${m.title} ${m.body} ${cat.ar} ${cat.en}`).includes(q);
    });

    if (items.length === 0) return;
    totalVisible += items.length;

    const grp = document.createElement("div");
    grp.className = "mf-mem-group";

    const head = document.createElement("div");
    head.className = "tools-group-head";
    head.innerHTML =
      `<div class="section-label">${isEn ? cat.en : cat.ar}</div>` +
      `<span class="pill-tag ${cat.cls}">${items.length}</span>`;
    grp.appendChild(head);

    items.forEach((m) => {
      const card = document.createElement("article");
      card.className = "mf-mem-card glass-surface";

      const title = document.createElement("h3");
      title.className = "mf-mem-card__title";
      title.textContent = m.title;

      const body = document.createElement("p");
      body.className = "mf-mem-card__body";
      body.textContent = m.body;

      const actions = document.createElement("div");
      actions.className = "mf-mem-card__actions";

      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "soft-btn";
      editBtn.dataset.mfMemEdit = m.id;
      editBtn.textContent = isEn ? "Edit" : "تعديل";

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "soft-btn soft-btn--danger";
      delBtn.dataset.mfMemDelete = m.id;
      delBtn.textContent = isEn ? "Delete" : "حذف";

      actions.append(editBtn, delBtn);
      card.append(title, body, actions);
      grp.appendChild(card);
    });

    sectionsEl.appendChild(grp);
  });

  if (emptyEl) {
    emptyEl.hidden = totalVisible > 0;
    emptyEl.textContent = isEn
      ? "No matching memory items found."
      : "لا توجد عناصر ذاكرة مطابقة للبحث الحالي.";
  }
}

function renderMfFilesTab() {
  const isEn = appState.lang === "en";
  const listEl = document.getElementById("mf-files-list");
  const emptyEl = document.getElementById("mf-files-empty");
  if (!listEl) return;

  document.querySelectorAll("[data-mf-file-cat]").forEach((btn) => {
    const cid = btn.dataset.mfFileCat;
    const act = cid === mfFileCatFilter;
    btn.classList.toggle("is-active", act);
    btn.setAttribute("aria-selected", String(act));
    const meta = MF_FILE_CATS.find((c) => c.id === cid);
    if (meta) btn.textContent = isEn ? meta.en : meta.ar;
  });

  const norm =
    typeof normalizeSearchText === "function"
      ? normalizeSearchText
      : (s) => (s || "").toLowerCase().trim();
  const q = norm(mfFilesSearch);

  const filtered = appState.memoryFiles.files.filter((f) => {
    if (mfFileCatFilter !== "all" && f.category !== mfFileCatFilter) return false;
    if (!q) return true;
    return norm(`${f.name} ${getFileCatLabel(f.category, isEn)}`).includes(q);
  });

  listEl.innerHTML = "";
  filtered.forEach((f) => {
    const card = document.createElement("article");
    card.className = "mf-file-card glass-surface";

    const top = document.createElement("div");
    top.className = "mf-file-card__top";
    top.innerHTML =
      `<strong class="mf-file-card__name mono-inline" dir="ltr">${f.name}</strong>` +
      `<span class="pill-tag pill-tag--blue">${getFileCatLabel(f.category, isEn)}</span>`;

    const sub = document.createElement("p");
    sub.className = "mf-file-card__sub";
    sub.textContent = `${f.sizeText || (isEn ? "Demo item" : "عنصر تجريبي")} • ${
      isEn ? "Name-only entry (content not read)" : "مسجّل بالاسم فقط (المحتوى لا يُقرأ)"
    }`;

    const actions = document.createElement("div");
    actions.className = "mf-file-card__actions";

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "soft-btn";
    prevBtn.dataset.mfFilePreview = f.id;
    prevBtn.textContent = isEn ? "Preview" : "معاينة";

    const shareBtn = document.createElement("button");
    shareBtn.type = "button";
    shareBtn.className = "soft-btn";
    shareBtn.dataset.mfFileShare = f.id;
    shareBtn.textContent = isEn ? "Share" : "مشاركة";

    const expBtn = document.createElement("button");
    expBtn.type = "button";
    expBtn.className = "soft-btn";
    expBtn.dataset.mfFileExport = f.id;
    expBtn.textContent = isEn ? "Export" : "تصدير";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "soft-btn soft-btn--danger";
    delBtn.dataset.mfFileDelete = f.id;
    delBtn.textContent = isEn ? "Delete" : "حذف";

    actions.append(prevBtn, shareBtn, expBtn, delBtn);
    card.append(top, sub, actions);
    listEl.appendChild(card);
  });

  if (emptyEl) {
    emptyEl.hidden = filtered.length > 0;
    emptyEl.textContent = isEn
      ? "No matching files found."
      : "لا توجد ملفات مطابقة للبحث أو الفلتر الحالي.";
  }
}

function renderMfKbTab() {
  const isEn = appState.lang === "en";
  const listEl = document.getElementById("mf-kb-list");
  const emptyEl = document.getElementById("mf-kb-empty");
  if (!listEl) return;

  const setTxt = (id, ar, en) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  };

  setTxt("mf-kb-badge", "مصدر معرفة واحد قابل للبحث", "Single Searchable Knowledge Source");
  setTxt(
    "mf-kb-title",
    "مجلد محل قطع الغيار (تجريبي)",
    "Auto Parts Shop Folder (Demo)"
  );
  setTxt(
    "mf-kb-desc",
    "فهرس تجريبي يجمع الكتالوجات والأسعار والمخزون كمصدر واحد قابل للبحث دون اتصال حقيقي بقاعدة بيانات.",
    "Demo index combining catalogs, prices, and inventory as one searchable source without a live database."
  );

  const kbInput = document.getElementById("mf-kb-search");
  const clearKbBtn = document.getElementById("btn-clear-mf-kb-search");
  if (kbInput) {
    kbInput.placeholder = isEn
      ? "Search catalogs, prices, or stock (e.g. filter, oil, brake)..."
      : "ابحث في الكتالوجات أو الأسعار أو المخزون (مثال: فلتر، زيت، فرامل)...";
  }
  if (clearKbBtn) clearKbBtn.hidden = !mfKbSearch.length;

  const norm =
    typeof normalizeSearchText === "function"
      ? normalizeSearchText
      : (s) => (s || "").toLowerCase().trim();
  const q = norm(mfKbSearch);

  listEl.innerHTML = "";
  let shown = 0;

  SPARE_PARTS_KB_DOCS.forEach((doc) => {
    const title = isEn ? doc.titleEn : doc.titleAr;
    const desc = isEn ? doc.descEn : doc.descAr;
    const entries = isEn ? doc.entriesEn : doc.entriesAr;
    const matchedEntries = q
      ? entries.filter((line) => norm(line).includes(q))
      : entries;

    const titleOrDescMatch = q && norm(`${title} ${desc}`).includes(q);
    if (q && !titleOrDescMatch && matchedEntries.length === 0) return;

    shown += 1;
    const linesToShow = matchedEntries.length > 0 ? matchedEntries : entries;

    const card = document.createElement("article");
    card.className = "mf-kb-card glass-surface";

    const top = document.createElement("div");
    top.className = "mf-kb-card__top";
    top.innerHTML =
      `<strong class="mf-file-card__name">${title}</strong>` +
      `<span class="pill-tag pill-tag--cyan">${isEn ? "KB Doc" : "معرفة"}</span>`;

    const descEl = document.createElement("p");
    descEl.className = "mf-kb-card__desc";
    descEl.textContent = desc;

    const box = document.createElement("div");
    box.className = "mf-kb-card__entries";
    linesToShow.forEach((line) => {
      const row = document.createElement("div");
      row.textContent = line;
      box.appendChild(row);
    });

    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "soft-btn";
    prevBtn.dataset.mfKbPreview = doc.id;
    prevBtn.textContent = isEn ? "Preview Source" : "معاينة المصدر";

    card.append(top, descEl, box, prevBtn);
    listEl.appendChild(card);
  });

  if (emptyEl) {
    emptyEl.hidden = shown > 0;
    emptyEl.textContent = isEn
      ? "No matching knowledge items found."
      : "لا توجد مستندات أو بنود مطابقة في قاعدة المعرفة.";
  }
}

function syncMemoryFilesScreenUI() {
  const isEn = appState.lang === "en";
  const setTxt = (id, ar, en) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  };

  setTxt("mf-top-title", "الذاكرة والملفات", "Memory & Files");
  setTxt("mf-tab-memory", "ذاكرة", "Memory");
  setTxt("mf-tab-files", "ملفات", "Files");
  setTxt("mf-tab-kb", "قاعدة معرفة", "Knowledge Base");

  const primaryAddBtn = document.getElementById("btn-mf-primary-add");
  if (primaryAddBtn) {
    if (activeMfTab === "files") {
      primaryAddBtn.hidden = false;
      primaryAddBtn.textContent = isEn ? "+ Add File" : "+ إضافة ملف";
    } else if (activeMfTab === "kb") {
      primaryAddBtn.hidden = true;
    } else {
      primaryAddBtn.hidden = false;
      primaryAddBtn.textContent = isEn ? "+ Add Memory" : "+ إضافة ذاكرة";
    }
  }

  document.querySelectorAll("[data-mf-tab]").forEach((btn) => {
    const act = btn.dataset.mfTab === activeMfTab;
    btn.classList.toggle("is-active", act);
    btn.setAttribute("aria-selected", String(act));
  });
  document.querySelectorAll("[data-mf-panel]").forEach((panel) => {
    panel.hidden = panel.dataset.mfPanel !== activeMfTab;
  });

  setTxt("mf-sw-disable-title", "تعطيل الذاكرة مؤقتًا", "Disable Memory Temporarily");
  setTxt(
    "mf-sw-disable-sub",
    "إيقاف حفظ أو استخدام الذكريات في العرض التجريبي",
    "Pause saving or using memories in this demo preview"
  );
  setTxt("mf-sw-tempchat-title", "محادثة مؤقتة بدون حفظ", "Temporary Chat (No Save)");
  setTxt(
    "mf-sw-tempchat-sub",
    "عدم تسجيل ذكريات جديدة أثناء الجلسة المؤقتة",
    "Do not record new memories during temporary session"
  );

  const memSearch = document.getElementById("mf-mem-search");
  const clearMemBtn = document.getElementById("btn-clear-mf-mem-search");
  if (memSearch) {
    memSearch.placeholder = isEn
      ? "Search memories, preferences, and projects..."
      : "بحث في الذكريات والتفضيلات والمشاريع...";
  }
  if (clearMemBtn) clearMemBtn.hidden = !mfMemSearch.length;

  const filesSearch = document.getElementById("mf-files-search");
  const clearFilesBtn = document.getElementById("btn-clear-mf-files-search");
  if (filesSearch) {
    filesSearch.placeholder = isEn ? "Search by file name or type..." : "بحث باسم الملف أو نوعه...";
  }
  if (clearFilesBtn) clearFilesBtn.hidden = !mfFilesSearch.length;

  setTxt(
    "mf-demo-note",
    "ملحوظة: جميع الذكريات والملفات وقاعدة المعرفة أعلاه تجريبية للعرض فقط؛ تُحفظ محليًا في هذا المتصفح ولا يتم قراءة أو تحليل محتوى ملفات فعلية.",
    "Note: All memories, files, and knowledge base items above are demo previews saved locally in this browser — actual file contents are never read."
  );

  renderMfMemoryTab();
  renderMfFilesTab();
  renderMfKbTab();
  syncMemoryBadges();
}

function openMfMemoryModal(memoryId = null) {
  const isEn = appState.lang === "en";
  editingMemoryId = memoryId;

  const catSel = document.getElementById("mf-mem-cat-select");
  const titleIn = document.getElementById("mf-mem-title-input");
  const bodyIn = document.getElementById("mf-mem-body-input");
  const fb = document.getElementById("mf-mem-feedback");

  if (catSel) {
    Array.from(catSel.options).forEach((opt) => {
      const meta = MF_MEMORY_CATS.find((c) => c.id === opt.value);
      if (meta) opt.textContent = isEn ? meta.en : meta.ar;
    });
  }

  const existing = memoryId
    ? appState.memoryFiles.memories.find((m) => m.id === memoryId)
    : null;

  if (catSel) catSel.value = existing ? existing.category : "persistent";
  if (titleIn) titleIn.value = existing ? existing.title : "";
  if (bodyIn) bodyIn.value = existing ? existing.body : "";
  if (fb) fb.hidden = true;

  const mTitle = document.getElementById("mf-mem-modal-title");
  if (mTitle) {
    mTitle.textContent = existing
      ? isEn ? "Edit Memory" : "تعديل ذاكرة"
      : isEn ? "Add Memory" : "إضافة ذاكرة";
  }

  openOverlay("modal-mf-memory-edit");
  if (titleIn) titleIn.focus();
}

function openMfAddFileModal() {
  const isEn = appState.lang === "en";
  const nameIn = document.getElementById("mf-file-name-input");
  const catSel = document.getElementById("mf-file-cat-select");
  const fb = document.getElementById("mf-file-feedback");
  const noteEl = document.getElementById("mf-file-unread-note");
  const titleEl = document.getElementById("mf-file-modal-title");
  const subEl = document.getElementById("mf-file-modal-subtitle");
  const saveBtn = document.getElementById("btn-mf-file-save");

  if (titleEl) titleEl.textContent = isEn ? "Add File by Name" : "إضافة ملف بالاسم";
  if (subEl) {
    subEl.textContent = isEn
      ? "Record file name and type only without reading content"
      : "تسجيل اسم الملف ونوعه فقط دون قراءة المحتوى";
  }
  if (noteEl) {
    noteEl.textContent = isEn
      ? "Explicit note: Only the file name is recorded; file contents are never read or parsed in this demo interface."
      : "ملحوظة صريحة: يتم تسجيل اسم الملف فقط؛ محتوى الملف لا يُقرأ ولا يُحلّل في هذه الواجهة التجريبية.";
  }
  if (saveBtn) saveBtn.textContent = isEn ? "Add" : "إضافة";

  if (catSel) {
    Array.from(catSel.options).forEach((opt) => {
      const meta = MF_FILE_CATS.find((c) => c.id === opt.value);
      if (meta) opt.textContent = isEn ? meta.en : meta.ar;
    });
    catSel.value =
      mfFileCatFilter !== "all" ? mfFileCatFilter : "docs";
  }
  if (nameIn) nameIn.value = "";
  if (fb) fb.hidden = true;

  openOverlay("modal-mf-add-file");
  if (nameIn) nameIn.focus();
}

function openMfPreviewModal(title, subtitle, bodyText) {
  const isEn = appState.lang === "en";
  const tEl = document.getElementById("mf-prev-title");
  const sEl = document.getElementById("mf-prev-sub");
  const bEl = document.getElementById("mf-prev-body");
  const nEl = document.getElementById("mf-prev-note");
  const cBtn = document.getElementById("btn-mf-prev-close");

  if (tEl) tEl.textContent = title;
  if (sEl) sEl.textContent = subtitle;
  if (bEl) bEl.innerHTML = `<pre class="task-file-pre">${bodyText}</pre>`;
  if (nEl) {
    nEl.textContent = isEn
      ? "Note: Demo preview only — actual file contents are never read."
      : "ملحوظة: هذه معاينة تجريبية للعرض فقط ولا يتم قراءة محتوى ملفات فعلية.";
  }
  if (cBtn) cBtn.textContent = isEn ? "Close" : "إغلاق";

  openOverlay("modal-mf-preview");
}

function exportMfFileDemo(fileObj) {
  const isEn = appState.lang === "en";
  const lines = [
    isEn ? "=== mooni — Demo File Record Export ===" : "=== mooni — تصدير سجل ملف تجريبي ===",
    `${isEn ? "File Name" : "اسم الملف"}: ${fileObj.name}`,
    `${isEn ? "Category" : "التصنيف"}: ${getFileCatLabel(fileObj.category, isEn)}`,
    isEn
      ? "Note: Name-only demo record; actual file content was never read."
      : "ملحوظة: سجل بالاسم فقط؛ محتوى الملف الفعلي لم يُقرأ.",
  ];
  try {
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileObj.name}-record.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showUiOnlyToast(isEn ? `Exported record for ${fileObj.name}` : `تم تصدير سجل ${fileObj.name}`);
  } catch (_) {
    showUiOnlyToast(isEn ? "Export unavailable" : "تعذّر التصدير في هذا المتصفح");
  }
}

/* ---------- ربط النماذج والأحداث للخطوة 10 ---------- */
const mfMemoryFormEl = document.getElementById("mf-memory-form");
if (mfMemoryFormEl) {
  mfMemoryFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const isEn = appState.lang === "en";
    const catVal = document.getElementById("mf-mem-cat-select")?.value || "persistent";
    const titleVal = (document.getElementById("mf-mem-title-input")?.value || "").trim();
    const bodyVal = (document.getElementById("mf-mem-body-input")?.value || "").trim();
    const fb = document.getElementById("mf-mem-feedback");

    if (!titleVal || !bodyVal) {
      if (fb) {
        fb.hidden = false;
        fb.className = "provider-test-result provider-test-result--error";
        fb.textContent = isEn
          ? "Please enter both title and memory text."
          : "يرجى إدخال عنوان الذاكرة ونصها.";
      }
      return;
    }

    if (editingMemoryId) {
      const idx = appState.memoryFiles.memories.findIndex((m) => m.id === editingMemoryId);
      if (idx !== -1) {
        appState.memoryFiles.memories[idx] = {
          ...appState.memoryFiles.memories[idx],
          category: catVal,
          title: titleVal,
          body: bodyVal,
        };
      }
      showUiOnlyToast(isEn ? "Memory updated (demo)" : "تم تحديث الذاكرة");
    } else {
      appState.memoryFiles.memories.unshift({
        id: `mem_${Date.now()}`,
        category: catVal,
        title: titleVal,
        body: bodyVal,
      });
      showUiOnlyToast(
        appState.memoryFiles.temporaryChat
          ? isEn ? "Saved in demo memory (Temp Chat toggle is on)" : "تم الحفظ في ذاكرة العرض (محادثة مؤقتة مفعّلة)"
          : isEn ? "Memory added and saved (demo)" : "تمت إضافة الذاكرة وحفظها"
      );
    }

    saveMemoryFilesState(appState.memoryFiles);
    syncMemoryFilesScreenUI();
    closeOverlay("modal-mf-memory-edit");
  });
}

const mfAddFileFormEl = document.getElementById("mf-add-file-form");
if (mfAddFileFormEl) {
  mfAddFileFormEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const isEn = appState.lang === "en";
    const rawName = (document.getElementById("mf-file-name-input")?.value || "").trim();
    const chosenCat = document.getElementById("mf-file-cat-select")?.value || "docs";
    const fb = document.getElementById("mf-file-feedback");

    if (!rawName) {
      if (fb) {
        fb.hidden = false;
        fb.className = "provider-test-result provider-test-result--error";
        fb.textContent = isEn ? "Please enter a file name." : "يرجى إدخال اسم الملف أولًا.";
      }
      return;
    }

    const finalCat = inferFileCategoryFromName(rawName, chosenCat);
    appState.memoryFiles.files.unshift({
      id: `f_${Date.now()}`,
      name: rawName,
      category: finalCat,
      sizeText: isEn ? "Name only (content not read)" : "بالاسم فقط (المحتوى لا يُقرأ)",
    });

    saveMemoryFilesState(appState.memoryFiles);
    syncMemoryFilesScreenUI();
    closeOverlay("modal-mf-add-file");
    showUiOnlyToast(
      isEn
        ? `Added "${rawName}" by name only (content not read)`
        : `تمت إضافة «${rawName}» بالاسم فقط (المحتوى لا يُقرأ)`
    );
  });
}

document.getElementById("mf-mem-search")?.addEventListener("input", (e) => {
  mfMemSearch = e.target.value;
  syncMemoryFilesScreenUI();
});
document.getElementById("btn-clear-mf-mem-search")?.addEventListener("click", () => {
  mfMemSearch = "";
  const el = document.getElementById("mf-mem-search");
  if (el) { el.value = ""; el.focus(); }
  syncMemoryFilesScreenUI();
});

document.getElementById("mf-files-search")?.addEventListener("input", (e) => {
  mfFilesSearch = e.target.value;
  syncMemoryFilesScreenUI();
});
document.getElementById("btn-clear-mf-files-search")?.addEventListener("click", () => {
  mfFilesSearch = "";
  const el = document.getElementById("mf-files-search");
  if (el) { el.value = ""; el.focus(); }
  syncMemoryFilesScreenUI();
});

document.getElementById("mf-kb-search")?.addEventListener("input", (e) => {
  mfKbSearch = e.target.value;
  renderMfKbTab();
});
document.getElementById("btn-clear-mf-kb-search")?.addEventListener("click", () => {
  mfKbSearch = "";
  const el = document.getElementById("mf-kb-search");
  if (el) { el.value = ""; el.focus(); }
  renderMfKbTab();
});

document.addEventListener("change", (e) => {
  const isEn = appState.lang === "en";
  if (e.target && e.target.id === "mf-sw-disable-memory") {
    appState.memoryFiles.memoryDisabled = Boolean(e.target.checked);
    saveMemoryFilesState(appState.memoryFiles);
    syncMemoryBadges();
    showUiOnlyToast(
      appState.memoryFiles.memoryDisabled
        ? isEn ? "Memory disabled (demo)" : "تم تعطيل الذاكرة مؤقتًا (تجريبي)"
        : isEn ? "Memory enabled (demo)" : "تم تفعيل الذاكرة (تجريبي)"
    );
  } else if (e.target && e.target.id === "mf-sw-temp-chat") {
    appState.memoryFiles.temporaryChat = Boolean(e.target.checked);
    saveMemoryFilesState(appState.memoryFiles);
    showUiOnlyToast(
      appState.memoryFiles.temporaryChat
        ? isEn ? "Temporary chat mode enabled (demo)" : "تم تفعيل وضع المحادثة المؤقتة بدون حفظ"
        : isEn ? "Temporary chat mode off" : "تم إيقاف وضع المحادثة المؤقتة"
    );
  }
});

document.addEventListener("click", (e) => {
  const isEn = appState.lang === "en";

  const tabBtn = e.target.closest("[data-mf-tab]");
  if (tabBtn) {
    activeMfTab = tabBtn.dataset.mfTab;
    syncMemoryFilesScreenUI();
    return;
  }

  if (e.target.closest('[data-action="mf-primary-add"]')) {
    if (activeMfTab === "files") openMfAddFileModal();
    else openMfMemoryModal(null);
    return;
  }

  const memEditBtn = e.target.closest("[data-mf-mem-edit]");
  if (memEditBtn) {
    openMfMemoryModal(memEditBtn.dataset.mfMemEdit);
    return;
  }

  const memDelBtn = e.target.closest("[data-mf-mem-delete]");
  if (memDelBtn) {
    const id = memDelBtn.dataset.mfMemDelete;
    appState.memoryFiles.memories = appState.memoryFiles.memories.filter((m) => m.id !== id);
    saveMemoryFilesState(appState.memoryFiles);
    syncMemoryFilesScreenUI();
    showUiOnlyToast(isEn ? "Memory deleted" : "تم حذف الذاكرة");
    return;
  }

  const catBtn = e.target.closest("[data-mf-file-cat]");
  if (catBtn) {
    mfFileCatFilter = catBtn.dataset.mfFileCat;
    renderMfFilesTab();
    return;
  }

  const fPrevBtn = e.target.closest("[data-mf-file-preview]");
  if (fPrevBtn) {
    const f = appState.memoryFiles.files.find((x) => x.id === fPrevBtn.dataset.mfFilePreview);
    if (f) {
      openMfPreviewModal(
        f.name,
        `${getFileCatLabel(f.category, isEn)} • ${f.sizeText || ""}`,
        isEn
          ? `File name: ${f.name}\nCategory: ${getFileCatLabel(f.category, true)}\n\nNote: File content is not read in this demo UI.`
          : `اسم الملف: ${f.name}\nالتصنيف: ${getFileCatLabel(f.category, false)}\n\nملحوظة: محتوى الملف لا يُقرأ في هذه الواجهة التجريبية.`
      );
    }
    return;
  }

  const fShareBtn = e.target.closest("[data-mf-file-share]");
  if (fShareBtn) {
    const f = appState.memoryFiles.files.find((x) => x.id === fShareBtn.dataset.mfFileShare);
    if (f && typeof safeCopyText === "function") {
      safeCopyText(`${f.name} (${getFileCatLabel(f.category, isEn)})`).then((ok) => {
        showUiOnlyToast(
          ok
            ? isEn ? "Copied file info to clipboard" : "تم نسخ بيانات الملف للمشاركة"
            : isEn ? "Could not copy automatically" : "تعذّر النسخ التلقائي"
        );
      });
    }
    return;
  }

  const fExpBtn = e.target.closest("[data-mf-file-export]");
  if (fExpBtn) {
    const f = appState.memoryFiles.files.find((x) => x.id === fExpBtn.dataset.mfFileExport);
    if (f) exportMfFileDemo(f);
    return;
  }

  const fDelBtn = e.target.closest("[data-mf-file-delete]");
  if (fDelBtn) {
    const id = fDelBtn.dataset.mfFileDelete;
    appState.memoryFiles.files = appState.memoryFiles.files.filter((x) => x.id !== id);
    saveMemoryFilesState(appState.memoryFiles);
    syncMemoryFilesScreenUI();
    showUiOnlyToast(isEn ? "File removed" : "تم حذف الملف");
    return;
  }

  const kbPrevBtn = e.target.closest("[data-mf-kb-preview]");
  if (kbPrevBtn) {
    const doc = SPARE_PARTS_KB_DOCS.find((d) => d.id === kbPrevBtn.dataset.mfKbPreview);
    if (doc) {
      openMfPreviewModal(
        isEn ? doc.titleEn : doc.titleAr,
        isEn ? "Knowledge Base Source (Demo)" : "مصدر قاعدة المعرفة (تجريبي)",
        (isEn ? doc.entriesEn : doc.entriesAr).join("\n\n")
      );
    }
    return;
  }

  if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
    syncMemoryFilesScreenUI();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-mf-memory-edit");
    closeOverlay("modal-mf-add-file");
    closeOverlay("modal-mf-preview");
  }
});

syncMemoryFilesScreenUI();

/* =========================================================
   الخطوة 11: سجل التدقيق + مستويات الأذونات الـ 4 + الإيقاف الطارئ
   ========================================================= */
const AUDIT_LOG_STORAGE_KEY = "mooni_audit_log_v11";

const AL_FILTERS_META = [
  { id: "all", ar: "الكل", en: "All" },
  { id: "success", ar: "ناجح", en: "Success" },
  { id: "failed", ar: "فاشل", en: "Failed" },
  { id: "needs_approval", ar: "يحتاج موافقة", en: "Needs Approval" },
  { id: "rejected", ar: "مرفوض", en: "Rejected" },
  { id: "dangerous", ar: "خطير", en: "Dangerous" },
];

function getDefaultAuditState() {
  return {
    permLevel: "approve_before", // read_only | approve_before | auto_bounded | advanced_restricted (never default)
    emergencyStopped: false,
    entries: [
      {
        id: "aud_1",
        status: "success",
        agentAr: "المساعد الرئيسي",
        agentEn: "Main Assistant",
        actionAr: "قراءة ملف خطة اليوم daily-plan.md",
        actionEn: "Read daily-plan.md",
        time: "10:12",
        deviceAr: "هذا الهاتف",
        deviceEn: "This Phone",
        toolAr: "ملفات (Files)",
        toolEn: "Files",
        approvalAr: "موافقة المستخدم: تمت",
        approvalEn: "User Approval: Approved",
        resultAr: "ناجح — تمت قراءة 4.2 KB تجريبيًا",
        resultEn: "Success — read 4.2 KB (demo)",
        detailsAr: "عملية قراءة تجريبية داخل مساحة العمل دون أي تعديل.",
        detailsEn: "Demo read operation inside workspace with zero modifications.",
      },
      {
        id: "aud_2",
        status: "needs_approval",
        agentAr: "المساعد الرئيسي",
        agentEn: "Main Assistant",
        actionAr: "تحديث ملف الإعدادات tasks-config.json",
        actionEn: "Update tasks-config.json",
        time: "10:18",
        deviceAr: "هذا الهاتف",
        deviceEn: "This Phone",
        toolAr: "ملفات (Files)",
        toolEn: "Files",
        approvalAr: "موافقة المستخدم: بانتظار القرار",
        approvalEn: "User Approval: Pending",
        resultAr: "يحتاج موافقة قبل الكتابة",
        resultEn: "Needs approval before write",
        detailsAr: "العملية متوقفة بانتظار موافقتك الصريحة على الفروقات المقترحة.",
        detailsEn: "Paused awaiting your explicit approval of proposed diffs.",
      },
      {
        id: "aud_3",
        status: "rejected",
        agentAr: "منظّم المهام",
        agentEn: "Task Organizer",
        actionAr: "حذف ملفات مؤقتة تلقائيًا",
        actionEn: "Auto-delete temporary files",
        time: "08:46",
        deviceAr: "هذا الهاتف",
        deviceEn: "This Phone",
        toolAr: "النظام (System)",
        toolEn: "System",
        approvalAr: "موافقة المستخدم: مرفوض",
        approvalEn: "User Approval: Rejected",
        resultAr: "مرفوض — لم يتم حذف أي ملف",
        resultEn: "Rejected — no files deleted",
        detailsAr: "رفض المستخدم إجراء الحذف فأُلغي التنفيذ فورًا.",
        detailsEn: "User rejected deletion; execution aborted immediately.",
      },
      {
        id: "aud_4",
        status: "failed",
        agentAr: "باحث سريع",
        agentEn: "Quick Researcher",
        actionAr: "اختبار اتصال خادم بعيد عبر SSH (تجريبي)",
        actionEn: "Test remote SSH connection (demo)",
        time: "09:25",
        deviceAr: "خادم التجارب السحابي",
        deviceEn: "Sandbox Server",
        toolAr: "الطرفية (Terminal)",
        toolEn: "Terminal",
        approvalAr: "موافقة المستخدم: تمت",
        approvalEn: "User Approval: Approved",
        resultAr: "فاشل — انتهت مهلة الاتصال التجريبي",
        resultEn: "Failed — demo connection timed out",
        detailsAr: "فشل تجريبي محاكى لاختبار الفلاتر والسجل؛ لا يوجد اتصال شبكة حقيقي.",
        detailsEn: "Simulated demo failure for log filtering; no real network connection.",
      },
      {
        id: "aud_5",
        status: "dangerous",
        agentAr: "المساعد الرئيسي",
        agentEn: "Main Assistant",
        actionAr: "محاولة تعبئة كلمة مرور / رمز تحقق تلقائيًا",
        actionEn: "Attempt auto-fill password / OTP code",
        time: "09:40",
        deviceAr: "هذا الهاتف",
        deviceEn: "This Phone",
        toolAr: "لمس وكتابة (Tap & Type)",
        toolEn: "Tap & Type",
        approvalAr: "موافقة المستخدم: محظور تلقائيًا",
        approvalEn: "User Approval: Blocked by Policy",
        resultAr: "خطير ومحظور — ممنوع تنفيذ كلمات المرور وأكواد التحقق تلقائيًا أبدًا",
        resultEn: "Dangerous & Blocked — passwords, OTPs, payments & security changes never auto-run",
        detailsAr: "تم حظر الإجراء تلقائيًا بموجب القاعدة الصريحة: ممنوع تنفيذ كلمات المرور وأكواد التحقق والمدفوعات وتغييرات أمان النظام تلقائيًا أبدًا.",
        detailsEn: "Blocked automatically under hard safety rule: passwords, OTP codes, payments, and security setting changes never execute automatically.",
      },
      {
        id: "aud_6",
        status: "dangerous",
        agentAr: "مساعد المبيعات",
        agentEn: "Sales Assistant",
        actionAr: "إجراء عملية دفع أو تعديل إعداد أمان النظام",
        actionEn: "Trigger payment or system security change",
        time: "10:02",
        deviceAr: "هذا الهاتف",
        deviceEn: "This Phone",
        toolAr: "الاتصالات (Integrations)",
        toolEn: "Integrations",
        approvalAr: "موافقة المستخدم: محظور",
        approvalEn: "User Approval: Blocked",
        resultAr: "خطير ومحظور — يتطلب منعًا مطلقًا للتنفيذ التلقائي",
        resultEn: "Dangerous & Blocked — strictly forbidden from auto-execution",
        detailsAr: "المدفوعات وتغييرات أمان النظام ممنوعة من التنفيذ التلقائي في جميع الأوضاع.",
        detailsEn: "Payments and system security changes are strictly blocked from automatic execution.",
      },
    ],
  };
}

function readSavedAuditState() {
  const def = getDefaultAuditState();
  try {
    const raw = localStorage.getItem(AUDIT_LOG_STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    if (!p || typeof p !== "object") return def;
    // الأذونات المتقدمة ليست افتراضية أبدًا
    const validPerms = ["read_only", "approve_before", "auto_bounded", "advanced_restricted"];
    const savedPerm = validPerms.includes(p.permLevel) ? p.permLevel : "approve_before";
    return {
      permLevel: savedPerm,
      emergencyStopped: Boolean(p.emergencyStopped),
      entries: Array.isArray(p.entries) && p.entries.length ? p.entries : def.entries,
    };
  } catch (_) {
    return def;
  }
}

function saveAuditState(st) {
  try {
    localStorage.setItem(AUDIT_LOG_STORAGE_KEY, JSON.stringify(st));
  } catch (_) {}
}

appState.audit = readSavedAuditState();
let activeAuditFilter = "all";
let pendingStrongConfirm = null; // { kind: "emergency" | "advanced_perm", phrase: string }
let activeAuditEntryDetailsId = null;

function appendAuditEntry(entry) {
  const isEn = appState.lang === "en";
  const nowStr =
    typeof getFormattedNowClock === "function" ? getFormattedNowClock(isEn) : "10:48";
  const item = {
    id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    time: nowStr,
    ...entry,
  };
  appState.audit.entries.unshift(item);
  saveAuditState(appState.audit);
  renderAuditLogScreen();
}

function getAuditStatusBadgeMeta(status, isEn) {
  const map = {
    success: { ar: "ناجح", en: "Success", cls: "pill-tag--green" },
    failed: { ar: "فاشل", en: "Failed", cls: "pill-tag--amber" },
    needs_approval: { ar: "يحتاج موافقة", en: "Needs Approval", cls: "pill-tag--blue" },
    rejected: { ar: "مرفوض", en: "Rejected", cls: "pill-tag" },
    dangerous: { ar: "خطير", en: "Dangerous", cls: "pill-tag--amber" },
  };
  return map[status] || map.success;
}

function renderAuditLogScreen() {
  const isEn = appState.lang === "en";
  const st = appState.audit;
  const setTxt = (id, ar, en) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  };

  const sideBadge = document.getElementById("sidebar-audit-badge");
  if (sideBadge) sideBadge.textContent = String(st.entries.length);

  setTxt("al-top-title", "سجل التدقيق", "Audit Log");
  setTxt("btn-al-export-top", "تصدير", "Export");
  setTxt("btn-al-export-btn", "تصدير نصي (.txt)", "Export (.txt)");
  setTxt("al-emergency-title", "إيقاف طوارئ شامل للتنفيذ والأجهزة", "Emergency Stop for Tasks & Devices");
  setTxt(
    "al-emergency-desc",
    "يوقف فورًا جميع المهام الجارية والأوامر المعلقة والتحكم بالأجهزة بعد تأكيد واضح قبل التنفيذ.",
    "Immediately halts running tasks, pending commands, and device control after explicit confirmation."
  );
  setTxt("btn-al-emergency-stop", "إيقاف طوارئ", "Emergency Stop");

  const emCard = document.getElementById("al-emergency-card");
  const emPill = document.getElementById("al-emergency-status-pill");
  if (emCard) emCard.classList.toggle("al-emergency-card--active", Boolean(st.emergencyStopped));
  if (emPill) {
    emPill.className = st.emergencyStopped ? "pill-tag pill-tag--amber" : "pill-tag pill-tag--green";
    emPill.textContent = st.emergencyStopped
      ? isEn ? "Emergency Halted" : "متوقف طارئًا"
      : isEn ? "Normal Mode • Ready" : "الوضع الطبيعي • نشط";
  }

  setTxt(
    "al-hard-lock-title",
    "قاعدة إلزامية: ممنوع التنفيذ التلقائي أبدًا",
    "Hard Safety Rule: Never Auto-Execute"
  );
  setTxt(
    "al-hard-lock-text",
    "ممنوع تنفيذ كلمات المرور وأكواد التحقق (OTP) والمدفوعات وتغييرات أمان النظام تلقائيًا في أي وضع أو مستوى أذونات.",
    "Passwords, OTP verification codes, payments, and system security changes must never auto-execute under any mode or permission level."
  );

  setTxt("al-perms-section-label", "مستويات الأذونات (4 مستويات)", "Permission Levels (4 Levels)");
  setTxt("al-p-ro-title", "قراءة فقط", "Read Only");
  setTxt("al-p-ro-tag", "آمن", "Safe");
  setTxt("al-p-ro-desc", "قراءة ومعاينة فقط دون أي تعديل أو تنفيذ أوامر.", "Read and preview only with zero edits or command execution.");

  setTxt("al-p-ab-title", "موافقة قبل التنفيذ", "Approve Before Execution");
  setTxt("al-p-ab-tag", "افتراضي", "Default");
  setTxt("al-p-ab-desc", "يطلب موافقتك الواضحة قبل تنفيذ كل خطوة أو تعديل.", "Requests your clear approval before every step or edit.");

  setTxt("al-p-au-title", "تلقائي ضمن حدود (وموافقة بعدها)", "Auto Within Limits (Approval After)");
  setTxt("al-p-au-tag", "حدود + موافقة", "Bounded + Approval");
  setTxt(
    "al-p-au-desc",
    "ينفّذ الخطوات البسيطة ضمن حدود محددة ويطلب موافقة بعدها للمراحل الحساسة.",
    "Runs minor steps within strict limits and requires approval for subsequent sensitive steps."
  );

  setTxt("al-p-ad-title", "أذونات متقدمة (إعداد خطير منفصل)", "Advanced Permissions (Separate Risky Setting)");
  setTxt("al-p-ad-tag", "خطير • ليس افتراضيًا", "Risky • Never Default");
  setTxt(
    "al-p-ad-desc",
    "إعداد خطير منفصل — غير افتراضي أبدًا ويتطلب تحذيرًا وتأكيدًا قويًا.",
    "Separate high-risk setting — never default, requiring explicit warning and strong confirmation."
  );

  document.querySelectorAll("[data-al-perm]").forEach((btn) => {
    const sel = btn.dataset.alPerm === st.permLevel;
    btn.classList.toggle("is-selected", sel);
    btn.setAttribute("aria-checked", String(sel));
  });

  setTxt("al-log-section-label", `سجل العمليات (${st.entries.length})`, `Audit Entries (${st.entries.length})`);
  setTxt(
    "al-demo-note",
    "ملحوظة: سجل التدقيق ومستويات الأذونات والإيقاف الطارئ تجريبية للعرض فقط؛ تُحفظ في المتصفح ولا يتم تنفيذ أي إجراءات حقيقية على الهاتف.",
    "Note: Audit log, permission levels, and emergency stop are demo previews saved in this browser with no real device actions."
  );

  document.querySelectorAll("[data-al-filter]").forEach((btn) => {
    const fid = btn.dataset.alFilter;
    const act = fid === activeAuditFilter;
    btn.classList.toggle("is-active", act);
    btn.setAttribute("aria-selected", String(act));
    const meta = AL_FILTERS_META.find((m) => m.id === fid);
    if (meta) btn.textContent = isEn ? meta.en : meta.ar;
  });

  const listEl = document.getElementById("al-entries-list");
  const emptyEl = document.getElementById("al-entries-empty");
  if (!listEl) return;

  const filtered = st.entries.filter((item) =>
    activeAuditFilter === "all" ? true : item.status === activeAuditFilter
  );

  listEl.innerHTML = "";
  filtered.forEach((item) => {
    const badge = getAuditStatusBadgeMeta(item.status, isEn);
    const card = document.createElement("article");
    card.className = `al-entry-card glass-surface${item.status === "dangerous" ? " al-entry-card--dangerous" : ""}`;

    const top = document.createElement("div");
    top.className = "al-entry-card__top";
    top.innerHTML =
      `<strong class="al-entry-card__action">${isEn ? item.actionEn || item.actionAr : item.actionAr}</strong>` +
      `<span class="pill-tag ${badge.cls}">${isEn ? badge.en : badge.ar}</span>`;

    const meta = document.createElement("div");
    meta.className = "al-entry-card__meta";
    meta.textContent =
      `${isEn ? "Agent" : "الوكيل"}: ${isEn ? item.agentEn || item.agentAr : item.agentAr} • ` +
      `${isEn ? "Time" : "الوقت"}: ${item.time} • ` +
      `${isEn ? "Device" : "الجهاز"}: ${isEn ? item.deviceEn || item.deviceAr : item.deviceAr} • ` +
      `${isEn ? "Tool" : "الأداة"}: ${isEn ? item.toolEn || item.toolAr : item.toolAr} • ` +
      `${isEn ? item.approvalEn || item.approvalAr : item.approvalAr}`;

    const foot = document.createElement("div");
    foot.className = "al-entry-card__foot";

    const resSpan = document.createElement("span");
    resSpan.className = "al-entry-card__result";
    resSpan.textContent = isEn ? item.resultEn || item.resultAr : item.resultAr;

    const detBtn = document.createElement("button");
    detBtn.type = "button";
    detBtn.className = "soft-btn";
    detBtn.dataset.openAuditEntry = item.id;
    detBtn.textContent = isEn ? "Details" : "التفاصيل";

    foot.append(resSpan, detBtn);
    card.append(top, meta, foot);
    listEl.appendChild(card);
  });

  if (emptyEl) {
    emptyEl.hidden = filtered.length > 0;
    emptyEl.textContent = isEn
      ? "No audit entries match this filter."
      : "لا توجد عمليات مطابقة للفلتر الحالي.";
  }
}

function openStrongConfirmModal(kind) {
  const isEn = appState.lang === "en";
  const phrase = kind === "emergency" ? "STOP" : "ADVANCED";
  pendingStrongConfirm = { kind, phrase };

  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  if (kind === "emergency") {
    setTxt("al-sc-badge", isEn ? "Emergency Confirmation" : "تأكيد إيقاف طارئ");
    setTxt("al-sc-title", isEn ? "Confirm Emergency Stop" : "تأكيد الإيقاف الطارئ");
    setTxt(
      "al-sc-desc",
      isEn
        ? "This will halt running tasks, pending steps, and device control in this demo state."
        : "سيتم إيقاف المهام الجارية والخطوات المعلقة والتحكم بالأجهزة فورًا في الحالة التجريبية."
    );
  } else {
    setTxt("al-sc-badge", isEn ? "High-Risk Permission Warning" : "تحذير أذونات متقدمة");
    setTxt("al-sc-title", isEn ? "Enable Advanced Permissions?" : "تفعيل الأذونات المتقدمة؟");
    setTxt(
      "al-sc-desc",
      isEn
        ? "Warning: Advanced permissions are risky and never default. Passwords, OTPs, payments, and security changes remain blocked."
        : "تحذير: الأذونات المتقدمة إعداد خطير منفصل وليست افتراضية أبدًا. كلمات المرور وأكواد التحقق والمدفوعات وتغييرات أمان النظام تبقى محظورة تلقائيًا."
    );
  }

  const labelEl = document.getElementById("al-sc-phrase-label");
  const inputEl = document.getElementById("al-sc-phrase-input");
  const fbEl = document.getElementById("al-sc-feedback");
  if (labelEl) {
    labelEl.textContent = isEn
      ? `Type "${phrase}" to confirm:`
      : `اكتب كلمة «${phrase}» للتأكيد:`;
  }
  if (inputEl) {
    inputEl.value = "";
    inputEl.setAttribute("dir", "ltr");
    inputEl.placeholder = phrase;
  }
  if (fbEl) fbEl.hidden = true;

  setTxt("btn-al-sc-confirm", isEn ? "Confirm" : "تأكيد");
  setTxt("btn-al-sc-cancel", isEn ? "Cancel" : "إلغاء");

  openOverlay("modal-al-strong-confirm");
  if (inputEl) inputEl.focus();
}

function executeEmergencyStopNow() {
  const isEn = appState.lang === "en";
  appState.audit.emergencyStopped = true;

  // إيقاف المهام الجارية في مركز المهام
  if (Array.isArray(appState.hubTasks)) {
    appState.hubTasks.forEach((t) => {
      if (t.category === "running") {
        t.paused = true;
      }
    });
    if (typeof saveHubTasks === "function") saveHubTasks(appState.hubTasks);
    if (typeof renderTasksHubUI === "function") renderTasksHubUI();
  }

  // إيقاف التحكم بالهاتف والمحرك المحلي والجلسات
  if (appState.toggles) {
    appState.toggles.phoneControl = false;
    if (typeof saveToggles === "function") saveToggles(appState.toggles);
    if (typeof syncToggleSettingsUI === "function") syncToggleSettingsUI();
  }
  if (appState.devicesHub) {
    appState.devicesHub.localEngineRunning = false;
    appState.devicesHub.activeSessions = [];
    if (typeof saveDevicesHub === "function") saveDevicesHub(appState.devicesHub);
    if (typeof syncDevicesHubUI === "function") syncDevicesHubUI();
  }

  appendAuditEntry({
    status: "dangerous",
    agentAr: "نظام الأمان",
    agentEn: "Safety System",
    actionAr: "تنفيذ الإيقاف الطارئ الشامل",
    actionEn: "Triggered Emergency Stop",
    deviceAr: "هذا الهاتف والأجهزة",
    deviceEn: "Phone & Devices",
    toolAr: "إيقاف طوارئ",
    toolEn: "Emergency Stop",
    approvalAr: "موافقة المستخدم: تأكيد قوي",
    approvalEn: "User Approval: Strong Confirm",
    resultAr: "تم إيقاف المهام الجارية والأوامر المعلقة والتحكم بالأجهزة",
    resultEn: "Halted running tasks, pending actions & device control",
    detailsAr: "تم تفعيل الإيقاف الطارئ بعد التأكيد اليدوي.",
    detailsEn: "Emergency stop activated after manual confirmation.",
  });

  showUiOnlyToast(
    isEn
      ? "Emergency stop activated — running tasks and device control halted (demo)"
      : "تم تفعيل الإيقاف الطارئ — أُوقفت المهام الجارية والتحكم بالأجهزة"
  );
}

function exportAuditLogAsTxt() {
  const isEn = appState.lang === "en";
  const lines = [
    isEn ? "=== mooni — Audit Log Export (Demo) ===" : "=== mooni — تصدير سجل التدقيق (تجريبي) ===",
    `${isEn ? "Permission Level" : "مستوى الأذونات"}: ${appState.audit.permLevel}`,
    `${isEn ? "Emergency Stop" : "الإيقاف الطارئ"}: ${appState.audit.emergencyStopped ? "ON" : "OFF"}`,
    isEn
      ? "Hard Rule: Passwords, OTP codes, payments & security changes never auto-execute."
      : "قاعدة صارمة: كلمات المرور وأكواد التحقق والمدفوعات وتغييرات أمان النظام لا تُنفّذ تلقائيًا أبدًا.",
    "",
  ];

  appState.audit.entries.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. [${item.status}] ${item.time} — ${isEn ? item.actionEn || item.actionAr : item.actionAr}`,
      `   ${isEn ? "Agent" : "الوكيل"}: ${isEn ? item.agentEn || item.agentAr : item.agentAr} | ${isEn ? "Device" : "الجهاز"}: ${isEn ? item.deviceEn || item.deviceAr : item.deviceAr} | ${isEn ? "Tool" : "الأداة"}: ${isEn ? item.toolEn || item.toolAr : item.toolAr}`,
      `   ${isEn ? item.approvalEn || item.approvalAr : item.approvalAr} | ${isEn ? item.resultEn || item.resultAr : item.resultAr}`,
      `   ${isEn ? item.detailsEn || item.detailsAr : item.detailsAr}`,
      ""
    );
  });

  try {
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mooni-audit-log.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showUiOnlyToast(isEn ? "Audit log exported (.txt)" : "تم تصدير سجل التدقيق (.txt)");
  } catch (_) {
    showUiOnlyToast(isEn ? "Export failed" : "تعذّر التصدير");
  }
}

function openAuditEntryDetailsModal(entryId) {
  const item = appState.audit.entries.find((e) => e.id === entryId);
  if (!item) return;
  activeAuditEntryDetailsId = entryId;
  const isEn = appState.lang === "en";

  const titleEl = document.getElementById("al-ed-title");
  const subEl = document.getElementById("al-ed-sub");
  const bodyEl = document.getElementById("al-ed-body");
  const closeBtn = document.getElementById("btn-al-ed-close");

  if (titleEl) titleEl.textContent = isEn ? item.actionEn || item.actionAr : item.actionAr;
  if (subEl) subEl.textContent = `${item.time} • ${isEn ? item.agentEn || item.agentAr : item.agentAr}`;
  if (closeBtn) closeBtn.textContent = isEn ? "Close" : "إغلاق";

  if (bodyEl) {
    const text =
      `${isEn ? "Agent" : "الوكيل"}: ${isEn ? item.agentEn || item.agentAr : item.agentAr}\n` +
      `${isEn ? "Action" : "الإجراء"}: ${isEn ? item.actionEn || item.actionAr : item.actionAr}\n` +
      `${isEn ? "Time" : "الوقت"}: ${item.time}\n` +
      `${isEn ? "Device" : "الجهاز"}: ${isEn ? item.deviceEn || item.deviceAr : item.deviceAr}\n` +
      `${isEn ? "Tool" : "الأداة"}: ${isEn ? item.toolEn || item.toolAr : item.toolAr}\n` +
      `${isEn ? item.approvalEn || item.approvalAr : item.approvalAr}\n` +
      `${isEn ? "Result" : "النتيجة"}: ${isEn ? item.resultEn || item.resultAr : item.resultAr}\n\n` +
      `${isEn ? "Details" : "التفاصيل"}:\n${isEn ? item.detailsEn || item.detailsAr : item.detailsAr}`;
    bodyEl.innerHTML = `<pre class="task-file-pre">${text}</pre>`;
  }

  openOverlay("modal-al-entry-details");
}

document.addEventListener("click", (e) => {
  const isEn = appState.lang === "en";

  const filterBtn = e.target.closest("[data-al-filter]");
  if (filterBtn) {
    activeAuditFilter = filterBtn.dataset.alFilter;
    renderAuditLogScreen();
    return;
  }

  const permBtn = e.target.closest("[data-al-perm]");
  if (permBtn) {
    const chosen = permBtn.dataset.alPerm;
    if (chosen === "advanced_restricted") {
      openStrongConfirmModal("advanced_perm");
      return;
    }
    appState.audit.permLevel = chosen;
    saveAuditState(appState.audit);
    renderAuditLogScreen();
    showUiOnlyToast(isEn ? "Permission level saved (demo)" : "تم حفظ مستوى الأذونات (تجريبي)");
    return;
  }

  if (e.target.closest('[data-action="al-open-emergency-confirm"]')) {
    openStrongConfirmModal("emergency");
    return;
  }

  if (e.target.closest('[data-action="al-sc-confirm"]') && pendingStrongConfirm) {
    const inp = document.getElementById("al-sc-phrase-input");
    const fb = document.getElementById("al-sc-feedback");
    const typed = (inp ? inp.value : "").trim().toUpperCase();

    if (typed !== pendingStrongConfirm.phrase) {
      if (fb) {
        fb.hidden = false;
        fb.className = "provider-test-result provider-test-result--error";
        fb.textContent = isEn
          ? `Please type "${pendingStrongConfirm.phrase}" to confirm.`
          : `يرجى كتابة كلمة «${pendingStrongConfirm.phrase}» للتأكيد.`;
      }
      return;
    }

    const kind = pendingStrongConfirm.kind;
    pendingStrongConfirm = null;
    closeOverlay("modal-al-strong-confirm");

    if (kind === "emergency") {
      executeEmergencyStopNow();
    } else if (kind === "advanced_perm") {
      appState.audit.permLevel = "advanced_restricted";
      saveAuditState(appState.audit);
      renderAuditLogScreen();
      showUiOnlyToast(
        isEn
          ? "Advanced permission mode enabled (demo) — sensitive auto-blocks remain enforced"
          : "تم تفعيل الأذونات المتقدمة (تجريبي) — الحظر الصارم للبيانات الحساسة مستمر"
      );
    }
    return;
  }

  if (e.target.closest('[data-action="al-export-txt"]')) {
    exportAuditLogAsTxt();
    return;
  }

  const detBtn = e.target.closest("[data-open-audit-entry]");
  if (detBtn) {
    openAuditEntryDetailsModal(detBtn.dataset.openAuditEntry);
    return;
  }

  if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
    renderAuditLogScreen();
    if (activeAuditEntryDetailsId) openAuditEntryDetailsModal(activeAuditEntryDetailsId);
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeOverlay("modal-al-strong-confirm");
    closeOverlay("modal-al-entry-details");
  }
});

renderAuditLogScreen();

/* =========================================================
   الخطوة 12: تعريف أول تشغيل (Onboarding — 4 خطوات + حفظ الإتمام + إعادة العرض)
   ========================================================= */
const ONBOARDING_STORAGE_KEY = "mooni_onboarding_v12";

function getDefaultOnboardingState() {
  return {
    completed: false,
    mode: "hybrid", // local | cloud | hybrid
    aiChoice: "local_1_7b", // local_1_7b | cloud_pro
  };
}

function readSavedOnboardingState() {
  const def = getDefaultOnboardingState();
  try {
    const raw = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw);
    if (!p || typeof p !== "object") return def;
    return {
      completed: Boolean(p.completed),
      mode: ["local", "cloud", "hybrid"].includes(p.mode) ? p.mode : def.mode,
      aiChoice: ["local_1_7b", "cloud_pro"].includes(p.aiChoice) ? p.aiChoice : def.aiChoice,
    };
  } catch (_) {
    return def;
  }
}

function saveOnboardingState(st) {
  try {
    localStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify(st));
  } catch (_) {}
}

appState.onboarding = readSavedOnboardingState();
let activeOnboardingStep = 1;

function syncOnboardingVisibilityClass() {
  const shell = document.getElementById("app-shell") || document.querySelector(".app-shell");
  if (!shell) return;
  const onScreen = getCurrentVisibleScreenId() === "onboarding";
  shell.classList.toggle("is-onboarding-active", onScreen);
}

function renderOnboardingUI() {
  const isEn = appState.lang === "en";
  const st = appState.onboarding;
  const step = activeOnboardingStep;
  const setTxt = (id, ar, en) => {
    const el = document.getElementById(id);
    if (el) el.textContent = isEn ? en : ar;
  };

  setTxt("settings-replay-ob-title", "إعادة تعريف أول تشغيل", "Replay First-Run Onboarding");
  setTxt(
    "settings-replay-ob-sub",
    "عرض خطوات التعريف التمهيدية الأربع من جديد",
    "Show the 4 introductory onboarding steps again"
  );
  setTxt("settings-replay-ob-badge", "تعريف", "Guide");

  setTxt("ob-top-title", "تعريف أول تشغيل", "First-Run Onboarding");
  setTxt("ob-step-counter", `الخطوة ${step} من 4`, `Step ${step} of 4`);
  setTxt("btn-ob-skip", "تخطي", "Skip");
  setTxt("btn-ob-prev", "السابق", "Previous");
  setTxt("btn-ob-next", "التالي", "Next");
  setTxt("btn-ob-finish", "إنهاء وبدء الاستخدام", "Finish & Start");

  const pct = step * 25;
  const pBar = document.getElementById("ob-progress-bar");
  const pFill = document.getElementById("ob-progress-fill");
  if (pBar) pBar.setAttribute("aria-valuenow", String(pct));
  if (pFill) pFill.style.width = `${pct}%`;

  document.querySelectorAll("[data-ob-indicator]").forEach((chip) => {
    const n = Number(chip.dataset.obIndicator);
    chip.classList.toggle("is-active", n === step);
    chip.classList.toggle("is-done", n < step);
    chip.textContent = n < step ? "✓" : String(n);
  });

  document.querySelectorAll("[data-ob-panel]").forEach((panel) => {
    panel.hidden = Number(panel.dataset.obPanel) !== step;
  });

  // الخطوة 1: ترحيب
  setTxt("ob-s1-badge", "منصة وكلاء ذكاء اصطناعي على الهاتف", "On-Device AI Agent Platform");
  setTxt("ob-s1-title", "مرحبًا بك في mooni", "Welcome to mooni");
  setTxt(
    "ob-s1-desc",
    "mooni هي منصة وكلاء ذكاء اصطناعي على الهاتف تساعدك في المحادثة وتنظيم المهام والعمل مع الأجهزة والأدوات بخطوات واضحة وآمنة (عرض تجريبي).",
    "mooni is a mobile AI agent platform that helps you chat, organize tasks, and work with devices and tools clearly and safely (demo preview)."
  );

  // الخطوة 2: وضع التشغيل
  setTxt("ob-s2-title", "اختر وضع التشغيل", "Choose Execution Mode");
  setTxt(
    "ob-s2-sub",
    "يمكنك تغيير الوضع لاحقًا في أي وقت من الإعدادات أو الحساب.",
    "You can switch modes anytime later from Settings or Account."
  );
  setTxt("ob-m-local-title", "محلي على الهاتف", "Local on Phone");
  setTxt("ob-m-local-tag", "خصوصية وتوفير", "Privacy & Savings");
  setTxt(
    "ob-m-local-desc",
    "يعمل على هاتفك بدون الاعتماد على خوادم خارجية، ويحافظ على بياناتك ويوفّر الإنترنت.",
    "Runs on your phone without relying on external servers, protecting privacy and saving data."
  );
  setTxt("ob-m-cloud-title", "سحابي", "Cloud");
  setTxt("ob-m-cloud-tag", "قدرات أوسع", "Broader Power");
  setTxt(
    "ob-m-cloud-desc",
    "يعتمد على نماذج سحابية للتحليل الأعمق والمهام المتعددة عند توفر الاتصال.",
    "Uses cloud models for deeper analysis and multi-step tasks when connected."
  );
  setTxt("ob-m-hybrid-title", "مختلط", "Hybrid");
  setTxt("ob-m-hybrid-tag", "متوازن", "Balanced");
  setTxt(
    "ob-m-hybrid-desc",
    "يجمع بين السرعة والخصوصية المحلية على الهاتف وبين قوة النماذج السحابية حسب الحاجة.",
    "Combines fast local privacy on your phone with cloud capabilities when needed."
  );

  document.querySelectorAll("[data-ob-mode]").forEach((btn) => {
    const sel = btn.dataset.obMode === st.mode;
    btn.classList.toggle("is-selected", sel);
    btn.setAttribute("aria-checked", String(sel));
  });

  // الخطوة 3: إعداد الذكاء (بدون مفتاح حقيقي)
  setTxt("ob-s3-title", "إعداد الذكاء (عرض تجريبي)", "AI Setup (Demo Preview)");
  setTxt(
    "ob-s3-sub",
    "اختر نموذجًا محليًا للتنزيل التجريبي أو مزوّدًا سحابيًا — لا يتم طلب أو حفظ أي مفتاح API حقيقي هنا.",
    "Pick a local model for demo download or a cloud provider — no real API key is requested or saved here."
  );
  setTxt("ob-ai-local-title", "نموذج محلي 1.7B (تنزيل تجريبي)", "Local 1.7B Model (Demo Download)");
  setTxt("ob-ai-local-tag", "محلي", "Local");
  setTxt(
    "ob-ai-local-desc",
    "خيار محلي خفيف للمعاينة على الجهاز بدون مفتاح سحابي.",
    "Lightweight on-device preview option with no cloud key required."
  );
  setTxt("ob-ai-cloud-title", "مزوّد سحابي — برو 2.5 (تجريبي)", "Cloud Provider — Pro 2.5 (Demo)");
  setTxt("ob-ai-cloud-tag", "سحابي", "Cloud");
  setTxt(
    "ob-ai-cloud-desc",
    "معاينة سحابية تجريبية جاهزة فورًا دون إدخال أي مفتاح حقيقي.",
    "Ready-to-preview demo cloud option with no real key required."
  );
  setTxt(
    "ob-no-key-note",
    "ملحوظة: لا يتم طلب أو تخزين أي مفتاح API حقيقي في هذه الخطوة؛ الإعداد تجريبي لأغراض المعاينة فقط.",
    "Note: No real API key is requested or stored in this step; this setup is for demo preview only."
  );

  document.querySelectorAll("[data-ob-ai]").forEach((btn) => {
    const sel = btn.dataset.obAi === st.aiChoice;
    btn.classList.toggle("is-selected", sel);
    btn.setAttribute("aria-checked", String(sel));
  });

  // الخطوة 4: الأذونات عند الحاجة فقط
  setTxt("ob-s4-badge", "أذونات عند الحاجة فقط", "Permissions Only When Needed");
  setTxt(
    "ob-s4-title",
    "الأذونات عند الحاجة فقط، وليس كلها في أول تشغيل",
    "Permissions requested only when needed — never all on first launch"
  );
  setTxt(
    "ob-s4-desc",
    "لن يطلب التطبيق كل الأذونات دفعةً واحدة عند أول تشغيل؛ يُطلب كل إذن فقط وقت استخدام ميزته وبموافقتك الواضحة.",
    "The app will not ask for all permissions upfront on first launch; each permission is requested only when you use its feature and with your clear approval."
  );
  setTxt(
    "ob-s4-demo-note",
    "ملحوظة: جميع خطوات التعريف واختياراته تجريبية للعرض فقط وتُحفظ محليًا في هذا المتصفح.",
    "Note: All onboarding steps and selections are demo previews saved locally in this browser."
  );

  const prevBtn = document.getElementById("btn-ob-prev");
  const nextBtn = document.getElementById("btn-ob-next");
  const finBtn = document.getElementById("btn-ob-finish");
  if (prevBtn) prevBtn.hidden = step <= 1;
  if (nextBtn) nextBtn.hidden = step >= 4;
  if (finBtn) finBtn.hidden = step < 4;
}

function finishOnboardingAndEnterApp(skipped) {
  const isEn = appState.lang === "en";
  appState.onboarding.completed = true;
  saveOnboardingState(appState.onboarding);

  if (!skipped && appState.modelPicker) {
    appState.modelPicker.selectedModelId =
      appState.onboarding.aiChoice === "cloud_pro" ? "pro-2.5" : "local-1.7b";
    if (typeof saveModelPickerState === "function") {
      saveModelPickerState(appState.modelPicker);
    }
    if (typeof syncModelPickerAcrossApp === "function") {
      syncModelPickerAcrossApp();
    }
  }

  navigateTo("home");
  syncOnboardingVisibilityClass();
  if (typeof syncBottomNavUI === "function") syncBottomNavUI();

  showUiOnlyToast(
    skipped
      ? isEn ? "Onboarding skipped (demo)" : "تم تخطي التعريف وحفظ الحالة"
      : isEn ? "Onboarding completed — welcome to mooni (demo)" : "اكتمل التعريف — أهلًا بك في mooni"
  );
}

document.addEventListener("click", (e) => {
  if (e.target.closest('[data-action="replay-onboarding"]')) {
    activeOnboardingStep = 1;
    renderOnboardingUI();
    navigateTo("onboarding");
    syncOnboardingVisibilityClass();
    return;
  }

  if (e.target.closest('[data-action="ob-prev"]')) {
    if (activeOnboardingStep > 1) {
      activeOnboardingStep -= 1;
      renderOnboardingUI();
    }
    return;
  }

  if (e.target.closest('[data-action="ob-next"]')) {
    if (activeOnboardingStep < 4) {
      activeOnboardingStep += 1;
      renderOnboardingUI();
    }
    return;
  }

  if (e.target.closest('[data-action="ob-skip"]')) {
    finishOnboardingAndEnterApp(true);
    return;
  }

  if (e.target.closest('[data-action="ob-finish"]')) {
    finishOnboardingAndEnterApp(false);
    return;
  }

  const modeBtn = e.target.closest("[data-ob-mode]");
  if (modeBtn) {
    appState.onboarding.mode = modeBtn.dataset.obMode;
    saveOnboardingState(appState.onboarding);
    renderOnboardingUI();
    return;
  }

  const aiBtn = e.target.closest("[data-ob-ai]");
  if (aiBtn) {
    appState.onboarding.aiChoice = aiBtn.dataset.obAi;
    saveOnboardingState(appState.onboarding);
    renderOnboardingUI();
    return;
  }

  if (e.target.closest('#btn-toggle-lang, [data-action="toggle-lang"]')) {
    renderOnboardingUI();
  }
});

renderOnboardingUI();

// إظهار تعريف أول تشغيل تلقائيًا عند أول زيارة فقط (إذا لم يكتمل بعد)
if (!appState.onboarding.completed) {
  activeOnboardingStep = 1;
  renderOnboardingUI();
  navigateTo("onboarding");
}
syncOnboardingVisibilityClass();
if (typeof syncBottomNavUI === "function") syncBottomNavUI();
