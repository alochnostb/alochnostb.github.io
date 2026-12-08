(() => {
  "use strict";

  /* ---- page views counter ---- */
  const countEl = document.getElementById("view-count");
  const VIEWS_API = "https://abacus.jasoncameron.dev/hit/alchnostb-ru/page-views";

  const renderViews = (value) => {
    if (!countEl) return;
    countEl.textContent = Number(value).toLocaleString("ru-RU");
  };

  if (countEl) {
    const cached = localStorage.getItem("alchnostb-views");
    if (cached) renderViews(cached);

    fetch(VIEWS_API, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("counter request failed");
        return res.json();
      })
      .then((data) => {
        const value = Number(data.value);
        if (!Number.isFinite(value)) throw new Error("bad counter payload");
        renderViews(value);
        localStorage.setItem("alchnostb-views", String(value));
      })
      .catch(() => {
        /* offline or service down: keep the cached value */
      });
  }

  /* ---- intro overlay ---- */
  const intro = document.getElementById("intro");
  const introAudio = document.getElementById("intro-audio");
  const avatarReveal = document.querySelector(".avatar-wrap");
  const nickReveal = document.querySelector(".nick-wrap");
  const socialReveals = [...document.querySelectorAll(".social")];
  const viewsReveal = document.querySelector(".views");
  const revealItems = [viewsReveal, avatarReveal, nickReveal, ...socialReveals].filter(Boolean);

  const revealAll = () => revealItems.forEach((el) => el.classList.add("is-in"));
  const reducedReveal = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let introStarted = false;

  const startIntro = () => {
    if (introStarted) return;
    introStarted = true;

    if (introAudio) {
      introAudio.volume = 0.7;
      introAudio.currentTime = 0;
      introAudio.play().catch(() => {
        /* browser blocked the sound: the site still opens */
      });
    }

    if (intro) {
      intro.classList.add("is-hidden");
      setTimeout(() => {
        intro.hidden = true;
      }, 500);
    }

    if (reducedReveal) {
      revealAll();
      return;
    }

    const sequence = [
      [avatarReveal, 300],
      [nickReveal, 620],
      [socialReveals[0], 980],
      [socialReveals[1], 1140],
      [socialReveals[2], 1300],
      [socialReveals[3], 1460],
      [viewsReveal, 1700],
    ];

    sequence.forEach(([el, delay]) => {
      if (!el) return;
      setTimeout(() => el.classList.add("is-in"), delay);
    });
  };

  if (intro) {
    intro.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      startIntro();
    });

    intro.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        startIntro();
      }
    });
  } else {
    revealAll();
  }

  /* ---- social links: short sound, then open the link ---- */
  const clickAudio = document.getElementById("click-audio");
  let linkOpening = false;

  socialReveals.forEach((link) => {
    link.addEventListener("click", (e) => {
      if (linkOpening) {
        e.preventDefault();
        return;
      }

      /* let ctrl/cmd/shift/middle clicks behave normally */
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      e.preventDefault();
      linkOpening = true;

      const href = link.href;
      const target = link.target;

      const go = () => {
        if (target === "_blank") {
          const win = window.open(href, "_blank");
          if (win) {
            try { win.opener = null; } catch (_) {}
          } else {
            location.href = href;
          }
        } else {
          location.href = href;
        }
      };

      if (!clickAudio) {
        go();
        return;
      }

      let opened = false;
      const finish = () => {
        if (opened) return;
        opened = true;
        go();
        /* the linked tab may stay open; allow another social click here */
        setTimeout(() => {
          linkOpening = false;
        }, 500);
      };

      clickAudio.currentTime = 0;
      clickAudio.volume = 0.7;
      clickAudio.addEventListener("ended", finish, { once: true });

      const wait = Number.isFinite(clickAudio.duration)
        ? clickAudio.duration * 1000 + 200
        : 1200;
      setTimeout(finish, wait);

      clickAudio.play().catch(finish);
    });
  });

  const card = document.getElementById("card");
  if (!card) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return;

  const MAX_TILT = 9; // degrees

  card.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;

    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;  // 0..1
    const py = (e.clientY - rect.top) / rect.height;  // 0..1

    /* tilt toward the cursor: the edge under the cursor leans forward */
    const rx = -(py - 0.5) * 2 * MAX_TILT;
    const ry = (px - 0.5) * 2 * MAX_TILT;

    card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
  });

  card.addEventListener("pointerleave", () => {
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
  });
})();
