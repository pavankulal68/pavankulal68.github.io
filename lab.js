// Interactive 3D playground: glossy shapes that pile up and get pushed around by the cursor.
// Three.js is only downloaded after the intro has finished and the section is close to view,
// so it never competes with the opening animation.

const lab = document.querySelector(".lab");
const card = lab.querySelector(".lab__card");
const canvas = lab.querySelector(".lab__canvas");
const countEl = lab.querySelector(".lab__count b");
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = window.matchMedia("(max-width: 900px)").matches;

/* ---------- Scroll choreography (card grows into place, title flips up) ---------- */
if (window.gsap && window.ScrollTrigger && !reduce) {
  gsap.fromTo(card, { scale: 0.86, borderRadius: 64 }, {
    scale: 1, borderRadius: small ? 20 : 28, ease: "none",
    scrollTrigger: { trigger: lab, start: "top bottom", end: "top 12%", scrub: true },
  });
  gsap.from(".lab__title > span", {
    yPercent: 110, rotateX: -85, transformPerspective: 900, transformOrigin: "50% 0%",
    duration: 1.4, stagger: 0.08, ease: "expo.out",
    scrollTrigger: { trigger: card, start: "top 70%" },
  });
}

/* ---------- Boot only after the intro, and only when near the viewport ---------- */
const introDone = () =>
  new Promise((resolve) => {
    const check = () => (document.querySelector(".intro") ? setTimeout(check, 200) : setTimeout(resolve, 500));
    check();
  });

introDone().then(() => {
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      boot().catch((err) => {
        console.warn("3D playground unavailable:", err);
        lab.classList.add("no-webgl");
      });
    },
    { rootMargin: "400px 0px" }
  );
  io.observe(lab);
});

