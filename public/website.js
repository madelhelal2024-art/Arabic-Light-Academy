(() => {
  const $ = (s) => document.querySelector(s),
    ar = document.documentElement.lang === "ar",
    t = (en, arabic) => (ar ? arabic : en);
  // The platform opens in the language last used on the website.
  try {
    localStorage.setItem("ala-site-lang", ar ? "ar" : "en");
    document.cookie = "ala-site-lang=" + (ar ? "ar" : "en") + "; path=/; max-age=31536000; samesite=lax";
  } catch {}
  const menu = $("#menu"),
    nav = $("#nav");
  menu?.addEventListener("click", () =>
    menu.setAttribute("aria-expanded", String(nav.classList.toggle("open"))),
  );
  const edit = document.body.dataset.editor === "true";
  if (edit)
    document.addEventListener(
      "click",
      (e) => {
        e.preventDefault();
        const el = e.target.closest("[data-select]");
        if (el)
          window.parent.postMessage({ layer: Number(el.dataset.select) }, "*");
      },
      true,
    );
  const codes = [
      "Arabic Language",
      "Islamic Studies",
      "Qur’anic Arabic",
      "Qur’an & Tajweed",
    ],
    names = ar
      ? [
          "اللغة العربية",
          "الدراسات الإسلامية",
          "عربية القرآن",
          "القرآن والتجويد",
        ]
      : codes;
  for (let f of document.forms) {
    // Store forms run their own script.
    if (f.hasAttribute("data-own")) continue;
    const contact = f.id === "contact-form";
    const field = (name, title, type = "text") =>
      "<label>" +
      title +
      '<input required maxlength="100" type="' +
      type +
      '" name="' +
      name +
      '"></label>';
    const options = (name, title, items, labels) =>
      "<label>" +
      title +
      '<select required name="' +
      name +
      '">' +
      items
        .map((k, i) => '<option value="' + k + '">' + labels[i] + "</option>")
        .join("") +
      "</select></label>";
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const zones = [
      ...new Set([
        zone,
        "UTC",
        ...(Intl.supportedValuesOf?.("timeZone") || [
          "Africa/Cairo",
          "Europe/London",
          "America/New_York",
        ]),
      ]),
    ];
    f.innerHTML =
      field("name", t("Learner or guardian name", "اسم الطالب أو ولي الأمر")) +
      field("email", t("Email", "البريد الإلكتروني"), "email") +
      (contact
        ? ""
        : field("country", t("Country", "البلد")) +
          options("zone", t("Time zone", "المنطقة الزمنية"), zones, zones)) +
      options("program", t("Program", "البرنامج"), codes, names) +
      (contact
        ? "<label>" +
          t("Message", "الرسالة") +
          '<textarea required maxlength="3000" name="body"></textarea></label>'
        : options(
            "period",
            t("Preferred time", "الفترة المفضلة"),
            ["Morning", "Evening"],
            ar ? ["صباحًا", "مساءً"] : ["Morning", "Evening"],
          )) +
      '<input type="hidden" name="website"><div class="ala-span"><p class="muted">' +
      t(
        "Preview · use test details only.",
        "معاينة تجريبية. استخدم بيانات اختبار فقط.",
      ) +
      '</p><button class="btn" type="submit">' +
      t("Send request", "إرسال الطلب") +
      '</button><p role="status"></p></div>';
    let code = new URLSearchParams(location.search).get("program");
    if (code)
      f.elements.program.value =
        codes[
          { arabic: 0, islamic: 1, "quranic-arabic": 2, quran: 3, tajweed: 3 }[
            code
          ] || 0
        ];
    f.onsubmit = async (e) => {
      e.preventDefault();
      if (edit) return;
      const button = f.querySelector("button"),
        status = f.querySelector("[role=status]");
      button.disabled = true;
      status.textContent = "…";
      try {
        const res = await fetch("/api/academy", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Academy": "1" },
          body: JSON.stringify({
            action: "request",
            kind: contact ? "contact" : "placement",
            lang: ar ? "ar" : "en",
            ...Object.fromEntries(new FormData(f)),
          }),
        });
        let data = await res.json();
        if (!res.ok) throw Error(data.error);
        status.textContent = t(
          "Request saved in the academy inbox.",
          "تم استلام الطلب في لوحة الإدارة.",
        );
        f.reset();
      } catch (err) {
        status.textContent = ar
          ? "تعذر الإرسال. راجع البيانات وحاول لاحقًا."
          : err.message;
      } finally {
        button.disabled = false;
      }
    };
  }
  const search = $("#post-search"),
    category = $("#category");
  if (search && category) {
    const filter = () => {
      const q = search.value.trim().toLocaleLowerCase();
      let any = false;
      document.querySelectorAll(".blog-card").forEach((item) => {
        item.hidden = !!(
          (category.value && category.value !== item.dataset.category) ||
          !item.textContent.toLocaleLowerCase().includes(q)
        );
        if (!item.hidden) any = true;
      });
      $("#no-results").hidden = any;
    };
    search.addEventListener("input", filter);
    category.addEventListener("change", filter);
  }
  let box = $("[data-plans]"),
    compare = $("#compare");
  if (box) {
    const rates = document.body.dataset.rates.split(",").map(Number),
      plans = [
        [t("Starter", "البداية"), 5, 8],
        [t("Standard", "الأساسية"), 9, 13],
        [t("Premium", "المكثّفة"), 14, 40],
      ];
    function update() {
      compare.innerHTML = plans
        .map(([name], i) => {
          let card = box.children[i],
            hours = +card.querySelector("select").value,
            rate = rates[i];
          card.querySelector(".price span").textContent =
            "$" + (rate * hours).toFixed(2);
          return (
            "<tr><td>" +
            name +
            "</td><td>" +
            hours +
            "</td><td>$" +
            (hours * rate).toFixed(2) +
            "</td><td>$" +
            rate +
            "</td><td>$" +
            (hours * (rates[0] - rate)).toFixed(2) +
            "</td></tr>"
          );
        })
        .join("");
    }
    box.innerHTML = plans
      .map(
        ([name, min, max], i) =>
          '<article class="card plan ' +
          (i === 1 ? "featured" : "") +
          '"><h3>' +
          name +
          '</h3><p class="muted">' +
          min +
          "–" +
          max +
          " " +
          // Arabic counts 3–10 with a plural noun, 11 and up with a singular.
          (max <= 10
            ? t("hours/month", "ساعات شهريًا")
            : t("hours/month", "ساعة شهريًا")) +
          " · $" +
          rates[i] +
          '</p><div class="price"><span></span> <small>' +
          t("/month", "شهريًا") +
          '</small></div><label class="hour-label">' +
          t("Monthly hours", "الساعات الشهرية") +
          "<select>" +
          Array.from(
            { length: max - min + 1 },
            (_, n) => "<option>" + (n + min) + "</option>",
          ).join("") +
          '</select></label><button type="button" class="btn" data-plan="' +
          i +
          '">' +
          t("Subscribe now", "اشترك الآن") +
          '</button><a class="plan-assess" href="' +
          (ar ? "/ar" : "") +
          '/placement">' +
          t("Not sure? Request a free assessment", "غير متأكد؟ اطلب تحديد المستوى مجانًا") +
          "</a></article>",
      )
      .join("");
    // Subscribing puts the plan with its hours in the cart (same checkout as
    // books and courses); the cart page prices it from the server.
    box.addEventListener("click", (e) => {
      const b = e.target.closest("[data-plan]");
      if (!b) return;
      const hours = b.closest(".plan").querySelector("select").value;
      let cart = [];
      try {
        cart = JSON.parse(localStorage.getItem("ala-cart") || "[]").filter(
          (x) => typeof x === "string" && !/^plan-/.test(x),
        );
      } catch {}
      cart.push("plan-" + b.dataset.plan + "-" + hours);
      localStorage.setItem("ala-cart", JSON.stringify(cart.slice(-20)));
      location.href = (ar ? "/ar" : "") + "/library/cart";
    });
    box.addEventListener("change", () => {
      update();
      labelTables();
    });
    update();
  }
  // On phones, table rows show as cards: each cell carries its column title.
  function labelTables() {
    document.querySelectorAll("main table").forEach((table) => {
      const heads = [...table.querySelectorAll("thead th")].map((th) =>
        th.textContent.trim(),
      );
      table.classList.add("stack-table");
      table.querySelectorAll("tbody tr").forEach((tr) =>
        [...tr.children].forEach((td, i) => {
          if (heads[i]) td.setAttribute("data-label", heads[i]);
        }),
      );
    });
  }
  labelTables();
})();
if (document.body.dataset.editor === "true") {
  const focusLayer = (n) =>
    document
      .querySelector('[data-select="' + n + '"]')
      ?.scrollIntoView({ behavior: "auto", block: "center" });
  addEventListener("message", (e) => {
    if (e.source === parent && Number.isInteger(e.data?.focus))
      focusLayer(e.data.focus);
  });
}

