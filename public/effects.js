// Two effects of the library pages.
//
// 1. Book cards (.volume-book): a light that follows the pointer and reaches
//    the cards next to it. Adapted from SpotlightCard in React Bits
//    (github.com/DavidHDev/react-bits, MIT + Commons Clause): same light and
//    edge, without React, one loop for all the cards.
// 2. Surah cards (.surah-card): the card grows into a window with the
//    lesson's details. Modelled on Morphing Dialog in Motion Primitives
//    (github.com/ibelick/motion-primitives, MIT), on the browser's own
//    <dialog> and animations. Without this script the card is a plain link.
(() => {
  "use strict";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  spotlight([...document.querySelectorAll(".volume-book")]);
  surahWindow(document.querySelector(".surah-grid"));

  function spotlight(cards) {
    if (!cards.length) return;
    const REACH = 120; // px outside a card at which the light starts to reach it
    // On a touch screen the light drifts slowly by itself.
    const drift = matchMedia("(hover: none)").matches && !reduced.matches;
    const items = cards.map((card, i) => {
      const light = document.createElement("span"), edge = document.createElement("span");
      light.className = "spot-light";
      edge.className = "spot-edge";
      light.ariaHidden = edge.ariaHidden = "true";
      card.append(light, edge);
      return { card, x: 0, y: 0, on: 0, seen: false, phase: i * 9 };
    });
    const pointer = { x: 0, y: 0, on: false };
    let frame = 0, last = 0;
    const tick = (now) => {
      frame = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      let moving = false;
      // Read every card's place first, then write, so the page is laid out once.
      const boxes = items.map((it) => (it.seen ? it.card.getBoundingClientRect() : null));
      items.forEach((it, i) => {
        const r = boxes[i];
        if (!r) return;
        let x = it.x, y = it.y, goal = 0;
        const focus = it.card.matches(":focus-visible");
        if (focus) {
          x = r.width / 2; y = r.height / 2; goal = 1;
        } else if (pointer.on) {
          x = pointer.x - r.left; y = pointer.y - r.top;
          const gap = Math.hypot(Math.max(0, -x, x - r.width), Math.max(0, -y, y - r.height));
          goal = Math.max(0, 1 - gap / REACH) ** 2;
        } else if (drift) {
          const t = now / 1000 + it.phase;
          x = r.width * (0.5 + 0.34 * Math.sin(t * 0.43));
          y = r.height * (0.5 + 0.3 * Math.sin(t * 0.61 + 1.3));
          goal = 0.6;
          moving = true;
        }
        if (it.on < 0.02) { it.x = x; it.y = y; }
        const follow = reduced.matches ? 1 : 1 - Math.exp(-dt / 0.08);
        const fade = reduced.matches ? 1 : 1 - Math.exp(-dt / (goal > it.on ? 0.1 : 0.32));
        it.x += (x - it.x) * follow;
        it.y += (y - it.y) * follow;
        it.on += (goal - it.on) * fade;
        if (Math.abs(goal - it.on) < 0.004) it.on = goal;
        if (it.on !== goal || Math.abs(x - it.x) + Math.abs(y - it.y) > 0.2) moving = true;
        it.card.style.setProperty("--spot-x", it.x.toFixed(1) + "px");
        it.card.style.setProperty("--spot-y", it.y.toFixed(1) + "px");
        it.card.style.setProperty("--spot-on", it.on.toFixed(3));
      });
      if (moving) wake();
    };
    const wake = () => {
      if (frame) return;
      if (performance.now() - last > 100) last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const seen = new IntersectionObserver((es) => {
      es.forEach((e) => (items.find((it) => it.card === e.target).seen = e.isIntersecting));
      wake();
    });
    cards.forEach((c) => {
      seen.observe(c);
      c.addEventListener("focus", wake);
      c.addEventListener("blur", wake);
    });
    if (!matchMedia("(hover: none)").matches) {
      addEventListener("pointermove", (e) => {
        pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true;
        wake();
      }, { passive: true });
      document.addEventListener("pointerout", (e) => {
        if (e.relatedTarget) return;
        pointer.on = false;
        wake();
      });
      addEventListener("scroll", () => pointer.on && wake(), { passive: true });
    }
  }

  function surahWindow(grid) {
    if (!grid || !window.HTMLDialogElement) return;
    const box = document.createElement("dialog");
    box.className = "surah-window";
    box.setAttribute("aria-labelledby", "surah-window-title");
    document.body.append(box);
    const EASE = "cubic-bezier(.22, 1, .3, 1)";
    let card = null, pic = null, spare = null, busy = false;
    const putBack = () => {
      spare?.replaceWith(pic);
      spare = null;
      card?.classList.remove("lifted");
    };

    // The window starts at the card's place and size, and goes back there.
    const morph = (closing) => {
      const from = card.getBoundingClientRect(), to = box.getBoundingClientRect();
      const small = {
        transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px)",
        width: from.width + "px", height: from.height + "px", borderRadius: "18px",
      };
      const large = { transform: "none", width: to.width + "px", height: to.height + "px", borderRadius: "24px" };
      const time = reduced.matches ? 0 : closing ? 300 : 460;
      const opts = { duration: time, easing: EASE, fill: "both" };
      const steps = closing ? [large, small] : [small, large];
      const fade = closing ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0, transform: "translateY(18px)" }, { opacity: 1, transform: "none" }];
      const text = box.querySelector(".sw-text"), shut = box.querySelector(".sw-close");
      const all = [
        box.animate(steps, opts),
        text.animate(fade, { ...opts, duration: closing ? time / 3 : time * 0.8, delay: closing ? 0 : time * 0.2 }),
        shut.animate(closing ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], opts),
      ];
      return Promise.allSettled(all.map((a) => a.finished)).then(() => all);
    };
    const open = async (from) => {
      if (busy || box.open) return;
      busy = true;
      card = from;
      // The card's own picture moves to the window, so it is never loaded
      // twice; a copy keeps its place in the hidden card.
      pic = card.querySelector(".surah-pic");
      spare = pic.cloneNode(true);
      pic.replaceWith(spare);
      const image = pic.querySelector("img");
      if (image) image.loading = "eager";
      const more = card.parentElement.querySelector("template").content.cloneNode(true);
      box.replaceChildren(pic, more);
      box.querySelector(".sw-close").addEventListener("click", close);
      box.classList.remove("closing");
      box.showModal();
      card.classList.add("lifted");
      (await morph(false)).forEach((a) => a.cancel());
      busy = false;
    };
    const close = async () => {
      if (busy || !box.open) return;
      busy = true;
      box.scrollTop = 0;
      box.classList.add("closing");
      const done = await morph(true);
      putBack();
      box.close();
      done.forEach((a) => a.cancel());
      card.focus({ preventScroll: true });
      busy = false;
    };
    grid.addEventListener("click", (e) => {
      const link = e.target.closest("a.surah-card");
      // "Start" itself, a new tab or another button: the link does its job.
      if (!link || e.target.closest(".go.start") || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      if (!link.parentElement.querySelector("template")) return;
      e.preventDefault();
      open(link);
    });
    box.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    // A press on the dimmed page closes the window.
    box.addEventListener("click", (e) => {
      if (e.target !== box) return;
      const r = box.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
    });
    // Coming back with the browser's Back button: no window left open.
    addEventListener("pageshow", (e) => {
      if (!e.persisted || !box.open) return;
      box.close();
      putBack();
    });
  }
})();
