// The website's help button: WhatsApp or the academy's AI assistant.
// Answers are shown as plain text; academy page paths become links.
(function () {
  if (document.getElementById("help-fab")) return;
  var ar = (document.documentElement.lang || "").indexOf("ar") === 0;
  var WA = "201098171277";
  var T = ar
    ? {
        open: "تحتاج مساعدة؟",
        close: "إغلاق",
        title: "كيف نساعدك؟",
        wa: "تحدث معنا على واتساب",
        waNote: "يرد فريق الأكاديمية مباشرة",
        ai: "اسأل المساعد الذكي",
        aiNote: "إجابات فورية عن البرامج والدورات والأسعار",
        hello:
          "أهلًا بك! أنا مساعد أكاديمية Arabic Light. اسألني عن البرامج أو الدورات أو الأسعار أو تحديد المستوى.",
        placeholder: "اكتب سؤالك…",
        send: "إرسال",
        thinking: "يكتب…",
        back: "رجوع",
        error: "تعذر الرد الآن. جرّب مرة أخرى أو راسلنا على واتساب.",
        busy: "أسئلة كثيرة في وقت قصير. انتظر دقيقة ثم حاول مرة أخرى.",
        continueWa: "أكمل على واتساب",
        note: "المساعد الذكي قد يخطئ؛ للتفاصيل الدقيقة راسلنا على واتساب.",
        greeting: "السلام عليكم، أريد الاستفسار عن أكاديمية Arabic Light.",
      }
    : {
        open: "Need help?",
        close: "Close",
        title: "How can we help?",
        wa: "Chat with us on WhatsApp",
        waNote: "The academy team answers you directly",
        ai: "Ask the AI assistant",
        aiNote: "Instant answers about programmes, courses and prices",
        hello:
          "Welcome! I'm the Arabic Light Academy assistant. Ask me about programmes, courses, prices or the placement test.",
        placeholder: "Type your question…",
        send: "Send",
        thinking: "Typing…",
        back: "Back",
        error: "No answer right now. Try again, or message us on WhatsApp.",
        busy: "Many questions in a short time. Wait a minute and try again.",
        continueWa: "Continue on WhatsApp",
        note: "The AI assistant can make mistakes; for exact details, message us on WhatsApp.",
        greeting: "Hello, I'd like to ask about Arabic Light Academy.",
      };
  var key = "ala-assistant-" + (ar ? "ar" : "en");
  var history = [];
  try {
    history = JSON.parse(sessionStorage.getItem(key) || "[]");
  } catch (e) {}
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function waLink(text) {
    return (
      "https://wa.me/" + WA + "?text=" + encodeURIComponent(text || T.greeting)
    );
  }
  // Plain text, with /academy-paths turned into links on this site.
  function rich(node, text) {
    var parts = String(text).split(/(\s\/[a-z0-9\-\/]*[a-z0-9])/i);
    parts.forEach(function (p, i) {
      if (i % 2) {
        node.appendChild(document.createTextNode(" "));
        var a = el("a", "", p.trim());
        a.href = (ar ? "/ar" : "") + p.trim();
        node.appendChild(a);
      } else node.appendChild(document.createTextNode(p));
    });
  }

  var fab = el("button", "help-fab");
  fab.id = "help-fab";
  fab.type = "button";
  fab.setAttribute("aria-expanded", "false");
  fab.setAttribute("aria-controls", "help-panel");
  fab.setAttribute("aria-label", T.open);
  fab.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C7 3 3 6.6 3 11c0 2.4 1.2 4.5 3.1 6L5 21l4.4-2.2c.8.2 1.7.3 2.6.3 5 0 9-3.6 9-8s-4-8-9-8Z" fill="currentColor"/></svg>';
  var label = el("span", "help-fab-label", T.open);
  fab.appendChild(label);

  var panel = el("section", "help-panel");
  panel.id = "help-panel";
  panel.hidden = true;
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", T.title);
  panel.dir = ar ? "rtl" : "ltr";

  var head = el("header", "help-head");
  var back = el("button", "help-back", "‹ " + T.back);
  back.type = "button";
  back.hidden = true;
  var h = el("b", "", T.title);
  var x = el("button", "help-x", "×");
  x.type = "button";
  x.setAttribute("aria-label", T.close);
  head.appendChild(back);
  head.appendChild(h);
  head.appendChild(x);
  panel.appendChild(head);

  // The choice: WhatsApp or the assistant.
  var choose = el("div", "help-choose");
  var wa = el("a", "help-option help-wa");
  wa.href = waLink();
  wa.target = "_blank";
  wa.rel = "noopener noreferrer";
  wa.appendChild(el("b", "", T.wa));
  wa.appendChild(el("small", "", T.waNote));
  var ai = el("button", "help-option help-ai");
  ai.type = "button";
  ai.appendChild(el("b", "", T.ai));
  ai.appendChild(el("small", "", T.aiNote));
  choose.appendChild(wa);
  choose.appendChild(ai);
  panel.appendChild(choose);

  // The chat.
  var chat = el("div", "help-chat");
  chat.hidden = true;
  var log = el("div", "help-log");
  log.setAttribute("aria-live", "polite");
  var form = el("form", "help-form");
  var input = el("input");
  input.type = "text";
  input.maxLength = 1000;
  input.placeholder = T.placeholder;
  input.setAttribute("aria-label", T.placeholder);
  input.dir = "auto";
  var send = el("button", "help-send", T.send);
  send.type = "submit";
  form.appendChild(input);
  form.appendChild(send);
  chat.appendChild(log);
  chat.appendChild(form);
  chat.appendChild(el("small", "help-note", T.note));
  panel.appendChild(chat);

  function bubble(role, text, offer) {
    var b = el("div", "help-msg " + role);
    b.dir = "auto";
    if (role === "assistant") rich(b, text);
    else b.textContent = text;
    if (offer) {
      var go = el("a", "help-continue", T.continueWa);
      go.href = waLink();
      go.target = "_blank";
      go.rel = "noopener noreferrer";
      b.appendChild(el("br"));
      b.appendChild(go);
    }
    log.appendChild(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }
  function showChat() {
    choose.hidden = true;
    chat.hidden = false;
    back.hidden = false;
    if (!log.childNodes.length) {
      bubble("assistant", T.hello);
      history.forEach(function (t) {
        bubble(t.role === "visitor" ? "visitor" : "assistant", t.text, t.offer);
      });
    }
    input.focus();
  }
  function showChoice() {
    chat.hidden = true;
    choose.hidden = false;
    back.hidden = true;
  }
  function toggle(open) {
    panel.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    if (open) (chat.hidden ? ai : input).focus();
    else fab.focus();
  }
  fab.addEventListener("click", function () {
    toggle(panel.hidden);
  });
  x.addEventListener("click", function () {
    toggle(false);
  });
  back.addEventListener("click", showChoice);
  ai.addEventListener("click", showChat);
  panel.addEventListener("keydown", function (e) {
    if (e.key === "Escape") toggle(false);
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim();
    if (!q || send.disabled) return;
    input.value = "";
    bubble("visitor", q);
    history.push({ role: "visitor", text: q.slice(0, 1000) });
    var wait = bubble("assistant typing", T.thinking);
    send.disabled = true;
    fetch("/api/assistant", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        lang: ar ? "ar" : "en",
        conversation: history.slice(-12).map(function (t) {
          return { role: t.role, text: t.text };
        }),
      }),
    })
      .then(function (r) {
        return r.json().then(function (j) {
          return { ok: r.ok, status: r.status, j: j };
        });
      })
      .then(function (res) {
        wait.remove();
        if (!res.ok) {
          bubble("assistant", res.status === 429 ? T.busy : T.error, true);
          history.pop();
          return;
        }
        bubble("assistant", res.j.answer, res.j.offerWhatsapp);
        history.push({
          role: "assistant",
          text: String(res.j.answer).slice(0, 1000),
          offer: !!res.j.offerWhatsapp,
        });
        try {
          sessionStorage.setItem(key, JSON.stringify(history.slice(-12)));
        } catch (e) {}
      })
      .catch(function () {
        wait.remove();
        history.pop();
        bubble("assistant", T.error, true);
      })
      .then(function () {
        send.disabled = false;
        input.focus();
      });
  });
  document.body.appendChild(panel);
  document.body.appendChild(fab);
})();