// Light / dark switch: remembered in this browser (lib/theme.ts sets it on load).
(() => {
  const root = document.documentElement;
  const sync = () =>
    document.querySelectorAll("[data-theme-toggle]").forEach((b) =>
      b.setAttribute("aria-pressed", String(root.getAttribute("data-theme") === "dark")),
    );
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme-toggle]");
    if (!b) return;
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("ala-theme", next);
    } catch {}
    sync();
  });
  sync();
})();

// Built sections: countdowns tick every second; counters count up once
// when they come into view (people who prefer less motion see the number).
(() => {
  const timers = document.querySelectorAll(".lx-countdown[data-until]");
  if (timers.length) {
    const tick = () =>
      timers.forEach((el) => {
        const left = Math.max(0, Math.floor((Date.parse(el.dataset.until) - Date.now()) / 1000));
        const v = { d: Math.floor(left / 86400), h: Math.floor((left % 86400) / 3600), m: Math.floor((left % 3600) / 60), s: left % 60 };
        el.querySelectorAll("[data-u]").forEach((b) => (b.textContent = String(v[b.dataset.u])));
      });
    tick();
    setInterval(tick, 1000);
  }
  const counters = document.querySelectorAll(".lx-counter [data-count]");
  if (!counters.length || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const end = Number(e.target.dataset.count) || 0;
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 1400);
        e.target.textContent = Math.round(end * (1 - Math.pow(1 - k, 3))).toLocaleString("en");
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
  });
  counters.forEach((c) => io.observe(c));
})();

