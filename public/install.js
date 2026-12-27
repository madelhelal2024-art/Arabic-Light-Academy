// "Install the app": one behaviour for the website, the sign-in page and the
// dashboard. Android's Chrome says when the site can be installed; iPhones and
// iPads have no such call, so the button shows the steps. Elsewhere it stays
// hidden, and it goes away once the app is installed.
(() => {
  if (window.alaInstall) return;
  const ua = navigator.userAgent,
    android = /Android/i.test(ua),
    ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1),
    inApp = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  let offer = null,
    done = false;
  const state = () => (inApp || done ? "" : offer ? "prompt" : ios ? "ios" : "");
  // The "no connection" page, for the installed app only (public/sw.js).
  const offline = () => navigator.serviceWorker?.register("/sw.js").catch(() => {});
  const show = () => {
    const on = !!state();
    // The website's own buttons; React draws its own (ui/Install.tsx).
    for (const b of document.querySelectorAll("[data-install]")) b.hidden = !on;
    dispatchEvent(new Event("ala-install"));
  };
  const steps = (ar) => {
    const t = (en, arabic) => (ar ? arabic : en);
    const box = document.createElement("dialog");
    box.className = "install-steps";
    box.dir = ar ? "rtl" : "ltr";
    box.lang = ar ? "ar" : "en";
    box.setAttribute("aria-labelledby", "install-title");
    const add = (tag, text, to = box) => {
      const el = document.createElement(tag);
      el.textContent = text;
      return to.appendChild(el);
    };
    add("h2", t("Install the app", "ثبّت التطبيق")).id = "install-title";
    const list = box.appendChild(document.createElement("ol"));
    add("li", t("Tap the Share button in your browser (a square with an arrow pointing up).", "اضغط زر المشاركة في المتصفح (مربع يخرج منه سهم لأعلى)."), list);
    add("li", t("Choose “Add to Home Screen”.", "اختر «إضافة إلى الشاشة الرئيسية»."), list);
    add("li", t("Tap “Add”. The academy appears among your apps.", "اضغط «إضافة». تظهر الأكاديمية بين تطبيقاتك."), list);
    const close = add("button", t("Got it", "فهمت"));
    close.type = "button";
    close.addEventListener("click", () => box.close());
    box.addEventListener("close", () => box.remove());
    document.body.appendChild(box);
    box.showModal();
  };
  const run = async (lang) => {
    if (state() === "ios") return steps((lang || document.documentElement.lang) === "ar");
    if (!offer) return;
    const asked = offer;
    // An offer can be shown once; Chrome sends a new one when it may be again.
    offer = null;
    try {
      asked.prompt();
      if ((await asked.userChoice).outcome === "accepted") done = true;
    } finally {
      show();
    }
  };
  addEventListener("beforeinstallprompt", (e) => {
    if (!android) return;
    e.preventDefault();
    offer = e;
    show();
  });
  addEventListener("appinstalled", () => {
    done = true;
    offline();
    show();
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest?.("[data-install]")) run();
  });
  window.alaInstall = { state, run };
  if (inApp) offline();
  show();
})();
