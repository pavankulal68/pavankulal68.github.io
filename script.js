(() => {
  const html = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const animate = hasGsap && !reduce;
  const desktop = window.matchMedia("(min-width: 901px)").matches;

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

  /* ---------------- Smooth scroll ---------------- */
  let lenis = null;
  if (animate && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  const scrollToEl = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.6 });
    else (typeof target === "number" ? window.scrollTo({ top: 0, behavior: "smooth" }) : target.scrollIntoView({ behavior: "smooth" }));
  };
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const id = a.getAttribute("href");
      const el = id === "#top" ? 0 : document.querySelector(id);
      if (el === null) return;
      e.preventDefault();
      if (menuOpen) setMenu(false);
      scrollToEl(el);
    });
  });

  /* ---------------- Menu ---------------- */
  const menu = document.querySelector(".menu");
  const menuBtn = document.querySelector(".menu-btn");
  const menuTxt = menuBtn.querySelector(".menu-btn__txt");
  let menuOpen = false;
  function setMenu(open) {
    menuOpen = open;
    menu.classList.toggle("is-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menuBtn.setAttribute("aria-expanded", String(open));
    menuTxt.textContent = open ? "Close" : "Menu";
    menuTxt.dataset.t = menuTxt.textContent;
  }
  menuBtn.addEventListener("click", () => setMenu(!menuOpen));
  document.addEventListener("click", (e) => {
    if (menuOpen && !menu.contains(e.target) && !menuBtn.contains(e.target)) setMenu(false);
  });

  /* ---------------- Accordion ---------------- */
  document.querySelectorAll(".row").forEach((row) => {
    const head = row.querySelector(".row__head");
    const body = row.querySelector(".row__body");
    head.addEventListener("click", () => {
      const open = !row.classList.contains("is-open");
      body.style.height = body.scrollHeight + "px";
      if (!open) requestAnimationFrame(() => (body.style.height = "0px"));
      row.classList.toggle("is-open", open);
      head.setAttribute("aria-expanded", String(open));
      const done = () => {
        if (open) body.style.height = "auto";
        if (hasGsap) ScrollTrigger.refresh();
        body.removeEventListener("transitionend", done);
      };
      body.addEventListener("transitionend", done);
    });
  });
  // closed rows start at 0, the open one at auto
  document.querySelectorAll(".row:not(.is-open) .row__body").forEach((b) => (b.style.height = "0px"));
  document.querySelectorAll(".row.is-open .row__body").forEach((b) => (b.style.height = "auto"));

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

  /* ---------------- Lightbox gallery ---------------- */
  const shots = [
    ["assets/screens/hrms-1.webp", "HRMS · Dashboard"],
    ["assets/screens/hrms-2.webp", "HRMS · Employee directory"],
    ["assets/screens/tms-1.webp", "TMS · Live trips"],
    ["assets/screens/dms-1.webp", "DMS · Orders & sales"],
    ["assets/screens/student-1.webp", "Student management · Overview"],
    ["assets/screens/student-2.webp", "Student management · Records"],
  ];
  const lb = document.querySelector(".lightbox");
  const lbImg = lb.querySelector("img");
  const lbCap = lb.querySelector("figcaption");
  let lbIndex = 0;
  const showShot = (i) => {
    lbIndex = (i + shots.length) % shots.length;
    lbImg.src = shots[lbIndex][0];
    lbImg.alt = shots[lbIndex][1];
    lbCap.textContent = `${shots[lbIndex][1]} · ${lbIndex + 1}/${shots.length} · illustrative preview`;
  };
  const openLb = (i) => {
    showShot(i);
    lb.classList.add("is-open");
    lb.setAttribute("aria-hidden", "false");
    if (lenis) lenis.stop();
  };
  const closeLb = () => {
    lb.classList.remove("is-open");
    lb.setAttribute("aria-hidden", "true");
    if (lenis) lenis.start();
  };
  lb.querySelector(".lightbox__close").addEventListener("click", closeLb);
  lb.querySelector(".lightbox__prev").addEventListener("click", () => showShot(lbIndex - 1));
  lb.querySelector(".lightbox__next").addEventListener("click", () => showShot(lbIndex + 1));
  lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeLb(); if (menuOpen) setMenu(false); }
    if (lb.classList.contains("is-open") && e.key === "ArrowRight") showShot(lbIndex + 1);
    if (lb.classList.contains("is-open") && e.key === "ArrowLeft") showShot(lbIndex - 1);
  });
  document.querySelector(".reel__card").addEventListener("click", () => openLb(0));
  document.querySelectorAll(".card.is-shot").forEach((card) => {
    const src = card.querySelector("img").getAttribute("src");
    card.addEventListener("click", () => openLb(Math.max(0, shots.findIndex((s) => s[0] === src))));
  });

  /* ---------------- Reel: cycle through the screens ---------------- */
  (function reelCycle() {
    const imgs = [...document.querySelectorAll(".reel__media img")];
    let i = 0, visible = false;
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(document.querySelector(".reel"));
    if (reduce) return;
    setInterval(() => {
      if (!visible) return;
      imgs[i].classList.remove("is-on");
      i = (i + 1) % imgs.length;
      imgs[i].classList.add("is-on");
    }, 2800);
  })();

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
    const start = performance.now();
    let visible = false;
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
    render(0);
    const loop = (now) => {
      if (visible) render(Math.min(1, (((now - start) % (DUR + 2500)) / DUR)));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  })();

  /* ---------------- Warp starfield (dark section) ---------------- */
  const warp = (function warpField() {
    const canvas = document.querySelector(".warp__canvas");
    const ctx = canvas.getContext("2d");
    const stars = [];
    const COUNT = desktop ? 520 : 260;
    let w = 0, h = 0, dpr = 1, visible = false, speed = 0.25, boost = 0;
    const reset = (s, far) => {
      s.x = (Math.random() - 0.5) * 2;
      s.y = (Math.random() - 0.5) * 2;
      s.z = far ? 1 : Math.random();
      s.pz = s.z;
    };
    for (let i = 0; i < COUNT; i++) { const s = {}; reset(s, false); stars.push(s); }
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    new ResizeObserver(resize).observe(canvas);
    resize();
    const draw = (dt) => {
      ctx.fillStyle = "rgba(5,5,8,0.32)";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, f = Math.max(w, h) * 0.5;
      const v = (speed + boost) * dt;
      boost *= Math.pow(0.04, dt);
      ctx.lineCap = "round";
      for (const s of stars) {
        s.pz = s.z;
        s.z -= v;
        if (s.z <= 0.02) { reset(s, true); continue; }
        const x = cx + (s.x / s.z) * f, y = cy + (s.y / s.z) * f;
        const px = cx + (s.x / s.pz) * f, py = cy + (s.y / s.pz) * f;
        if (x < -50 || x > w + 50 || y < -50 || y > h + 50) { reset(s, true); continue; }
        const a = Math.min(1, (1 - s.z) * 1.4);
        ctx.strokeStyle = `rgba(${170 + 60 * a | 0},${180 + 50 * a | 0},255,${a})`;
        ctx.lineWidth = Math.max(0.6, (1 - s.z) * 2.4);
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    };
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (visible) draw(dt);
      requestAnimationFrame(loop);
    };
    new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);
    if (reduce) { visible = true; for (let i = 0; i < 6; i++) draw(0.016); visible = false; return { set() {}, kick() {} }; }
    requestAnimationFrame(loop);
    return { set: (v) => (speed = v), kick: (v) => (boost = Math.min(4, boost + v)) };
  })();

  /* ---------------- Marquee (drifts, speeds up with scroll) ---------------- */
  const marquees = [...document.querySelectorAll(".marquee")].map((el) => {
    const track = el.querySelector(".marquee__track");
    track.innerHTML += track.innerHTML; // seamless loop
    return { el, track, dir: Number(el.dataset.dir) || -1, x: 0, w: 0 };
  });
  const measureMarquees = () => marquees.forEach((m) => (m.w = m.track.scrollWidth / 2));
  measureMarquees();
  window.addEventListener("resize", measureMarquees);
  let scrollVel = 0;

  if (!animate) {
    document.querySelector(".loader")?.remove();
    window.dispatchEvent(new Event("intro:done"));
    return;
  }

  if (lenis) lenis.on("scroll", (l) => { scrollVel = l.velocity; if (Math.abs(l.velocity) > 2) warp.kick(Math.abs(l.velocity) * 0.004); });
  gsap.ticker.add((t, dms) => {
    const dt = dms / 1000;
    const extra = Math.min(6, Math.abs(scrollVel) * 0.25);
    for (const m of marquees) {
      m.x += m.dir * (60 + extra * 60) * dt;
      if (m.x <= -m.w) m.x += m.w;
      if (m.x > 0) m.x -= m.w;
      m.track.style.transform = `translate3d(${m.x}px,0,0)`;
    }
  });

  /* ---------------- Split lines for reveals ---------------- */
  document.querySelectorAll("[data-lines] .ln").forEach((ln) => {
    ln.innerHTML = `<span class="ln__in">${ln.innerHTML}</span>`;
  });

  /* ---------------- Scroll animations ---------------- */
  const buildScroll = () => {
    document.querySelectorAll("[data-lines]").forEach((el) => {
      if (el.closest(".warp")) return;
      gsap.from(el.querySelectorAll(".ln__in"), {
        yPercent: 110, rotate: 2, duration: 1.3, stagger: 0.09, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 88%" },
      });
    });
    gsap.utils.toArray("[data-fade]").forEach((el) => {
      gsap.from(el, { y: 36, autoAlpha: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } });
    });

    // counters
    document.querySelectorAll("[data-count]").forEach((b) => {
      const end = Number(b.dataset.count), suf = b.dataset.suffix || "";
      const o = { v: 0 };
      gsap.to(o, {
        v: end, duration: 1.6, ease: "power3.out",
        onUpdate: () => (b.textContent = Math.round(o.v) + suf),
        scrollTrigger: { trigger: b, start: "top 90%" },
      });
    });
    gsap.from(".stat", { y: 40, autoAlpha: 0, duration: 1.1, stagger: 0.08, ease: "expo.out", scrollTrigger: { trigger: ".stats", start: "top 88%" } });

    // reel: tilted and small, flattens and grows into full width
    const reel = document.querySelector(".reel");
    gsap.fromTo(".reel__card",
      { scale: desktop ? 0.58 : 0.8, rotateX: 22, y: -30 },
      { scale: 1, rotateX: 0, y: 0, ease: "none", scrollTrigger: { trigger: reel, start: "top bottom", end: "center center", scrub: 0.6 } });
    gsap.fromTo(".reel__word--l", { xPercent: -60 }, { xPercent: 0, ease: "none", scrollTrigger: { trigger: reel, start: "top bottom", end: "center center", scrub: 0.6 } });
    gsap.fromTo(".reel__word--r", { xPercent: 60 }, { xPercent: 0, ease: "none", scrollTrigger: { trigger: reel, start: "top bottom", end: "center center", scrub: 0.6 } });

    // work cards rise in, image settles
    gsap.utils.toArray(".card").forEach((card, i) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: card, start: "top 92%" } });
      tl.from(card, { y: 90, autoAlpha: 0, duration: 1.3, ease: "expo.out", delay: desktop ? (i % 2) * 0.1 : 0 })
        .from(card.querySelector(".card__media > *"), { scale: 1.18, duration: 1.8, ease: "expo.out" }, "<");
    });
    ScrollTrigger.batch(".more__row, .row, .erow, .list li, .contact__links a, .field, .form__foot", {
      start: "top 92%",
      onEnter: (els) => gsap.from(els, { y: 30, autoAlpha: 0, duration: 1, stagger: 0.06, ease: "expo.out" }),
    });

    // photo and name drift apart as you scroll past the hero
    gsap.to(".hero__photo", { yPercent: 10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero__name", { yPercent: -35, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    if (window.matchMedia("(hover: hover)").matches) {
      const card = document.querySelector(".hero__card");
      const px = gsap.quickTo(".hero__photo", "x", { duration: 1.2, ease: "power3" });
      const nx = gsap.quickTo(".hero__name", "x", { duration: 1.6, ease: "power3" });
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect(), k = (e.clientX - r.left) / r.width - 0.5;
        px(k * -18); nx(k * 30);
      });
    }

    // hero card eases back slightly as you leave it
    gsap.to(".hero__card", {
      scale: 0.94, borderRadius: 40, ease: "none",
      scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
    });

    // dark section: stage pins, stars accelerate, lines arrive
    const lines = document.querySelectorAll(".warp__title .ln__in");
    const wtl = gsap.timeline({
      scrollTrigger: {
        trigger: ".warp__stage", start: "top top", end: desktop ? "+=110%" : "+=70%", pin: true, scrub: 0.6,
        onUpdate: (self) => warp.set(0.25 + self.progress * 1.6),
      },
    });
    wtl.from(lines, { yPercent: 110, stagger: 0.25, duration: 1, ease: "power3.out" })
      .to(".warp__title", { scale: 1.08, duration: 1, ease: "none" }, ">-0.2");

    // nav turns light-on-dark over the dark section (created after the pin so it sees the pin spacing)
    ScrollTrigger.create({
      trigger: ".warp", start: "top 40px", end: "bottom top",
      onToggle: (self) => document.querySelector(".nav").classList.toggle("is-dark", self.isActive),
    });

    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  };

  /* ---------------- Preloader: skewed window opens on the 3D hero ---------------- */
  const loader = document.querySelector(".loader");
  const count = loader.querySelector(".loader__count");
  const shape = { w: 0, h: 0, s: 0 };
  const paint = () => {
    const { w, h, s } = shape;
    const pts = [
      `${50 - w + s}% ${50 - h}%`, `${50 + w + s}% ${50 - h}%`,
      `${50 + w - s}% ${50 + h}%`, `${50 - w - s}% ${50 + h}%`,
    ];
    loader.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${pts.join(", ")}, ${pts[0]})`;
  };
  if (lenis) lenis.stop();
  gsap.set(".hero__card", { scale: 0.9 });

  const progress = { p: 0 };
  const labReady = new Promise((res) => {
    window.addEventListener("lab:ready", res, { once: true });
    setTimeout(res, 4500);
  });
  const fontsReady = (document.fonts ? document.fonts.ready : Promise.resolve()).catch(() => {});

  // first part counts up on its own, the last stretch waits for fonts + 3D scene
  const intro = gsap.timeline();
  intro.to(progress, {
    p: 0.72, duration: 1.5, ease: "power2.inOut",
    onUpdate: () => {
      count.textContent = Math.round(progress.p * 100);
      shape.w = progress.p * 15; shape.h = progress.p * 30; shape.s = 7 * progress.p;
      paint();
    },
  });
  Promise.all([labReady, fontsReady, new Promise((r) => intro.eventCallback("onComplete", r))]).then(() => {
    gsap.timeline({
      onComplete: () => {
        loader.remove();
        if (lenis) lenis.start();
        window.dispatchEvent(new Event("intro:done"));
        buildScroll();
      },
    })
      .to(progress, {
        p: 1, duration: 0.6, ease: "power2.out",
        onUpdate: () => {
          count.textContent = Math.round(progress.p * 100);
          shape.w = progress.p * 15; shape.h = progress.p * 30; shape.s = 7 * progress.p;
          paint();
        },
      })
      .to(shape, { w: 95, h: 70, s: 20, duration: 1.2, ease: "expo.inOut", onUpdate: paint }, "+=0.15")
      .to(count, { yPercent: 40, autoAlpha: 0, duration: 0.5, ease: "power2.in" }, "<")
      .to(".hero__card", { scale: 1, duration: 1.6, ease: "expo.out" }, "<0.35")
      .to(".nav", { opacity: 1, duration: 0.8, ease: "power2.out" }, "<0.3")
      .from(".nav > *", { y: -20, duration: 1, stagger: 0.08, ease: "expo.out" }, "<")
      .from(".hero__photo", { yPercent: 14, autoAlpha: 0, duration: 1.6, ease: "expo.out" }, "<")
      .from(".hero__name", { yPercent: 40, autoAlpha: 0, duration: 1.6, ease: "expo.out" }, "<0.1")
      .from(".hero__meta span, .hero__hint, .marks > *", { y: 16, autoAlpha: 0, duration: 0.9, stagger: 0.05, ease: "expo.out" }, "<0.2");
  });
})();