async function boot() {
  const THREE = await import("three");
  const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
  const { RoundedBoxGeometry } = await import("three/addons/geometries/RoundedBoxGeometry.js");

  /* ---------- Renderer, scene, camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(4, 6, 8);
  const rim = new THREE.PointLight(0xff3b2f, 60, 40);
  rim.position.set(-7, -5, 5);
  const fill = new THREE.PointLight(0xffd7cf, 18, 40);
  fill.position.set(7, 3, 6);
  scene.add(key, rim, fill);

  /* ---------- Materials & shapes ---------- */
  const mats = {
    red: new THREE.MeshPhysicalMaterial({ color: 0xff3b2f, metalness: 0.2, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }),
    black: new THREE.MeshPhysicalMaterial({ color: 0x111010, metalness: 0.35, roughness: 0.26, clearcoat: 1, clearcoatRoughness: 0.1 }),
    white: new THREE.MeshPhysicalMaterial({ color: 0xf4efec, metalness: 0, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.15 }),
    chrome: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.1 }),
  };
  const matBag = ["red", "red", "red", "red", "black", "black", "black", "white", "white", "chrome"];

  // [geometry, collision radius at scale 1]
  const shapes = [
    [new THREE.SphereGeometry(1, 48, 32), 1],
    [new THREE.CapsuleGeometry(0.5, 1.1, 8, 24), 0.95],
    [new RoundedBoxGeometry(1.45, 1.45, 1.45, 4, 0.32), 0.95],
    [new THREE.TorusGeometry(0.72, 0.3, 24, 64), 1.02],
    [new THREE.CylinderGeometry(0.6, 0.6, 1.5, 40, 1), 0.92],
  ];

  const N = small ? 18 : 30;
  const bodies = [];
  const rand = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < N; i++) {
    const [geo, baseR] = shapes[i % shapes.length];
    const mesh = new THREE.Mesh(geo, mats[matBag[Math.floor(Math.random() * matBag.length)]]);
    const s = rand(0.55, 1.15);
    mesh.scale.setScalar(s);
    mesh.rotation.set(rand(0, 6.3), rand(0, 6.3), rand(0, 6.3));
    scene.add(mesh);
    bodies.push({
      mesh,
      r: baseR * s,
      p: new THREE.Vector3(rand(-7, 7), rand(7, 16), rand(-1.5, 1.5)), // start above: they drop in
      v: new THREE.Vector3(rand(-1, 1), rand(-2, 0), 0),
      av: new THREE.Vector3(rand(-0.6, 0.6), rand(-0.6, 0.6), rand(-0.6, 0.6)),
    });
  }
  countEl.textContent = String(N).padStart(2, "0");

  /* ---------- Sizing ---------- */
  let halfW = 8, halfH = 4.8;
  const resize = () => {
    const w = card.clientWidth, h = card.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0, camera.aspect < 1 ? 18 / Math.max(camera.aspect, 0.55) * 0.62 : 18);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    halfW = halfH * camera.aspect;
  };
  new ResizeObserver(resize).observe(card);
  resize();

  /* ---------- Input: cursor pushes, click scatters, scroll shakes ---------- */
  const mouse = { x: 0, y: 0, vx: 0, vy: 0, active: false, t: 0 };
  const toWorld = (e) => {
    const r = card.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width * 2 - 1) * halfW, y: -((e.clientY - r.top) / r.height * 2 - 1) * halfH };
  };
  card.addEventListener("pointermove", (e) => {
    const w = toWorld(e), now = performance.now(), dt = Math.max(16, now - mouse.t) / 1000;
    if (mouse.active) { mouse.vx = (w.x - mouse.x) / dt; mouse.vy = (w.y - mouse.y) / dt; }
    mouse.x = w.x; mouse.y = w.y; mouse.t = now; mouse.active = true;
  });
  card.addEventListener("pointerleave", () => { mouse.active = false; mouse.vx = mouse.vy = 0; });
  card.addEventListener("pointerdown", (e) => {
    const w = toWorld(e);
    for (const b of bodies) {
      const dx = b.p.x - w.x, dy = b.p.y - w.y, d = Math.hypot(dx, dy) || 0.001;
      if (d < 5) { const f = 22 * (1 - d / 5); b.v.x += (dx / d) * f; b.v.y += (dy / d) * f; b.v.z += rand(-4, 4); }
    }
  });
  let lastScroll = window.scrollY;
  window.addEventListener("scroll", () => {
    const d = Math.max(-80, Math.min(80, window.scrollY - lastScroll));
    lastScroll = window.scrollY;
    if (!visible) return;
    for (const b of bodies) b.v.y += d * 0.035;
  }, { passive: true });

  /* ---------- Physics ---------- */
  const n = new THREE.Vector3();
  const step = (dt) => {
    const damp = Math.pow(0.12, dt);
    for (const b of bodies) {
      // spring toward a wide, flat pile in the middle of the card
      b.v.x += -b.p.x * 1.4 * dt;
      b.v.y += -b.p.y * 2.6 * dt;
      b.v.z += -b.p.z * 7 * dt;
      if (mouse.active) {
        const dx = b.p.x - mouse.x, dy = b.p.y - mouse.y, d = Math.hypot(dx, dy) || 0.001, R = 2.6 + b.r;
        if (d < R) {
          const k = 1 - d / R;
          b.v.x += ((dx / d) * 80 * k + mouse.vx * 0.9 * k) * dt;
          b.v.y += ((dy / d) * 80 * k + mouse.vy * 0.9 * k) * dt;
          b.av.x += mouse.vy * 0.02 * k;
          b.av.y += mouse.vx * 0.02 * k;
        }
      }
      b.v.multiplyScalar(damp);
      b.p.addScaledVector(b.v, dt);
      // soft walls at the card edges
      const wx = halfW - b.r, wy = halfH - b.r;
      if (b.p.x > wx) { b.p.x = wx; b.v.x *= -0.4; } else if (b.p.x < -wx) { b.p.x = -wx; b.v.x *= -0.4; }
      if (b.p.y < -wy) { b.p.y = -wy; b.v.y *= -0.4; }
    }
    // collisions
    for (let it = 0; it < 2; it++) {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        for (let j = i + 1; j < bodies.length; j++) {
          const c = bodies[j];
          n.subVectors(c.p, a.p);
          const d = n.length(), min = a.r + c.r;
          if (d >= min || d === 0) continue;
          n.divideScalar(d);
          const push = (min - d) / 2;
          a.p.addScaledVector(n, -push);
          c.p.addScaledVector(n, push);
          const vn = (c.v.x - a.v.x) * n.x + (c.v.y - a.v.y) * n.y + (c.v.z - a.v.z) * n.z;
          if (vn < 0) {
            const imp = (-(1 + 0.35) * vn) / 2;
            a.v.addScaledVector(n, -imp);
            c.v.addScaledVector(n, imp);
          }
        }
      }
    }
    for (const b of bodies) {
      b.av.multiplyScalar(Math.pow(0.5, dt));
      b.mesh.rotation.x += (b.av.x + b.v.y * 0.18) * dt;
      b.mesh.rotation.y += (b.av.y - b.v.x * 0.18) * dt;
      b.mesh.rotation.z += b.av.z * dt;
      b.mesh.position.copy(b.p);
    }
  };

  /* ---------- Loop: runs only while the card is on screen ---------- */
  let visible = false;
  let last = performance.now();
  const tick = (now) => {
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    step(dt / 2);
    step(dt / 2);
    // camera drifts gently with the cursor
    camera.position.x += ((mouse.active ? mouse.x * 0.06 : 0) - camera.position.x) * 0.05;
    camera.position.y += ((mouse.active ? mouse.y * 0.06 : 0) - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  };

  if (reduce) {
    for (let i = 0; i < 900; i++) step(1 / 60);
    renderer.render(scene, camera);
    lab.classList.add("is-live");
    return;
  }

  // compile shaders up front so the first visible frame doesn't hitch
  await renderer.compileAsync(scene, camera).catch(() => {});

  const setRunning = (on) => {
    if (on === visible) return;
    visible = on;
    last = performance.now();
    renderer.setAnimationLoop(on ? tick : null);
  };
  new IntersectionObserver(([e]) => setRunning(e.isIntersecting && !document.hidden)).observe(card);
  document.addEventListener("visibilitychange", () => {
    const r = card.getBoundingClientRect();
    setRunning(!document.hidden && r.bottom > 0 && r.top < window.innerHeight);
  });
  requestAnimationFrame(() => lab.classList.add("is-live"));
}
