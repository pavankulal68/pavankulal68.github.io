(() => {
  const html = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const animate = hasGsap && !reduce;

  // Without the animation libraries (or with reduced motion) show everything as-is.
  if (!animate) html.classList.remove("js");
  if (hasGsap) gsap.registerPlugin(ScrollTrigger);

  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  /* ---------------- Footer: year + live IST clock ---------------- */
  document.querySelector(".year").textContent = new Date().getFullYear();
  const clock = document.querySelector(".clock");
  const fmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
  const tickClock = () => (clock.textContent = fmt.format(new Date()));
  tickClock();
  setInterval(tickClock, 15000);

  /* ---------------- Smooth scroll (Lenis) ---------------- */
  let lenis = null;
  if (animate && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const scrollToTarget = (hash) => {
    const target = hash === "#top" || hash === "#" ? 0 : document.querySelector(hash);
    if (target === null) return;
    if (lenis) lenis.scrollTo(target, { duration: 1.5 });
    else if (target === 0) window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    else target.scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
  };

  /* ---------------- Nav: hide on scroll down, active link ---------------- */
  const nav = document.querySelector(".nav");
  const burger = document.querySelector(".nav__burger");
  const menu = document.querySelector(".menu");
  let menuOpen = false;
  let lastY = 0;

  const onScrollY = (y) => {
    nav.classList.toggle("is-hidden", y > lastY && y > 200 && !menuOpen);
    lastY = y;
  };
  if (lenis) lenis.on("scroll", (e) => onScrollY(e.scroll));
  else window.addEventListener("scroll", () => onScrollY(window.scrollY), { passive: true });

  const setMenu = (open) => {
    menuOpen = open;
    menu.classList.toggle("is-open", open);
    burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    if (lenis) open ? lenis.stop() : lenis.start();
  };
  burger.addEventListener("click", () => setMenu(!menuOpen));

  document.querySelectorAll('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      if (menuOpen) setMenu(false);
      scrollToTarget(a.getAttribute("href"));
    })
  );

  const navLinks = [...document.querySelectorAll(".nav__links a")];
  const navObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (en.isIntersecting) navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
      }),
    { rootMargin: "-45% 0px -50% 0px" }
  );
  ["about", "experience", "work", "stack", "contact"].forEach((id) => navObserver.observe(document.getElementById(id)));

  /* ---------------- Experience accordion ---------------- */
  document.querySelectorAll(".xp__row").forEach((row) => {
    const head = row.querySelector(".xp__head");
    const body = row.querySelector(".xp__body");
    head.addEventListener("click", () => {
      const open = !row.classList.contains("is-open");
      row.classList.toggle("is-open", open);
      head.setAttribute("aria-expanded", String(open));
      if (animate) {
        gsap.to(body, { height: open ? "auto" : 0, duration: 0.8, ease: "expo.inOut", onComplete: () => ScrollTrigger.refresh() });
      } else {
        body.style.height = open ? "auto" : "0px";
      }
    });
  });

  /* ---------------- Contact form → opens email app ---------------- */
  const form = document.querySelector(".form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll("input, textarea").forEach((f) => {
      const bad = !f.value.trim() || (f.type === "email" && !/^\S+@\S+\.\S+$/.test(f.value));
      f.closest(".field").classList.toggle("is-error", bad);
      if (bad) ok = false;
    });
    if (!ok) return;
    const d = new FormData(form);
    const subject = `Portfolio enquiry from ${d.get("name")}`;
    const body = `${d.get("message")}\n\n${d.get("name")} (${d.get("email")})`;
    window.location.href = `mailto:pavankulal68@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  /* ---------------- Screenshots: placeholder + lightbox ---------------- */
  const lightbox = document.querySelector(".lightbox");
  const lbImg = lightbox.querySelector("img");
  const lbCap = lightbox.querySelector(".lightbox__cap");
  const closeLightbox = () => {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    if (lenis) lenis.start();
  };
  document.querySelectorAll(".shot").forEach((shot) => {
    const img = shot.querySelector("img");
    const markEmpty = () => {
      shot.classList.add("is-empty");
      if (hasGsap) ScrollTrigger.refresh();
    };
    if (img.complete && img.naturalWidth === 0) markEmpty();
    img.addEventListener("error", markEmpty);
    img.addEventListener("load", () => shot.classList.remove("is-empty"));
    shot.querySelector(".shot__frame").addEventListener("click", () => {
      if (shot.classList.contains("is-empty")) return;
      lbImg.src = img.currentSrc || img.src;
      lbImg.alt = img.alt;
      lbCap.textContent = shot.querySelector("figcaption").textContent;
      lightbox.classList.add("is-open");
      lightbox.setAttribute("aria-hidden", "false");
      if (lenis) lenis.stop();
    });
  });
  lightbox.addEventListener("click", (e) => {
    if (e.target !== lbImg) closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeLightbox();
      if (menuOpen) setMenu(false);
    }
  });
  // The lazy images below the fold only report errors once requested; nudge them.
  document.querySelectorAll(".shot img").forEach((img) => (img.loading = "eager"));

  /* ---------------- EduRide live tracker ---------------- */
  (function tracker() {
    const route = document.getElementById("route");
    const trail = document.querySelector(".route-done");
    const bus = document.querySelector(".bus");
    const stopsG = document.querySelector(".stops");
    const etaEl = document.querySelector(".t-eta");
    const boardEl = document.querySelector(".t-board");
    const logEl = document.querySelector(".tracker__log");
    const L = route.getTotalLength();
    trail.style.strokeDasharray = L;
    const stops = [
      { at: 0, name: "Pickup" },
      { at: 0.36, name: "Junction" },
      { at: 0.7, name: "Town" },
      { at: 1, name: "Campus" },
    ].map((s) => {
      const p = route.getPointAtLength(s.at * L);
      const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      c.setAttribute("cx", p.x);
      c.setAttribute("cy", p.y);
      c.setAttribute("r", 5);
      const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
      t.setAttribute("x", p.x + 9);
      t.setAttribute("y", p.y + (s.at === 1 ? 14 : -9));
      t.textContent = s.name;
      stopsG.append(c, t);
      return { ...s, c };
    });
    const DUR = reduce ? 0 : 16000;
    let start = performance.now();
    let visible = true;
    let lastStop = -1;
    new IntersectionObserver(([en]) => (visible = en.isIntersecting)).observe(route.closest(".tracker"));

    const render = (p) => {
      const pt = route.getPointAtLength(p * L);
      bus.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
      trail.style.strokeDashoffset = L * (1 - p);
      const secs = Math.ceil((1 - p) * 18 * 60);
      etaEl.textContent = p >= 1 ? "Arrived" : `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
      let passed = 0;
      stops.forEach((s, i) => {
        const hit = p >= s.at;
        s.c.classList.toggle("is-hit", hit);
        if (hit) passed = i;
      });
      boardEl.textContent = Math.min(42, 14 + passed * 14);
      if (passed !== lastStop) {
        lastStop = passed;
        logEl.textContent =
          passed === 0 ? "RFID · 14 students boarded at Pickup" :
          passed === stops.length - 1 ? "Arrived at Campus · parents notified" :
          `RFID · 14 boarded at ${stops[passed].name} · alert sent`;
      }
    };

    if (!DUR) return render(1);
    const loop = (now) => {
      if (visible) {
        const t = ((now - start) % (DUR + 2500)) / DUR;
        render(Math.min(1, t));
      } else {
        start += 16;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  })();

  /* ================================================================
     Everything below needs GSAP + motion allowed
     ================================================================ */
  if (!animate) {
    document.querySelectorAll(".rot__word").forEach((w, i) => (w.style.opacity = i ? 0 : 1));
    return;
  }

  /* ---------------- Text splitting ---------------- */
  const splitWords = (el) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) return frag.appendChild(document.createTextNode(" "));
            const w = document.createElement("span");
            w.className = "w";
            const inner = document.createElement("span");
            inner.className = "w__in";
            inner.textContent = part;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== "BR") {
          walk(n);
        }
      });
    };
    walk(el);
    return el.querySelectorAll(".w__in");
  };

  /* ---------------- Recent screens: pinned horizontal scroll ---------------- */
  const mm = gsap.matchMedia();
  mm.add("(min-width: 901px)", () => {
    const track = document.querySelector(".screens__track");
    const dist = () => Math.max(0, track.scrollWidth + track.offsetLeft - window.innerWidth);
    const tween = gsap.to(track, {
      x: () => -dist(),
      ease: "none",
      scrollTrigger: {
        trigger: ".screens",
        start: "top top",
        end: () => "+=" + Math.max(1, dist()),
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
      },
    });
    gsap.utils.toArray(".shot").forEach((shot) => {
      gsap.from(shot.querySelector(".shot__frame"), {
        rotateY: -14,
        scale: 0.9,
        transformPerspective: 1200,
        ease: "none",
        scrollTrigger: { trigger: shot, containerAnimation: tween, start: "left right", end: "center center", scrub: true },
      });
    });
  });
  mm.add("(max-width: 900px)", () => {
    gsap.from(".shot", { autoAlpha: 0, x: 60, stagger: 0.1, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: ".screens", start: "top 85%" } });
  });

  /* ---------------- Hero: rotating "Currently" line ---------------- */
  const startRotator = () => {
    const words = [...document.querySelectorAll(".rot__word")];
    let i = 0;
    gsap.set(words, { yPercent: 110, autoAlpha: 0 });
    gsap.set(words[0], { yPercent: 0, autoAlpha: 1 });
    setInterval(() => {
      const cur = words[i];
      i = (i + 1) % words.length;
      gsap.to(cur, { yPercent: -110, autoAlpha: 0, duration: 0.8, ease: "expo.inOut" });
      gsap.fromTo(words[i], { yPercent: 110, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.8, ease: "expo.inOut" });
    }, 2600);
  };

  /* ---------------- Hero: scroll depth + mouse parallax ---------------- */
  const heroEffects = () => {
    document.querySelector(".hero__name").classList.add("shine");

    gsap.timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } })
      .to(".hero__name-wrap", { yPercent: 38, opacity: 0.15, ease: "none" }, 0)
      .to(".hero__person", { yPercent: 6, scale: 1.08, ease: "none" }, 0)
      .to(".hero__caption-wrap", { yPercent: -70, opacity: 0, ease: "none" }, 0)
      .to(".hero__glow", { opacity: 0, ease: "none" }, 0);

    if (finePointer) {
      const nameX = gsap.quickTo(".hero__name", "x", { duration: 1.2, ease: "power3" });
      const nameY = gsap.quickTo(".hero__name", "y", { duration: 1.2, ease: "power3" });
      const imgX = gsap.quickTo(".hero__person img", "x", { duration: 1.2, ease: "power3" });
      const imgY = gsap.quickTo(".hero__person img", "y", { duration: 1.2, ease: "power3" });
      document.querySelector(".hero").addEventListener("mousemove", (e) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        nameX(nx * -36);
        nameY(ny * -16);
        imgX(nx * 20);
        imgY(ny * 10);
      });
    }
  };

  /* ---------------- Intro ---------------- */
  const intro = document.querySelector(".intro");
  const introName = intro.querySelector(".intro__name");
  const heroName = document.querySelector(".hero__name");
  let introTl;
  let revealTl;
  let finished = false;

  const heroIn = () =>
    gsap.timeline()
      .fromTo(".hero__glow", { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.6, ease: "power2.out" }, 0)
      .fromTo(".hero__person", { autoAlpha: 0, yPercent: 12 }, { autoAlpha: 1, yPercent: 0, duration: 1.6, ease: "expo.out", force3D: true }, 0.1)
      .set(".nav", { autoAlpha: 1 }, 0.3)
      .from(".nav > *", { yPercent: -120, autoAlpha: 0, duration: 1.2, stagger: 0.08, ease: "expo.out" }, 0.3)
      .fromTo(".hero__ui", { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 1.3, stagger: 0.1, ease: "expo.out" }, 0.45);

  const finish = () => {
    if (finished) return;
    finished = true;
    intro.remove();
    html.classList.remove("is-locked");
    if (lenis) lenis.start();
    startRotator();
    document.querySelector(".hero__glow").style.willChange = "auto";
    document.querySelector(".hero__person").style.willChange = "auto";
    setTimeout(() => {
      heroEffects();
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
    }, 120);
  };

  const skip = () => {
    if (finished) return;
    introTl && introTl.kill();
    revealTl && revealTl.kill();
    gsap.set([".hero__name", ".hero__person", ".hero__glow", ".nav", ".hero__ui"], { autoAlpha: 1, clearProps: "transform" });
    gsap.set(".nav > *", { clearProps: "all" });
    gsap.to(intro, { autoAlpha: 0, duration: 0.5, ease: "power2.out", onComplete: finish });
  };
  intro.addEventListener("click", skip);
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" || e.key === " " || e.key === "Enter") skip(); });

  const flyToHero = () => {
    const from = introName.getBoundingClientRect();
    const to = heroName.getBoundingClientRect();
    const scale = to.width / from.width;
    revealTl = gsap.timeline({ onComplete: finish })
      .to(".intro__mirror", { autoAlpha: 0, duration: 0.5, ease: "power2.out" }, 0)
      .to(".intro__meta", { autoAlpha: 0, duration: 0.4 }, 0)
      .to(introName, { x: to.left - from.left, y: to.top - from.top, scale, duration: 1.3, ease: "expo.inOut", force3D: true }, 0.05)
      .to(".intro__bg", { autoAlpha: 0, duration: 0.9, ease: "power2.inOut" }, 0.65)
      .add(heroIn(), 0.85)
      .set(heroName, { autoAlpha: 1 }, 1.35)
      .set(introName, { autoAlpha: 0 }, 1.36);
  };

  const runIntro = () => {
    html.classList.add("is-locked");
    if (lenis) lenis.stop();
    const counter = intro.querySelector(".intro__count");
    const count = { v: 0 };
    introTl = gsap.timeline()
      .set([".intro__word", ".intro__mirror"], { autoAlpha: 1 })
      .from(".intro__char", { yPercent: 115, autoAlpha: 0, rotate: 8, duration: 1.3, stagger: 0.08, ease: "expo.out", force3D: true }, 0.15)
      .from(".intro__mirror", { autoAlpha: 0, yPercent: 20, duration: 1.4, ease: "expo.out" }, 0.5)
      .to(count, { v: 100, duration: 1.7, ease: "power2.inOut", onUpdate: () => (counter.textContent = String(Math.round(count.v)).padStart(3, "0")) }, 0)
      .add(flyToHero, "+=0.3");
  };

  const heroImg = document.querySelector(".hero__person img");
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  const imgReady = heroImg.decode ? heroImg.decode().catch(() => {}) : Promise.resolve();
  Promise.race([Promise.all([fontsReady, imgReady]), new Promise((r) => setTimeout(r, 3000))]).then(() => requestAnimationFrame(runIntro));

  /* ---------------- Section heads: line draws ---------------- */
  document.querySelectorAll(".section__head").forEach((head) => {
    gsap.fromTo(head, { "--s": 0 }, { "--s": 1, duration: 1.4, ease: "expo.inOut", scrollTrigger: { trigger: head, start: "top 90%" } });
    gsap.from(head.children, { yPercent: 100, autoAlpha: 0, duration: 1, stagger: 0.1, ease: "expo.out", scrollTrigger: { trigger: head, start: "top 90%" } });
  });

  /* ---------------- Headings: word-by-word rise ---------------- */
  document.querySelectorAll("[data-split]").forEach((el) => {
    const words = splitWords(el);
    // 3D flip-up: each word swings up from below the baseline
    gsap.from(words, { yPercent: 110, rotateX: -85, transformOrigin: "50% 0%", duration: 1.4, stagger: 0.06, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%" } });
  });

  /* ---------------- About text lights up as you scroll ---------------- */
  document.querySelectorAll("[data-scrub]").forEach((el) => {
    const words = splitWords(el);
    gsap.fromTo(words, { opacity: 0.12 }, { opacity: 1, stagger: 0.06, ease: "none", scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: true } });
  });

  gsap.utils.toArray("[data-fade]").forEach((el) =>
    gsap.from(el, { y: 40, autoAlpha: 0, duration: 1.3, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 88%" } })
  );

  /* ---------------- Staggered rows & cards ---------------- */
  const batchSel = ".xp__row, .edu__row, .stat, .suite__card, .proj, .rec__list li, .contact__item, .contact__mail, .contact__note, .field, .form__foot";
  gsap.set(batchSel, { autoAlpha: 0, y: 44 });
  ScrollTrigger.batch(batchSel, {
    start: "top 92%",
    once: true,
    onEnter: (els) => gsap.to(els, { autoAlpha: 1, y: 0, duration: 1.2, stagger: 0.08, ease: "expo.out", overwrite: true }),
  });

  /* ---------------- Count-up numbers ---------------- */
  document.querySelectorAll("[data-count]").forEach((el) => {
    const end = +el.dataset.count;
    const o = { v: 0 };
    el.textContent = "0";
    gsap.to(o, { v: end, duration: 2, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 92%" }, onUpdate: () => (el.textContent = Math.round(o.v)) });
  });

  /* ---------------- Suite title + featured card ---------------- */
  gsap.from(".suite__title", { yPercent: 30, autoAlpha: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: ".suite", start: "top 85%" } });
  gsap.fromTo(".feature",
    { clipPath: "inset(10% 8% 10% 8% round 28px)" },
    { clipPath: "inset(0% 0% 0% 0% round 28px)", ease: "none", scrollTrigger: { trigger: ".feature", start: "top 92%", end: "top 40%", scrub: true } });
  gsap.from(".feature__name", { yPercent: 60, autoAlpha: 0, duration: 1.4, ease: "expo.out", scrollTrigger: { trigger: ".feature", start: "top 70%" } });

  /* ---------------- Marquees react to scroll speed ---------------- */
  const marquees = [...document.querySelectorAll(".marquee")].map((m) => {
    const track = m.querySelector(".marquee__track");
    track.innerHTML += track.innerHTML;
    return { track, x: 0, dir: m.dataset.dir === "right" ? 1 : -1, half: 0 };
  });
  const measure = () => marquees.forEach((mq) => (mq.half = mq.track.scrollWidth / 2));
  measure();
  window.addEventListener("resize", measure);
  document.fonts && document.fonts.ready.then(measure);
  let velocity = 0;
  let scrollDir = 1;
  if (lenis) lenis.on("scroll", (e) => { velocity = e.velocity; if (e.direction) scrollDir = e.direction; });
  gsap.ticker.add((time, dt) => {
    const boost = 1 + Math.min(Math.abs(velocity) * 0.25, 8);
    marquees.forEach((mq) => {
      if (!mq.half) return;
      mq.x += mq.dir * scrollDir * 0.05 * dt * boost;
      if (mq.x <= -mq.half) mq.x += mq.half;
      if (mq.x > 0) mq.x -= mq.half;
      mq.track.style.transform = `translate3d(${mq.x}px,0,0)`;
    });
    velocity *= 0.92;
  });

  /* ---------------- Outro name fills red ---------------- */
  gsap.fromTo(".outro", { "--fill": "0%" }, { "--fill": "100%", ease: "none", scrollTrigger: { trigger: ".outro", start: "top bottom", end: "max", scrub: true } });
  gsap.from(".contact__glow", { scale: 0.4, autoAlpha: 0, ease: "none", scrollTrigger: { trigger: ".contact", start: "top 90%", end: "top 30%", scrub: true } });

  /* ---------------- Magnetic buttons ---------------- */
  if (finePointer) {
    document.querySelectorAll(".magnetic").forEach((el) => {
      const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "power3" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "power3" });
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.35);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      });
      el.addEventListener("mouseleave", () => { xTo(0); yTo(0); });
    });

    /* ---------------- Cursor ring ---------------- */
    const ring = document.querySelector(".cursor");
    const cx = gsap.quickTo(ring, "x", { duration: 0.45, ease: "power3" });
    const cy = gsap.quickTo(ring, "y", { duration: 0.45, ease: "power3" });
    window.addEventListener("mousemove", (e) => { cx(e.clientX); cy(e.clientY); ring.classList.add("is-on"); });
    document.addEventListener("mouseleave", () => ring.classList.remove("is-on"));
    document.addEventListener("mouseover", (e) => {
      ring.classList.toggle("is-hover", !!e.target.closest("a, button, .proj, .suite__card, .shot__frame, .marquee__item, input, textarea"));
    });
  }

  window.addEventListener("load", () => ScrollTrigger.refresh());
})();