// Image sliders: next and previous buttons (swipe and the keyboard work too).
document.querySelectorAll(".lx-slider").forEach((s) => {
  const wrap = document.createElement("div");
  wrap.className = "lx-slider-wrap";
  s.replaceWith(wrap);
  wrap.append(s);
  const rtl = getComputedStyle(s).direction === "rtl";
  for (const [cls, sign, label] of [["prev", -1, "‹"], ["next", 1, "›"]]) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.setAttribute("aria-label", cls === "prev" ? (rtl ? "السابق" : "Previous") : rtl ? "التالي" : "Next");
    b.textContent = rtl ? (label === "‹" ? "›" : "‹") : label;
    b.onclick = () => s.scrollBy({ left: sign * (rtl ? -1 : 1) * s.clientWidth, behavior: "smooth" });
    wrap.append(b);
  }
});

// The offer popup: opens after its delay unless this visitor closed this
// offer within its frequency; closes on ×, "Not now", outside or Esc.
(() => {
  const box = document.querySelector(".ala-promo[data-promo]");
  if (!box) return;
  const key = "ala-promo:" + box.dataset.promo;
  const often = box.dataset.often;
  let seen = null;
  try {
    seen = often === "visit" ? sessionStorage.getItem(key) : localStorage.getItem(key);
  } catch {}
  if (often === "once" && seen) return;
  if (often === "visit" && seen) return;
  if (often === "daily" && seen && Date.now() - Number(seen) < 864e5) return;
  let before = null;
  const close = () => {
    box.hidden = true;
    document.documentElement.classList.remove("promo-open");
    try {
      (often === "visit" ? sessionStorage : localStorage).setItem(key, String(Date.now()));
    } catch {}
    if (before && before.focus) before.focus();
  };
  setTimeout(() => {
    before = document.activeElement;
    box.hidden = false;
    document.documentElement.classList.add("promo-open");
    (box.querySelector(".promo-cta") || box.querySelector(".promo-x")).focus();
  }, Math.max(0, Number(box.dataset.delay) || 0) * 1000);
  box.addEventListener("click", (e) => {
    if (e.target.closest("[data-promo-close]")) close();
    const copy = e.target.closest("[data-promo-copy]");
    if (copy)
      navigator.clipboard?.writeText(copy.dataset.promoCopy).then(() => {
        copy.textContent = copy.dataset.done;
      });
    if (e.target.closest(".promo-cta")) close();
  });
  document.addEventListener("keydown", (e) => {
    if (box.hidden) return;
    if (e.key === "Escape") close();
    // Keep the keyboard inside the window while it is open.
    if (e.key === "Tab") {
      const f = [...box.querySelectorAll("a[href], button")].filter((x) => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) {
        e.preventDefault();
        f[f.length - 1].focus();
      } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) {
        e.preventDefault();
        f[0].focus();
      }
    }
  });
})();
